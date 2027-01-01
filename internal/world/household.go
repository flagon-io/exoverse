package world

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// Living together. A home belongs to one player, and others can live in it as their housemates: the place is everybody's, and how far
// somebody is in the story stays their own. Whoever moves in with somebody keeps the house they had: it stands empty until they move back.

const (
	mostMates = 7 // besides whoever it belongs to
	quiet     = 24 * time.Hour
	invited   = 24 * time.Hour
)

// LivesWith is whose home somebody lives in: their own, or that of whoever took them in. Everything that is about "the home of" a player
// asks this first.
func (s *Service) LivesWith(ctx context.Context, who string) (owner string, err error) {
	err = s.db.Q(ctx).QueryRow(ctx, "SELECT coalesce((SELECT owner FROM world.housemates WHERE account = $1::uuid), $1::uuid)", who).Scan(&owner)
	return
}

// Everybody is who lives in the home of somebody. They aren't among them themselves while they live elsewhere.
func (s *Service) Everybody(ctx context.Context, owner string) ([]string, error) {
	all, err := database.All[struct{ Account string }](ctx, s.db.Q(ctx), `SELECT $1::uuid AS account WHERE NOT EXISTS (SELECT 1 FROM world.housemates WHERE account = $1::uuid)
		UNION ALL (SELECT account FROM world.housemates WHERE owner = $1::uuid ORDER BY created_at, account)`, owner)
	out := make([]string, len(all))
	for i, a := range all {
		out[i] = a.Account
	}
	return out, err
}

// Mates are all the housemates there are, whoever has lived there longest first.
func (s *Service) Mates(ctx context.Context) ([]Mate, error) {
	return database.All[Mate](ctx, s.db.Q(ctx), "SELECT account, owner FROM world.housemates ORDER BY created_at, account")
}

// Handing has something done when a home goes to somebody else who lives in it, together with the rest or not at all.
func (s *Service) Handing(do func(ctx context.Context, from, to string) error) {
	s.handing = append(s.handing, do)
}

// Lives says how somebody lives, or nil while they have no home.
func (s *Service) Lives(ctx context.Context, who string) (*Lives, error) {
	owner, err := s.LivesWith(ctx, who)
	if err != nil {
		return nil, err
	}
	a, err := s.StandsAt(ctx, owner)
	if a == nil {
		return nil, err
	}
	of, err := s.who.Get(ctx, owner)
	if of == nil {
		return nil, err
	}
	all, err := s.Everybody(ctx, owner)
	if err != nil {
		return nil, err
	}
	// the id of a blueprint is known to nobody else, so nobody finds the place by trying
	made, err := s.madeBy(ctx, a.id)
	if err != nil {
		return nil, err
	}
	l := &Lives{Made: made, Owner: owner, Name: of.Name, Mine: owner == who, Place: max(0, slices.Index(all, who)), Stands: secret.Hash(fmt.Sprintf("home %s %d %.6f %.6f %.2f", a.id, a.built, a.Lat, a.Lon, a.Turn))[:12]}
	if l.Mine {
		err := s.db.Q(ctx).QueryRow(ctx, "SELECT count(*) FROM world.blueprints WHERE account = $1 AND barred IS NOT NULL", who).Scan(&l.Barred)
		return l, err
	}
	own, err := s.StandsAt(ctx, who)
	if own == nil {
		return l, err
	}
	l.Own = true
	under, err := s.under(ctx, who, own)
	if len(under) > 0 {
		l.Kept = under[0].Plot
	}
	return l, err
}

// under are the lots of somebody that their own house stands on.
func (s *Service) under(ctx context.Context, who string, a *Anchor) ([]claim, error) {
	at, out := a.middle(), []claim{}
	for t := range tilesBy(geo.TileOf(at)) {
		all, err := s.claimsOn(ctx, t, 0)
		if err != nil {
			return nil, err
		}
		for _, c := range all {
			if c.Account == who && c.holds(at) {
				out = append(out, c)
			}
		}
	}
	return out, nil
}

