package world

import (
	"context"
	"net/http"

	share "github.com/flagon-io/exoverse/content"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/web"
)

// Nobody has to let a home in, but everybody can report one, and then an admin can take it off the street. One of the starter homes stands
// there from then on. The other one goes into the Editor of whoever it belongs to and says why, and nobody can live in it or in a copy of
// it until an admin lets them.

// LivedOn is the home that somebody lives in on the lot at a spot.
func (s *Service) LivedOn(ctx context.Context, at LatLon) (homes.Lived, error) {
	home, who, err := s.homeOn(ctx, at)
	return homes.Lived{Home: home, Who: who}, err
}

// Bar takes a home off the street.
func (s *Service) Bar(ctx context.Context, by, home, why string) error {
	who, err := s.livedInBy(ctx, home)
	if err != nil {
		return err
	}
	if who == by {
		return web.Refuse(http.StatusConflict, "That is your own home. Change it in the Editor")
	}
	// what has to be asked of the map comes before anything is locked
	g, err := s.siteOf(ctx, who)
	if err != nil {
		return err
	}
	if g.old.id != home {
		return errBusy
	}
	var raw []byte
	for _, h := range share.Starters {
		for _, one := range [][]byte{h.Plan, h.Shedless} {
			if raw != nil || len(one) == 0 {
				continue
			}
			plan, err := draw(one)
			if err != nil {
				return err
			}
			if g.fit("", plan, nil).Why == "" {
				raw = one
			}
		}
	}
	if raw == nil {
		return web.Refuse(http.StatusConflict, "None of the starter homes fits on this lot. Put another house there in Explore")
	}
	if err := s.who.Note(ctx, by, "bar", &who, why); err != nil {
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
		b, err := s.AddBlueprint(ctx, raw, &who)
		if err != nil {
			return err
		}
		q := s.db.Q(ctx)
		if _, err := q.Exec(ctx, "UPDATE world.blueprints SET open = true, builder = NULL WHERE id = $1", b.ID); err != nil {
			return err
		}
		if err := s.MakeHome(ctx, who, b.ID, 1); err != nil {
			return err
		}
		_, err = q.Exec(ctx, "UPDATE world.blueprints SET barred = $2 WHERE id = $1", home, why)
		return err
	})
	if err != nil {
		return err
	}
	s.live.Changed(ctx, live.World, live.People, live.Layouts)
	return nil
}

// Unbar lets its owner live in a home again. It stays where it is, in their Editor.
func (s *Service) Unbar(ctx context.Context, by, home string) error {
	var who *string
	if err := s.db.Q(ctx).QueryRow(ctx, "SELECT (SELECT account FROM world.blueprints WHERE id = $1 AND barred IS NOT NULL)", home).Scan(&who); err != nil {
		return err
	}
	if who == nil {
		return errNone
	}
	if err := s.who.Note(ctx, by, "unbar", who, ""); err != nil {
		return err
	}
	if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET barred = NULL WHERE id = $1", home); err != nil {
		return err
	}
	s.live.ChangedFor(ctx, []string{*who}, live.World)
	return nil
}
