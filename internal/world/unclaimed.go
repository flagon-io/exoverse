package world

import (
	"context"
	"encoding/json/v2"
	"math"
	"net/http"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// Homes that Exoverse puts on lots nobody has claimed. An admin takes one of their drafts and a lot, and a copy of it stands there: it
// belongs to nobody, says that Exoverse built it, and never which admin it was. That is in their log. The lot stays free, and whoever claims
// it finds it without the house. In the database it is a home that stands somewhere and has no account.

// Maker is who such a home says it is by.
const Maker = "Exoverse"

// byExoverse is the credit of one. The work of somebody else keeps theirs.
func byExoverse(c homes.Credit) homes.Credit {
	if c.What != "" {
		return c
	}
	return homes.Credit{By: Maker, License: "Not for others", With: c.With, Accuracy: c.Accuracy}
}

type unclaimed struct {
	ID         string
	Tile       string
	X, Z, Turn float64
	Bare       bool
}

// unclaimedOn is the home of ours on a lot, or nil. outline is on the plan of the tile, with north up.
func (s *Service) unclaimedOn(ctx context.Context, t Tile, outline []Point) (*unclaimed, error) {
	all, err := s.housesBy(ctx, t)
	if err != nil {
		return nil, err
	}
	for _, l := range all {
		if l.Who != nil || !geo.Inside(outline, geo.Middle(l.Outline)) {
			continue
		}
		u, ok, err := database.One[unclaimed](ctx, s.db.Q(ctx), "SELECT id, tile, x, z, turn, coalesce((spared->>'bare')::boolean, false) AS bare FROM world.blueprints WHERE id = $1 AND account IS NULL AND tile IS NOT NULL", l.ID)
		if ok || err != nil {
			return &u, err
		}
	}
	return nil, nil
}

// giveRoom takes the home of ours off a lot that somebody just got.
func (s *Service) giveRoom(ctx context.Context, t Tile, outline []Point) error {
	u, err := s.unclaimedOn(ctx, t, outline)
	if err != nil || u == nil {
		return err
	}
	return s.removeBlueprint(ctx, u.ID)
}

// trial is how a home stands on a lot, or would.
type trial struct {
	on     Tile
	lot    *land.Plot
	was    *unclaimed // the one of ours that is there
	from   string
	raw    []byte
	plan   *drawn
	placed *Placed
}

// trial works out how an admin's draft would stand on a lot. Without one it is about the home of ours that is there.
func (s *Service) trial(ctx context.Context, by, draft string, at LatLon, quarters int, bare bool) (*trial, error) {
	if err := s.mayLive(at); err != nil {
		return nil, err
	}
	out := &trial{from: draft}
	var err error
	if out.on, out.lot, err = s.plotAt(ctx, at); err != nil {
		return nil, err
	}
	if out.lot == nil {
		return nil, web.Refuse(http.StatusUnprocessableEntity, "There is no lot here")
	}
	if out.lot.Why != "" {
		return nil, web.Refuse(http.StatusUnprocessableEntity, "That ground is everybody’s")
	}
	if out.was, err = s.unclaimedOn(ctx, out.on, out.lot.Outline); err != nil {
		return nil, err
	}
	switch {
	case draft == "" && out.was == nil:
		return nil, web.Refuse(http.StatusUnprocessableEntity, "Which home?")
	case draft == "":
		out.from = out.was.ID
	case out.was != nil && draft == out.was.ID:
	default:
		if err := s.mustOwn(ctx, draft, by); err != nil {
			return nil, err
		}
	}
	if out.raw, err = s.Blueprint(ctx, out.from); err != nil {
		return nil, err
	}
	if out.plan, err = draw(out.raw); err != nil {
		return nil, err
	}
	g, err := s.groundAt(ctx, at)
	if err != nil {
		return nil, err
	}
	g.bare = bare || out.was != nil && out.from == out.was.ID && out.was.Bare // whoever only turns it wants no yard back
	// the next version of a house stands where the last one did, turned the way it was
	if out.was != nil {
		if t, ok := geo.ParseTile(out.was.Tile); ok {
			if spot := g.onto(place{tile: t, spot: Spot{X: out.was.X, Z: out.was.Z, Turn: out.was.Turn}}); g.same(out.plan, spot) {
				out.placed = g.beside(out.plan, spot, quarters)
			}
		}
	}
	if out.placed == nil || out.placed.Why != "" && quarters == 0 {
		out.placed = g.lay(out.plan, quarters)
	}
	return out, nil
}

// PutUnclaimed stands a copy of an admin's draft on a free lot, in the place of the one that is there. Without a draft that one is turned.
func (s *Service) PutUnclaimed(ctx context.Context, by, draft string, at LatLon, quarters int, bare bool) (*homes.Stood, error) {
	n, err := s.trial(ctx, by, draft, at, quarters, bare)
	if err != nil {
		return nil, err
	}
	on, lot, from, raw, plan, p := n.on, n.lot, n.from, n.raw, n.plan, n.placed
	if n.was != nil && from == n.was.ID {
		draft = ""
	}
	if p.Why != "" {
		return nil, web.Refuse(http.StatusConflict, "%s", p.Why)
	}
	if err := s.isFree(ctx, on, lot.Outline); err != nil {
		return nil, err
	}
	// the log is kept elsewhere, and rather has a line too many than one too few
	if draft != "" {
		named, err := read(raw)
		if err != nil {
			return nil, err
		}
		if err := s.who.Note(ctx, by, "place", nil, named.Name); err != nil {
			return nil, err
		}
	}
	outline := geo.Map(plan.Site.House, p.to.spot.Put)
	id := from
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.db.Turn(ctx, "claims on "+on.String()); err != nil {
			return err
		}
		if err := s.isFree(ctx, on, lot.Outline); err != nil {
			return err
		}
		now, err := s.unclaimedOn(ctx, on, lot.Outline)
		if err != nil {
			return err
		}
		if draft == "" && (now == nil || now.ID != from) {
			return web.Refuse(http.StatusConflict, "Another home stands there by now. Look again")
		}
		houses, err := s.housesBy(ctx, p.to.tile)
		if err != nil {
			return err
		}
		for _, l := range houses {
			if (now == nil || l.ID != now.ID) && geo.Close(l.Outline, outline, 1) {
				return web.Refuse(http.StatusConflict, "There is a house of somebody’s already")
			}
		}
		if draft == "" {
			return s.put(ctx, from, p.to)
		}
		r, ok, err := database.One[struct {
			Builder *string
			Credit  homes.Credit
		}](ctx, s.db.Q(ctx), "SELECT builder, credit FROM world.blueprints WHERE id = $1 AND account = $2", draft, by)
		if err != nil {
			return err
		}
		if !ok {
			return errNone
		}
		// a copy to help somebody with (help.go) is theirs, and not for everybody to see
		if r.Builder != nil && *r.Builder != by {
			return web.Refuse(http.StatusConflict, "Another player built this home. It can only go back to their land")
		}
		credit, err := json.Marshal(byExoverse(r.Credit))
		if err != nil {
			return err
		}
		if now != nil {
			if err := s.removeBlueprint(ctx, now.ID); err != nil {
				return err
			}
		}
		id = secret.ID()
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO world.blueprints (id, name, data, whole, off, credit, came) SELECT $2, name, data, whole, off, $3::text::jsonb, came FROM world.blueprints WHERE id = $1", draft, id, string(credit)); err != nil {
			return err
		}
		return s.put(ctx, id, p.to)
	})
	if err != nil {
		return nil, err
	}
	s.live.Changed(ctx, live.World)
	return &homes.Stood{ID: id, Turn: geo.Round(math.Mod(math.Mod(p.to.spot.Turn, 360)+360, 360)*10) / 10, Left: p.Left}, nil
}

