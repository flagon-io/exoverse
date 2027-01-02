package world

import (
	"cmp"
	"context"
	"fmt"
	"math"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/maps"
	"github.com/flagon-io/exoverse/internal/secret"
)

// View is what a client gets for one tile. East and South: how far it is to the next ones.
type View struct {
	land.Tile
	East  Point `json:"east"`
	South Point `json:"south"`
	Lots  []Lot `json:"lots"`
	// Paved is where cars get to the homes that were built here, their own driveways or straight out of the garage. Nothing stands in there.
	Paved [][]Point `json:"paved,omitempty"`
	// Grown are the trees that really stand there: where, and how high in feet. Nil if nobody knows.
	Grown *[][3]float64 `json:"grown"`
	// Plots is how much land each has, without a word about whose it is, but for the lots that belong to players.
	Plots []land.Plot `json:"plots"`
	Held  []Held      `json:"held"`
	// Signs are the traffic lights and stop signs, also those a little past the edge.
	Signs []Sign `json:"signs,omitempty"`
	// More will be known in a moment.
	More bool `json:"more"`
	// lots: whatever is known of the lots here is in it.
	lots bool
	at   Tile
	turn float64
}

// Sign is a traffic light or a stop sign, as a dot on the map. All: everybody has to stop there, and not only who comes along that way.
type Sign struct {
	At   Point  `json:"at"`
	Kind string `json:"kind"` // lights or stop
	All  bool   `json:"all,omitzero"`
}

const (
	signsFar = 160.0 // feet past the edge of a tile
	// how long a tile waits for its trees and lots, and for its signs: whoever stands there sees bare ground until it comes, and what
	// is late follows by itself
	patience  = 1500 * time.Millisecond
	forSigns  = 900 * time.Millisecond
	famousFar = 0.1 // degrees; nobody sees further than this
)

func square(east, south Point) []Point {
	return []Point{{0, 0}, east, {east[0] + south[0], east[1] + south[1]}, south}
}
func on(t Tile, frame geo.Anchor) func(Point) bool {
	return func(p Point) bool { return geo.TileOf(frame.ToEarth(p)) == t }
}
func (s *Service) read(ctx context.Context, a geo.Anchor, t Tile) (land.Tile, error) {
	all, err := s.maps.Elements(ctx, t)
	if err != nil {
		return land.Tile{}, err
	}
	frame := t.Frame(a.Turn)
	return land.ReadTile(all, frame.ToPlan, on(t, frame), square(t.Sides(a.Turn))), nil
}
func highways(all []land.Element) []land.Element {
	var out []land.Element
	for _, e := range all {
		if e.Tags["highway"] != "" {
			out = append(out, e)
		}
	}
	return out
}

// beside are the streets of the tiles around one that come close to it, as far as their map is here already. Whole says whether all of it is.
func (s *Service) beside(a Anchor, t Tile) (streets []land.Road, whole bool) {
	frame := t.Frame(a.Turn)
	e, so := t.Sides(a.Turn)
	mid := Point{(e[0] + so[0]) / 2, (e[1] + so[1]) / 2}
	reach := hypot(mid) + 220
	out, whole := []land.Road{}, true
	for i := -1; i <= 1; i++ {
		for j := -1; j <= 1; j++ {
			n, ok := t.Step(i, j)
			if !ok || (i == 0 && j == 0) {
				continue
			}
			all, _, ok := s.maps.Kept(n, false)
			if !ok {
				whole = false
				continue
			}
			for _, r := range land.ReadTile(highways(all), frame.ToPlan, on(n, frame), nil).Roads {
				if r.Kind != "walk" && r.Over == nil && r.Off(mid) < reach {
					out = append(out, r)
				}
			}
		}
	}
	return out, whole
}

// everything is what stands there for everybody: the landmarks, the capitols that nobody drew, and what was added since (works.go). Also
// what was put away.
func (s *Service) everything() []land.Landmark {
	all := slices.Clone(content.Earth().Landmarks)
	for _, c := range s.capitals() {
		if l, ok := land.CapitolOf(c); ok {
			all = append(all, l)
		}
	}
	return s.works.onto(all)
}

