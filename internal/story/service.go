package story

import (
	"context"
	"encoding/json/v2"
	"fmt"
	"log/slog"
	"net/http"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/calls"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/leaving"
	"github.com/flagon-io/exoverse/internal/clients/story"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/web"
)

type Service struct {
	db  *database.DB
	log *slog.Logger
	// Seen is told when something has changed that others can see, if anybody wants to know.
	Seen func(ctx context.Context)
}

func NewService(db *database.DB, log *slog.Logger) *Service { return &Service{db: db, log: log} }

type row struct {
	Story   Story
	Bundles []string // the newest first
	Refused int
	At      time.Time
}

func (s *Service) read(ctx context.Context, account, how string) (row, bool, error) {
	r, ok, err := database.One[row](ctx, s.db.Q(ctx), "SELECT story, bundles, refused, updated_at FROM story.stories WHERE account = $1"+how, account)
	if err != nil {
		return r, false, fmt.Errorf("story: %w", err)
	}
	return r, ok, nil
}

// Of is somebody's story as it is.
func (s *Service) Of(ctx context.Context, account string) (Story, error) {
	r, ok, err := s.read(ctx, account, "")
	if !ok {
		return New(), err
	}
	return r.Story, err
}

// Told is the same the way it goes along with what else somebody carries; false for whoever has done nothing yet.
func (s *Service) Told(ctx context.Context, account string) (accounts.Thing, bool, error) {
	r, ok, err := s.read(ctx, account, "")
	if err != nil || !ok {
		return accounts.Thing{}, false, err
	}
	raw, err := json.Marshal(r.Story)
	return accounts.Thing{Value: raw, At: float64(database.Ms(r.At))}, true, err
}

// Put writes down a story from elsewhere: out of a saved world.
func (s *Service) Put(ctx context.Context, account string, t accounts.Thing) error {
	told := New()
	if err := json.Unmarshal(t.Value, &told); err != nil {
		return fmt.Errorf("story: of %s: %w", account, err)
	}
	return s.db.Do(ctx, func(ctx context.Context) error {
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO story.stories (account, story, updated_at) VALUES ($1, $2, $3) ON CONFLICT (account) DO UPDATE SET story = excluded.story, bundles = '{}', refused = 0, updated_at = excluded.updated_at", account, told, time.UnixMilli(int64(t.At))); err != nil {
			return err
		}
		return s.rank(ctx, account, told)
	})
}

// Desk is where the other domains ask.
func (s *Service) Desk() *calls.Desk {
	d := calls.NewDesk("story")
	story.Answer(d, s)
	leaving.Answer(d, "story", s.Forget)
	leaving.AnswerWhole(d, "story", s.whole)
	return d
}

// Forget drops a story and its receipts: those of somebody who left.
func (s *Service) Forget(ctx context.Context, account string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		for _, sql := range []string{"DELETE FROM story.stories WHERE account = $1", "DELETE FROM story.receipts WHERE account = $1", "DELETE FROM story.records WHERE account = $1"} {
			if _, err := s.db.Q(ctx).Exec(ctx, sql, account); err != nil {
				return err
			}
		}
		return nil
	})
}

// Clear drops all of them, for when a saved world takes the place of this one.
func (s *Service) Clear(ctx context.Context) error {
	for _, sql := range []string{"DELETE FROM story.stories", "DELETE FROM story.receipts", "DELETE FROM story.records"} {
		if _, err := s.db.Q(ctx).Exec(ctx, sql); err != nil {
			return err
		}
	}
	return nil
}

// begin reads a story to change it. Whoever comes for the first time has a line of their own from here on, and nobody else gets at it
// meanwhile.
func (s *Service) begin(ctx context.Context, account string) (row, error) {
	if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO story.stories (account, story) VALUES ($1, $2) ON CONFLICT DO NOTHING", account, New()); err != nil {
		return row{}, fmt.Errorf("story: %w", err)
	}
	r, _, err := s.read(ctx, account, " FOR UPDATE")
	return r, err
}

// Result is how things are after a bundle of deeds, and how many of them could not be done.
type Result struct {
	Story   Story     `json:"story"`
	Refused int       `json:"refused"`
	Now     int64     `json:"now"` // the time here, in seconds, which is the one that counts
	Did     []Outcome `json:"-"`
}

// remembered is how many bundles back one is still known, for when it comes a second time.
const remembered = 20

// Do does what somebody did, one deed after the other. What can't be done is left out. The same bundle only ever counts once; one
// without a name comes from the server itself, and always counts.
func (s *Service) Do(ctx context.Context, account, bundle string, deeds []Deed) (*Result, error) {
	out := &Result{Now: time.Now().Unix()}
	return out, s.db.Do(ctx, func(ctx context.Context) error {
		r, err := s.begin(ctx, account)
		if err != nil {
			return err
		}
		out.Story = r.Story
		if at := slices.Index(r.Bundles, bundle); at >= 0 {
			if at == 0 {
				out.Refused = r.Refused
			}
			return nil
		}
		for _, d := range deeds {
			next, ok := After(out.Story, d, time.Now().Unix())
			if !ok {
				out.Refused++
				continue
			}
			out.Story = next.Story
			out.Did = append(out.Did, *next)
		}
		refused := r.Refused
		if bundle != "" {
			r.Bundles, refused = append([]string{bundle}, r.Bundles[:min(len(r.Bundles), remembered-1)]...), out.Refused
		}
		if _, err = s.db.Q(ctx).Exec(ctx, "UPDATE story.stories SET story = $2, bundles = $3, refused = $4, updated_at = now() WHERE account = $1", account, out.Story, r.Bundles, refused); err != nil {
			return err
		}
		return s.rank(ctx, account, out.Story)
	})
}

// Routes are the ways in for clients.
func (s *Service) Routes(mux *http.ServeMux, who *accounts.Client) {
	mux.Handle("GET /api/me/story", who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		now, err := s.Of(r.Context(), me.ID)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, Result{Story: now, Now: time.Now().Unix()})
	}))
	// for whoever looks after this world, and anybody on a server for working on it
	mux.Handle("POST /api/me/story/jump", who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			Do    string `json:"do"`
			Kind  string `json:"kind"`
			Which string `json:"which"`
		}
		if err := web.Read(w, r, 1<<10, &in); err != nil {
			return err
		}
		if !who.God(&me.Account) {
			return web.Refuse(http.StatusForbidden, "Only admins can do that")
		}
		say, err := s.Jump(r.Context(), me.ID, in.Do, in.Kind, in.Which)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, map[string]string{"say": "You are " + say})
	}))
	mux.Handle("POST /api/me/story", who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			ID    string `json:"id"`
			Deeds []Deed `json:"deeds"`
		}
		if err := web.Read(w, r, 256<<10, &in); err != nil {
			return err
		}
		if len(in.ID) < 8 || len(in.ID) > 40 || len(in.Deeds) < 1 || len(in.Deeds) > 200 {
			return web.Refuse(http.StatusBadRequest, "A bundle has a name of its own, and up to 200 deeds")
		}
		out, err := s.Do(r.Context(), me.ID, in.ID, in.Deeds)
		if err != nil {
			return err
		}
		// friends see where it is
		if s.Seen != nil && slices.ContainsFunc(in.Deeds, func(d Deed) bool { return d.Do == "hatch" }) {
			s.Seen(r.Context())
		}
		return web.Answer(w, http.StatusOK, out)
	}))
}
