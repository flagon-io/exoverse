// Package world is the earth that everybody plays on: where people live, whose land is whose, and what was built on it. Clients know
// tiles by how many steps east and south of their own home's they are, and everything on one by the feet from its corner. Where a home
// really is stays in here.
package world

import (
	"context"
	"log/slog"
	"math"
	"net/http"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/maps"
	"github.com/flagon-io/exoverse/internal/owed"
	"github.com/flagon-io/exoverse/internal/web"
)

type (
	Tile   = geo.Tile
	Point  = geo.Point
	LatLon = geo.LatLon
	Spot   = land.Spot
)

const feet = 3.28084 // in a meter

// What the other domains know as well is in the client.
type (
	Where = homes.Where
	Home  = homes.Home
	Lives = homes.Lives
	Asker = homes.Asker
	Mate  = homes.Mate
)

type Service struct {
	db   *database.DB
	who  *accounts.Client
	maps *maps.Maps
	live *live.Teller
	owes *owed.Book
	log  *slog.Logger
	// HomesIn is where homes may stand: us, or anywhere.
	HomesIn string
	// OfferWithin is how many feet around a capital somebody under 18 is offered a street.
	OfferWithin float64

	edges     edges
	errands   errands
	sold      sold
	pumps     pumps
	level     levels
	plans     shelf[*drawn]
	facades   shelf[facade]
	works     *shown
	thinTries tries
	handing   []func(ctx context.Context, from, to string) error
	// Inside is what stands in the homes.
	Inside Furniture
}

func NewService(db *database.DB, who *accounts.Client, m *maps.Maps, l *live.Teller, told owed.Purse, log *slog.Logger) *Service {
	s := &Service{db: db, who: who, maps: m, live: l, owes: owed.New(db, "world.owed", log), log: log, works: &shown{db: db, log: log}, OfferWithin: 2 * 5280}
	s.owes.Paying(told)
	s.errands.all = map[string]*errand{}
	s.promises()
	return s
}

// Owes is what homes still owe the others.
func (s *Service) Owes() *owed.Book { return s.owes }

// ---------- where it is ----------

func tileOf(a Anchor) Tile { return geo.TileOf(LatLon{Lat: a.Lat, Lon: a.Lon}) }
func tileAt(a Anchor, e, s int) (Tile, error) {
	t, ok := tileOf(a).Step(e, s)
	if !ok {
		return t, web.Refuse(http.StatusNotFound, "The map ends here")
	}
	return t, nil
}

// at is a tile and the home, for whatever is asked about by steps.
func (s *Service) at(ctx context.Context, e, so int) (Anchor, Tile, error) {
	a, err := s.here(ctx)
	if err != nil {
		return a, Tile{}, err
	}
	t, err := tileAt(a, e, so)
	return a, t, err
}
func find(a Anchor, at LatLon) Where {
	t := geo.TileOf(at)
	e, s := tileOf(a).Steps(t)
	p := t.Frame(a.Turn).ToPlan(at)
	return Where{E: e, S: s, X: p[0], Z: p[1]}
}

// Grid is how the tiles lie on the plan of the home.
type Grid struct {
	Corner Point `json:"corner"`
	East   Point `json:"east"`
	South  Point `json:"south"`
}

func (s *Service) grid(ctx context.Context) (*Grid, error) {
	a, err := s.Anchor(ctx)
	if a == nil {
		return nil, err
	}
	t := tileOf(*a)
	east, south := t.Sides(a.Turn)
	return &Grid{a.ToPlan(t.Corner()), east, south}, nil
}

// ---------- the land around, as others know it ----------

// high is how high the land is at a spot, in meters; nothing where nobody can tell.
func (s *Service) high(at LatLon, or float64) float64 {
	h, ok, err := s.maps.GroundAt(at, false)
	if err != nil || !ok {
		return or
	}
	return h
}

// level is how high the ground is that a home stands on.
type level struct {
	sync.Mutex
	known, has  bool
	rough, fine float64
}
type levels struct {
	sync.Mutex
	all map[LatLon]*level
}

func (l *levels) of(at LatLon) *level {
	l.Lock()
	defer l.Unlock()
	if l.all == nil || len(l.all) > 5000 {
		l.all = map[LatLon]*level{}
	}
	if l.all[at] == nil {
		l.all[at] = &level{}
	}
	return l.all[at]
}

// Heights is where those of a piece of land are from.
type Heights int

const (
	Coming    Heights = iota // there will be better ones in a moment
	Surveyed                 // with lasers, to a foot
	FromSpace                // one for every hundred feet, and that is all there is
)

// hills is the land from the corner of a tile on, in feet over the ground the home stands on.
func (s *Service) hills(a Anchor, t Tile) ([]float32, Heights, error) {
	// heights of the two sources differ by some feet, so each goes by its own height of the home
	at := a.middle()
	l := s.level.of(at)
	l.Lock()
	if !l.known {
		h, _, err := s.maps.GroundAt(at, false)
		if err != nil {
			l.Unlock()
			return nil, Coming, err
		}
		l.known, l.rough = true, h
	}
	if !l.has {
		h, ok, err := s.maps.GroundAt(at, true)
		if err != nil {
			l.Unlock()
			return nil, Coming, err
		}
		l.has, l.fine = ok, h
	}
	coarse, fine, has := l.rough, l.fine, l.has
	l.Unlock()
	over := func(all []float32, high float64) []float32 {
		out := make([]float32, len(all))
		for i, m := range all {
			out[i] = float32((float64(m) - high) * feet)
		}
		return out
	}
	better, how, err := s.maps.Surveyed(t)
	if err != nil {
		return nil, Coming, err
	}
	if how == maps.Here && has {
		return over(better, fine), Surveyed, nil
	}
	all, bare, err := s.maps.Ground(t)
	if err != nil {
		return nil, Coming, err
	}
	switch {
	case bare, how == maps.Never && !s.maps.Great():
		return over(all, coarse), FromSpace, nil
	default:
		return over(all, coarse), Coming, nil
	}
}

// mountains are the ridges around a tile, clockwise from the back of the plan, which is not always north.
func (s *Service) mountains(a Anchor, t Tile) ([][]int, error) {
	c := t.Corner()
	all, err := s.maps.Horizon(c.Lat, c.Lon)
	if err != nil {
		return nil, err
	}
	const n = maps.Directions
	by := int(geo.Round(a.Turn / 360 * n))
	out := make([][]int, len(all))
	for b, band := range all {
		out[b] = make([]int, n)
		for i := range band {
			out[b][i] = band[((i-by)%n+n)%n]
		}
	}
	return out, nil
}

// soon is what comes in time.
func soon[V any](patience time.Duration, work func() V) (v V, came bool) {
	got := make(chan V, 1)
	go func() { got <- work() }()
	select {
	case v = <-got:
		return v, true
	case <-time.After(patience):
		return v, false
	}
}
func tenth(v float64) float64 { return geo.Round(v*10) / 10 }
func far(e, s int) int        { return max(e, -e, s, -s) }
func hypot(p Point) float64   { return math.Hypot(p[0], p[1]) }