// famous is what of that can be seen.
func (s *Service) famous() []land.Landmark {
	return slices.DeleteFunc(s.everything(), func(l land.Landmark) bool { return s.works.away(l.ID) })
}
func (s *Service) capitals() []land.Capital {
	all := make([]land.Capital, 0, len(s.maps.Capitals))
	for _, c := range s.maps.Capitals {
		all = append(all, c)
	}
	slices.SortFunc(all, func(a, b land.Capital) int { return cmp.Compare(a.Region, b.Region) })
	return all
}

// Seat is where a state or a country is run from, for the map. Drawn: which of the landmarks it is, if somebody drew it by hand.
type Seat struct {
	Region string  `json:"region"`
	Name   string  `json:"name"`
	City   string  `json:"city"`
	Lat    float64 `json:"lat"`
	Lon    float64 `json:"lon"`
	Wide   float64 `json:"wide"`
	Deep   float64 `json:"deep"`
	Turn   float64 `json:"turn"`
	Drawn  string  `json:"drawn"`
	// Of is the state or country, Style and the rest what its hall is like.
	Of    string  `json:"of"`
	Style string  `json:"style"`
	Stone string  `json:"stone,omitzero"`
	Dome  string  `json:"dome,omitzero"`
	High  float64 `json:"high,omitzero"`
}

// seats leaves out a capital without a building, since there is nothing to stand in front of.
func (s *Service) seats() []Seat {
	out := []Seat{}
	for _, c := range s.capitals() {
		if b := c.Building; b != nil {
			out = append(out, Seat{c.Region, b.Name, c.City, c.At[0], c.At[1], b.Wide, b.Deep, b.Turn, b.Drawn, c.Name, b.Style, b.Stone, b.Dome, b.High})
		}
	}
	return out
}
func (s *Service) nearby(at LatLon, within float64) []land.Landmark {
	return closeTo(s.famous(), at, within)
}
func closeTo(all []land.Landmark, at LatLon, within float64) []land.Landmark {
	return slices.DeleteFunc(all, func(l land.Landmark) bool {
		return math.Abs(l.Lat-at.Lat) >= within || math.Abs(geo.East(l.Lon, at.Lon))*math.Cos(at.Lat*math.Pi/180) >= within
	})
}

// Standing is a famous thing: where it stands, its turn on the plan, and how high the land is there. Capital: for a capitol, what it
// is like, from its file.
type Standing struct {
	ID      string  `json:"id"`
	At      Where   `json:"at"`
	Turn    float64 `json:"turn"`
	High    float64 `json:"high"`
	Capital *seated `json:"capital,omitzero"`
	// Work is the model that stands there in the place of ours, and Gone says that nothing does.
	Work *Work `json:"work,omitzero"`
	Gone bool  `json:"gone,omitzero"`
}
type seated struct {
	Region   string                `json:"region"`
	Building *land.CapitalBuilding `json:"building"`
}

// Sight is a landmark that the tour goes to.
type Sight struct {
	ID   string  `json:"id"`
	At   Where   `json:"at"`
	Turn float64 `json:"turn"`
	// Gone: nothing stands there at the moment. Size: how large it is, for a model that the client doesn't know.
	Gone bool    `json:"gone,omitzero"`
	Size float64 `json:"size,omitzero"`
	// For one that was added: what it is called, and the town and the country it is in. The client knows its own.
	Name    string `json:"name,omitzero"`
	Near    string `json:"near,omitzero"`
	Country string `json:"country,omitzero"`
}

func (s *Service) sights(a Anchor) []Sight {
	var out []Sight
	for _, l := range s.works.onto(slices.Clone(content.Earth().Landmarks)) {
		o := Sight{ID: l.ID, At: find(a, LatLon{Lat: l.Lat, Lon: l.Lon}), Turn: l.Turn + a.Turn}
		if p := s.works.of(l.ID); p != nil {
			if o.Gone = p.Model == nil; !o.Gone {
				wide, high, deep := p.size()
				o.Size = geo.Round(max(wide, high, deep))
			}
			if added(l.ID) {
				o.Name, o.Near, o.Country = p.Name, p.Near, p.Country
			}
		}
		out = append(out, o)
	}
	return out
}

