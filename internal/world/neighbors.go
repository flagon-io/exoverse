package world

import (
	"cmp"
	"context"
	"encoding/json/jsontext"
	"math"
	"net/http"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/form"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/maps"
	"github.com/flagon-io/exoverse/internal/sketch"
	"github.com/flagon-io/exoverse/internal/web"
)

// What the AI of an admin does on a street: it reads the lots and what stands on them, and puts homes on those that are free
// (unclaimed.go). It is told where to look, and never whose a lot is.

const (
	nearby = 150.0 // feet around a spot that are told if nobody asks for more
	widest = 400.0
)

var errStaff = web.Refuse(http.StatusForbidden, "Only admins can do that")

// neighbor is a home that stands somewhere on the street, its yard included, on the plan that was asked for.
type neighbor struct {
	id, name string
	ours     bool
	bare     bool
	house    []Point // around the spot, and plan is the same on the plan
	plan     []Point
	fences   []form.Fence
	onto     func(Point) Point
}

// scenery is what there is around a spot.
type scenery struct {
	homes.Around
	homes []neighbor
	// own is what stands of the yard of the home whose plan it is
	own  []form.Fence
	bare bool
	// skip is the home that is about to go away or is drawn by itself
	skip string
}

// FindAddress looks for the spots that an address may mean.
func (s *Service) FindAddress(_ context.Context, who *accounts.Account, text string) ([]homes.Spot, error) {
	if !who.Runs() {
		return nil, errStaff
	}
	text, err := web.Text("address", text, 2, 200)
	if err != nil {
		return nil, err
	}
	all, err := s.maps.Find(text)
	if err != nil {
		return nil, gone("The search", err)
	}
	out := make([]homes.Spot, len(all))
	for i, f := range all {
		out[i] = homes.Spot{Name: f.Name, Near: f.Near, At: f.At, Exact: f.Exact}
	}
	return out, nil
}

// StreetAt is the street around a spot: in feet to the east and the south of it, or on the plan of a home as it stands there, or would.
func (s *Service) StreetAt(ctx context.Context, who *accounts.Account, q homes.Looking) (*homes.Around, error) {
	v, err := s.scenery(ctx, who, q)
	if err != nil {
		return nil, err
	}
	return &v.Around, nil
}

// meant is where to look: the spot that was given, or the lot whose address a draft has.
func (s *Service) meant(ctx context.Context, who *accounts.Account, q homes.Looking) (homes.Looking, error) {
	if !who.Runs() {
		return q, errStaff
	}
	if q.At != (LatLon{}) {
		return q, nil
	}
	r, _, err := database.One[struct{ Address string }](ctx, s.db.Q(ctx), "SELECT address FROM world.blueprints WHERE id::text = $1 AND account = $2", q.Home, who.ID)
	if err != nil {
		return q, err
	}
	if r.Address == "" {
		return q, web.Refuse(http.StatusUnprocessableEntity, "Where? Give at, or a draft that has its address")
	}
	all, err := s.maps.Find(r.Address)
	if err != nil {
		return q, gone("The search", err)
	}
	if len(all) == 0 || !all[0].Exact {
		return q, web.Refuse(http.StatusUnprocessableEntity, "The map doesn’t have the address of this draft. Give at")
	}
	q.At = all[0].At
	return q, nil
}

