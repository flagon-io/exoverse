package world

import (
	"cmp"
	"context"
	"encoding/json/jsontext"
	"iter"
	"maps"
	"net/http"
	"strings"
	"sync"
	"time"

	share "github.com/flagon-io/exoverse/content"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/owed"
	"github.com/flagon-io/exoverse/internal/web"
)

// How somebody gets a home: an address, a look at the map, and a house to put there. All of it is asked for in the body, so that
// nobody's address ends up in a log.

// starterOf is the starter home that a wish names: "starter" is the first of them, "starter:town" another.
func starterOf(plan string) (share.Home, bool) {
	id, is := strings.CutPrefix(plan, "starter")
	if !is || id != "" && id[0] != ':' {
		return share.Home{}, false
	}
	for _, h := range share.Starters {
		if id == "" || id[1:] == h.ID {
			return h, true
		}
	}
	return share.Home{}, false
}

// Street is a piece of map to find one's house on, in feet with north up from the spot that was asked about.
type Street struct {
	Houses []footprint `json:"houses"`
	Roads  []strip     `json:"roads"`
	Lots   []parcel    `json:"lots"`
	Water  [][]Point   `json:"water"`
}
type footprint struct {
	Outline []Point `json:"outline"`
	Home    bool    `json:"home,omitzero"` // somebody could live there
}
type strip struct {
	Line  []Point `json:"line"`
	Width float64 `json:"width"`
	Kind  string  `json:"kind"`
	Name  string  `json:"name,omitzero"`
}
type parcel struct {
	Outline []Point `json:"outline"`
	// Who has it already, or why nobody can.
	Who string `json:"who,omitzero"`
	Why string `json:"why,omitzero"`
}

const sight = 500 // feet around a spot that are shown at least

func (s *Service) street(ctx context.Context, at LatLon) (*Street, error) {
	from := geo.Anchor{Lat: at.Lat, Lon: at.Lon}
	seen := map[Tile]bool{}
	for _, p := range []Point{{0, 0}, {-sight, -sight}, {0, -sight}, {sight, -sight}, {-sight, 0}, {sight, 0}, {-sight, sight}, {0, sight}, {sight, sight}} {
		seen[geo.TileOf(from.ToEarth(p))] = true
	}
	s.measured(ctx, at, maps.Keys(seen))
	out := &Street{Houses: []footprint{}, Roads: []strip{}, Lots: []parcel{}, Water: [][]Point{}}
	var turn sync.Mutex
	var wait sync.WaitGroup
	var wrong error
	for t := range seen {
		wait.Go(func() {
			v, err := s.view(ctx, nil, t)
			turn.Lock()
			defer turn.Unlock()
			if err != nil {
				wrong = err
				return
			}
			onto := func(q []Point) []Point {
				return geo.Map(q, func(p Point) Point { return geo.Tenths(from.ToPlan(t.Frame(0).ToEarth(p))) })
			}
			for _, b := range v.Buildings {
				out.Houses = append(out.Houses, footprint{onto(b.Outline), b.Kind == "house"})
			}
			for _, r := range v.Roads {
				out.Roads = append(out.Roads, strip{onto(r.Line), r.Width, r.Kind, r.Name})
			}
			for _, a := range v.Areas {
				if a.Kind == "water" {
					out.Water = append(out.Water, onto(a.Outline))
				}
			}
			for _, p := range v.Plots {
				l := parcel{Outline: onto(p.Outline), Why: string(p.Why)}
				for _, h := range v.Held {
					if h.Plot == p.ID {
						l.Who = cmp.Or(h.Name, "somebody")
					}
				}
				out.Lots = append(out.Lots, l)
			}
		})
	}
	wait.Wait()
	// what is around the edge can be missing, but not all of it
	if len(out.Houses)+len(out.Roads) == 0 && wrong != nil {
		return nil, gone("The map", wrong)
	}
	return out, nil
}

