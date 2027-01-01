package world

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"slices"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// The thin spots of each square of the map, chosen once and kept like the Bureaus, so that neighbors go to the same ones. They belong
// to the square and not to a house. The third kind is at everybody's own sidewalk, and a client finds it by itself.

var thinKinds = []string{"wet", "hot"}

type thin struct {
	ID   string  `json:"id"`
	Kind string  `json:"kind"`
	Tile string  `json:"tile"`
	At   LatLon  `json:"at"`
	Turn float64 `json:"turn"`
	Next string  `json:"next"` // what is there, or nothing where it stands by itself
}

// thinSpot is one for whoever looks for it. Turn: on the plan. Far: feet from where one asked, as the crow flies.
type thinSpot struct {
	ID   string  `json:"id"`
	Kind string  `json:"kind"`
	At   Where   `json:"at"`
	Turn float64 `json:"turn"`
	Next string  `json:"next"`
	Far  float64 `json:"far"`
}

func thinSquare(t Tile) Tile {
	return Tile{t[0] / land.ThinSquare * land.ThinSquare, t[1] / land.ThinSquare * land.ThinSquare}
}
func thinMiddle(q Tile) Tile { return Tile{q[0] + land.ThinSquare/2, q[1] + land.ThinSquare/2} }

func (s *Service) thinOn(ctx context.Context, q Tile) ([]thin, error) {
	all, err := database.All[struct{ Body thin }](ctx, s.db.Q(ctx), "SELECT body FROM world.thin WHERE square = $1 ORDER BY kind", q.String())
	out := make([]thin, len(all))
	for i, r := range all {
		out[i] = r.Body
	}
	return out, err
}

// worn is what the map knows in a square that would do.
func (s *Service) worn(q Tile) ([]land.Element, error) {
	a, b := Tile{q[0], q[1] + land.ThinSquare}.Corner(), Tile{q[0] + land.ThinSquare, q[1]}.Corner()
	return s.maps.Overpass(fmt.Sprintf("[bbox:%.6f,%.6f,%.6f,%.6f];(%s);out center tags 3000;", a.Lat, a.Lon, b.Lat, b.Lon, land.Thin), 20*time.Second)
}

func (s *Service) chooseThin(ctx context.Context, q Tile) error {
	all, err := s.worn(q)
	if err != nil {
		// the spare map knows no power lines. Better to stand by themselves than not at all, but not because of one bad minute
		if n := s.thinTries.add(q.String()); n < 3 {
			return err
		}
		s.log.Warn("choosing thin spots without a map of them", "error", web.Kind(err))
	}
	have, err := s.thinOn(ctx, q)
	if err != nil {
		return err
	}
	how := func(m land.Tile, near Point, taken [][]Point, here func(Point) bool) (land.Spot, bool) {
		return land.SiteOf(land.ThinSize, m, near, taken, here)
	}
	var missing error
	for _, kind := range thinKinds {
		if slices.ContainsFunc(have, func(t thin) bool { return t.Kind == kind }) {
			continue
		}
		f, next, err := s.thinSite(ctx, q, kind, land.WornPlaces(all, kind, thinMiddle(q).Corner()), have, how)
		if err != nil {
			return err
		}
		if f == nil {
			missing = errors.New("no street in this square")
			continue
		}
		t := thin{secret.Hash("thin " + kind + " " + q.String())[:12], kind, f.tile.String(), f.at, f.turn, next}
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO world.thin (square, kind, id, body) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING", q.String(), kind, t.ID, t); err != nil {
			return err
		}
		have = append(have, t)
	}
	return missing
}

// thinSite is where one of a kind goes: next to one of the best places for it, or by itself, not far from the middle of the square.
func (s *Service) thinSite(ctx context.Context, q Tile, kind string, all []land.Worn, have []thin, how func(land.Tile, Point, [][]Point, func(Point) bool) (land.Spot, bool)) (*site, string, error) {
	free := func(f *site) bool {
		return f != nil && !slices.ContainsFunc(have, func(o thin) bool { return hypot(Anchor{Lat: o.At.Lat, Lon: o.At.Lon}.ToPlan(f.at)) < 150 })
	}
	tried := map[Tile]bool{}
	for _, w := range all {
		t := geo.TileOf(w.LatLon)
		// where one pond had no street next to it, the one beside it has none either
		if thinSquare(t) != q || tried[t] {
			continue
		}
		if tried[t] = true; len(tried) > 9 {
			break
		}
		if f, err := s.room(ctx, t, w.LatLon, how); err != nil {
			return nil, "", err
		} else if free(f) {
			return f, w.What, nil
		}
	}
	// each kind begins to look somewhere else
	from := thinMiddle(q)
	off := 1 - 2*slices.Index(thinKinds, kind)
	for _, by := range [][2]int{{off, 0}, {0, off}, {off, off}, {2 * off, 0}, {0, 2 * off}, {-off, off}, {2 * off, 2 * off}, {3 * off, off}} {
		t, ok := from.Step(by[0], by[1])
		if !ok {
			continue
		}
		if f, err := s.room(ctx, t, t.Corner(), how); err != nil {
			return nil, "", err
		} else if free(f) {
			return f, "", nil
		}
	}
	return nil, "", nil
}

// thinAround are the spots around a tile, the closest first: those of the four squares that meet next to it.
func (s *Service) thinAround(ctx context.Context, e, so int) ([]thinSpot, error) {
	a, t, err := s.at(ctx, e, so)
	if err != nil {
		return nil, err
	}
	const half = land.ThinSquare / 2
	first := thinSquare(Tile{(t[0] - half + geo.N) % geo.N, max(0, t[1]-half)})
	var squares []Tile
	for _, d := range [][2]int{{0, 0}, {1, 0}, {0, 1}, {1, 1}} {
		if q, ok := first.Step(d[0]*land.ThinSquare, d[1]*land.ThinSquare); ok {
			squares = append(squares, q)
		}
	}
	found, errs := make([][]thin, len(squares)), make([]error, len(squares))
	var wait sync.WaitGroup
	for i, q := range squares {
		wait.Go(func() {
			if found[i], errs[i] = s.thinOn(ctx, q); errs[i] != nil || len(found[i]) == len(thinKinds) {
				return
			}
			// what goes wrong is in the log already, and whoever asks next has better luck
			_ = s.maps.Queue(ctx, "thin", q.String(), func() error { return s.chooseThin(context.WithoutCancel(ctx), q) })
			found[i], errs[i] = s.thinOn(ctx, q)
		})
	}
	wait.Wait()
	out, from := []thinSpot{}, t.Corner()
	for _, o := range slices.Concat(found...) {
		out = append(out, thinSpot{o.ID, o.Kind, find(a, o.At), o.Turn + a.Turn, o.Next, geo.Round(hypot(Anchor{Lat: from.Lat, Lon: from.Lon}.ToPlan(o.At)))})
	}
	slices.SortStableFunc(out, func(p, q thinSpot) int { return cmp.Compare(p.Far, q.Far) })
	return out, errors.Join(errs...)
}

// tries counts how often something went wrong.
type tries struct {
	sync.Mutex
	of map[string]int
}

func (t *tries) add(name string) int {
	t.Lock()
	defer t.Unlock()
	if t.of == nil {
		t.of = map[string]int{}
	}
	t.of[name]++
	return t.of[name]
}