func (s *Service) scenery(ctx context.Context, who *accounts.Account, q homes.Looking) (*scenery, error) {
	q, err := s.meant(ctx, who, q)
	if err != nil {
		return nil, err
	}
	if err := s.mayLive(q.At); err != nil {
		return nil, err
	}
	reach := cmp.Or(q.Within, nearby)
	if err := web.Within("within", reach, 20, widest); err != nil {
		return nil, err
	}
	from := geo.Anchor{Lat: q.At.Lat, Lon: q.At.Lon}
	tiles := map[Tile]bool{}
	for _, x := range []float64{-reach, 0, reach} {
		for _, z := range []float64{-reach, 0, reach} {
			tiles[geo.TileOf(from.ToEarth(Point{x, z}))] = true
		}
	}
	s.measured(ctx, q.At, func(yield func(Tile) bool) {
		for t := range tiles {
			if !yield(t) {
				return
			}
		}
	})
	out := &scenery{Around: homes.Around{At: q.At, Plan: "x is feet to the east of the spot, y feet to the south", Lots: []homes.Ground{}, Fences: []homes.Line{}, Streets: []homes.Road{}}}
	turn := func(p Point) Point { return p } // from the spot onto the plan
	if q.Home != "" {
		at, err := s.trial(ctx, who.ID, q.Home, q.At, q.Quarters, q.Only)
		if err != nil {
			return nil, err
		}
		to := at.placed.to
		turn = func(p Point) Point {
			p = to.tile.Frame(0).ToPlan(from.ToEarth(p))
			return geo.Turned(0, 0, -to.spot.Turn, Point{p[0] - to.spot.X, p[1] - to.spot.Z})
		}
		out.Plan = "the plan of the home, as it stands on this lot or would"
		out.Turn = geo.Round(math.Mod(math.Mod(to.spot.Turn, 360)+360, 360)*10) / 10
		out.Why, out.Left = at.placed.Why, at.placed.Left
		out.bare = to.left != nil && to.left.Bare
		out.own = to.left.standing(at.plan.Site.Fencing, at.plan.Site.Fences)
		if at.was != nil {
			out.skip = at.was.ID
		}
	}
	near := func(q []Point) bool {
		return len(q) > 2 && geo.Inside(q, Point{}) || slices.ContainsFunc(append(slices.Clone(q), middles(q, 10)...), func(p Point) bool { return math.Hypot(p[0], p[1]) <= reach })
	}
	type ground struct {
		homes.Ground
		plain []Point
	}
	var lots []ground
	var buildings []homes.Block
	var plains [][]Point // of those, for telling which lot they are on
	for t := range tiles {
		v, err := s.view(ctx, nil, t)
		if err != nil {
			return nil, gone("The map", err)
		}
		frame := t.Frame(0)
		onto := func(p Point) Point { return from.ToPlan(frame.ToEarth(p)) }
		// what is on the map is told even where a home of ours covers it, or nobody could build the next version after it
		raw, err := s.read(ctx, Anchor{}.Anchor, t)
		if err != nil {
			return nil, gone("The map", err)
		}
		all := slices.Clone(raw.Buildings)
		scan, _ := soon(3*time.Second, func() *maps.Scanned { all, _ := s.maps.Roofs(context.WithoutCancel(ctx), t); return all })
		measured(all, scan, 0)
		for _, b := range all {
			if q := geo.Map(b.Outline, onto); near(q) {
				plains = append(plains, q)
				buildings = append(buildings, homes.Block{Outline: tenths(q, turn), Kind: b.Kind, Floors: b.Levels, High: geo.Round(b.High*10) / 10})
			}
		}
		for _, p := range v.Plots {
			q := geo.Map(p.Outline, onto)
			if !near(q) {
				continue
			}
			l := ground{Ground: homes.Ground{At: from.ToEarth(inner(q)), Outline: tenths(q, turn), Feet: int(geo.Area(q)), Is: "free"}, plain: q}
			if p.Why != "" {
				l.Is = "not for homes"
			} else if slices.ContainsFunc(v.Held, func(h Held) bool { return h.Plot == p.ID }) {
				l.Is = "claimed"
			}
			lots = append(lots, l)
		}
		for _, b := range v.Barriers {
			path := b.Line
			if len(path) == 0 {
				path = b.Outline
			}
			if q := geo.Map(path, onto); near(q) {
				out.Fences = append(out.Fences, homes.Line{Path: tenths(q, turn), Kind: b.Kind, Of: b.Of, High: b.High, From: "the map"})
			}
		}
		for _, r := range v.Roads {
			if q := geo.Map(r.Line, onto); r.Kind != "walk" && near(q) {
				out.Streets = append(out.Streets, homes.Road{Name: r.Name, Kind: r.Kind, Wide: r.Width, Line: tenths(q, turn)})
			}
		}
		stand, err := s.neighborsOn(ctx, t, onto)
		if err != nil {
			return nil, err
		}
		for _, n := range stand {
			if near(n.house) {
				out.homes = append(out.homes, n)
			}
		}
	}
	// the lot that was asked about first
	slices.SortStableFunc(lots, func(a, b ground) int { return cmp.Compare(offLot(a.plain), offLot(b.plain)) })
	on := func(q []Point) int {
		mid := geo.Middle(q)
		return slices.IndexFunc(lots, func(l ground) bool { return geo.Inside(l.plain, mid) })
	}
	for i, q := range plains {
		if n := on(q); n >= 0 {
			lots[n].Buildings = append(lots[n].Buildings, buildings[i])
		}
	}
	for i, h := range out.homes {
		n := on(h.house)
		if n >= 0 {
			stands := &homes.Standing{Outline: tenths(h.house, turn)}
			if h.ours {
				stands.ID, stands.Name, stands.Only = h.id, h.name, h.bare
			}
			lots[n].Home = stands
		}
		if h.id != out.skip {
			for _, f := range h.fences {
				line := homes.Line{Path: tenths(geo.Map(f.Path, h.onto), turn), Kind: f.Kind, High: f.High, From: "a home"}
				if n >= 0 {
					line.Lot = &n
				}
				out.Fences = append(out.Fences, line)
			}
		}
		out.homes[i].plan = tenths(h.house, turn)
		onto := h.onto
		out.homes[i].onto = func(p Point) Point { return turn(onto(p)) }
	}
	for _, l := range lots {
		out.Lots = append(out.Lots, l.Ground)
	}
	return out, nil
}