func (s *Service) marks(a Anchor, t Tile) []Standing {
	all := closeTo(s.everything(), t.Corner(), famousFar)
	out := make([]Standing, len(all))
	if len(all) == 0 {
		return out
	}
	base := s.high(a.middle(), 0)
	var wait sync.WaitGroup
	for i, l := range all {
		at := LatLon{Lat: l.Lat, Lon: l.Lon}
		out[i] = Standing{ID: l.ID, At: find(a, at), Turn: l.Turn + a.Turn}
		if p := s.works.of(l.ID); p != nil {
			if out[i].Gone = p.Model == nil; !out[i].Gone {
				out[i].Work = s.workOf(p)
			}
		}
		if region, is := strings.CutPrefix(l.ID, "capitol "); is {
			out[i].Capital = &seated{region, s.maps.Capitals[region].Building}
		}
		if l.Peak != nil {
			out[i].High = (*l.Peak - base) * feet
			continue
		}
		wait.Go(func() { out[i].High = (s.high(at, base) - base) * feet })
	}
	wait.Wait()
	return out
}

// round is some of the ground that a famous thing stands on.
type round struct {
	at Point
	r  float64
}

// holds is whether a lot belongs to it: it lies on that ground, or it is the park around it, which begins at its walls and goes on for acres.
func (f round) holds(outline []Point, mid Point) bool {
	const acre = 43_560
	return geo.Dist(f.at, mid) < f.r || geo.Inside(outline, f.at) ||
		geo.Area(outline) > acre && slices.ContainsFunc(outline, func(p Point) bool { return geo.Dist(f.at, p) < f.r })
}

// shared says which of the lots on a tile are everybody's.
func (s *Service) shared(a Anchor, t Tile, plots []land.Plot, m land.Tile, bureaus [][]Point) []land.Plot {
	frame := t.Frame(a.Turn)
	all := s.common(t, frame.ToPlan)
	var famous []round
	for _, l := range s.nearby(t.Corner(), 0.03) {
		p := frame.ToPlan(LatLon{Lat: l.Lat, Lon: l.Lon})
		for _, c := range l.Clear {
			famous = append(famous, round{geo.Turned(p[0], p[1], l.Turn+a.Turn, Point{c[0], c[1]}), c[2]})
		}
	}
	var homes []Point
	for _, b := range m.Buildings {
		if b.Kind == "house" {
			homes = append(homes, geo.Middle(b.Outline))
		}
	}
	for i := range plots {
		p := &plots[i]
		mid := geo.Middle(p.Outline)
		switch {
		case slices.ContainsFunc(bureaus, func(q []Point) bool { return geo.Close(p.Outline, q, 0) }):
			p.Why = "bureau"
		case slices.ContainsFunc(famous, func(f round) bool { return f.holds(p.Outline, mid) }):
			p.Why = "landmark"
		default:
			p.Why = land.IsPublic(p.Outline, all, slices.ContainsFunc(homes, func(h Point) bool { return geo.Inside(p.Outline, h) }))
		}
	}
	return plots
}

