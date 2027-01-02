package world

import (
	"cmp"
	"context"
	"math"
	"net/http"
	"slices"
	"strconv"
	"sync"
	"sync/atomic"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/maps"
	"github.com/flagon-io/exoverse/internal/web"
)

const (
	reach       = 7 // tiles, some two miles
	furthest    = 16
	mostErrands = 1200 // tiles that are kept in mind
	mostSold    = 400  // blocks whose shops are
)

// errand is what somebody who is on one has to know of a tile.
type errand struct {
	shops []land.Shop
	roads []land.Road
}
type errands struct {
	sync.Mutex
	all   map[string]*errand
	order []string
}

// dot is a shop that is only known by where it is.
type dot struct {
	land.Shop
	at LatLon
}

// sold remembers the shops of a block. To tell what a shop is takes a look at its name with every pattern there is, and a city has
// tens of thousands of them, so that is done once.
type sold struct {
	sync.Mutex
	all map[Tile]*dots
}
type dots struct {
	sync.Once
	from int // how many things of the map it was made of
	all  []dot
}

func (s *Service) dotsOn(b maps.Sold) []dot {
	k := &s.sold
	k.Lock()
	d := k.all[b.Block]
	if d == nil || d.from != len(b.All) {
		if k.all == nil || len(k.all) >= mostSold {
			k.all = map[Tile]*dots{}
		}
		d = &dots{from: len(b.All)}
		k.all[b.Block] = d
	}
	k.Unlock()
	d.Do(func() {
		frame := b.Block.Frame(0)
		for _, p := range land.ShopsOn(b.All, frame.ToPlan, func(Point) bool { return true }) {
			d.all = append(d.all, dot{p, frame.ToEarth(p.At)})
		}
	})
	return d.all
}

// together does so many things, a few of them at a time.
func together(many int, do func(i int)) {
	const hands = 8
	var next atomic.Int64
	var wait sync.WaitGroup
	for range min(hands, many) {
		wait.Go(func() {
			for i := int(next.Add(1)) - 1; i < many; i = int(next.Add(1)) - 1 {
				do(i)
			}
		})
	}
	wait.Wait()
}

// errandsOn goes by the map that is here already. Nil: there is none yet.
func (s *Service) errandsOn(a Anchor, t Tile, ask bool) *errand {
	name := t.String() + " " + strconv.FormatFloat(a.Turn, 'g', -1, 64)
	k := &s.errands
	k.Lock()
	known := k.all[name]
	k.Unlock()
	if known != nil {
		return known
	}
	all, whole, ok := s.maps.Kept(t, ask)
	if !ok {
		return nil
	}
	frame := t.Frame(a.Turn)
	here := on(t, frame)
	now := &errand{shops: land.ShopsOn(all, frame.ToPlan, here), roads: land.ReadTile(highways(all), frame.ToPlan, here, nil).Roads}
	now.roads = slices.DeleteFunc(now.roads, func(r land.Road) bool { return r.Kind == "walk" })
	if !whole {
		return now
	}
	k.Lock()
	defer k.Unlock()
	if k.all[name] == nil {
		k.order = append(k.order, name)
	}
	k.all[name] = now
	if len(k.order) > mostErrands {
		delete(k.all, k.order[0])
		k.order = k.order[1:]
	}
	return now
}

// Place is a shop around here, under the name that is ours. Far: feet from where one asked, as the crow flies.
type Place struct {
	ID    int64      `json:"id"`
	Name  string     `json:"name"`
	Trade land.Trade `json:"trade"`
	Half  float64    `json:"half"`
	At    Where      `json:"at"`
	Far   float64    `json:"far"`
}