// measured waits for the map of the lots, the one around the spot first. While somebody walks around lots may turn up late, but whoever
// looks for theirs only asks once, and would find a street without it.
func (s *Service) measured(ctx context.Context, at LatLon, around iter.Seq[Tile]) {
	ctx, stop := context.WithTimeout(ctx, 15*time.Second)
	defer stop()
	own := geo.TileOf(at)
	s.maps.Lots(ctx, own)
	var wait sync.WaitGroup
	for t := range around {
		if t != own {
			wait.Go(func() { s.maps.Lots(ctx, t) })
		}
	}
	wait.Wait()
}

func onEarth(at LatLon) error {
	if err := web.Within("lat", at.Lat, -85, 85); err != nil {
		return err
	}
	return web.Within("lon", at.Lon, -180, 180)
}

func (s *Service) settling(mux *http.ServeMux) {
	api := func(path string, do accounts.Handler) { mux.Handle(path, s.who.API(do)) }
	// for whoever is under 18, in the place of the search
	api("POST /api/settle/offer", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			Another bool `json:"another,omitzero"`
		}
		if err := web.Read(w, r, 256, &in); err != nil {
			return err
		}
		if !me.Minor() {
			return web.Refuse(http.StatusConflict, "Pick the street yourself")
		}
		if err := s.who.Slowly(r.Context(), "offer", me.ID, 40, time.Hour); err != nil {
			return err
		}
		out, err := s.offer(r.Context(), me.ID, in.Another)
		if err != nil {
			return err
		}
		w.Header().Set("Cache-Control", "private, no-store")
		return web.Answer(w, http.StatusOK, out)
	})
	api("POST /api/settle/search", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		if err := byAddress(&me.Account); err != nil {
			return err
		}
		var in struct {
			Text string `json:"text"`
		}
		if err := web.Read(w, r, 2048, &in); err != nil {
			return err
		}
		text, err := web.Text("text", in.Text, 2, 200)
		if err != nil {
			return err
		}
		all, err := s.maps.Find(text)
		if err != nil {
			return gone("The search", err)
		}
		// a spot by itself doesn't come from the search, which looks in the right country only
		if len(all) == 1 && all[0].Exact {
			if err := s.mayLive(all[0].At); err != nil {
				return err
			}
		}
		return web.Answer(w, http.StatusOK, all)
	})
	api("POST /api/settle/street", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		if err := byAddress(&me.Account); err != nil {
			return err
		}
		var at LatLon
		if err := web.Read(w, r, 1024, &at); err != nil {
			return err
		}
		if err := s.mayLive(at); err != nil {
			return err
		}
		out, err := s.street(r.Context(), at)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, out)
	})
	// the homes there are to choose from, whole, so that they can be looked at before one moves in
	api("GET /api/starters", func(w http.ResponseWriter, _ *http.Request, _ *accounts.Player) error {
		type home struct {
			ID   string         `json:"id"`
			Name string         `json:"name"`
			Say  string         `json:"say"`
			Plan jsontext.Value `json:"plan"`
		}
		out := make([]home, 0, len(share.Starters))
		for _, h := range share.Starters {
			out = append(out, home{"starter:" + h.ID, h.Name, h.Say, h.Plan})
		}
		return web.Answer(w, http.StatusOK, out)
	})
	type wish struct {
		At LatLon `json:"at"`
		// Plan is the id of a blueprint of one's own, or starter: with the name of one behind it.
		Plan     string `json:"plan"`
		Quarters int    `json:"quarters"`
		// Price is what they were told that the lot costs, for when they do move in.
		Price int `json:"price,omitzero"`
	}
	read := func(w http.ResponseWriter, r *http.Request, me *accounts.Player) (in wish, raw []byte, err error) {
		if err = web.Read(w, r, 1024, &in); err != nil {
			return
		}
		if err = s.mayLive(in.At); err != nil {
			return
		}
		if err = s.mayTry(r.Context(), &me.Account, in.At); err != nil {
			return
		}
		if err = web.Within("quarters", float64(in.Quarters), 0, 3); err != nil {
			return
		}
		if h, ok := starterOf(in.Plan); ok {
			raw = h.Plan
		} else {
			if err = s.mustOwn(r.Context(), in.Plan, me.ID); err == nil {
				raw, err = s.Blueprint(r.Context(), in.Plan)
			}
		}
		return
	}
	// how a house would stand there
	api("POST /api/settle/try", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		in, raw, err := read(w, r, me)
		if err != nil {
			return err
		}
		if h, ok := starterOf(in.Plan); ok {
			g, err := s.groundAt(r.Context(), in.At)
			if err != nil {
				return err
			}
			out, raw, err := g.layStarter(h, in.Quarters)
			if err != nil {
				return err
			}
			if !out.to.left.none() {
				if out.Plan, err = out.to.left.off(raw); err != nil {
					return err
				}
			}
			plan, err := draw(raw)
			if err != nil {
				return err
			}
			if err := s.asks(r.Context(), &me.Account, plan, out); err != nil {
				return err
			}
			return web.Answer(w, http.StatusOK, out)
		}
		plan, err := draw(raw)
		if err != nil {
			return err
		}
		out, err := s.tryHome(r.Context(), me.ID, in.Plan, plan, in.At, in.Quarters)
		if err != nil {
			return err
		}
		// what the browser has of the home that stands is without what is left out there, which may well fit here
		if out.Plan, err = out.to.left.off(raw); err != nil {
			return err
		}
		if err := s.asks(r.Context(), &me.Account, plan, out); err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, out)
	})
	// which of the houses that somebody can choose from fit on a lot
	api("POST /api/settle/fits", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var at LatLon
		if err := web.Read(w, r, 1024, &at); err != nil {
			return err
		}
		if err := s.mayLive(at); err != nil {
			return err
		}
		if err := s.mayTry(r.Context(), &me.Account, at); err != nil {
			return err
		}
		g, err := s.groundAt(r.Context(), at)
		if err != nil {
			return err
		}
		out := map[string]*Placed{}
		for _, h := range share.Starters {
			if out["starter:"+h.ID], _, err = g.layStarter(h, 0); err != nil {
				return err
			}
		}
		old, err := s.StandsAt(r.Context(), me.ID)
		if err != nil {
			return err
		}
		own, err := database.All[struct {
			ID, Version string
			Stood       *stood
		}](r.Context(), s.db.Q(r.Context()), "SELECT id, xmin::text AS version, stood FROM world.blueprints WHERE account = $1 AND (tile IS NULL OR id = (SELECT blueprint FROM world.homes WHERE account = $1)) ORDER BY created_at DESC LIMIT 40", me.ID)
		if err != nil {
			return err
		}
		for _, b := range own {
			d, err := s.drawn(r.Context(), b.ID, b.Version)
			if err != nil {
				return err
			}
			out[b.ID] = g.back(b.ID, d, old, b.Stood.place(), 0)
		}
		return web.Answer(w, http.StatusOK, out)
	})
	api("POST /api/settle", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		in, raw, err := read(w, r, me)
		if err != nil {
			return err
		}
		var out *Placed
		err = s.buys(r.Context(), &me.Account, func(ctx context.Context, till *owed.Till) error {
			in := in // it can come to this twice
			if h, ok := starterOf(in.Plan); ok {
				g, err := s.groundAt(ctx, in.At)
				if err != nil {
					return err
				}
				if _, raw, err = g.layStarter(h, in.Quarters); err != nil {
					return err
				}
				b, err := s.AddBlueprint(ctx, raw, &me.ID)
				if err != nil {
					return err
				}
				if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET open = true, builder = NULL WHERE id = $1", b.ID); err != nil {
					return err
				}
				in.Plan = b.ID
			}
			out, err = s.MoveIn(ctx, till, &me.Account, in.Plan, in.At, in.Quarters, in.Price)
			return err
		})
		if err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.World, live.People)
		return web.Answer(w, http.StatusOK, out)
	})
}