func tenths(q []Point, turn func(Point) Point) []Point {
	return geo.Map(q, func(p Point) Point { return geo.Tenths(turn(p)) })
}

// offLot is how far the spot is from a lot, and nothing if it is on it.
func offLot(q []Point) float64 {
	if geo.Inside(q, Point{}) {
		return 0
	}
	return 1 + beyond(q, Point{})
}

// inner is a spot that is surely on a lot, also on one that bends around another.
func inner(q []Point) Point {
	if mid := geo.Middle(q); geo.Inside(q, mid) {
		return mid
	}
	best, far := q[0], 0.0
	low, high := q[0], q[0]
	for _, p := range q {
		low = Point{min(low[0], p[0]), min(low[1], p[1])}
		high = Point{max(high[0], p[0]), max(high[1], p[1])}
	}
	for i := 1.0; i < 20; i++ {
		for j := 1.0; j < 20; j++ {
			p := Point{low[0] + (high[0]-low[0])*i/20, low[1] + (high[1]-low[1])*j/20}
			if d := beyond(q, p); d > far && geo.Inside(q, p) {
				best, far = p, d
			}
		}
	}
	return best
}

// neighborsOn are the homes on a tile, with the fences that everybody sees from the street.
func (s *Service) neighborsOn(ctx context.Context, t Tile, onto func(Point) Point) ([]neighbor, error) {
	type row struct {
		ID, Name   string
		Ours       bool
		X, Z, Turn float64
		Street     street
		Spared     *spared
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), "SELECT id, name, account IS NULL AS ours, x, z, turn, street, spared FROM world.blueprints WHERE tile = $1 ORDER BY created_at, id", t.String())
	out := make([]neighbor, len(all))
	for i, r := range all {
		put := func(p Point) Point { return onto(Spot{X: r.X, Z: r.Z, Turn: r.Turn}.Put(p)) }
		out[i] = neighbor{id: r.ID, name: r.Name, ours: r.Ours, house: geo.Map(r.Street.House, put), bare: r.Spared != nil && r.Spared.Bare, fences: r.Spared.standing(r.Street.Fencing, r.Street.Fences), onto: put}
	}
	return out, err
}

// SketchStreet draws a home among its neighbors, on its own plan. Nobody else's is ever cut open.
func (s *Service) SketchStreet(ctx context.Context, who *accounts.Account, q homes.Looking, v homes.View) (*homes.Sketch, error) {
	all, err := s.scenery(ctx, who, q)
	if err != nil {
		return nil, err
	}
	var seen []form.Seen
	var blocks []neighbor
	if q.Home != "" {
		if seen, err = s.outsideOf(ctx, q.Home, all.bare); err != nil {
			return nil, err
		}
		if seen == nil {
			return nil, errUnread
		}
	}
	for _, n := range all.homes {
		if n.id == all.skip || n.id == q.Home {
			continue
		}
		faces, err := s.outsideOf(ctx, n.id, n.bare)
		if err != nil {
			return nil, err
		}
		if faces == nil { // nobody has ever taken it apart, so it is only a block
			blocks = append(blocks, n)
			continue
		}
		for _, f := range faces {
			f.Around = slices.Clone(f.Around)
			for i, p := range f.Around {
				o := n.onto(Point{p[0], p[2]})
				f.Around[i] = form.Spot3{o[0], p[1], o[1]}
			}
			seen = append(seen, f)
		}
	}
	for _, n := range blocks {
		seen = append(seen, block(n.plan, 18)...)
	}
	var frame []Point
	for i, l := range all.Lots {
		if i == 0 {
			frame = l.Outline
		}
		if l.Home != nil || i == 0 && q.Home != "" {
			continue
		}
		for _, b := range l.Buildings {
			seen = append(seen, block(b.Outline, cmp.Or(b.High, 9*max(1, b.Floors)+6))...)
		}
	}
	fence := func(path []Point, high float64, color string) {
		high = cmp.Or(high, 4.5)
		for i := 1; i < len(path); i++ {
			a, b := path[i-1], path[i]
			seen = append(seen, form.Seen{Kind: "fence", Color: color, Around: []form.Spot3{{a[0], 0, a[1]}, {b[0], 0, b[1]}, {b[0], high, b[1]}, {a[0], high, a[1]}}})
		}
	}
	for _, f := range all.Fences {
		if f.From == "the map" {
			fence(f.Path, f.High, mapped)
		} else {
			fence(f.Path, f.High, theirs)
		}
	}
	for _, f := range all.own {
		fence(f.Path, f.High, ours)
	}
	if v.From == "above" {
		seen = append(seen, strips(seen)...)
	}
	look := sketch.View{From: v.From, At: v.At, Toward: v.Toward, Up: v.Up, Lens: v.Lens, Of: frame}
	if v.North {
		look.Turn = all.Turn
	}
	d, err := sketch.Draw(seen, frame, nil, look)
	if err != nil {
		return nil, err
	}
	return &homes.Sketch{PNG: d.PNG, Scale: d.Scale, Grid: d.Grid}, nil
}

