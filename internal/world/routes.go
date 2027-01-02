package world

import (
	"cmp"
	"context"
	"encoding/binary"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"math"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"sync"

	share "github.com/flagon-io/exoverse/content"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/craft"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/maps"
	"github.com/flagon-io/exoverse/internal/owed"
	"github.com/flagon-io/exoverse/internal/web"
)

const (
	mb       = 1 << 20
	edge     = 70_000 // steps; further than around the earth
	mostFeet = 10_000
)

var (
	bureauID = regexp.MustCompile(`^[0-9a-f]{12}$`)
	many     = regexp.MustCompile(`^\d+-\d+-\d+(,\d+-\d+-\d+){0,15}$`)
	odd      = regexp.MustCompile(`[^\w-]`)
)

func bad(err error) error { return web.Refuse(http.StatusBadRequest, "%s", err) }

// gone is for what others didn't tell us now. A no stays the no that it is.
func gone(what string, err error) error {
	if err == nil || web.IsRefused(err) {
		return err
	}
	return web.Refuse(http.StatusServiceUnavailable, "%s can't be had now: %s", what, err)
}
func check(w Where, most float64) error {
	for name, v := range map[string]float64{"x": w.X, "z": w.Z} {
		if err := web.Within(name, v, -most, most); err != nil {
			return err
		}
	}
	for name, v := range map[string]int{"e": w.E, "s": w.S} {
		if err := web.Within(name, float64(v), -edge, edge); err != nil {
			return err
		}
	}
	return nil
}
func keep(w http.ResponseWriter, how string) { w.Header().Set("Cache-Control", how) }
func bytes(w http.ResponseWriter, raw []byte) error {
	w.Header().Set("Content-Type", "application/octet-stream")
	w.Header().Set("Content-Length", strconv.Itoa(len(raw)))
	_, _ = w.Write(raw)
	return nil
}