// roomFor makes room on a tile for what is drawn by hand.
func (s *Service) roomFor(a Anchor, t Tile, m land.Tile) (buildings []land.Building, roads []land.Road, barriers []land.Barrier, things []land.Thing) {
	frame := t.Frame(a.Turn)
	buildings, roads, barriers, things = slices.Clone(m.Buildings), slices.Clone(m.Roads), slices.Clone(m.Barriers), slices.Clone(m.Things)
	for _, l := range s.nearby(t.Corner(), 0.03) {
		spot := frame.ToPlan(LatLon{Lat: l.Lat, Lon: l.Lon})
		own := func(p Point) Point {
			return geo.Turned(0, 0, -(l.Turn + a.Turn), Point{p[0] - spot[0], p[1] - spot[1]})
		}
		buildings = slices.DeleteFunc(buildings, func(b land.Building) bool {
			p := own(geo.Middle(b.Outline))
			return slices.ContainsFunc(l.Clear, func(c [3]float64) bool { return math.Hypot(p[0]-c[0], p[1]-c[1]) < c[2] })
		})
		cleared := func(p Point) bool {
			q := own(p)
			return slices.ContainsFunc(l.Clear, func(c [3]float64) bool { return math.Hypot(q[0]-c[0], q[1]-c[1]) < c[2] })
		}
		if len(l.Clear) > 0 {
			barriers = clearOf(barriers, cleared)
			things = slices.DeleteFunc(things, func(t land.Thing) bool { return cleared(t.At) })
		}
		if l.Span == nil {
			continue
		}
		// what is left of a bridge that is drawn by hand lies on the ground
		left := []land.Road{}
		for _, r := range roads {
			parts := land.Without(r.Line, *l.Span, own)
			if len(parts) == 1 && len(parts[0]) == len(r.Line) {
				left = append(left, r)
				continue
			}
			for _, line := range parts {
				n := r
				n.Line, n.Over = line, nil
				left = append(left, n)
			}
		}
		roads = left
	}
	return buildings, roads, barriers, things
}

// clearOf leaves out what of the walls and fences is on cleared ground.
func clearOf(all []land.Barrier, cleared func(Point) bool) (out []land.Barrier) {
	const step = 6 // feet
	for _, b := range all {
		if len(b.Line) == 0 {
			if !cleared(geo.Middle(b.Outline)) {
				out = append(out, b)
			}
			continue
		}
		if !slices.ContainsFunc(b.Line, cleared) && !slices.ContainsFunc(middles(b.Line, step), cleared) {
			out = append(out, b)
			continue
		}
		var run []Point
		done := func() {
			if len(run) > 1 {
				part := b
				part.Line = run
				out = append(out, part)
			}
			run = nil
		}
		for i, p := range b.Line {
			if i > 0 {
				for _, q := range middles(b.Line[i-1:i+1], step) {
					if cleared(q) {
						done()
					} else {
						run = append(run, geo.Tenths(q))
					}
				}
			}
			if cleared(p) {
				done()
			} else {
				run = append(run, p)
			}
		}
		done()
	}
	return
}

// middles are spots along a line between its corners, no further apart than step.
func middles(line []Point, step float64) (out []Point) {
	for i := 1; i < len(line); i++ {
		a, b := line[i-1], line[i]
		n := math.Ceil(geo.Dist(a, b) / step)
		for k := 1.0; k < n; k++ {
			out = append(out, Point{a[0] + (b[0]-a[0])*k/n, a[1] + (b[1]-a[1])*k/n})
		}
	}
	return
}

// bare says of a spot on a tile whether no tree of the map may stand there, for something famous that brings its own.
func (s *Service) bare(a Anchor, t Tile) func(Point) bool {
	frame := t.Frame(a.Turn)
	all := slices.DeleteFunc(s.nearby(t.Corner(), 0.03), func(l land.Landmark) bool { return !l.Bare })
	return func(p Point) bool {
		return slices.ContainsFunc(all, func(l land.Landmark) bool {
			spot := frame.ToPlan(LatLon{Lat: l.Lat, Lon: l.Lon})
			q := geo.Turned(0, 0, -(l.Turn + a.Turn), Point{p[0] - spot[0], p[1] - spot[1]})
			return slices.ContainsFunc(l.Clear, func(c [3]float64) bool { return geo.Dist(q, Point{c[0], c[1]}) < c[2] })
		})
	}
}

// plotID is the name of a lot, the same whenever it is drawn. Nobody can tell from it where it is.
func plotID(at LatLon) string { return secret.Hash(fmt.Sprintf("lot %.5f %.5f", at.Lat, at.Lon))[:12] }

