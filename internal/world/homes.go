package world

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"iter"
	"math"
	"net/http"
	"reflect"
	"slices"
	"sync"

	share "github.com/flagon-io/exoverse/content"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/form"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/owed"
	"github.com/flagon-io/exoverse/internal/web"
)

// Everybody has a home: a blueprint that stands somewhere, like any other, but the world is laid out from it for them. Places are kept
// as they lie on the map, with north up, and told to each player in steps and feet from their own home, turned the way it stands.

type solid struct {
	kind    string
	outline []Point
}

// UnmarshalJSON takes what it is and its outline. How high it is comes after that, and doesn't matter here.
func (s *solid) UnmarshalJSON(raw []byte) error {
	var all []jsontext.Value
	if err := json.Unmarshal(raw, &all); err != nil {
		return err
	}
	if len(all) < 2 {
		return errors.New("a solid without an outline")
	}
	return errors.Join(json.Unmarshal(all[0], &s.kind), json.Unmarshal(all[1], &s.outline))
}

// deck is the outline of something one stands on outside. How high it is comes after that, and doesn't matter here.
type deck []Point

func (d *deck) UnmarshalJSON(raw []byte) error {
	var all []jsontext.Value
	if err := json.Unmarshal(raw, &all); err != nil {
		return err
	}
	if len(all) == 0 {
		return errors.New("a deck without an outline")
	}
	return json.Unmarshal(all[0], (*[]Point)(d))
}

// drawn is what the server has to know of the plan of a home.
type drawn struct {
	Site struct {
		House []Point `json:"house"`
		// Lot is the one it was drawn on, if whoever drew it knew that.
		Lot []Point `json:"lot"`
		// More is every other building with walls of its own, like a garage that stands by itself.
		More     [][]Point    `json:"more"`
		Shed     []Point      `json:"shed"`
		Fences   [][]Point    `json:"fences"`
		Fencing  []form.Fence `json:"fencing"`
		Trees    [][]float64  `json:"trees"`
		Spruces  [][]float64  `json:"spruces"`
		Junipers [][]float64  `json:"junipers"`
		Shrubs   [][]float64  `json:"shrubs"`
		Solids   []solid      `json:"solids"`
		Sidewalk []Point      `json:"sidewalk"`
	} `json:"site"`
	House struct {
		Start [3]float64 `json:"start"`
		// Outside are the porches, the landings and the decks.
		Outside []deck `json:"outside"`
	} `json:"house"`
	Floors struct {
		Main struct {
			Things [][]jsontext.Value `json:"things"`
		} `json:"main"`
	} `json:"floors"`
	yard []Point
}

// apart is every building that stands by itself: garages and the shed.
func (d *drawn) apart() [][]Point {
	return slices.DeleteFunc(append(slices.Clone(d.Site.More), d.Site.Shed), func(q []Point) bool { return len(q) < 3 })
}

// beds are the flower beds and raised beds out there: what each is, its middle and its corners.
func (d *drawn) beds() (out []bed) {
	for _, t := range d.Floors.Main.Things {
		if b, ok := bedOf(t); ok {
			out = append(out, b)
		}
	}
	return
}

type bed struct {
	kind    string
	at      Point
	corners []Point
}

// bedOf reads one off a list of furniture: its kind, where, how large and how it is turned.
func bedOf(t []jsontext.Value) (b bed, ok bool) {
	if len(t) < 6 || json.Unmarshal(t[0], &b.kind) != nil || b.kind != "border" && b.kind != "garden" {
		return b, false
	}
	var n [5]float64
	for i := range n {
		if json.Unmarshal(t[i+1], &n[i]) != nil {
			return b, false
		}
	}
	b.at = Point{n[0], n[1]}
	sin, cos := math.Sincos(n[4] * math.Pi / 180)
	for _, c := range [][2]float64{{-1, -1}, {1, -1}, {1, 1}, {-1, 1}} {
		x, z := c[0]*n[2]/2, c[1]*n[3]/2
		b.corners = append(b.corners, Point{n[0] + x*cos - z*sin, n[1] + x*sin + z*cos})
	}
	return b, true
}

// plants are the spots of all that grows there, by the list they are in.
func (d *drawn) plants() map[string][]Point {
	out := map[string][]Point{}
	for list, all := range map[string][][]float64{"trees": d.Site.Trees, "spruces": d.Site.Spruces, "junipers": d.Site.Junipers, "shrubs": d.Site.Shrubs} {
		for _, p := range all {
			if len(p) > 1 {
				out[list] = append(out[list], Point{p[0], p[1]})
			}
		}
	}
	return out
}

// shelf says whether it is one of the starter homes, whatever somebody has done inside.
func (d *drawn) shelf() bool {
	return slices.ContainsFunc(starters(), func(s *drawn) bool { return slices.Equal(d.Site.House, s.Site.House) })
}

