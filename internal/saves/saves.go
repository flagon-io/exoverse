// Package saves puts the whole world into one file: to keep, or to go on with on another computer. Each module writes and reads its own
// part. Photos, follow-ups and maps are not in it.
package saves

import (
	"context"
	"encoding/json/v2"
	"errors"
	"net/http"
	"time"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/saved"
	"github.com/flagon-io/exoverse/internal/story"
	"github.com/flagon-io/exoverse/internal/telemetry"
	"github.com/flagon-io/exoverse/internal/web"
)

// Keeper is a module that has something to save.
type Keeper interface {
	Save(ctx context.Context, w *saved.World) error
	Load(ctx context.Context, w *saved.World) error
}
type Service struct {
	db    *database.DB
	who   *accounts.Service
	story *story.Service
	live  *live.Teller
	each  []Keeper
}

func NewService(db *database.DB, who *accounts.Service, told *story.Service, l *live.Teller, each ...Keeper) *Service {
	return &Service{db, who, told, l, each}
}

// Save is all of it, as it is at one moment.
func (s *Service) Save(ctx context.Context) (all *saved.World, err error) {
	ctx, done := telemetry.Work(ctx, "save the world")
	defer func() { done(err) }()
	w := &saved.World{House: saved.House, Version: saved.Version, Saved: time.Now().UTC().Format("2006-01-02T15:04:05.000Z")}
	return w, s.db.Do(ctx, func(ctx context.Context) error {
		if _, err := s.db.Q(ctx).Exec(ctx, "SET TRANSACTION ISOLATION LEVEL REPEATABLE READ"); err != nil {
			return err
		}
		if err := s.who.Save(ctx, w); err != nil {
			return err
		}
		for i := range w.Accounts {
			a := &w.Accounts[i]
			t, ok, err := s.story.Told(ctx, a.ID)
			if err != nil {
				return err
			}
			if !ok {
				continue
			}
			raw, err := json.Marshal(t)
			if err != nil {
				return err
			}
			a.Story = new(string(raw))
		}
		for _, k := range s.each {
			if err := k.Save(ctx, w); err != nil {
				return err
			}
		}
		return nil
	})
}

// Load puts a saved world in the place of this one, all of it or nothing. session: the browser that asks, which stays in.
func (s *Service) Load(ctx context.Context, w *saved.World, session string) (err error) {
	ctx, done := telemetry.Work(ctx, "load a world")
	defer func() { done(err) }()
	if w.House != saved.House || w.Version != saved.Version || len(w.Accounts) == 0 {
		return web.Refuse(http.StatusUnprocessableEntity, "That is not a saved world")
	}
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if err := w.Check(); err != nil {
			return err
		}
		if err := s.db.Turn(ctx, "load"); err != nil {
			return err
		}
		if err := s.who.Load(ctx, w, session); err != nil {
			return err
		}
		if err := s.story.Clear(ctx); err != nil {
			return err
		}
		for _, a := range w.Accounts {
			if a.Story == nil {
				continue
			}
			var t accounts.Thing
			if err := json.Unmarshal([]byte(*a.Story), &t); err != nil {
				return err
			}
			if err := s.story.Put(ctx, a.ID, t); err != nil {
				return err
			}
		}
		for _, k := range s.each {
			if err := k.Load(ctx, w); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		if ctx.Err() != nil || web.IsRefused(err) {
			return errors.Join(ctx.Err(), err)
		}
		return web.Refuse(http.StatusUnprocessableEntity, "This world can't be loaded: %s", err)
	}
	return nil
}

// Routes are the ways in, for the host alone.
func (s *Service) Routes(mux *http.ServeMux) {
	mux.Handle("GET /api/save", s.who.HostAPI(func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		all, err := s.Save(r.Context())
		if err != nil {
			return err
		}
		w.Header().Set("Content-Disposition", `attachment; filename="world-`+time.Now().UTC().Format("2006-01-02")+`.json"`)
		w.Header().Set("Cache-Control", "no-store")
		return web.Answer(w, http.StatusOK, all)
	}))
	mux.Handle("PUT /api/save", s.who.HostAPI(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		raw, err := web.Body(w, r, 64<<20)
		if err != nil {
			return err
		}
		var all saved.World
		if json.Unmarshal(raw, &all) != nil {
			return web.Refuse(http.StatusUnprocessableEntity, "That is not a saved world")
		}
		if err := s.Load(r.Context(), &all, me.Session.ID); err != nil {
			return err
		}
		if err := s.who.Note(r.Context(), &me.Account, "load", nil, "another world"); err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.Everything)
		return web.Done(w)
	}))
}
