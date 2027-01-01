package house

import (
	"context"
	"errors"
	"io"
	"io/fs"
	"mime"
	"net/http"
	"path/filepath"
	"strconv"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/store"
	"github.com/flagon-io/exoverse/internal/web"
)

// Things to change about the house or its model, with the photos and videos that show them. They come from a phone, a webhook or the
// page.

// Followup is one of them.
type Followup struct {
	ID      string  `json:"id"`
	Text    string  `json:"text"`
	Room    *string `json:"room"`
	Status  string  `json:"status"`
	Source  string  `json:"source"`
	Result  *string `json:"result"`
	Created int64   `json:"created_at"`
	Updated int64   `json:"updated_at"`
	Media   []Media `json:"media"`
}

// Media is a photo or a video. Of and At: for a still taken from a video, which one and how many seconds in.
type Media struct {
	ID   string   `json:"id"`
	Type string   `json:"type"`
	Size int64    `json:"size"`
	Of   *string  `json:"of"`
	At   *float64 `json:"at"`
	// File is what it is called where the files are.
	File string `json:"-"`
}

// what a phone's camera makes. Nothing a browser would run, so no SVG.
var endings = map[string]string{"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif", "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm"}

const mostMedia = 4 << 30

func file(name string) string { return "media/" + name }

// Followups are all there are: what is open first, and the latest of those.
func (s *Service) Followups(ctx context.Context) ([]Followup, error) {
	type row struct {
		ID, Text         string
		Room             *string
		Status, Source   string
		Result           *string
		Created, Updated time.Time
	}
	type still struct {
		Followup, ID, File, Type string
		Size                     int64
		Of                       *string
		At                       *float64
	}
	media, err := database.All[still](ctx, s.db.Q(ctx), "SELECT followup, id, file, type, size, of, at FROM house.media ORDER BY created_at, at NULLS FIRST, id")
	if err != nil {
		return nil, err
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), "SELECT id, text, room, status, source, result, created_at, updated_at FROM house.followups ORDER BY status = 'done', created_at DESC, id")
	out := make([]Followup, len(all))
	for i, r := range all {
		out[i] = Followup{r.ID, r.Text, r.Room, r.Status, r.Source, r.Result, database.Ms(r.Created), database.Ms(r.Updated), []Media{}}
		for _, m := range media {
			if m.Followup == r.ID {
				out[i].Media = append(out[i].Media, Media{m.ID, m.Type, m.Size, m.Of, m.At, m.File})
			}
		}
	}
	return out, err
}
func (s *Service) addFollowup(ctx context.Context, text string, room *string, source string) (string, error) {
	id := secret.ID()
	_, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO house.followups (id, text, room, source) VALUES ($1, $2, $3, $4)", id, text, room, source)
	return id, err
}

var errFollowup = web.Refuse(http.StatusNotFound, "No such follow-up")

// Mark says how far one is, and what came of it.
func (s *Service) Mark(ctx context.Context, id, status string, result *string) error {
	t, err := s.db.Q(ctx).Exec(ctx, "UPDATE house.followups SET status = $2, result = coalesce($3, result), updated_at = now() WHERE id = $1", id, status, result)
	if err == nil && t.RowsAffected() == 0 {
		err = errFollowup
	}
	return err
}

// Fetch has a photo or a video as a file on this computer, for a program that can only open those, and says where. folder is the data folder.
func (s *Service) Fetch(ctx context.Context, m Media, folder string) (string, error) {
	here := store.Folder(folder)
	if at, err := here.Stat(ctx, file(m.File)); err != nil || at.Size != m.Size {
		in, err := s.files.Open(ctx, file(m.File))
		if err != nil {
			return "", err
		}
		defer func() { _ = in.Close() }()
		if _, err := here.Take(ctx, file(m.File), in, mostMedia); err != nil {
			return "", err
		}
	}
	return filepath.Join(folder, filepath.FromSlash(file(m.File))), nil
}

// addMedia stores an upload as it comes in, however long it is, and only keeps it once all of it is there.
func (s *Service) addMedia(ctx context.Context, followup, kind string, from io.Reader, of *string, at *float64) (m *Media, err error) {
	ending := endings[kind]
	if ending == "" {
		if kind == "" {
			kind = "a file without a type"
		}
		return nil, web.Refuse(http.StatusUnsupportedMediaType, "Can't take %s, only photos and videos", kind)
	}
	var is, video bool
	if err := s.db.Q(ctx).QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM house.followups WHERE id = $1), EXISTS (SELECT 1 FROM house.media WHERE id = $2 AND followup = $1)", followup, of).Scan(&is, &video); err != nil {
		return nil, err
	}
	if !is {
		return nil, errFollowup
	}
	if of != nil && !video {
		return nil, web.Refuse(http.StatusNotFound, "No such video")
	}
	id := secret.ID()
	name := id + "." + ending
	size, err := s.files.Take(ctx, file(name), from, mostMedia)
	if errors.Is(err, store.ErrLarge) {
		return nil, web.Refuse(http.StatusRequestEntityTooLarge, "Files can be up to 4 GB")
	}
	if err != nil {
		return nil, err
	}
	defer func() {
		if err != nil {
			// whoever sent it may be gone by now
			ctx, stop := context.WithTimeout(context.WithoutCancel(ctx), 10*time.Second)
			defer stop()
			_ = s.files.Remove(ctx, file(name))
		}
	}()
	if size == 0 {
		err = web.Refuse(http.StatusBadRequest, "The file is empty")
		return nil, err
	}
	if _, err = s.db.Q(ctx).Exec(ctx, "INSERT INTO house.media (id, followup, file, type, size, of, at) VALUES ($1, $2, $3, $4, $5, $6, $7)", id, followup, name, kind, size, of, at); err != nil {
		return nil, err
	}
	return &Media{ID: id, Type: kind, Size: size, Of: of, At: at}, nil
}