var starters = sync.OnceValue(func() (all []*drawn) {
	for _, h := range share.Starters {
		d, err := draw(h.Plan)
		if err != nil {
			panic(err) // it is built in
		}
		all = append(all, d)
	}
	return
})

func draw(raw []byte) (*drawn, error) {
	h := &drawn{}
	if err := json.Unmarshal(raw, h); err != nil {
		return nil, web.Broke("the plan of a home", err)
	}
	all := append(append([]Point{}, h.Site.House...), h.Site.Shed...)
	for _, f := range h.Site.Fences {
		all = append(all, f...)
	}
	for _, s := range h.Site.Solids {
		all = append(all, s.outline...)
	}
	for _, q := range h.Site.More {
		all = append(all, q...)
	}
	h.yard = geo.Around(all)
	return h, nil
}

// Anchor is where the home of a player is on earth, and what it is like. It never leaves the server.
type Anchor struct {
	geo.Anchor
	*drawn
	id    string // of its blueprint
	built int    // how often it was changed where it stands
	left  *spared
}

func (a Anchor) middle() LatLon { return a.ToEarth(geo.Middle(a.Site.House)) }

// anchorOf is where the home is that somebody lives in, or nil while they have none.
func (s *Service) anchorOf(ctx context.Context, who string) (*Anchor, error) {
	owner, err := s.LivesWith(ctx, who)
	if err != nil {
		return nil, err
	}
	return s.StandsAt(ctx, owner)
}

// StandsAt is where somebody's own house stands, whether they live in it now or not.
func (s *Service) StandsAt(ctx context.Context, who string) (*Anchor, error) {
	type row struct {
		ID, Tile, Version string
		X, Z, Turn        float64
		Built             int
		Spared            *spared
	}
	r, ok, err := database.One[row](ctx, s.db.Q(ctx), "SELECT b.id, b.tile, b.xmin::text, b.x, b.z, b.turn, b.built, b.spared FROM world.homes h JOIN world.blueprints b ON b.id = h.blueprint WHERE h.account = $1 AND b.tile IS NOT NULL", who)
	if !ok {
		return nil, err
	}
	t, ok := geo.ParseTile(r.Tile)
	if !ok {
		return nil, web.Broke("a home is on no tile", nil)
	}
	d, err := s.drawn(ctx, r.ID, r.Version)
	if err != nil {
		return nil, err
	}
	at := t.Frame(0).ToEarth(Point{r.X, r.Z})
	return &Anchor{geo.Anchor{Lat: at.Lat, Lon: at.Lon, Turn: -r.Turn}, d, r.ID, r.Built, r.Spared}, nil
}

// Anchor is the home of whoever asks.
func (s *Service) Anchor(ctx context.Context) (*Anchor, error) {
	return s.anchorOf(ctx, accounts.Asking(ctx))
}
func (s *Service) here(ctx context.Context) (Anchor, error) {
	a, err := s.Anchor(ctx)
	if err != nil {
		return Anchor{}, err
	}
	if a == nil {
		return Anchor{}, web.Refuse(http.StatusNotFound, "Your home has no place on the map yet")
	}
	return *a, nil
}

// PlanOf is that of somebody's own house, whether they live in it now or not.
func (s *Service) PlanOf(ctx context.Context, who string) (jsontext.Value, error) {
	raw, err := s.ownPlan(ctx, who)
	if err == nil && raw == nil {
		return share.Starter, nil
	}
	return raw, err
}

// ownPlan is the same, and nothing for whoever has no house of their own.
func (s *Service) ownPlan(ctx context.Context, who string) (jsontext.Value, error) {
	type row struct {
		Data   jsontext.Value
		Spared *spared
	}
	r, ok, err := database.One[row](ctx, s.db.Q(ctx), "SELECT b.data, CASE WHEN b.tile IS NOT NULL THEN b.spared END FROM world.homes h JOIN world.blueprints b ON b.id = h.blueprint WHERE h.account = $1", who)
	if err != nil || !ok {
		return nil, err
	}
	return r.Spared.off(r.Data)
}

// Placed is where one's home would stand: its outline and the way out of its front, in feet with north up from the spot that was
// asked about.
type Placed struct {
	Outline []Point `json:"outline"`
	Front   Point   `json:"front"`
	Share   float64 `json:"share"`
	// Why it can't stand there, in words; empty if it can. Yard: the house would fit, and what stands around it doesn't.
	Why  string `json:"why,omitzero"`
	Yard bool   `json:"yard,omitzero"`
	// Shedless: there is no room for the shed of a starter home, so it comes without.
	Shedless bool `json:"shedless,omitzero"`
	// Left is what of its fences and plants has no room there and is left out, in words.
	Left []string `json:"left,omitempty"`
	// Road: some of it stands on a street, as nothing near was free of it.
	Road bool `json:"road,omitzero"`
	// Plan is all of it without what is left out, for whoever draws it there. A starter home only has it where something is.
	Plan jsontext.Value `json:"plan,omitzero"`
	// Terms are what its lot costs whoever moves there, and whether that sets the one they have free.
	Terms *Terms `json:"terms,omitzero"`
	to    *place
	stays bool // it stands there already, and nothing about that changes
}