// beyond is how far a spot is from an outline.
func beyond(q []Point, p Point) float64 {
	far := math.Inf(1)
	for i, a := range q {
		on, _ := geo.OnLine(a, q[(i+1)%len(q)], p)
		far = min(far, geo.Dist(on, p))
	}
	return far
}

// signsOn are those on a tile and a little past its edge.
func signsOn(all []maps.Element, place func(LatLon) Point, edge []Point) (out []Sign) {
	for _, e := range all {
		at, _ := e.At()
		p := place(at)
		if !geo.Inside(edge, p) && beyond(edge, p) > signsFar {
			continue
		}
		kind := "stop"
		if e.Tags["highway"] == "traffic_signals" {
			kind = "lights"
		}
		out = append(out, Sign{At: geo.Tenths(p), Kind: kind, All: e.Tags["stop"] == "all"})
	}
	return out
}
func (s *Service) tile(ctx context.Context, e, so int) (*View, error) {
	a, t, err := s.at(ctx, e, so)
	if err != nil {
		return nil, err
	}
	return s.view(ctx, &a, t)
}

// view is a tile as it is told to somebody from their home, or as it lies on the map for whoever has none.
func (s *Service) view(ctx context.Context, own *Anchor, t Tile) (*View, error) {
	var a Anchor
	near := false
	if own != nil {
		a = *own
		near = far(tileOf(a).Steps(t)) < 2
	}
	var err error
	type tall struct {
		all   []maps.Grown
		known bool
	}
	type dots struct {
		all   []maps.Element
		known bool
	}
	type lots struct {
		all    [][]LatLon
		mapped bool
	}
	var (
		wait              sync.WaitGroup
		whole             land.Tile
		trees             tall
		parcels           lots
		treesIn, plotsIn  bool
		signs             dots
		signsIn           bool
		tops              *maps.Tops
		topsKnown, topsIn bool
		around            []land.Road
		aroundIn          bool
		later, background = err, context.WithoutCancel(ctx)
	)
	wait.Go(func() { whole, later = s.read(ctx, a.Anchor, t) })
	wait.Go(func() {
		trees, treesIn = soon(patience, func() tall { all, ok := s.maps.Trees(background, t); return tall{all, ok} })
	})
	wait.Go(func() {
		parcels, plotsIn = soon(patience, func() lots { all, ok := s.maps.Lots(background, t); return lots{all, ok} })
	})
	wait.Go(func() {
		signs, signsIn = soon(forSigns, func() dots { all, ok := s.maps.Signals(background, t); return dots{all, ok} })
	})
	wait.Go(func() {
		type roofs struct {
			tops  *maps.Tops
			known bool
		}
		var got roofs
		got, topsIn = soon(patience, func() roofs { all, ok := s.maps.Tops(background, t); return roofs{all, ok} })
		tops, topsKnown = got.tops, got.known
	})
	wait.Go(func() { around, aroundIn = s.beside(a, t) })
	wait.Wait()
	if later != nil {
		return nil, later
	}
	s.maps.Prepare(t)
	homesBy, err := s.lotsOf(ctx, slices.Collect(tilesBy(t)), func(n Tile) float64 {
		if n == t {
			return a.Turn
		}
		return 0
	})
	if err != nil {
		return nil, err
	}
	placed, over := homesBy[t], overTheEdge(homesBy, t, a)
	claims, err := s.claimsOn(ctx, t, a.Turn)
	if err != nil {
		return nil, err
	}
	// the house one lives in is drawn by itself, and somebody else's is only seen from outside, unless they let everybody in or gave one a key
	var keys []string
	var knows map[string]bool
	if len(placed)+len(claims) > 0 {
		if knows, err = s.knows(ctx, accounts.Asking(ctx)); err != nil {
			return nil, err
		}
	}
	if len(placed) > 0 {
		ids := make([]string, len(placed))
		for i, l := range placed {
			ids[i] = l.ID
		}
		if keys, err = s.opens(ctx, accounts.Asking(ctx), ids); err != nil {
			return nil, err
		}
	}
	seen, names := []Lot{}, map[string]string{}
	for _, l := range placed {
		if in := l.open || l.Who != nil && *l.Who == accounts.Asking(ctx) || slices.Contains(keys, l.ID); l.ID != a.id {
			l.Shut = !in
			if l.Who == nil {
				by, err := s.nameOf(ctx, l.builder, names)
				if err != nil {
					return nil, err
				}
				l.Made = &homes.Made{By: by, Credit: l.credit}
			}
			// a starter home is open to everybody, and whose it is still isn't
			if l.Who != nil && !knows[*l.Who] {
				l.Who = nil
			}
			seen = append(seen, l)
		}
	}
	offices, err := s.bureausOn(ctx, t)
	if err != nil {
		return nil, err
	}
	frame := t.Frame(a.Turn)
	v := &View{Tile: whole, at: t, turn: a.Turn, More: !treesIn || !plotsIn || !signsIn || !aroundIn || !topsIn || !topsKnown}
	v.lots = plotsIn && (!parcels.mapped || len(parcels.all) > 0)
	v.East, v.South = t.Sides(a.Turn)
	v.Buildings, v.Roads, v.Barriers, v.Things = s.roomFor(a, t, whole)
	for _, b := range offices {
		p := frame.ToPlan(b.At)
		on := Spot{X: p[0], Z: p[1], Turn: b.Turn + a.Turn}
		v.Buildings = slices.DeleteFunc(v.Buildings, func(o land.Building) bool { return land.Cleared(o, on) })
	}
	v.Beside = around
	covered(v.Buildings, func(q []Point) string {
		return tops.Over(geo.Map(q, func(p Point) Point { return maps.OnSquare(t, frame.ToEarth(p)) }))
	})
	// as high as they were measured, if that is here already
	scan, scanIn := soon(200*time.Millisecond, func() *maps.Scanned { all, _ := s.maps.Roofs(background, t); return all })
	measured(v.Buildings, scan, a.Turn)
	s.modeled(v.Buildings)
	v.More = v.More || !scanIn
	bare := s.bare(a, t)
	v.Trees = slices.DeleteFunc(slices.Clone(v.Trees), bare)
	if v.Signs = signsOn(signs.all, frame.ToPlan, square(v.East, v.South)); !signs.known {
		v.Signs = likelySigns(append(slices.Clone(v.Roads), around...))
	}
	onto := func(p Point) Point { return frame.ToPlan(a.ToEarth(p)) }
	// in front of the home the sidewalk lies where it was measured
	if near && a.Site.Sidewalk != nil {
		truth := geo.Map(a.Site.Sidewalk, onto)
		for i, r := range v.Roads {
			if r.Kind == "walk" && r.Over == nil {
				v.Roads[i].Line = land.Measured(r.Line, truth)
			}
		}
	}

	put := func(u, w float64) Point {
		return Point{v.East[0]*u + v.South[0]*w, v.East[1]*u + v.South[1]*w}
	}
	desk := func(more float64) (out [][]Point) {
		for _, b := range offices {
			p := frame.ToPlan(b.At)
			out = append(out, land.BureauOn(Spot{X: p[0], Z: p[1], Turn: b.Turn + a.Turn}, more))
		}
		return
	}
	if trees.known {
		grown := [][3]float64{}
		room := desk(6)
		for _, g := range trees.all {
			p := put(g[0], g[1])
			q := geo.Tenths(p)
			if bare(p) || slices.ContainsFunc(seen, func(l Lot) bool { return geo.Inside(l.Outline, p) }) || slices.ContainsFunc(room, func(b []Point) bool { return geo.Inside(b, q) }) {
				continue
			}
			grown = append(grown, [3]float64{q[0], q[1], geo.Round(g[2]*32.8) / 10})
		}
		v.Grown = &grown
	}

	plots := []land.Plot{}
	switch {
	case plotsIn && !parcels.mapped:
		for _, g := range land.Guessed(whole.Buildings, append(slices.Clone(whole.Roads), around...), square(v.East, v.South)) {
			plots = append(plots, land.Plot{ID: plotID(frame.ToEarth(g.Of)), Outline: geo.Map(g.Outline, geo.Tenths)})
		}
	default:
		for _, all := range parcels.all {
			if len(all) < 4 {
				continue
			}
			outline := make([]Point, len(all)-1)
			for i := range outline {
				outline[i] = frame.ToPlan(all[i])
			}
			geo.Clockwise(outline)
			at := frame.ToEarth(geo.Middle(outline))
			// each belongs to the tile its middle is on
			if geo.Area(outline) < 400 || geo.TileOf(at) != t {
				continue
			}
			plots = append(plots, land.Plot{ID: plotID(at), Outline: geo.Map(outline, geo.Tenths)})
		}
	}
	if v.Plots, v.Held, err = s.holders(ctx, s.shared(a, t, plots, whole, desk(0)), placed, claims, knows); err != nil {
		return nil, err
	}
	// what stands on public ground without a word about what it is, is no home with a garage
	for i, b := range v.Buildings {
		if b.Kind != "house" {
			continue
		}
		mid := geo.Middle(b.Outline)
		if slices.ContainsFunc(v.Plots, func(p land.Plot) bool {
			return p.Why != "" && p.Why != "bureau" && p.Why != "worship" && geo.Inside(p.Outline, mid)
		}) {
			v.Buildings[i].Kind = "hall"
		}
	}

	// what a blueprint shows better is left out
	var mine [][]Point
	if near {
		for _, o := range [][]Point{a.Site.House, a.Site.Shed} {
			if len(o) > 0 {
				mine = append(mine, geo.Map(o, onto))
			}
		}
	}
	var lot []Point // under the home, where the map shows what stood there before
	if near {
		mid := onto(geo.Middle(a.Site.House))
		if i := slices.IndexFunc(v.Plots, func(p land.Plot) bool { return geo.Inside(p.Outline, mid) }); i >= 0 {
			lot = v.Plots[i].Outline
			for j := range v.Held {
				v.Held[j].Home = v.Held[j].Plot == v.Plots[i].ID
			}
		}
	}
	// the lots that a home stands on: whatever the map has there is gone, for whoever lives there and for everybody else
	// and homes just over the edge of the tile make room on it as well
	standing := append(slices.Clone(seen), over...)
	unders := make([][]Point, len(standing))
	for i, l := range standing {
		mid := geo.Middle(l.Outline)
		if j := slices.IndexFunc(v.Plots, func(p land.Plot) bool { return geo.Inside(p.Outline, mid) }); j >= 0 {
			unders[i] = v.Plots[j].Outline
		}
	}
	v.Buildings = slices.DeleteFunc(v.Buildings, func(b land.Building) bool {
		mid := geo.Middle(b.Outline)
		i := slices.IndexFunc(unders, func(q []Point) bool { return q != nil && geo.Inside(q, mid) })
		if i < 0 {
			i = slices.IndexFunc(standing, func(l Lot) bool { return geo.Close(l.Outline, b.Outline, 0) })
		}
		if i >= 0 && i < len(seen) {
			seen[i].Before = append(seen[i].Before, b)
		}
		return i >= 0 || lot != nil && geo.Inside(lot, geo.Middle(b.Outline)) || slices.ContainsFunc(mine, func(o []Point) bool {
			return geo.Inside(o, geo.Middle(b.Outline)) || geo.Inside(b.Outline, geo.Middle(o))
		})
	})
	// and so are the paths to what stood there before
	if near {
		v.Roads = giveWay(v.Roads, geo.Map(a.Site.House, onto), lot)
		own := [][]Point{geo.Map(a.Site.House, onto), geo.Map(a.Site.Shed, onto)}
		for _, o := range a.Site.More {
			own = append(own, geo.Map(o, onto))
		}
		v.Barriers = wallsOutside(v.Barriers, 1, own...)
		var fences [][]Point
		for _, f := range a.left.left(a.Site.Fencing) {
			fences = append(fences, geo.Map(f.Path, onto))
		}
		v.Barriers = besideDrawn(v.Barriers, fences)
	}
	for i, l := range standing {
		v.Roads = giveWay(v.Roads, l.Outline, unders[i])
		v.Barriers = wallsOutside(v.Barriers, 1, l.Outline)
		v.Barriers = besideDrawn(v.Barriers, l.fences)
		for _, q := range l.paved {
			v.Paved = append(v.Paved, geo.Map(q, geo.Tenths))
		}
		for _, g := range l.garages {
			if q := g.toStreet(v.Roads); q != nil {
				v.Paved = append(v.Paved, geo.Map(q, geo.Tenths))
			}
		}
	}
	v.Lots = seen
	for i := range v.Lots {
		v.Lots[i].Outline = geo.Map(v.Lots[i].Outline, geo.Tenths)
	}
	return v, nil
}