func (s *Service) followupRoutes(mux *http.ServeMux) {
	mux.Handle("GET /api/followups", s.who.HostAPI(func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		all, err := s.Followups(r.Context())
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	}))
	mux.Handle("POST /api/followups", s.who.HostAPI(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			Text string  `json:"text"`
			Room *string `json:"room"`
		}
		if err := web.Read(w, r, 64<<10, &in); err != nil {
			return err
		}
		text, err := web.Text("text", in.Text, 0, 4000)
		if err != nil {
			return err
		}
		if in.Room != nil {
			if _, err := web.Text("room", *in.Room, 0, 60); err != nil {
				return err
			}
		}
		id, err := s.addFollowup(r.Context(), text, in.Room, me.Session.Name)
		if err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.Followups)
		return web.Answer(w, http.StatusCreated, map[string]string{"id": id})
	}))
	mux.Handle("PATCH /api/followups/{id}", s.who.HostAPI(func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		// a room that is null is no room, and one that isn't there stays what it was
		in := struct {
			Text   *string  `json:"text"`
			Room   **string `json:"room"`
			Status *string  `json:"status"`
		}{}
		raw, err := web.Body(w, r, 64<<10)
		if err != nil {
			return err
		}
		room, has, err := field(raw, "room")
		if err != nil {
			return err
		}
		if err := web.Parse(raw, &in); err != nil {
			return err
		}
		if in.Text != nil {
			text, err := web.Text("text", *in.Text, 0, 4000)
			if err != nil {
				return err
			}
			in.Text = &text
		}
		if room != nil {
			if _, err := web.Text("room", *room, 0, 60); err != nil {
				return err
			}
		}
		if in.Status != nil && *in.Status != "open" && *in.Status != "doing" && *in.Status != "done" {
			return web.Refuse(http.StatusBadRequest, "status has to be open, doing or done")
		}
		t, err := s.db.Q(r.Context()).Exec(r.Context(), "UPDATE house.followups SET text = coalesce($2, text), room = CASE WHEN $3 THEN $4 ELSE room END, status = coalesce($5, status), updated_at = now() WHERE id = $1", r.PathValue("id"), in.Text, has, room, in.Status)
		if err != nil {
			return err
		}
		if t.RowsAffected() == 0 {
			return errFollowup
		}
		s.live.Changed(r.Context(), live.Followups)
		return web.Done(w)
	}))
	mux.Handle("DELETE /api/followups/{id}", s.who.HostAPI(func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		ctx, id := r.Context(), r.PathValue("id")
		type one struct{ File string }
		files, err := database.All[one](ctx, s.db.Q(ctx), "SELECT file FROM house.media WHERE followup = $1", id)
		if err != nil {
			return err
		}
		t, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM house.followups WHERE id = $1", id)
		if err != nil {
			return err
		}
		if t.RowsAffected() == 0 {
			return errFollowup
		}
		for _, f := range files {
			if err := s.files.Remove(ctx, file(f.File)); err != nil {
				s.log.Warn("a file is left over", "error", web.Kind(err))
			}
		}
		s.live.Changed(ctx, live.Followups)
		return web.Done(w)
	}))
	// one photo or video as the body; for a still from a video, of says which one and at how many seconds in
	mux.Handle("POST /api/followups/{id}/media", s.who.HostAPI(func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		kind, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
		var of *string
		var at *float64
		if v := r.URL.Query().Get("of"); v != "" {
			sec, _ := strconv.ParseFloat(r.URL.Query().Get("at"), 64)
			of, at = &v, &sec
		}
		m, err := s.addMedia(r.Context(), r.PathValue("id"), kind, r.Body, of, at)
		if err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.Followups)
		return web.Answer(w, http.StatusCreated, m)
	}))
	// a file, or the part of it a video player asks for
	mux.Handle("GET /api/media/{id}", s.who.HostAPI(func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		type one struct{ File, Type string }
		m, ok, err := database.One[one](r.Context(), s.db.Q(r.Context()), "SELECT file, type FROM house.media WHERE id = $1", r.PathValue("id"))
		if err != nil {
			return err
		}
		if !ok {
			return web.Refuse(http.StatusNotFound, "No such file")
		}
		f, err := s.files.Open(r.Context(), file(m.File))
		if errors.Is(err, fs.ErrNotExist) {
			return web.Refuse(http.StatusNotFound, "No such file")
		}
		if err != nil {
			return err
		}
		defer func() { _ = f.Close() }()
		h := w.Header()
		h.Set("Content-Type", m.Type)
		h.Set("Cache-Control", "private, max-age=31536000, immutable")
		h.Set("Content-Security-Policy", "default-src 'none'")
		http.ServeContent(w, r, "", time.Time{}, f)
		return nil
	}))
}