// ground is what there is at a spot on earth, for whoever wants to put a house there. All of it lies on the plan of its tile.
type ground struct {
	at         LatLon
	tile       Tile
	p          Point
	mine       []Point // the house that is on the map there
	street     *Point  // that of its address, if the map knows
	all, roads []land.Road
	buildings  []land.Building
	lot        []Point         // nil where nobody knows
	mapped     bool            // somebody measured the lot
	others     []land.Building // the houses on the lots around it
	bare       bool            // only the house is to stand there
}

// tilesBy is a tile, and then those beside it.
func tilesBy(t Tile) iter.Seq[Tile] {
	return func(yield func(Tile) bool) {
		for i := range 9 {
			if n, ok := t.Step([]int{0, -1, 1}[i%3], []int{0, -1, 1}[i/3]); ok && !yield(n) {
				return
			}
		}
	}
}

// plotAt is the lot at a spot, and the tile it belongs to: the one its middle is on, which may be the next. nil where nobody knows one.
func (s *Service) plotAt(ctx context.Context, at LatLon) (Tile, *land.Plot, error) {
	own := geo.TileOf(at)
	for t := range tilesBy(own) {
		v, err := s.view(ctx, nil, t)
		if err != nil {
			if t == own {
				return own, nil, gone("The map", err)
			}
			continue
		}
		p := t.Frame(0).ToPlan(at)
		if i := slices.IndexFunc(v.Plots, func(q land.Plot) bool { return geo.Inside(q.Outline, p) }); i >= 0 {
			return t, &v.Plots[i], nil
		}
	}
	return own, nil, nil
}

// housesBy are those of players on a tile and beside it, with their outlines on its plan.
func (s *Service) housesBy(ctx context.Context, own Tile) (out []Lot, err error) {
	all, err := s.lotsOf(ctx, slices.Collect(tilesBy(own)), func(Tile) float64 { return 0 })
	if err != nil {
		return nil, err
	}
	for t := range tilesBy(own) {
		for _, l := range all[t] {
			if t != own {
				l.Outline = geo.Map(l.Outline, func(p Point) Point { return own.Frame(0).ToPlan(t.Frame(0).ToEarth(p)) })
			}
			out = append(out, l)
		}
	}
	return
}

func (s *Service) groundAt(ctx context.Context, at LatLon) (*ground, error) {
	g := &ground{at: at, tile: geo.TileOf(at)}
	t, frame := g.tile, g.tile.Frame(0)
	m, err := s.read(ctx, geo.Anchor{}, t)
	if err != nil {
		return nil, gone("The map", err)
	}
	g.buildings = m.Buildings
	g.p = frame.ToPlan(at)
	best := 60.0
	for _, b := range m.Buildings {
		if geo.Inside(b.Outline, g.p) {
			g.mine, g.street = b.Outline, b.Front
			break
		}
		if far := geo.Dist(geo.Middle(b.Outline), g.p); far < best {
			best, g.mine, g.street = far, b.Outline, b.Front
		}
	}
	// also a street that runs just over the edge of the tile
	next, _ := s.beside(Anchor{}, t)
	g.all = append(slices.Clone(m.Roads), next...)
	// a front door is on a street, and not on the alley behind the house
	g.roads = slices.DeleteFunc(slices.Clone(g.all), func(r land.Road) bool { return r.Kind == "lane" })
	if near, ok := land.NearestRoad(g.roads, g.p); !ok || near.Far > 300 {
		g.roads = g.all
	}
	s.measured(ctx, at, tilesBy(t))
	on, lot, err := s.plotAt(ctx, at)
	if err != nil {
		return nil, err
	}
	if lot != nil {
		_, g.mapped = s.maps.Lots(ctx, on)
		g.lot = geo.Map(lot.Outline, func(p Point) Point { return frame.ToPlan(on.Frame(0).ToEarth(p)) })
	}
	for _, b := range m.Buildings {
		mid := geo.Middle(b.Outline)
		if b.Kind != "roof" && !(g.mine != nil && geo.Inside(g.mine, mid)) && !(g.lot != nil && geo.Inside(g.lot, mid)) {
			g.others = append(g.others, b)
		}
	}
	return g, nil
}

// out is how many feet something sticks out of the lot.
func (g *ground) out(q []Point) (far float64) {
	if g.lot == nil {
		return 0
	}
	for i, p := range q {
		to := q[(i+1)%len(q)]
		n := max(1, int(geo.Dist(p, to)/3))
		for k := range n {
			f := float64(k) / float64(n)
			at := Point{p[0] + (to[0]-p[0])*f, p[1] + (to[1]-p[1])*f}
			if geo.Inside(g.lot, at) {
				continue
			}
			near := math.Inf(1)
			for j, a := range g.lot {
				on, _ := geo.OnLine(a, g.lot[(j+1)%len(g.lot)], at)
				near = min(near, geo.Dist(on, at))
			}
			far = max(far, near)
		}
	}
	return far
}