// overTheEdge are the homes on the tiles around one, on its plan. The one that somebody lives in who asks is not among them.
func overTheEdge(all map[Tile][]Lot, t Tile, a Anchor) (out []Lot) {
	frame := t.Frame(a.Turn)
	for n := range tilesBy(t) {
		if n == t {
			continue
		}
		onto := func(p Point) Point { return frame.ToPlan(n.Frame(0).ToEarth(p)) }
		for _, l := range all[n] {
			if l.ID != a.id {
				l.Outline = geo.Map(l.Outline, onto)
				l.fences = slices.Clone(l.fences)
				for i, f := range l.fences {
					l.fences[i] = geo.Map(f, onto)
				}
				l.paved, l.garages = slices.Clone(l.paved), slices.Clone(l.garages)
				for i, q := range l.paved {
					l.paved[i] = geo.Map(q, onto)
				}
				for i, g := range l.garages {
					l.garages[i] = garage{onto(g[0]), onto(g[1])}
				}
				out = append(out, l)
			}
		}
	}
	return out
}

// modeled puts the real ones in the place of whatever is known of them otherwise. None of them is one of our shops, even with a café in it:
// its room would stand in the way of a front that has no door of ours.
func (s *Service) modeled(all []land.Building) {
	for i := range all {
		b := &all[i]
		if m := s.maps.Modeled[b.ID]; m != nil && !s.works.away(m.ID) {
			b.Made, b.High, b.Parts, b.Holes = m.Raw, m.High, nil, nil
			b.Trade, b.Sign, b.Pumps = "", 0, nil
		}
	}
}