func (s *Service) named(ctx context.Context, ids []string) ([]Asker, error) {
	out := []Asker{}
	for _, id := range ids {
		a, err := s.who.Get(ctx, id)
		if err != nil {
			return nil, err
		}
		if a != nil {
			out = append(out, Asker{ID: a.ID, Name: a.Name})
		}
	}
	return out, nil
}

// AskedBy are those who wait for somebody to say whether they move in.
func (s *Service) AskedBy(ctx context.Context, who string) ([]Asker, error) {
	return s.asked(ctx, "SELECT owner AS id FROM world.asked WHERE account = $1 AND declined_at IS NULL ORDER BY created_at, owner", who)
}
func (s *Service) asked(ctx context.Context, sql, who string) ([]Asker, error) {
	all, err := database.All[struct{ ID string }](ctx, s.db.Q(ctx), sql, who)
	if err != nil {
		return nil, err
	}
	ids := make([]string, len(all))
	for i, a := range all {
		ids[i] = a.ID
	}
	return s.named(ctx, ids)
}

// hold has nobody else move anywhere with these players until this is over. Always in the same order, so that nobody waits for each other.
func (s *Service) hold(ctx context.Context, all ...string) error {
	slices.Sort(all)
	for _, id := range slices.Compact(all) {
		if err := s.db.Turn(ctx, "home of "+id); err != nil {
			return err
		}
	}
	return nil
}

var errBusy = web.Refuse(http.StatusConflict, "Somebody is moving right now. Try again")

func (s *Service) matesOf(ctx context.Context, owner string) (n int, err error) {
	err = s.db.Q(ctx).QueryRow(ctx, "SELECT count(*) FROM world.housemates WHERE owner = $1", owner).Scan(&n)
	return
}

// HasRoom refuses if nobody can move in with somebody, whoever it is.
func (s *Service) HasRoom(ctx context.Context, owner string) error {
	of, err := s.who.Get(ctx, owner)
	if err != nil {
		return err
	}
	if of == nil {
		return web.Refuse(http.StatusNotFound, "No such player")
	}
	theirs, err := s.LivesWith(ctx, owner)
	if err != nil {
		return err
	}
	has, err := s.hasOwn(ctx, owner)
	if err != nil {
		return err
	}
	there, err := s.matesOf(ctx, owner)
	switch {
	case err != nil:
		return err
	case theirs != owner || !has:
		return web.Refuse(http.StatusConflict, "%s has no home of their own to share now", of.Name)
	case there >= mostMates:
		return web.Refuse(http.StatusConflict, "That home is full: %d people live there", there+1)
	}
	return nil
}

// MoveInWith has somebody live in the home of somebody else, who has agreed to it: the caller has seen to that.
func (s *Service) MoveInWith(ctx context.Context, who, owner string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		before, err := s.LivesWith(ctx, who)
		if err != nil {
			return err
		}
		if err := s.hold(ctx, who, owner, before); err != nil {
			return err
		}
		if now, err := s.LivesWith(ctx, who); err != nil || now != before {
			if err == nil {
				err = errBusy
			}
			return err
		}
		switch {
		case who == owner:
			return web.Refuse(http.StatusUnprocessableEntity, "That is your own home")
		case before == owner:
			return web.Refuse(http.StatusConflict, "You live there already")
		}
		mine, err := s.matesOf(ctx, who)
		if err != nil {
			return err
		}
		if mine > 0 {
			return web.Refuse(http.StatusConflict, "Somebody lives with you. They have to move out before you can move in elsewhere")
		}
		if err := s.HasRoom(ctx, owner); err != nil {
			return err
		}
		kept, err := s.who.Kept(ctx, who)
		if err != nil {
			return err
		}
		// whoever goes from one shared home to the next still has what they left at their own
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO world.housemates (account, owner, aside) VALUES ($1, $2, $3) ON CONFLICT (account) DO UPDATE SET owner = excluded.owner, created_at = now()", who, owner, kept.Around()); err != nil {
			return err
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM world.asked WHERE account = $1 AND owner = $2 OR owner = $1", who, owner); err != nil {
			return err
		}
		if err := s.resettled(ctx, who, nil); err != nil {
			return err
		}
		if err := s.uninvited(ctx, who); err != nil {
			return err
		}
		return s.livesInHouse(ctx, who)
	})
}