// hits says whether something stands in the house of somebody else.
func (g *ground) hits(q []Point) bool {
	return slices.ContainsFunc(g.others, func(b land.Building) bool { return geo.Close(q, b.Outline, 0) })
}

// slack is how far over the line is still fine. A map of the lots is never exact, and lots that were worked out are only a guess.
func (g *ground) slack() float64 {
	if g.mapped {
		return 2
	}
	return 4
}
func (g *ground) holds(house []Point) bool { return g.out(house) <= g.slack() && !g.hits(house) }

// lay puts a plan on the lot: over the house that is on the map there, or in the middle, with its front to the street. If it doesn't
// fit that way it is moved over, as little as it takes. quarters: how many quarter turns on from there somebody wants it.
func (g *ground) lay(plan *drawn, quarters int) *Placed {
	spot, share := g.first(plan)
	out := g.beside(plan, spot, quarters)
	out.Share = share
	return out
}

// first is where a plan would go if there was room for anything, and how much of the house on the map it covers there.
func (g *ground) first(plan *drawn) (spot Spot, share float64) {
	p, street := g.p, g.street
	mid := geo.Middle(plan.Site.House)
	if g.mine != nil {
		p = geo.Middle(g.mine)
		if road, ok := land.Facing(g.roads, g.buildings, p); ok && street == nil {
			street = &road.At
		}
		spot, share = land.Fit(plan.Site.House, g.mine, land.Lie(g.all, p), street)
		// a house from the shelf has no shape to go by, so all that counts is the way it faces
		if plan.shelf() && street != nil {
			best := math.Inf(-1)
			var most int
			for q := range 4 {
				f := geo.Turned(0, 0, spot.Turn+float64(q)*90, Point{0, 1})
				if d := f[0]*(street[0]-p[0]) + f[1]*(street[1]-p[1]); d > best+1 {
					best, most = d, q
				}
			}
			spot = spun(spot, mid, most)
		}
	} else {
		if road, ok := land.Facing(g.roads, g.buildings, p); ok {
			spot.Turn = math.Atan2(-(road.At[0]-p[0]), road.At[1]-p[1]) * 180 / math.Pi
		}
		o := geo.Turned(0, 0, spot.Turn, mid)
		spot.X, spot.Z = p[0]-o[0], p[1]-o[1]
	}
	q := g.own(plan, spot)
	if q == 0 {
		return spot, share
	}
	turned := spun(spot, mid, q)
	if g.mine != nil {
		// laid over the house once more, now that it is known which way that looks
		f := geo.Turned(0, 0, turned.Turn, Point{0, 100})
		if s, n := land.Fit(plan.Site.House, g.mine, land.Lie(g.all, p), &Point{p[0] + f[0], p[1] + f[1]}); math.Cos((s.Turn-turned.Turn)*math.Pi/180) > 0.9 {
			return s, n
		}
	}
	return turned, share
}

// own is how many quarter turns on a plan lies on the lot it was drawn on: with a street on two sides of a house, the shape of its lot
// tells the front from the back. None if it was drawn without one, for another one, or if the lot is much the same all around.
func (g *ground) own(plan *drawn, spot Spot) (turn int) {
	if len(g.lot) < 3 || len(plan.Site.Lot) < 3 {
		return 0
	}
	mid := geo.Middle(plan.Site.House)
	best := 0.0
	for q := range 4 {
		n := land.Shared(geo.Map(plan.Site.Lot, spun(spot, mid, q).Put), g.lot, 2)
		if q == 0 {
			best = max(0.6, n+0.1)
		} else if n > best {
			best, turn = n, q
		}
	}
	return turn
}

// spun is a spot so many quarter turns on, around the middle of what stands there.
func spun(spot Spot, mid Point, quarters int) Spot {
	if quarters != 0 {
		c := spot.Put(mid)
		spot.Turn += float64(quarters) * 90
		o := geo.Turned(0, 0, spot.Turn, mid)
		spot.X, spot.Z = c[0]-o[0], c[1]-o[1]
	}
	return spot
}

