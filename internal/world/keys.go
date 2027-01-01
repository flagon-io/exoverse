package world

import (
	"context"
	"net/http"
	"slices"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/web"
)

// Keys to somebody's home, for friends who visit. Without one a friend isn't told where it stands; with one they know that, see it as it is and
// can walk in. A key is to a home and not to a house: it goes along when they move, and it is gone when they are friends no more.

// mostKeys is how many keys to one home there are.
const mostKeys = 30

// unlocked are the homes that somebody has a key to. Whose it is comes after it.
const unlocked = "SELECT h.blueprint FROM world.keys k JOIN world.homes h ON h.account = k.owner WHERE k.account = "

// runs says whether somebody looks after this world. They can enter every home that somebody lives in, without a key.
func (s *Service) runs(ctx context.Context, who string) (bool, error) {
	if who == "" {
		return false, nil
	}
	a, err := s.who.Get(ctx, who)
	return err == nil && a != nil && a.Runs(), err
}

// opens are the homes that somebody can enter with a key or as an admin, the latter among those with these ids.
func (s *Service) opens(ctx context.Context, who string, among []string) ([]string, error) {
	if who == "" { // the console asks, and it is nobody here
		return nil, nil
	}
	all, err := database.All[struct{ ID string }](ctx, s.db.Q(ctx), unlocked+"$1", who)
	if err != nil {
		return nil, err
	}
	if runs, err := s.runs(ctx, who); err != nil {
		return nil, err
	} else if runs {
		if all, err = database.All[struct{ ID string }](ctx, s.db.Q(ctx), "SELECT blueprint AS id FROM world.homes WHERE blueprint = ANY($1) UNION SELECT id FROM world.blueprints WHERE id = ANY($1) AND account IS NULL AND tile IS NOT NULL", among); err != nil {
			return nil, err
		}
	}
	out := make([]string, len(all))
	for i, a := range all {
		out[i] = a.ID
	}
	return out, err
}

// knows are those whose home somebody may know: their own, that of whoever lives with them, and of whoever gave them a key. Being friends is
// not enough.
func (s *Service) knows(ctx context.Context, who string) (map[string]bool, error) {
	if who == "" { // the console asks, and it is nobody here
		return nil, nil
	}
	owner, err := s.LivesWith(ctx, who)
	if err != nil {
		return nil, err
	}
	mates, err := s.Everybody(ctx, owner)
	if err != nil {
		return nil, err
	}
	keys, err := s.asked(ctx, "SELECT owner AS id FROM world.keys k WHERE account = $1 AND NOT EXISTS (SELECT 1 FROM world.housemates h WHERE h.account = k.owner)", who)
	if err != nil {
		return nil, err
	}
	all := map[string]bool{who: true, owner: true}
	for _, id := range mates {
		all[id] = true
	}
	for _, k := range keys {
		all[k.ID] = true
	}
	return all, nil
}

// Parted takes the keys back that two have of each other. They aren't friends any more.
func (s *Service) Parted(ctx context.Context, a, b string) error {
	_, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM world.keys WHERE owner = $1 AND account = $2 OR owner = $2 AND account = $1", a, b)
	return err
}

func (s *Service) keyring(mux *http.ServeMux) {
	api := func(path string, do accounts.Handler) { mux.Handle(path, s.who.API(do)) }
	// mine are those on one's own ring, by whose home they are to, and given is who has one to one's own
	api("GET /api/keys", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx := r.Context()
		mine, err := s.asked(ctx, "SELECT owner AS id FROM world.keys WHERE account = $1 ORDER BY created_at, owner", me.ID)
		if err != nil {
			return err
		}
		given, err := s.asked(ctx, "SELECT account AS id FROM world.keys WHERE owner = $1 ORDER BY created_at, account", me.ID)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, map[string]any{"mine": mine, "given": given})
	})
	api("PUT /api/keys/{id}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		id := r.PathValue("id")
		err := s.db.Do(r.Context(), func(ctx context.Context) error {
			// not while somebody moves, nor two at once
			if err := s.hold(ctx, me.ID); err != nil {
				return err
			}
			if err := s.owns(ctx, me.ID, "hand out keys"); err != nil {
				return err
			}
			if has, err := s.hasOwn(ctx, me.ID); err != nil || !has {
				if err == nil {
					err = web.Refuse(http.StatusUnprocessableEntity, "You have no home yet")
				}
				return err
			}
			friends, err := s.who.Friends(ctx, me.ID)
			if err != nil {
				return err
			}
			if !slices.Contains(friends, id) {
				return web.Refuse(http.StatusForbidden, "Only friends get a key")
			}
			var n int
			if err := s.db.Q(ctx).QueryRow(ctx, "SELECT count(*) FROM world.keys WHERE owner = $1 AND account <> $2", me.ID, id).Scan(&n); err != nil {
				return err
			}
			if n >= mostKeys {
				return web.Refuse(http.StatusConflict, "There are %d keys to your home already. Take one back first", n)
			}
			_, err = s.db.Q(ctx).Exec(ctx, "INSERT INTO world.keys (owner, account) VALUES ($1, $2) ON CONFLICT DO NOTHING", me.ID, id)
			return err
		})
		if err != nil {
			return err
		}
		s.live.ChangedFor(r.Context(), []string{me.ID, id}, live.World, live.People)
		return web.Done(w)
	})
	drop := func(path, sql string) {
		api(path, func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
			id := r.PathValue("id")
			t, err := s.db.Q(r.Context()).Exec(r.Context(), sql, me.ID, id)
			if err != nil {
				return err
			}
			if t.RowsAffected() == 0 {
				return web.Refuse(http.StatusNotFound, "There is no such key")
			}
			s.live.ChangedFor(r.Context(), []string{me.ID, id}, live.World, live.People)
			return web.Done(w)
		})
	}
	// takes one back, or drops one from one's own ring
	drop("DELETE /api/keys/{id}", "DELETE FROM world.keys WHERE owner = $1 AND account = $2")
	drop("DELETE /api/keyring/{id}", "DELETE FROM world.keys WHERE account = $1 AND owner = $2")
}