// Routes are the ways in for clients.
func (s *Service) Routes(mux *http.ServeMux) {
	api := func(path string, do accounts.Handler) { mux.Handle(path, s.who.API(do)) }
	// around: something about a tile, some steps east and south of the home's
	around := func(path string, do func(ctx context.Context, w http.ResponseWriter, a Anchor, t Tile, e, s int) error) {
		api("GET "+path, func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
			e, err := web.Whole(r, "e", -edge, edge)
			if err != nil {
				return err
			}
			so, err := web.Whole(r, "s", -edge, edge)
			if err != nil {
				return err
			}
			a, t, err := s.at(r.Context(), e, so)
			if err != nil {
				return err
			}
			return do(r.Context(), w, a, t, e, so)
		})
	}

	// ---------- the earth ----------
	api("GET /api/world", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		g, err := s.grid(r.Context())
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, map[string]any{"grid": g})
	})
	earth := func(w http.ResponseWriter, r *http.Request) (at LatLon, err error) {
		if err = web.Read(w, r, 1024, &at); err == nil {
			err = web.Within("lat", at.Lat, -85, 85)
		}
		if err == nil {
			err = web.Within("lon", at.Lon, -180, 180)
		}
		return
	}
	// where a place on earth is, in tiles and feet from the home
	api("POST /api/world", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		at, err := earth(w, r)
		if err != nil {
			return err
		}
		a, err := s.here(r.Context())
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, find(a, at))
	})
	api("GET /api/world/{east}/{south}", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		e, err := strconv.Atoi(r.PathValue("east"))
		if err != nil {
			return web.Refuse(http.StatusBadRequest, "Tiles have numbers")
		}
		so, err := strconv.Atoi(r.PathValue("south"))
		if err != nil {
			return web.Refuse(http.StatusBadRequest, "Tiles have numbers")
		}
		if far(e, so) > edge {
			return web.Refuse(http.StatusNotFound, "The map ends here")
		}
		v, err := s.tile(r.Context(), e, so)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, v)
	})
	// where the tour goes: every landmark, as public as it is, seen from the home
	api("GET /api/world/sights", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		a, err := s.here(r.Context())
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, s.sights(a))
	})
	// what makes room on the map from afar, where nobody asks tile by tile
	api("GET /api/world/works", func(w http.ResponseWriter, _ *http.Request, _ *accounts.Player) error {
		return web.Answer(w, http.StatusOK, s.standIn())
	})
	around("/api/world/landmarks", func(_ context.Context, w http.ResponseWriter, a Anchor, t Tile, _, _ int) error {
		// not for long: a new release may have drawn one of them anew
		keep(w, "private, max-age=60")
		return web.Answer(w, http.StatusOK, s.marks(a, t))
	})
	around("/api/world/shops", func(ctx context.Context, w http.ResponseWriter, a Anchor, t Tile, e, so int) error {
		all, err := s.shops(ctx, a, t, e, so)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	})
	around("/api/world/horizon", func(_ context.Context, w http.ResponseWriter, a Anchor, t Tile, _, _ int) error {
		all, err := s.mountains(a, t)
		if err != nil {
			return gone("The mountains", err)
		}
		return web.Answer(w, http.StatusOK, all)
	})
	around("/api/world/names", func(_ context.Context, w http.ResponseWriter, _ Anchor, t Tile, _, _ int) error {
		c := t.Corner()
		called, err := s.maps.NamesAt(c.Lat, c.Lon)
		if err != nil {
			return gone("The names", err)
		}
		return web.Answer(w, http.StatusOK, called)
	})
	around("/api/world/weather", func(_ context.Context, w http.ResponseWriter, _ Anchor, t Tile, _, _ int) error {
		c := t.Corner()
		out, err := s.maps.WeatherAt(c.Lat, c.Lon)
		if err != nil {
			return gone("The weather", err)
		}
		return web.Answer(w, http.StatusOK, out)
	})
	// which part of the globe a tile is on, to the nearest degree: enough to look down on it, and too little to find a house
	around("/api/world/under", func(_ context.Context, w http.ResponseWriter, _ Anchor, t Tile, _, _ int) error {
		c := t.Corner()
		return web.Answer(w, http.StatusOK, LatLon{Lat: geo.Round(c.Lat), Lon: geo.Round(c.Lon)})
	})
	around("/api/world/hills", func(_ context.Context, w http.ResponseWriter, a Anchor, t Tile, _, _ int) error {
		all, from, err := s.hills(a, t)
		if err != nil {
			return gone("The hills", err)
		}
		switch keep(w, "private, max-age=86400"); from {
		case Coming:
			keep(w, "no-store")
			w.Header().Set("X-Rough", "1")
		case FromSpace:
			w.Header().Set("X-From", "space")
		}
		w.Header().Set("Content-Type", "application/x-hills") // which the server presses smaller, see smaller in internal/server/client.go
		_, _ = w.Write(packed(all, int(math.Sqrt(float64(len(all))))))
		return nil
	})
	// The tile the home is on, how the plan is turned there, and how high the ground is in feet. Whoever flies up from the house sees
	// the real earth under it, so they could find it anyway; but the exact spot stays here.
	api("GET /api/world/spot", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		a, err := s.here(r.Context())
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, map[string]any{"tile": tileOf(a), "turn": a.Turn, "high": geo.Round(s.high(a.middle(), 0) * feet)})
	})
	// asked for in the body, so that nobody's whereabouts end up in a log
	api("POST /api/world/way", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		var in struct {
			From Where `json:"from"`
			To   Where `json:"to"`
		}
		if err := web.Read(w, r, 4096, &in); err != nil {
			return err
		}
		for _, p := range []Where{in.From, in.To} {
			if err := check(p, 9000); err != nil {
				return err
			}
		}
		way, err := s.drive(r.Context(), in.From, in.To)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, way)
	})
	// the Visitors' Bureaus around a tile; or, with of, those with these numbers
	api("GET /api/world/bureaus", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		var all []*Post
		var err error
		if q := r.URL.Query(); q.Has("of") {
			ids := strings.FieldsFunc(q.Get("of"), func(c rune) bool { return c == ',' })
			for _, id := range ids {
				if !bureauID.MatchString(id) || len(ids) > 200 {
					return web.Refuse(http.StatusBadRequest, "Those are not the numbers of Bureaus")
				}
			}
			all, err = s.postsBy(r.Context(), ids)
		} else {
			var e, so int
			if e, err = web.Whole(r, "e", -edge, edge); err != nil {
				return err
			}
			if so, err = web.Whole(r, "s", -edge, edge); err != nil {
				return err
			}
			all, err = s.posts(r.Context(), e, so)
		}
		if err != nil {
			return err
		}
		keep(w, "private, max-age=60")
		return web.Answer(w, http.StatusOK, all)
	})
	// the thin spots around a tile
	around("/api/world/thin", func(ctx context.Context, w http.ResponseWriter, _ Anchor, _ Tile, e, so int) error {
		all, err := s.thinAround(ctx, e, so)
		if err != nil {
			return err
		}
		keep(w, "private, max-age=60")
		return web.Answer(w, http.StatusOK, all)
	})
	// where the door of one leads, or the counter of a region
	api("GET /api/world/bureaus/capital", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		of, region := r.URL.Query().Get("of"), r.URL.Query().Get("region")
		if region == "" && !bureauID.MatchString(of) {
			return web.Refuse(http.StatusBadRequest, "That is not the number of a Bureau")
		}
		var p *Post
		var err error
		if region != "" {
			p, err = s.capitolOf(r.Context(), region)
		} else {
			p, err = s.capitalPost(r.Context(), of)
		}
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, p)
	})
	// where every state and country is run from
	api("GET /api/world/capitals", func(w http.ResponseWriter, _ *http.Request, _ *accounts.Player) error {
		keep(w, "private, max-age=60")
		return web.Answer(w, http.StatusOK, s.seats())
	})
	api("GET /api/world/globe", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		all, err := s.maps.Globe()
		if err != nil {
			return gone("The globe", err)
		}
		raw, err := binary.Append(nil, binary.LittleEndian, all)
		if err != nil {
			return err
		}
		keep(w, "private, max-age=604800")
		return bytes(w, raw)
	})
	api("GET /api/world/orbits", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		keep(w, "private, max-age=3600")
		return web.Answer(w, http.StatusOK, s.maps.OrbitsNow())
	})
	api("GET /api/world/quilt", s.quilt)
	// the photograph of one of the places that Webb made famous
	api("GET /api/sights/{id}", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		id := r.PathValue("id")
		if content.Earth().Sights[id] == "" {
			return web.Refuse(http.StatusNotFound, "There is no picture of that")
		}
		got, err := s.maps.Picture(id)
		if err != nil {
			return gone("The picture", err)
		}
		keep(w, "private, max-age=604800")
		w.Header().Set("Content-Type", "image/jpeg")
		_, _ = w.Write(got)
		return nil
	})

	s.settling(mux)
	s.drafts(mux)
	s.households(mux)
	s.keyring(mux)

	// ---------- land ----------
	picked := func(w http.ResponseWriter, r *http.Request) (*lot, error) {
		var at Where
		if err := web.Read(w, r, 1024, &at); err != nil {
			return nil, err
		}
		if err := check(at, mostFeet); err != nil {
			return nil, err
		}
		l, err := s.lotOf(r.Context(), at)
		if err == nil && l == nil {
			err = web.Refuse(http.StatusUnprocessableEntity, "There is no lot here")
		}
		return l, err
	}
	api("POST /api/claims/about", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		l, err := picked(w, r)
		if err != nil {
			return err
		}
		out, err := s.about(r.Context(), &me.Account, l)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, out)
	})
	// only for whoever has no house of their own yet. Everybody else moves, with a house to put there
	api("POST /api/claims", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		l, err := picked(w, r)
		if err != nil {
			return err
		}
		if l.held != nil && l.held.Who != me.ID {
			return web.Refuse(http.StatusConflict, "This is %s’s lot", cmp.Or(l.held.Name, "somebody"))
		}
		if err := s.mayLive(l.tile.Frame(l.turn).ToEarth(geo.Middle(l.plot.Outline))); err != nil {
			return err
		}
		var price int
		err = s.buys(r.Context(), &me.Account, func(ctx context.Context, till *owed.Till) error {
			return s.db.Do(ctx, func(ctx context.Context) error {
				if err := s.hold(ctx, me.ID); err != nil {
					return err
				}
				if has, err := s.hasOwn(ctx, me.ID); err != nil {
					return err
				} else if has {
					return web.Refuse(http.StatusConflict, "You can only have one lot, and your house stands on yours. To live here, move")
				}
				price, err = s.claim(ctx, till, &me.Account, l.tile, l.turn, l.plot, anyPrice)
				return err
			})
		})
		if err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.World, live.People)
		return web.Answer(w, http.StatusCreated, map[string]any{"plot": l.plot.ID, "price": price})
	})
	api("DELETE /api/claims/{plot}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		if err := s.giveUp(r.Context(), &me.Account, r.PathValue("plot")); err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.World, live.People)
		return web.Done(w)
	})

	s.goodsRoutes(api)
	s.appRoutes(api)
	s.modelRoutes(api)
	s.broughtRoutes(api)
	s.unclaimedRoutes(api)
	s.helpRoutes(api)

	// ---------- houses ----------
	api("GET /api/blueprints", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		all, err := s.Blueprints(r.Context())
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	})
	// the whole blueprint, as the game draws it; one's own home is called home
	api("GET /api/blueprints/{id}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx, id := r.Context(), r.PathValue("id")
		raw, err := jsontext.Value(nil), error(nil)
		if id == "home" {
			// the browser lays its whole world out from this one, so it has to know a house that isn't there from one that didn't arrive
			var owner string
			if owner, err = s.LivesWith(ctx, me.ID); err == nil {
				raw, err = s.ownPlan(ctx, owner)
			}
			if err == nil && raw == nil {
				w.WriteHeader(http.StatusNoContent)
				return nil
			}
		} else if err = s.maySee(ctx, id, me.ID); err == nil {
			raw, err = s.standing(ctx, id)
		} else if errors.Is(err, errNone) {
			raw, err = s.fromOutside(ctx, id)
		}
		if err != nil {
			return err
		}
		var all map[string]jsontext.Value
		var name string
		if err := json.Unmarshal(raw, &all); err != nil {
			return err
		}
		if err := json.Unmarshal(all["id"], &name); err != nil {
			return err
		}
		delete(all, "drawn")
		w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="%s.json"`, odd.ReplaceAllString(name, "-")))
		return web.Answer(w, http.StatusOK, all)
	})
	api("DELETE /api/blueprints/{id}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		if !me.Host {
			if err := s.mustOwn(r.Context(), r.PathValue("id"), me.ID); err != nil {
				return err
			}
		}
		if err := s.empty(r.Context(), r.PathValue("id")); err != nil {
			return err
		}
		if err := s.removeBlueprint(r.Context(), r.PathValue("id")); err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.World)
		return web.Done(w)
	})
}

// empty refuses to move or tear down a house that somebody lives in.
func (s *Service) empty(ctx context.Context, id string) error {
	is, err := s.livesIn(ctx, id)
	if err == nil && is {
		err = web.Refuse(http.StatusUnprocessableEntity, "Somebody lives in that house. Move somewhere else first")
	}
	return err
}

// compile makes the blueprint of a craft, or says what is wrong with it. based is the home that it is a copy of, if it is one: when it
// begins that is the one they live in, and it stays that one wherever they live later.
func (s *Service) compile(ctx context.Context, raw []byte, based *string) (made jsontext.Value, on *string, err error) {
	c, err := craft.Read(raw)
	if err != nil {
		return nil, nil, bad(err)
	}
	if c.Base != "" {
		if based == nil {
			// on their own: nobody opens up the home of somebody else by building on a copy of it
			id, err := s.LivesIn(ctx, accounts.Asking(ctx))
			if err != nil {
				return nil, nil, err
			}
			if id != "" {
				based = &id
			}
		}
		home := jsontext.Value(share.Starter)
		if based != nil {
			if home, err = s.Blueprint(ctx, *based); web.IsRefused(err) {
				return nil, nil, web.Refuse(http.StatusConflict, "The home this was copied from is gone, so it can’t be built on any more")
			} else if err != nil {
				return nil, nil, err
			}
		}
		c.On(home)
	} else {
		based = nil
	}
	if made, err = c.Compile(); err != nil {
		return nil, nil, bad(err)
	}
	return made, based, nil
}

// quilt sends a square of the earth from above: its map as a vector tile, and its heights. With many it is up to sixteen of them in one
// answer, each as soon as it is there: which one it is, how long it is (nothing if it can't be had), and then the square itself. With again it
// is for somebody who has them without the colors of their roofs, and those that still have none are as good as not to be had.
func (s *Service) quilt(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
	last := 1<<maps.Deepest - 1
	q := r.URL.Query()
	if !q.Has("many") {
		var at [3]int
		for i, name := range []string{"z", "x", "y"} {
			most := last
			if i == 0 {
				most = maps.Deepest
			}
			n, err := web.Whole(r, name, 0, most)
			if err != nil {
				return err
			}
			at[i] = n
		}
		all, whole, err := s.maps.Square(at[0], at[1], at[2])
		if err != nil {
			return err
		}
		if whole {
			keep(w, "private, max-age=604800")
		}
		return bytes(w, all)
	}
	if !many.MatchString(q.Get("many")) {
		return web.Refuse(http.StatusBadRequest, "Those are no squares")
	}
	again := q.Has("again")
	var each [][3]int
	for one := range strings.SplitSeq(q.Get("many"), ",") {
		var at [3]int
		for i, n := range strings.Split(one, "-") {
			v, err := strconv.Atoi(n)
			if err != nil || v > last || (i == 0 && v > maps.Deepest) {
				return web.Refuse(http.StatusBadRequest, "Those are no squares")
			}
			at[i] = v
		}
		each = append(each, at)
	}
	h := w.Header()
	h.Set("Content-Type", "application/octet-stream")
	h.Set("Cache-Control", "no-store")
	h.Set("X-Accel-Buffering", "no")
	line := http.NewResponseController(w)
	var turn sync.Mutex
	var wait sync.WaitGroup
	for i, at := range each {
		wait.Go(func() {
			var got []byte
			if !again || s.maps.Roofed(at[0], at[1], at[2]) {
				got, _, _ = s.maps.Square(at[0], at[1], at[2])
			}
			turn.Lock()
			defer turn.Unlock()
			if r.Context().Err() != nil {
				return
			}
			head := binary.LittleEndian.AppendUint32(binary.LittleEndian.AppendUint32(nil, uint32(i)), uint32(len(got)))
			if _, err := w.Write(append(head, got...)); err == nil {
				_ = line.Flush()
			}
		})
	}
	wait.Wait()
	return nil
}