// beside puts a plan at a spot, turned, or as close to it as there is room.
func (g *ground) beside(plan *drawn, spot Spot, quarters int) *Placed {
	spot = spun(spot, geo.Middle(plan.Site.House), quarters)
	fits := func(s Spot) bool {
		return g.holds(geo.Map(plan.Site.House, s.Put)) && !slices.ContainsFunc(plan.Site.More, func(q []Point) bool { return !g.holds(geo.Map(q, s.Put)) })
	}
	onRoad := func(s Spot) bool { return g.onRoad(plan, s) }
	// off the street if there is a place for it, and on it only if there is none
	wishes := []func(Spot) bool{func(s Spot) bool { return fits(s) && !onRoad(s) }, fits}
	// One that isn't drawn after a house that stands there has no reason to be over the line at all, and neither has its porch. Best of all
	// there is some lawn in front of that as well, where whoever steps out of the door stands.
	if g.mine == nil || plan.shelf() {
		within := func(s Spot, lawn bool) bool {
			all := [][]Point{plan.Site.House}
			for _, d := range plan.House.Outside {
				all = append(all, d)
			}
			if lawn {
				all = append(all, []Point{{plan.House.Start[0], plan.House.Start[1]}})
			}
			return fits(s) && !onRoad(s) && !slices.ContainsFunc(all, func(q []Point) bool {
				q = geo.Map(q, s.Put)
				return g.out(q) > 0.5 || g.blocks(q)
			})
		}
		wishes = append([]func(Spot) bool{func(s Spot) bool { return within(s, true) }, func(s Spot) bool { return within(s, false) }}, wishes...)
	}
	first := spot
	for _, wanted := range wishes {
		next, good := nearest(first, wanted)
		if good {
			spot = next
			break
		}
	}
	out := g.standsAt(plan, spot)
	out.Road = onRoad(spot)
	return out
}

// standsAt is how a plan stands at a spot, whether it can or not.
func (g *ground) standsAt(plan *drawn, spot Spot) *Placed {
	out := &Placed{}
	out.Why, out.Yard = g.wrong(plan, spot)
	mid, frame := geo.Middle(plan.Site.House), g.tile.Frame(0)
	from := geo.Anchor{Lat: g.at.Lat, Lon: g.at.Lon}
	onto := func(p Point) Point { return geo.Tenths(from.ToPlan(frame.ToEarth(spot.Put(p)))) }
	out.Outline = geo.Map(plan.Site.House, onto)
	c, f := onto(mid), onto(Point{mid[0], mid[1] + 40})
	out.Front = Point{f[0] - c[0], f[1] - c[1]}
	out.to = &place{tile: g.tile, spot: spot, left: g.spares(plan, spot)}
	out.Left = out.to.left.say(plan)
	return out
}

// stays is a home where it stands already. The old spot wins over every rule that came later, also if the home has changed since.
func (g *ground) stays(plan *drawn, old *Anchor) *Placed {
	p := g.standsAt(plan, g.spotOf(old))
	p.stays = true
	// nobody has to move because the map has become more exact since, nor gets stuck with a home that can't be changed for it
	if p.Why != "" && (slices.Equal(plan.yard, old.yard) || g.noFarther(plan, p.to.spot, g.strays(old.drawn, p.to.spot))) {
		p.Why, p.Yard = "", false
	}
	// and what stood there stays as well
	if reflect.DeepEqual(plan.Site.Fencing, old.Site.Fencing) && reflect.DeepEqual(plan.plants(), old.plants()) && reflect.DeepEqual(plan.beds(), old.beds()) {
		p.to.left = old.left
		p.Left = p.to.left.say(plan)
	}
	return p
}

// strays is how many feet each part of a home sticks out of its lot, and whether it stands in the house next door: the house, the other
// buildings, the yard.
type strays struct {
	Far [3]float64 `json:"far"`
	Hit [3]bool    `json:"hit"`
}

func (g *ground) strays(d *drawn, spot Spot) (out strays) {
	for i, all := range [][][]Point{{d.Site.House}, d.Site.More} {
		for _, q := range all {
			q = geo.Map(q, spot.Put)
			out.Far[i], out.Hit[i] = max(out.Far[i], g.out(q)), out.Hit[i] || g.hits(q)
		}
	}
	out.Far[2], out.Hit[2] = g.yard(d, spot)
	return
}

// noFarther is whether nothing of a home strays farther there than it did.
func (g *ground) noFarther(plan *drawn, spot Spot, was strays) bool {
	now := g.strays(plan, spot)
	for i := range now.Far {
		if now.Far[i] > max(g.slack(), was.Far[i]+0.5) || now.Hit[i] && !was.Hit[i] {
			return false
		}
	}
	return true
}

// again is a home back at the spot where it stood last, or nil if that won't do any more. Over the line is fine as far as it was before.
func (g *ground) again(plan *drawn, stood *place) *Placed {
	at := g.onto(*stood)
	p := g.standsAt(plan, at)
	if p.Why != "" {
		if stood.over == nil || !g.noFarther(plan, at, *stood.over) {
			return nil
		}
		p.Why, p.Yard = "", false
	}
	return p
}
func (g *ground) spotOf(old *Anchor) Spot {
	o := g.tile.Frame(0).ToPlan(LatLon{Lat: old.Lat, Lon: old.Lon})
	return Spot{X: o[0], Z: o[1], Turn: -old.Turn}
}

// onto is a place on the plan of this tile.
func (g *ground) onto(at place) Spot {
	if at.tile == g.tile {
		return at.spot
	}
	o := g.tile.Frame(0).ToPlan(at.tile.Frame(0).ToEarth(Point{at.spot.X, at.spot.Z}))
	return Spot{X: o[0], Z: o[1], Turn: at.spot.Turn}
}