// moveOut has a housemate live in their own house again, or nowhere if they have none.
func (s *Service) moveOut(ctx context.Context, who, owner string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.hold(ctx, who, owner); err != nil {
			return err
		}
		m, ok, err := database.One[struct{ Aside accounts.Kept }](ctx, s.db.Q(ctx), "DELETE FROM world.housemates WHERE account = $1 AND owner = $2 RETURNING aside", who, owner)
		if err != nil {
			return err
		}
		if !ok {
			return web.Refuse(http.StatusNotFound, "Nobody by that name lives with you")
		}
		if err := s.resettled(ctx, who, m.Aside); err != nil {
			return err
		}
		has, err := s.hasOwn(ctx, who)
		if err != nil {
			return err
		}
		if !has {
			return s.livesAt(ctx, who, nil)
		}
		return s.livesInHouse(ctx, who)
	})
}

// leave takes away what somebody has here who goes for good. Those who live with them keep the home: it goes to whoever has lived there
// longest, with its lot and everything in it.
func (s *Service) leave(ctx context.Context, id string) error {
	with, err := s.LivesWith(ctx, id)
	if err != nil {
		return err
	}
	if err := s.hold(ctx, id, with); err != nil {
		return err
	}
	heir, ok, err := database.One[struct{ Account string }](ctx, s.db.Q(ctx), "SELECT account FROM world.housemates WHERE owner = $1 ORDER BY created_at, account LIMIT 1", id)
	if err != nil {
		return err
	}
	if ok {
		if err := s.handOver(ctx, id, heir.Account); err != nil {
			return err
		}
	}
	for _, sql := range []string{"DELETE FROM world.housemates WHERE account = $1", "DELETE FROM world.asked WHERE account = $1 OR owner = $1", "DELETE FROM world.keys WHERE account = $1 OR owner = $1", "DELETE FROM world.homes WHERE account = $1", "DELETE FROM world.offers WHERE account = $1", "DELETE FROM world.claims WHERE account = $1", "DELETE FROM world.blueprints WHERE account = $1", "DELETE FROM world.goods WHERE account = $1", "UPDATE world.blueprints SET builder = NULL, credit = CASE WHEN credit ? 'what' THEN credit ELSE credit - 'by' END WHERE builder = $1",
		// a building that was let in stays, under the name of its author, and what was waiting goes
		"DELETE FROM world.brought WHERE who = $1 AND state <> 'in'", "UPDATE world.brought SET who = NULL WHERE who = $1", "UPDATE world.works SET who = NULL WHERE who = $1", "DELETE FROM world.models m WHERE who = $1 AND " + unused, "UPDATE world.models SET who = NULL WHERE who = $1"} {
		if _, err := s.db.Q(ctx).Exec(ctx, sql, id); err != nil {
			return err
		}
	}
	return s.owes.Forget(ctx, id)
}