// The fences of the homes next door, and those of the map: which is which has to be seen where two lots touch.
const ours, theirs, mapped = "#b98a58", "#c0392b", "#5b6472"

// strips are the fences as one sees them from above, where they would be no more than a line: a foot wide, over everything on the ground.
func strips(all []form.Seen) (out []form.Seen) {
	for _, f := range all {
		if f.Kind != "fence" || len(f.Around) < 2 {
			continue
		}
		// the two spots furthest apart are its ends
		var a, b Point
		far, high := 0.0, 0.0
		for i, p := range f.Around {
			high = max(high, p[1])
			for _, q := range f.Around[:i] {
				if d := math.Hypot(p[0]-q[0], p[2]-q[2]); d > far {
					far, a, b = d, Point{p[0], p[2]}, Point{q[0], q[2]}
				}
			}
		}
		if far < 0.5 {
			continue
		}
		u, w := (b[1]-a[1])/far/2, -(b[0]-a[0])/far/2
		out = append(out, form.Seen{Kind: "fence", Color: f.Color, Around: []form.Spot3{{a[0] + u, high + 1, a[1] + w}, {b[0] + u, high + 1, b[1] + w}, {b[0] - u, high + 1, b[1] - w}, {a[0] - u, high + 1, a[1] - w}}})
	}
	return out
}

// block is a building that nobody has drawn.
func block(q []Point, high float64) []form.Seen {
	top := form.Seen{Kind: "roof", Color: "#9a958c"}
	out := []form.Seen{}
	for i, a := range q {
		b := q[(i+1)%len(q)]
		top.Around = append(top.Around, form.Spot3{a[0], high, a[1]})
		out = append(out, form.Seen{Kind: "wall", Color: "#d8d2c6", Around: []form.Spot3{{a[0], 0, a[1]}, {b[0], 0, b[1]}, {b[0], high, b[1]}, {a[0], high, a[1]}}})
	}
	return append(out, top)
}

// standing are all fences of a home that stand there, also those that are only a line.
func (l *spared) standing(all []form.Fence, plain [][]Point) []form.Fence {
	out := slices.Clone(l.left(all))
	if l == nil || !l.Bare {
		for _, path := range plain {
			out = append(out, form.Fence{Kind: "fence", Path: path})
		}
	}
	return out
}

// outsideOf is what one sees of a home from the street, or nil if nobody has read it yet. Its fences are left out, as some may have no room
// there: see standing.
func (s *Service) outsideOf(ctx context.Context, id string, bare bool) ([]form.Seen, error) {
	file, err := s.file(ctx, id)
	if err != nil || file == nil {
		return nil, err
	}
	f, err := unpacked(file.Home)
	if err != nil {
		return nil, err
	}
	drawn, err := form.Read(f.drawing)
	if err != nil {
		return nil, bad(err)
	}
	var plan jsontext.Value
	if plan, _, err = drawn.Compile(); err != nil {
		return nil, err
	}
	all, err := drawn.Seen(plan)
	if err != nil {
		return nil, err
	}
	below := map[string]bool{}
	for _, b := range drawn.Buildings {
		for _, l := range b.Levels {
			below[l.ID] = l.Floor < 0
		}
	}
	all = slices.DeleteFunc(all, func(f form.Seen) bool {
		return below[f.Level] || f.Kind == "thing" && f.Level != "" || f.Kind == "fence" || bare && (f.Kind == "plant" || f.Kind == "ground")
	})
	for i := range all {
		all[i].Level = ""
	}
	return all, nil
}

// PutOnLot and TakeOffLot are for the AI what the card in Explore is for an admin.
func (s *Service) PutOnLot(ctx context.Context, who *accounts.Account, q homes.Looking) (*homes.Stood, error) {
	if !who.Runs() {
		return nil, errStaff
	}
	if err := web.Within("quarters", float64(q.Quarters), 0, 3); err != nil {
		return nil, err
	}
	q, err := s.meant(ctx, who, q)
	if err != nil {
		return nil, err
	}
	return s.PutUnclaimed(ctx, who.ID, q.Home, q.At, q.Quarters, q.Only)
}
func (s *Service) TakeOffLot(ctx context.Context, who *accounts.Account, id string) error {
	if !who.Runs() {
		return errStaff
	}
	return s.takeUnclaimed(ctx, who.ID, id)
}
