package world

import (
	"cmp"
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/web"
)

// Admins help somebody with their home. They copy any home of whoever lives on a lot into their own drafts, what waits there included, and
// put a draft of theirs on that land without asking. Whoever lives there has what was before in their Editor, and both are in the admins'
// log. Nobody else can do either, and no app can.

const (
	helped    = "Before an admin changed it"
	byAnAdmin = "From an admin"
)

// livedInBy is whoever a home is the home of.
func (s *Service) livedInBy(ctx context.Context, home string) (string, error) {
	r, ok, err := database.One[struct{ Account string }](ctx, s.db.Q(ctx), "SELECT account FROM world.homes WHERE blueprint = $1", home)
	if err == nil && !ok {
		err = web.Refuse(http.StatusNotFound, "Nobody lives there any more. Look again")
	}
	return r.Account, err
}

// homeOn is the home that somebody lives in on the lot at a spot, and whose it is.
func (s *Service) homeOn(ctx context.Context, at LatLon) (home, who string, err error) {
	if err := s.mayLive(at); err != nil {
		return "", "", err
	}
	on, lot, err := s.plotAt(ctx, at)
	if err != nil {
		return "", "", err
	}
	if lot != nil {
		all, err := s.housesBy(ctx, on)
		if err != nil {
			return "", "", err
		}
		for _, l := range all {
			if l.Who == nil || !geo.Inside(lot.Outline, geo.Middle(l.Outline)) {
				continue
			}
			if is, err := s.livesIn(ctx, l.ID); err != nil {
				return "", "", err
			} else if is {
				return l.ID, *l.Who, nil
			}
		}
	}
	return "", "", web.Refuse(http.StatusNotFound, "Nobody lives on this lot")
}

// CopyFor puts a copy of somebody's home, as they left it in the Editor, among the drafts of an admin. home is the one they live in, and
// from any of theirs.
func (s *Service) CopyFor(ctx context.Context, by *accounts.Account, home, from string) (id string, err error) {
	if !by.Runs() {
		return "", errStaff
	}
	who, err := s.livedInBy(ctx, home)
	if err != nil {
		return "", err
	}
	if err := s.mine(ctx, from, who); err != nil {
		return "", err
	}
	d, err := s.Draft(ctx, from)
	if err != nil {
		return "", err
	}
	of, err := s.who.Get(ctx, who)
	if err != nil {
		return "", err
	}
	if of == nil {
		return "", errNone
	}
	if err := s.who.Note(ctx, by.ID, "copy", &who, d.Name); err != nil {
		return "", err
	}
	name := d.Name
	if mark := " (" + of.Name + ")"; utf8.RuneCountInString(name+mark) <= 60 {
		name += mark
	}
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.spare(ctx, by.ID); err != nil {
			return err
		}
		if id, err = s.copied(ctx, from, by.ID); err != nil {
			return err
		}
		return s.write(ctx, id, edit{Name: &name})
	})
	if err != nil {
		return "", err
	}
	s.live.ChangedFor(ctx, []string{by.ID}, live.World)
	return id, nil
}