// covered gives roofs the color they have on the far map, which comes from the same place: what the map says, or else what one sees from the
// air. Where that knows none a house has none here either, or it would change as one comes closer; only what people drew part by part keeps
// what they wrote.
func covered(all []land.Building, over func([]Point) string) {
	for i := range all {
		if c := over(all[i].Outline); c != "" || len(all[i].Parts) == 0 {
			all[i].Cover = c
		}
	}
}

// measured gives buildings the heights and the steps that a laser saw. What was built or torn down since then stays as the map has it.
func measured(all []land.Building, scan *maps.Scanned, turn float64) {
	if scan == nil {
		return
	}
	for i := range all {
		b := &all[i]
		steps := scan.All[strconv.FormatInt(b.ID, 10)]
		if len(steps) == 0 || len(b.Parts) > 0 {
			continue
		}
		high := 0.0
		for _, s := range steps {
			high = max(high, s.High)
		}
		if b.High > 0 && (high < b.High*0.72 || high > b.High*1.4) {
			continue
		}
		b.High = high
		if len(steps) == 1 {
			b.Roof = cmp.Or(b.Roof, steps[0].Roof)
			continue
		}
		b.Parts = make([]land.Part, len(steps))
		for j, s := range steps {
			p := land.Part{Looks: land.Looks{High: s.High, From: s.From}, Outline: b.Outline}
			if j == 0 {
				p.Holes = b.Holes
			} else {
				p.Outline = geo.Map(s.Outline, func(p Point) Point { return geo.Tenths(geo.Turned(0, 0, turn, p)) })
			}
			b.Parts[j] = p
		}
	}
}