// shops are those around a tile, the closest first: only a few of each trade, since nobody drives past six of them.
func (s *Service) shops(ctx context.Context, a Anchor, t Tile, e, so int) ([]Place, error) {
	east, _ := t.Sides(a.Turn)
	long := hypot(east)
	all := []Place{}
	// somebody new in a city has all of it to be looked through, so that is done side by side
	const wide = 2*reach + 1
	var tiles [wide * wide]*errand
	together(len(tiles), func(k int) {
		i, j := k/wide-reach, k%wide-reach
		if n, ok := t.Step(i, j); ok {
			tiles[k] = s.errandsOn(a, n, far(i, j) < 5)
		}
	})
	// where a Bureau has moved in, nothing is sold anymore
	var names []string
	for i := -reach; i <= reach; i++ {
		for j := -reach; j <= reach; j++ {
			if n, ok := t.Step(i, j); ok {
				names = append(names, n.String())
			}
		}
	}
	offices, err := s.someBureaus(ctx, "tile = ANY($1)", names)
	if err != nil {
		return nil, err
	}
	closed := func(i, j int, p Point) bool {
		n, _ := t.Step(i, j)
		f := n.Frame(a.Turn)
		return slices.ContainsFunc(offices, func(b bureau) bool { return b.Tile == n && geo.Dist(f.ToPlan(b.At), p) < 30 })
	}
	for i := -reach; i <= reach; i++ {
		for j := -reach; j <= reach; j++ {
			known := tiles[(i+reach)*wide+j+reach]
			if known == nil {
				continue
			}
			for _, p := range known.shops {
				if closed(i, j, p.At) {
					continue
				}
				all = append(all, Place{p.ID, p.Name, p.Trade, p.Half, Where{E: e + i, S: so + j, X: p.At[0], Z: p.At[1]}, geo.Round(math.Hypot(float64(i), float64(j)) * long)})
			}
		}
	}
	// further out only the dots are known, which is enough to say where to
	c := t.Corner()
	frame := t.Frame(a.Turn)
	blocks := s.maps.Sellers(t, 3)
	found := make([][]dot, len(blocks))
	together(len(blocks), func(i int) { found[i] = s.dotsOn(blocks[i]) })
	for _, p := range slices.Concat(found...) {
		if n := geo.TileOf(p.at); far(n[0]-t[0], n[1]-t[1]) <= reach {
			continue
		}
		w := find(a, p.at)
		w.X, w.Z = geo.Round(w.X*10)/10, geo.Round(w.Z*10)/10
		all = append(all, Place{p.ID, p.Name, p.Trade, p.Half, w, geo.Round(geo.Dist(frame.ToPlan(p.at), frame.ToPlan(c)))})
	}
	slices.SortStableFunc(all, func(p, q Place) int { return cmp.Compare(p.Far, q.Far) })
	count := map[land.Trade]int{}
	return slices.DeleteFunc(all, func(p Place) bool {
		n := count[p.Trade]
		count[p.Trade]++
		return n >= 6 && p.Far >= long*2
	}), nil
}

// drive is the way from one spot to another, corner by corner; empty where the streets of the map don't lead there.
func (s *Service) drive(ctx context.Context, from, to Where) ([]Where, error) {
	if far(from.E-to.E, from.S-to.S) > furthest {
		return nil, web.Refuse(http.StatusUnprocessableEntity, "That is too far for an errand")
	}
	a, start, err := s.at(ctx, from.E, from.S)
	if err != nil {
		return nil, err
	}
	end, err := tileAt(a, to.E, to.S)
	if err != nil {
		return nil, err
	}
	frame := start.Frame(a.Turn)
	var pieces []land.Piece
	for e := min(from.E, to.E) - 1; e <= max(from.E, to.E)+1; e++ {
		for so := min(from.S, to.S) - 1; so <= max(from.S, to.S)+1; so++ {
			t, ok := tileOf(a).Step(e, so)
			if !ok {
				continue
			}
			if known := s.errandsOn(a, t, true); known != nil {
				pieces = append(pieces, land.NewPiece(known.roads, frame.ToPlan(t.Corner())))
			}
		}
	}
	way := land.Route(pieces, Point{from.X, from.Z}, frame.ToPlan(end.Frame(a.Turn).ToEarth(Point{to.X, to.Z})))
	out := make([]Where, len(way))
	for i, p := range way {
		out[i] = find(a, frame.ToEarth(p))
	}
	return out, nil
}