// back is how a home stands on the ground that was picked: where it stands already or did last, if that is this ground, and else laid anew.
func (g *ground) back(id string, plan *drawn, old *Anchor, stood *place, quarters int) *Placed {
	now := old != nil && old.id == id
	var spot Spot
	switch {
	case now:
		spot = g.spotOf(old)
	case stood != nil:
		spot = g.onto(*stood)
	default:
		return g.lay(plan, quarters)
	}
	if !g.same(plan, spot) {
		return g.lay(plan, quarters)
	}
	if quarters != 0 {
		return g.beside(plan, spot, quarters)
	}
	if now {
		return g.stays(plan, old)
	}
	if p := g.again(plan, stood); p != nil {
		return p
	}
	return g.lay(plan, 0)
}

// same is whether a home at a spot stands on the ground that was picked. On a lot as large as a park somebody may well want it elsewhere.
// Where no lot is known it is the same one if either is in the middle of the other: the houses of a row touch.
func (g *ground) same(plan *drawn, spot Spot) bool {
	first, _ := g.first(plan)
	mid := geo.Middle(plan.Site.House)
	put := func(s Spot) []Point { return geo.Map(plan.Site.House, s.Put) }
	stands := put(spot)
	if g.lot != nil {
		return geo.Inside(g.lot, spot.Put(mid)) && geo.Close(stands, put(first), 100)
	}
	for _, s := range []Spot{first, g.beside(plan, first, 0).to.spot} {
		if geo.Inside(stands, s.Put(mid)) || geo.Inside(put(s), spot.Put(mid)) {
			return true
		}
	}
	return geo.Inside(stands, g.p)
}

// nearest is the closest spot to this one that will do, up to 45 feet away.
func nearest(spot Spot, good func(Spot) bool) (Spot, bool) {
	if good(spot) {
		return spot, true
	}
	for far := 1.0; far <= 45; far += 2 {
		for i := range 16 {
			next := spot
			next.X += far * math.Cos(float64(i)*math.Pi/8)
			next.Z += far * math.Sin(float64(i)*math.Pi/8)
			if good(next) {
				return next, true
			}
		}
	}
	return spot, false
}

// onRoad is whether a building of the plan would stand on a street. A driveway ends at a house, and what runs over or under it is no matter.
func (g *ground) onRoad(plan *drawn, spot Spot) bool {
	return slices.ContainsFunc(append([][]Point{plan.Site.House}, plan.Site.More...), func(q []Point) bool { return g.blocks(geo.Map(q, spot.Put)) })
}

// blocks is whether any of an outline is on a street.
func (g *ground) blocks(q []Point) bool {
	for _, r := range g.all {
		if r.Kind != "street" && r.Kind != "main" || r.Over != nil {
			continue
		}
		for i := 1; i < len(r.Line); i++ {
			a, b := r.Line[i-1], r.Line[i]
			if geo.Inside(q, a) || geo.Inside(q, b) || alongside(q, a, b) < r.Width/2 {
				return true
			}
		}
	}
	return false
}

// alongside is how far an outline is from a line, to within a foot or so.
func alongside(q []Point, a, b Point) float64 {
	best := math.Inf(1)
	for i, p := range q {
		to := q[(i+1)%len(q)]
		n := max(1, math.Ceil(geo.Dist(p, to)/2))
		for k := range int(n) {
			f := float64(k) / n
			c := Point{p[0] + (to[0]-p[0])*f, p[1] + (to[1]-p[1])*f}
			at, _ := geo.OnLine(a, b, c)
			best = min(best, geo.Dist(at, c))
		}
	}
	return best
}

// layStarter puts a starter home on the lot, without its shed if only that is in the way.
func (g *ground) layStarter(h share.Home, quarters int) (*Placed, []byte, error) {
	whole, err := draw(h.Plan)
	if err != nil {
		return nil, nil, err
	}
	p := g.lay(whole, quarters)
	if !p.Yard {
		return p, h.Plan, nil
	}
	less, err := draw(h.Shedless)
	if err != nil {
		return nil, nil, err
	}
	p = g.lay(less, quarters)
	p.Shedless = true
	return p, h.Shedless, nil
}

// wrong is why a plan can't stand somewhere, in words, or nothing. yard: the house could, and what is around it can't.
func (g *ground) wrong(plan *drawn, spot Spot) (why string, yard bool) {
	house := geo.Map(plan.Site.House, spot.Put)
	if !g.holds(house) {
		size := extent(plan.Site.House)
		why = fmt.Sprintf("This house is too big for this lot. It is %.0f feet wide and %.0f deep", size[0], size[1])
		if far := g.out(house); far > g.slack() {
			return fmt.Sprintf("%s, and sticks out by %.0f.", why, math.Ceil(far)), false
		}
		return why + ", and stands in the house next door.", false
	}
	for _, q := range plan.Site.More {
		if q = geo.Map(q, spot.Put); g.holds(q) {
			continue
		}
		if far := g.out(q); far > g.slack() {
			return fmt.Sprintf("The house fits, and another building of it sticks out by %.0f feet.", math.Ceil(far)), false
		}
		return "The house fits, and another building of it stands in the house next door.", false
	}
	switch far, hit := g.yard(plan, spot); {
	case hit:
		return "The house fits, and its yard stands in the house next door.", true
	case far > 0:
		return fmt.Sprintf("The house fits, and its fences or its yard run %.0f feet over the line.", math.Ceil(far)), true
	}
	return "", false
}