// isFree refuses a lot that somebody claimed.
func (s *Service) isFree(ctx context.Context, t Tile, outline []Point) error {
	claims, err := s.claimsOn(ctx, t, 0)
	if err != nil {
		return err
	}
	for _, c := range claims {
		if same(c.Outline, outline) {
			return s.isOf(ctx, c.Account)
		}
	}
	return nil
}

// takeUnclaimed takes one away again, and the lot is as the map has it.
func (s *Service) takeUnclaimed(ctx context.Context, by, id string) error {
	r, ok, err := database.One[struct{ Name string }](ctx, s.db.Q(ctx), "SELECT name FROM world.blueprints WHERE id = $1 AND account IS NULL AND tile IS NOT NULL", id)
	if err != nil {
		return err
	}
	if !ok {
		return errNone
	}
	if err := s.who.Note(ctx, by, "clear", nil, r.Name); err != nil {
		return err
	}
	if err := s.removeBlueprint(ctx, id); err != nil {
		return err
	}
	s.live.Changed(ctx, live.World)
	return nil
}

// onlyAdmins is for the ways in that nobody else has.
func onlyAdmins(api func(string, accounts.Handler)) func(string, accounts.Handler) {
	return func(path string, do accounts.Handler) {
		api(path, func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
			if !me.Runs() {
				return errStaff
			}
			return do(w, r, me)
		})
	}
}

func (s *Service) unclaimedRoutes(api func(string, accounts.Handler)) {
	admins := onlyAdmins(api)
	admins("POST /api/unclaimed", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			At       LatLon `json:"at"`
			Draft    string `json:"draft"`
			Quarters int    `json:"quarters"`
			// House: without its yard.
			House bool `json:"house_only,omitzero"`
		}
		if err := web.Read(w, r, 1024, &in); err != nil {
			return err
		}
		if err := web.Within("quarters", float64(in.Quarters), 0, 3); err != nil {
			return err
		}
		if _, err := s.PutUnclaimed(r.Context(), me.ID, in.Draft, in.At, in.Quarters, in.House); err != nil {
			return err
		}
		return web.Done(w)
	})
	admins("DELETE /api/unclaimed/{id}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		if err := s.takeUnclaimed(r.Context(), me.ID, r.PathValue("id")); err != nil {
			return err
		}
		return web.Done(w)
	})
}