// handOver makes a home that of somebody who lives in it, with its lot. If they have a house of their own, it goes into their Editor, and its
// lot is free: nobody has two.
func (s *Service) handOver(ctx context.Context, from, to string) error {
	a, err := s.StandsAt(ctx, from)
	if err != nil {
		return err
	}
	var lots []claim
	if a != nil {
		if lots, err = s.under(ctx, from, a); err != nil {
			return err
		}
	}
	q := s.db.Q(ctx)
	// whoever has it now hands out keys of their own
	if _, err := q.Exec(ctx, "DELETE FROM world.keys WHERE owner = $1", from); err != nil {
		return err
	}
	own, err := s.StandsAt(ctx, to)
	if err != nil {
		return err
	}
	if own != nil {
		if err := s.unstand(ctx, own.id, nil); err != nil {
			return err
		}
	}
	if _, err := q.Exec(ctx, "DELETE FROM world.claims WHERE account = $1", to); err != nil {
		return err
	}
	for _, l := range lots {
		if _, err := q.Exec(ctx, "UPDATE world.claims SET account = $2 WHERE plot = $1", l.Plot, to); err != nil {
			return err
		}
	}
	if _, err := q.Exec(ctx, "UPDATE world.blueprints SET account = $2 WHERE id = (SELECT blueprint FROM world.homes WHERE account = $1)", from, to); err != nil {
		return err
	}
	for _, sql := range []string{"DELETE FROM world.housemates WHERE account = $1", "DELETE FROM world.homes WHERE account = $1"} {
		if _, err := q.Exec(ctx, sql, to); err != nil {
			return err
		}
	}
	// whoever else lives there goes along with it
	if _, err := q.Exec(ctx, "UPDATE world.homes SET account = $2 WHERE account = $1", from, to); err != nil {
		return err
	}
	for _, do := range s.handing {
		if err := do(ctx, from, to); err != nil {
			return err
		}
	}
	// what was bought for it stays in it, and isn't asked for again
	home, err := s.LivesIn(ctx, to)
	if err != nil || home == "" {
		return err
	}
	return s.count(ctx, home)
}

// owns refuses a housemate what only the owner of the home can do.
func (s *Service) owns(ctx context.Context, who, what string) error {
	owner, err := s.LivesWith(ctx, who)
	if err != nil || owner == who {
		return err
	}
	of, err := s.who.Get(ctx, owner)
	if err != nil {
		return err
	}
	return web.Refuse(http.StatusForbidden, "This is %s’s home, and only they %s", of.Name, what)
}