// Rebuild puts a draft of an admin on the land of whoever lives in a home. If it stands on its plan where that one does, it becomes that
// home, and what was before is a version of it. Any other is laid on the lot, and the one they had goes into their Editor.
func (s *Service) Rebuild(ctx context.Context, by *accounts.Account, home, draft string) error {
	if !by.Runs() {
		return errStaff
	}
	who, err := s.livedInBy(ctx, home)
	if err != nil {
		return err
	}
	if who == by.ID {
		return web.Refuse(http.StatusConflict, "That is your own home. Change it in the Editor")
	}
	if at, err := s.LivesWith(ctx, who); err != nil {
		return err
	} else if at != who {
		return web.Refuse(http.StatusConflict, "They live with somebody else right now")
	}
	if err := s.mine(ctx, draft, by.ID); err != nil {
		return err
	}
	if err := s.sound(ctx, draft); err != nil {
		return err
	}
	type row struct {
		Name     string
		Revision int
		Plan     jsontext.Value
		Builder  *string
		Credit   homes.Credit
		Came     tally
	}
	d, ok, err := database.One[row](ctx, s.db.Q(ctx), "SELECT name, revision, coalesce(ahead, data), builder, credit, came FROM world.blueprints WHERE id = $1", draft)
	if err != nil || !ok {
		return cmp.Or(err, errNone)
	}
	plan, err := draw(d.Plan)
	if err != nil {
		return err
	}
	// what has to be asked of the map comes before anything is locked
	g, err := s.siteOf(ctx, who)
	if err != nil {
		return err
	}
	if g.old.id != home {
		return errBusy
	}
	was, will := g.old.Site.House, plan.Site.House
	here := geo.Inside(was, geo.Middle(will)) && geo.Inside(will, geo.Middle(was)) && g.fit(home, plan, nil).Why == ""
	if !here {
		if c := g.fit("", plan, nil); c.Why != "" {
			return web.Refuse(http.StatusConflict, "%s", c.Why)
		}
	}
	// the work of an admin says Exoverse, and that of whoever lives there stays theirs
	if d.Builder != nil && *d.Builder == by.ID {
		d.Builder, d.Credit = nil, byExoverse(d.Credit)
	}
	credit, err := json.Marshal(d.Credit)
	if err != nil {
		return err
	}
	of, err := s.who.Get(ctx, who)
	if err != nil {
		return err
	}
	if of != nil {
		d.Name = strings.TrimSuffix(d.Name, " ("+of.Name+")")
	}
	if err := s.who.Note(ctx, by.ID, "rebuild", &who, d.Name); err != nil {
		return err
	}
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.hold(ctx, who); err != nil {
			return err
		}
		if now, err := s.livedInBy(ctx, home); err != nil {
			return err
		} else if now != who {
			return errBusy
		}
		q := s.db.Q(ctx)
		if now, _, err := database.One[struct{ Revision int }](ctx, q, "SELECT revision FROM world.blueprints WHERE id = $1 FOR UPDATE", draft); err != nil {
			return err
		} else if now.Revision != d.Revision {
			return errStale
		}
		id := home
		var inside jsontext.Value
		if here {
			// with what they have changed themselves and not put there yet
			if err := s.keep(ctx, home, helped, false); err != nil {
				return err
			}
			had, _, err := database.One[struct{ Name string }](ctx, q, "SELECT name FROM world.blueprints WHERE id = $1", home)
			if err != nil {
				return err
			}
			if inside, err = s.inside(ctx, draft); err != nil {
				return err
			}
			if _, err := q.Exec(ctx, `UPDATE world.blueprints h SET ahead = coalesce(d.ahead, d.data), ahead_off = coalesce(d.ahead_off, d.off),
				ahead_whole = CASE WHEN coalesce(d.ahead, d.data) ? 'craft' THEN NULL ELSE coalesce(d.ahead_whole, d.whole, d.data) END,
				ahead_inside = NULL, based = d.based, open = h.open AND d.open FROM world.blueprints d WHERE h.id = $1 AND d.id = $2`, home, draft); err != nil {
				return err
			}
			// it is still called what they call it
			if err := s.write(ctx, home, edit{Name: &had.Name}); err != nil {
				return err
			}
		} else {
			if id, err = s.copied(ctx, draft, who); err != nil {
				return err
			}
			if err := s.write(ctx, id, edit{Name: &d.Name}); err != nil {
				return err
			}
		}
		// nothing they have from before is suddenly to be paid for
		came, err := s.came(ctx, id)
		if err != nil {
			return err
		}
		if _, err := q.Exec(ctx, "UPDATE world.blueprints SET builder = $2, credit = $3::text::jsonb, came = $4 WHERE id = $1", id, d.Builder, string(credit), more(came, d.Came)); err != nil {
			return err
		}
		now, _, err := database.One[struct{ Revision int }](ctx, q, "SELECT revision FROM world.blueprints WHERE id = $1", id)
		if err != nil {
			return err
		}
		if err := s.MakeHome(ctx, who, id, now.Revision); err != nil {
			return err
		}
		if inside == nil {
			return nil
		}
		if had, err := s.Inside.Furniture(ctx, id); err != nil || alike(had, inside) {
			return err
		}
		if err := s.Paid(ctx, who, id, inside); err != nil {
			return err
		}
		return s.Inside.Refurnish(ctx, who, id, byAnAdmin, inside)
	})
	if err != nil {
		return err
	}
	s.live.Changed(ctx, live.World, live.People, live.Layouts)
	s.live.ChangedFor(ctx, []string{who}, live.Offer)
	return nil
}

func (s *Service) helpRoutes(api func(string, accounts.Handler)) {
	admins := onlyAdmins(api)
	// the homes of whoever lives on a lot. Whose they are is not in it: that is in the log once one is copied
	admins("POST /api/help/look", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		var in struct {
			At LatLon `json:"at"`
		}
		if err := web.Read(w, r, 1024, &in); err != nil {
			return err
		}
		home, who, err := s.homeOn(r.Context(), in.At)
		if err != nil {
			return err
		}
		type one struct {
			ID    string `json:"id"`
			Name  string `json:"name"`
			Lives bool   `json:"lives,omitzero"`
			Waits bool   `json:"waits,omitzero"`
		}
		all, err := database.All[one](r.Context(), s.db.Q(r.Context()), "SELECT id, name, id = $2 AS lives, ahead IS NOT NULL AS waits FROM world.blueprints WHERE account = $1 ORDER BY id = $2 DESC, updated_at DESC", who, home)
		if err != nil {
			return err
		}
		out := struct {
			Home  string `json:"home"`
			Homes []one  `json:"homes"`
		}{home, all}
		return web.Answer(w, http.StatusOK, out)
	})
	admins("POST /api/help/{home}/copy", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			From string `json:"from"`
		}
		if err := web.Read(w, r, 1024, &in); err != nil {
			return err
		}
		id, err := s.CopyFor(r.Context(), &me.Account, r.PathValue("home"), in.From)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusCreated, map[string]string{"id": id})
	})
	admins("PUT /api/help/{home}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			Draft string `json:"draft"`
		}
		if err := web.Read(w, r, 1024, &in); err != nil {
			return err
		}
		if err := s.Rebuild(r.Context(), &me.Account, r.PathValue("home"), in.Draft); err != nil {
			return err
		}
		return web.Done(w)
	})
}