// yard is how far the plain fences, the shed and what else stands around a house run over the line, 0 if it is close enough, and whether
// any of it stands in another house. A fence is on the line by nature, and often a few feet beyond.
// One that was drawn in the Editor is no reason to refuse a home: what has no room of it is left out.
func (g *ground) yard(plan *drawn, spot Spot) (far float64, hit bool) {
	parts := [][]Point{plan.Site.Shed}
	if !g.bare {
		parts = append(parts, plan.Site.Fences...)
		for _, o := range plan.Site.Solids {
			parts = append(parts, o.outline)
		}
	}
	for _, q := range parts {
		if len(q) < 2 {
			continue
		}
		q = geo.Map(q, spot.Put)
		far, hit = max(far, g.out(q)), hit || g.hits(q)
	}
	if far <= g.slack()+near {
		far = 0
	}
	return
}

// tryHome is how a home of somebody would stand on the lot at a spot.
func (s *Service) tryHome(ctx context.Context, who, id string, plan *drawn, at LatLon, quarters int) (*Placed, error) {
	old, err := s.StandsAt(ctx, who)
	if err != nil {
		return nil, err
	}
	r, _, err := database.One[struct{ Stood *stood }](ctx, s.db.Q(ctx), "SELECT stood FROM world.blueprints WHERE id = $1 AND account = $2", id, who)
	if err != nil {
		return nil, err
	}
	g, err := s.groundAt(ctx, at)
	if err != nil {
		return nil, err
	}
	return g.back(id, plan, old, r.Stood.place(), quarters), nil
}

// asks adds what the lot costs that a house would stand on, and says no if it is somebody's.
func (s *Service) asks(ctx context.Context, who *accounts.Account, plan *drawn, p *Placed) error {
	if p.to == nil {
		return nil
	}
	mid := p.to.tile.Frame(0).ToEarth(geo.Middle(geo.Map(plan.Site.House, p.to.spot.Put)))
	on, lot, err := s.plotAt(ctx, mid)
	if err != nil {
		return err
	}
	if lot == nil { // where nobody knows of any lot there is none to pay for
		c, ok, err := database.One[claim](ctx, s.db.Q(ctx), claimColumns+"WHERE account = $1", who.ID)
		p.Terms = &Terms{Leaves: ok && !c.holds(mid)}
		return err
	}
	t, _, _, err := s.terms(ctx, who, *lot, on.Frame(0))
	if err != nil {
		return err
	}
	p.Terms = &t
	held, err := s.claimed(ctx, lot.ID)
	if held != nil && held.Account != who.ID && p.Why == "" {
		p.Why = "This lot is somebody’s."
	}
	return err
}