func (s *Service) households(mux *http.ServeMux) {
	api := func(path string, do accounts.Handler) { mux.Handle(path, s.who.API(do)) }
	// for whoever has a home to share, and it is theirs
	owner := func(path string, do accounts.Handler) {
		api(path, func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
			if err := s.owns(r.Context(), me.ID, "decide who lives here"); err != nil {
				return err
			}
			if has, err := s.hasOwn(r.Context(), me.ID); err != nil || !has {
				if err == nil {
					err = web.Refuse(http.StatusUnprocessableEntity, "You have no home yet")
				}
				return err
			}
			return do(w, r, me)
		})
	}
	api("GET /api/household", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx := r.Context()
		lives, err := s.Lives(ctx, me.ID)
		if err != nil {
			return err
		}
		out := struct {
			*Lives
			People []Asker `json:"people"`
			Asked  []Asker `json:"asked"`
			Links  int     `json:"links"`
		}{lives, []Asker{}, []Asker{}, 0}
		if lives == nil {
			return web.Answer(w, http.StatusOK, nil)
		}
		all, err := s.Everybody(ctx, lives.Owner)
		if err != nil {
			return err
		}
		if out.People, err = s.named(ctx, all); err != nil {
			return err
		}
		if lives.Mine {
			if out.Asked, err = s.asked(ctx, "SELECT account AS id FROM world.asked WHERE owner = $1 AND declined_at IS NULL ORDER BY created_at, account", me.ID); err != nil {
				return err
			}
			if out.Links, err = s.who.Invitations(ctx, me.ID); err != nil {
				return err
			}
		}
		return web.Answer(w, http.StatusOK, out)
	})
	owner("POST /api/household/links", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		n, err := s.matesOf(r.Context(), me.ID)
		if err != nil {
			return err
		}
		if n >= mostMates {
			return web.Refuse(http.StatusConflict, "Your home is full: %d people live there", n+1)
		}
		code, err := s.who.InviteHome(r.Context(), invited, me.ID)
		if err != nil {
			return err
		}
		links, err := s.who.Shown(r, code)
		if err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.People)
		return web.Answer(w, http.StatusCreated, map[string]any{"links": links, "minutes": int(invited.Minutes())})
	})
	owner("DELETE /api/household/links", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		if err := s.who.Uninvite(r.Context(), me.ID); err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.People)
		return web.Done(w)
	})
	owner("PUT /api/household/asked/{id}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx, id := r.Context(), r.PathValue("id")
		a, err := s.who.Get(ctx, id)
		if err != nil {
			return err
		}
		with, err := s.LivesWith(ctx, id)
		if err != nil {
			return err
		}
		switch {
		case a == nil:
			return web.Refuse(http.StatusNotFound, "No such player")
		case id == me.ID || with == me.ID:
			return web.Refuse(http.StatusConflict, "%s lives here already", a.Name)
		}
		// a no stands for a day
		t, err := s.db.Q(ctx).Exec(ctx, `INSERT INTO world.asked AS a (account, owner) VALUES ($1, $2) ON CONFLICT (account, owner) DO UPDATE SET declined_at = NULL, created_at = now()
			WHERE a.declined_at IS NULL OR a.declined_at < now() - $3::interval`, id, me.ID, quiet)
		if err != nil {
			return err
		}
		if t.RowsAffected() == 0 {
			return web.Refuse(http.StatusConflict, "%s said no. Ask again tomorrow", a.Name)
		}
		s.live.Changed(ctx, live.People)
		return web.Done(w)
	})
	owner("DELETE /api/household/asked/{id}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		if _, err := s.db.Q(r.Context()).Exec(r.Context(), "DELETE FROM world.asked WHERE account = $1 AND owner = $2 AND declined_at IS NULL", r.PathValue("id"), me.ID); err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.People)
		return web.Done(w)
	})
	// moves in with whoever asked, or whose link it is
	api("POST /api/household", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			With string `json:"with,omitzero"`
			Code string `json:"code,omitzero"`
		}
		if err := web.Read(w, r, 1024, &in); err != nil {
			return err
		}
		var used accounts.Used
		if in.Code != "" {
			var err error
			if used, err = s.who.UseInvitation(r.Context(), in.Code); err != nil {
				return err
			}
			in.With = used.Of
		}
		err := s.db.Do(r.Context(), func(ctx context.Context) error {
			if in.Code == "" {
				t, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM world.asked WHERE account = $1 AND owner = $2 AND declined_at IS NULL", me.ID, in.With)
				if err != nil {
					return err
				}
				if t.RowsAffected() == 0 {
					return web.Refuse(http.StatusGone, "Nobody asks you that any more")
				}
			}
			return s.MoveInWith(ctx, me.ID, in.With)
		})
		if err != nil {
			if in.Code != "" {
				err = errors.Join(err, s.who.UnuseInvitation(context.WithoutCancel(r.Context()), in.Code, used))
			}
			return err
		}
		s.live.Changed(r.Context(), live.World, live.People)
		return web.Done(w)
	})
	api("DELETE /api/household/asks/{owner}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		if _, err := s.db.Q(r.Context()).Exec(r.Context(), "UPDATE world.asked SET declined_at = now() WHERE account = $1 AND owner = $2 AND declined_at IS NULL", me.ID, r.PathValue("owner")); err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.People)
		return web.Done(w)
	})
	// out goes whoever wants to, or whom the owner shows out
	api("DELETE /api/household/people/{id}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx, id := r.Context(), r.PathValue("id")
		with, err := s.LivesWith(ctx, me.ID)
		if err != nil {
			return err
		}
		switch {
		case with == me.ID && id == me.ID:
			return web.Refuse(http.StatusUnprocessableEntity, "This is your own home. To live elsewhere, move house")
		case with != me.ID && id != me.ID:
			return s.owns(ctx, me.ID, "decide who lives here")
		}
		err = s.db.Do(ctx, func(ctx context.Context) error {
			if err := s.moveOut(ctx, id, with); err != nil || id == me.ID {
				return err
			}
			// or they could come right back with a link they still have
			return s.uninvited(ctx, with)
		})
		if err != nil {
			return err
		}
		s.live.Changed(ctx, live.World, live.People)
		return web.Done(w)
	})
}