// MoveIn makes a blueprint of somebody's their home, on the lot at a spot, and the lot theirs, for what is in the till. The lot they had is
// anybody's from then on. price: what they were told it costs.
func (s *Service) MoveIn(ctx context.Context, till *owed.Till, who *accounts.Account, id string, at LatLon, quarters, price int) (*Placed, error) {
	raw, err := s.Blueprint(ctx, id)
	if err != nil {
		return nil, err
	}
	// one that came before this was asked is asked now
	if _, err := read(raw); err != nil {
		return nil, err
	}
	plan, err := draw(raw)
	if err != nil {
		return nil, err
	}
	p, err := s.tryHome(ctx, who.ID, id, plan, at, quarters)
	if err != nil {
		return nil, err
	}
	if p.Why != "" {
		return nil, web.Refuse(http.StatusConflict, "%s", p.Why)
	}
	// the lots are drawn before anything is locked: their map may have to be fetched first
	outline := geo.Map(plan.Site.House, p.to.spot.Put)
	mid := p.to.tile.Frame(0).ToEarth(geo.Middle(outline))
	on, lot, err := s.plotAt(ctx, mid)
	if err != nil {
		return nil, err
	}
	over, err := s.strayed(ctx, who.ID, id)
	if err != nil {
		return nil, err
	}
	return p, s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.hold(ctx, who.ID); err != nil {
			return err
		}
		if err := s.owns(ctx, who.ID, "can move it. Move out first, and pick a place of your own"); err != nil {
			return err
		}
		old, err := s.StandsAt(ctx, who.ID)
		if err != nil {
			return err
		}
		lots, err := s.housesBy(ctx, p.to.tile)
		if err != nil {
			return err
		}
		for _, l := range lots {
			if l.Who != nil && l.ID != id && (old == nil || l.ID != old.id) && geo.Close(l.Outline, outline, 1) {
				return web.Refuse(http.StatusConflict, "There is a house of somebody’s already")
			}
		}
		if p.stays && (old == nil || old.id != id) {
			return errBusy
		}
		if old == nil || old.id != id {
			if err := s.readyToLive(ctx, who.ID, id); err != nil {
				return err
			}
		}
		// the lot one moves off goes back to everybody
		if lot != nil {
			_, err = s.claim(ctx, till, who, on, 0, *lot, price)
		} else if !p.stays {
			// where nobody knows of a lot there is none that was picked for anybody
			if err := byAddress(who); err != nil {
				return err
			}
			err = s.letGo(ctx, who.ID, mid)
		}
		if err != nil {
			return err
		}
		if !p.stays {
			if err := s.put(ctx, id, p.to); err != nil {
				return err
			}
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO world.homes (account, blueprint) VALUES ($1, $2) ON CONFLICT (account) DO UPDATE SET blueprint = excluded.blueprint", who.ID, id); err != nil {
			return err
		}
		// what was built in the game was open to everybody once, and a home isn't
		if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET open = open AND NOT data ? 'craft' WHERE id = $1", id); err != nil {
			return err
		}
		if old != nil && old.id != id {
			if err := s.unstand(ctx, old.id, over); err != nil {
				return err
			}
			// a starter that nobody ever did anything to is of no use to anybody. Any other home goes back into the Editor
			as, err := s.untouched(ctx, old.id)
			if err != nil {
				return err
			}
			if as {
				if err := s.removeBlueprint(ctx, old.id); err != nil {
					return err
				}
			}
		}
		if err := s.Inside.Adopt(ctx, who.ID, id); err != nil {
			return err
		}
		// everybody who lives there comes along, and what they told from the old front door stays behind
		all, err := s.Everybody(ctx, who.ID)
		if err != nil {
			return err
		}
		for _, one := range all {
			if err := s.resettled(ctx, one, nil); err != nil {
				return err
			}
		}
		return s.livesInHouse(ctx, who.ID)
	})
}

// strayed is how far somebody's home stands over the line, for when another one takes its place. nil if it is that one, or nobody knows.
func (s *Service) strayed(ctx context.Context, who, next string) (*strays, error) {
	old, err := s.StandsAt(ctx, who)
	if err != nil || old == nil || old.id == next {
		return nil, err
	}
	g, err := s.groundAt(ctx, old.middle())
	if err != nil {
		return nil, err
	}
	out := g.strays(old.drawn, g.spotOf(old))
	return &out, nil
}

// unstand takes a home out of the world and into the Editor, and writes down where it stood, for when it comes back. What waited to be put
// there is simply how it is now.
func (s *Service) unstand(ctx context.Context, id string, over *strays) error {
	if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET stood = jsonb_build_object('tile', tile, 'x', x, 'z', z, 'turn', turn, 'over', $2::jsonb) WHERE id = $1", id, over); err != nil {
		return err
	}
	if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET data = ahead, off = coalesce(ahead_off, off), whole = CASE WHEN ahead ? 'craft' THEN NULL ELSE coalesce(ahead_whole, whole) END, ahead = NULL, ahead_off = NULL, ahead_whole = NULL WHERE id = $1 AND ahead IS NOT NULL", id); err != nil {
		return err
	}
	return s.put(ctx, id, nil)
}

// livesIn says whether a blueprint is somebody's home.
func (s *Service) livesIn(ctx context.Context, id string) (is bool, err error) {
	err = s.db.Q(ctx).QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM world.homes WHERE blueprint = $1)", id).Scan(&is)
	return
}

// HasHome says whether somebody has a home that their world is laid out from: their own, or one they live in with somebody.
func (s *Service) HasHome(ctx context.Context, who string) (bool, error) {
	owner, err := s.LivesWith(ctx, who)
	if err != nil {
		return false, err
	}
	return s.hasOwn(ctx, owner)
}
func (s *Service) hasOwn(ctx context.Context, who string) (is bool, err error) {
	err = s.db.Q(ctx).QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM world.homes WHERE account = $1)", who).Scan(&is)
	return
}

// Lies is how somebody's world lies on the map: the tile their home is on, how far their plan is turned from north up, and how high the
// ground is there, in feet over the sea. nil while they have no home, or none that
// they may play from.
func (s *Service) Lies(ctx context.Context, who string) (*homes.Lie, error) {
	if of, err := s.who.Get(ctx, who); err != nil || of == nil {
		return nil, err
	} else if is, err := s.mustMove(ctx, of); err != nil || is {
		return nil, err
	}
	a, err := s.anchorOf(ctx, who)
	if a == nil {
		return nil, err
	}
	return &homes.Lie{On: tileOf(*a), Turn: a.Turn, High: s.high(a.middle(), 0) * feet}, nil
}
