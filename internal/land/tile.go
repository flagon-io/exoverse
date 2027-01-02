package land

import (
	"cmp"
	"encoding/json/jsontext"
	"math"
	"regexp"
	"slices"
	"strings"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/geo"
)

type Building struct {
	// Pumps is where those of its gas station are: that is where its door is.
	Pumps   *Point  `json:"pumps,omitzero"`
	ID      int64   `json:"id"`
	Outline []Point `json:"outline"`
	Kind    string  `json:"kind"` // house, shed, roof or hall
	Levels  float64 `json:"levels,omitzero"`
	// Front is where the street of its address runs past it.
	Front *Point `json:"front,omitzero"`
	// Drive is where its driveway ends, if the map has it.
	Drive *Point `json:"drive,omitzero"`
	// Trade is what is sold there.
	Trade Trade `json:"trade,omitzero"`
	// Bureau is the number of the one under it, for a gas station.
	Bureau string `json:"bureau,omitzero"`
	// Sign is what it says over the door (whose.go), Look how people build around there, and Joined that it shares a corner with another.
	Sign   int    `json:"sign,omitzero"`
	Look   string `json:"look,omitzero"`
	Joined bool   `json:"joined,omitzero"`
	// Row is all of the shops in its building, if it is one of several.
	Row *Row `json:"row,omitzero"`
	// Is is what it really is, and Sure how sure that is, from 1 to 3 (what.go).
	Is   string `json:"is,omitzero"`
	Sure int    `json:"sure,omitzero"`
	Looks
	// Holes are courtyards.
	Holes [][]Point `json:"holes,omitempty"`
	// Parts are what stands there, where the outline is only the ground all of it covers.
	Parts []Part `json:"parts,omitempty"`
	// Made is the real one, as its file says it: see internal/maps/modeled.go. Only the client reads it.
	Made jsontext.Value `json:"made,omitzero"`
}
type Road struct {
	Line  []Point `json:"line"`
	Width float64 `json:"width"`
	Kind  string  `json:"kind"` // street, main, lane or walk
	Over  *Over   `json:"over,omitzero"`
	Soft  bool    `json:"soft,omitzero"` // gravel or bare earth
	Name  string  `json:"name,omitzero"`
	One   int     `json:"one,omitzero"`   // for cars only one way: 1 along its line, -1 against it
	Round bool    `json:"round,omitzero"` // the circle at the end of a street, where cars turn around
	Aisle bool    `json:"aisle,omitzero"` // between the stalls of a parking lot
	Steps bool    `json:"steps,omitzero"`
	// Tread is how long each of those steps is, where the map has counted them.
	Tread float64 `json:"tread,omitzero"`
	// Rail is whether they have a handrail: 1 if the map says so, -1 if it says there is none.
	Rail int `json:"rail,omitzero"`
	// Slide is a ramp beside the steps, for whoever pushes something.
	Slide bool `json:"slide,omitzero"`
	// Rolls is a walkway for bicycles or wheelchairs, which is never stairs, however steep it is.
	Rolls bool `json:"rolls,omitzero"`
}

// Channel is what runs in a bed of its own: a canal, a river, a ditch. Dry: only after rain.
type Channel struct {
	Line  []Point `json:"line"`
	Width float64 `json:"width"`
	Dry   bool    `json:"dry,omitzero"`
}
type Area struct {
	Kind    string  `json:"kind"` // water, pool, court, sand, parking, or what coverOf says
	Outline []Point `json:"outline"`
}
type Tile struct {
	Buildings []Building `json:"buildings"`
	Roads     []Road     `json:"roads"`
	Areas     []Area     `json:"areas"`
	// Channels: the water of these is among the areas too, piece by piece.
	Channels []Channel `json:"channels"`
	Trees    []Point   `json:"trees"`
	// Drives are the driveways the map has, from the street to a house.
	Drives [][]Point `json:"drives,omitempty"`
	// Beside has streets of the tiles around it that come close.
	Beside []Road `json:"beside,omitempty"`
	// Barriers are cut off at the edge of the tile. Gates are the ways through them.
	Barriers []Barrier `json:"barriers,omitempty"`
	Gates    []Gate    `json:"gates,omitempty"`
	Rails    []Rail    `json:"rails,omitempty"`
	Things   []Thing   `json:"things,omitempty"`
}

type width struct {
	feet float64
	kind string
}

var widths = map[string]width{"motorway": {60, "main"}, "trunk": {56, "main"}, "primary": {52, "main"}, "secondary": {46, "main"}, "tertiary": {38, "main"}, "residential": {30, "street"}, "unclassified": {30, "street"}, "living_street": {24, "street"}, "service": {14, "lane"}, "track": {10, "lane"}, "footway": {5, "walk"}, "path": {5, "walk"}, "cycleway": {8, "walk"}, "pedestrian": {10, "walk"}, "steps": {6, "walk"}, "bridleway": {6, "walk"}, "motorway_link": {24, "main"}, "trunk_link": {24, "main"}, "primary_link": {22, "main"}, "secondary_link": {20, "main"}, "tertiary_link": {20, "main"}}
var railKinds = map[string]string{"rail": "rail", "narrow_gauge": "rail", "light_rail": "rail", "funicular": "rail", "tram": "tram"}
var runs = map[string]float64{"river": 44, "canal": 20, "stream": 8, "ditch": 5, "drain": 5}
var (
	softGround = regexp.MustCompile(`^(unpaved|gravel|fine_gravel|compacted|dirt|earth|ground|grass|sand|pebblestone|woodchips|mud|rock)`)
	trail      = regexp.MustCompile(`(?i)\b(trail|canal|path|greenway|towpath)\b`)
	public     = regexp.MustCompile(`school|church|retail|commercial|industrial`)
	lived      = regexp.MustCompile(`^(house|detached|terrace|apartments|residential|garages?|shed)$`)
	feetSign   = regexp.MustCompile(`'|ft`)
	noName     = regexp.MustCompile(`[^a-z0-9]+`)
)

const (
	edge       = 1.6 // beside a street, in feet: the gutter and the curb,
	grass      = 5.0 // the grass behind them,
	halfWalk   = 2.5 // and half a sidewalk
	alongWater = 75.0
	rural      = 24.0 // feet: two lanes, and nothing beside them
)

// ribbon is the water along a line, a piece for each stretch, which meet at the corners without a gap.
func ribbon(line []Point, half float64) [][]Point {
	n := len(line)
	ways := make([]Point, n-1)
	for i := range ways {
		l := geo.Dist(line[i+1], line[i])
		if l == 0 {
			l = 1
		}
		ways[i] = Point{(line[i+1][0] - line[i][0]) / l, (line[i+1][1] - line[i][1]) / l}
	}
	out := make([]Point, n)
	for i := range line {
		a, c := ways[max(0, i-1)], ways[min(n-2, i)]
		x, z := a[0]+c[0], a[1]+c[1]
		l := math.Hypot(x, z)
		if l < 0.8 { // it all but turns around
			out[i] = Point{-c[1] * half, c[0] * half}
		} else {
			out[i] = Point{-z / l * half * (2 / l), x / l * half * (2 / l)}
		}
	}
	var all [][]Point
	for i := 1; i < n; i++ {
		o, p, u, v := line[i-1], line[i], out[i-1], out[i]
		all = append(all, geo.Clockwise([]Point{{o[0] + u[0], o[1] + u[1]}, {p[0] + v[0], p[1] + v[1]}, {p[0] - v[0], p[1] - v[1]}, {o[0] - u[0], o[1] - u[1]}}))
	}
	return all
}

// wide is how wide a big road is, by its lanes if the map has them.
func wide(t Tags) float64 {
	if w := number(t["width"]) * 3.28084; t["highway"] == "steps" && w >= 3 && w <= 60 {
		return w
	}
	usual := widths[t["highway"]]
	lanes := whole(t["lanes"])
	if usual.kind != "main" || lanes <= 0 || lanes >= 13 {
		return usual.feet
	}
	by := lanes*11.5 + 10
	if t["oneway"] == "yes" {
		by = lanes*11.5 + 7
	}
	if math.Abs(by-usual.feet) > 4 {
		return by
	}
	return usual.feet
}

// oneWay says whether cars may only go one way along a street, and which.
func oneWay(t Tags) int {
	switch {
	case oneOf(t["oneway"], "-1", "reverse"):
		return -1
	case oneOf(t["oneway"], "yes", "true", "1"):
		return 1
	case t["oneway"] == "" && (oneOf(t["junction"], "roundabout", "circular") || t["highway"] == "motorway"):
		return 1
	}
	return 0
}
func nearestOn(line []Point, p Point) (Point, float64) {
	at, far := line[0], math.Inf(1)
	for i := 1; i < len(line); i++ {
		on, _ := geo.OnLine(line[i-1], line[i], p)
		if d := geo.Dist(on, p); d < far {
			at, far = on, d
		}
	}
	return at, far
}
func plain(s string) string {
	return strings.TrimSpace(noName.ReplaceAllString(strings.ToLower(s), " "))
}

// rings joins pieces of an outline end to end. What doesn't close is left out.
func rings(pieces [][]LatLon) [][]LatLon {
	var left, out [][]LatLon
	for _, p := range pieces {
		if len(p) > 1 {
			left = append(left, slices.Clone(p))
		}
	}
	for len(left) > 0 {
		ring := left[len(left)-1]
		left = left[:len(left)-1]
		for ring[0] != ring[len(ring)-1] {
			end := ring[len(ring)-1]
			i := slices.IndexFunc(left, func(p []LatLon) bool { return p[0] == end || p[len(p)-1] == end })
			if i < 0 {
				break
			}
			p := left[i]
			left = slices.Delete(left, i, i+1)
			if p[0] != end {
				slices.Reverse(p)
			}
			ring = append(ring, p[1:]...)
		}
		if len(ring) > 3 && ring[0] == ring[len(ring)-1] {
			out = append(out, ring)
		}
	}
	return out
}

func (e *Element) rings(role string) [][]LatLon {
	var all [][]LatLon
	for _, m := range e.Members {
		if m.Role == role && m.Geometry != nil {
			all = append(all, m.Geometry)
		}
	}
	return rings(all)
}

// station is a building whose trade isn't in its own tags, and where the pumps are if it sells gas.
type station struct {
	trade Trade
	pumps *Point
	sign  int
}

// stations are the gas stations, by the number of whatever is part of one. The map often has no more than a roof there, and says
// nothing about it: a large one that stands free beside a big road, with a small building across from it, is over pumps.
func stations(elements []Element, at func(LatLon) Point, signs map[key]int) map[int64]station {
	out := map[int64]station{}
	type shape struct {
		e *Element
		q []Point
	}
	var roofs, all []shape
	for i := range elements {
		e := &elements[i]
		t := e.Tags
		if t["building"] == "roof" && len(e.Geometry) > 3 && (t["amenity"] == "fuel" || (t["amenity"] == "" && t["shop"] == "" && t["leisure"] == "" && t["shelter_type"] == "")) {
			roofs = append(roofs, shape{e, geo2(e.Geometry, at)})
		}
	}
	if len(roofs) == 0 {
		return out
	}
	var big [][]Point
	for i := range elements {
		e := &elements[i]
		if len(e.Geometry) > 0 && widths[e.Tags["highway"]].kind == "main" {
			big = append(big, geo2(e.Geometry, at))
		}
		if b := e.Tags["building"]; b != "" && b != "roof" && len(e.Geometry) > 3 {
			all = append(all, shape{e, geo2(e.Geometry, at)})
		}
	}
	type seller struct {
		p    Point
		sign int
	}
	var pumps []seller
	for i := range elements {
		e := &elements[i]
		if sign := signs[e.key()]; sign != 0 && TradeOf(e.Tags) == "fuel" {
			if p, ok := spotOf(e); ok {
				pumps = append(pumps, seller{at(p), sign})
			}
		}
	}
	near := func(line []Point, p Point, by float64) bool {
		if math.Abs(line[0][0]-p[0]) >= 1500 || math.Abs(line[0][1]-p[1]) >= 1500 {
			return false
		}
		_, far := nearestOn(line, p)
		return far < by
	}
	for _, r := range roofs {
		m := geo.Middle(r.q[:len(r.q)-1])
		known, size := r.e.Tags["amenity"] == "fuel", math.Abs(geo.Area(r.q))
		if !known && (size < 1200 || size > 6500 || !slices.ContainsFunc(big, func(l []Point) bool { return near(l, m, 240) })) {
			continue
		}
		type beside struct {
			e         *Element
			size, far float64
		}
		var next []beside
		for _, o := range all {
			if near(o.q, m, 170) {
				_, far := nearestOn(o.q, m)
				next = append(next, beside{o.e, math.Abs(geo.Area(o.q)), far})
			}
		}
		slices.SortStableFunc(next, func(a, b beside) int { return cmp.Compare(a.far, b.far) })
		store := slices.IndexFunc(next, func(o beside) bool {
			trade := TradeOf(o.e.Tags)
			return o.size > 700 && o.size < 9000 && (trade == "fuel" || trade == "corner" || (trade == "" && o.e.Tags["amenity"] == "" && !lived.MatchString(o.e.Tags["building"])))
		})
		// what hangs on a building keeps the rain off its door
		if !known && (store < 0 || next[0].far < 35) {
			continue
		}
		// all of it is one shop: that of whoever sells gas around here
		sign, best := -1, 200.0
		for _, p := range pumps {
			if far := geo.Dist(p.p, m); far < best {
				sign, best = p.sign, far
			}
		}
		out[r.e.ID] = station{"fuel", nil, sign}
		if store >= 0 {
			out[next[store].e.ID] = station{"fuel", &m, sign}
		}
	}
	return out
}

type tenant struct {
	trade Trade
	p     Point
	sign  int
}

// noShop is what is everybody's, or too small: nobody has a shop in one of those.
var (
	noShop = regexp.MustCompile(`^(house|detached|semidetached_house|terrace|garages?|shed|roof|carport|barn|church|chapel|cathedral|mosque|temple|synagogue|school|kindergarten|college|university|hospital|civic|public|government|train_station|stadium)$`)
	// flats are homes with room for a shop under them.
	flats = regexp.MustCompile(`^(apartments|residential)$`)
	// noBar is where not even a bar would be. Under apartments there often is one.
	noBar = regexp.MustCompile(`^(garages?|shed|roof|carport|barn|church|chapel|cathedral|mosque|temple|synagogue|school|kindergarten|college|university|hospital|government|stadium)$`)
)

const (
	// off is how far, in feet, the point of a shop may be off the wall of the building it is in: people draw it at the door, or on the
	// pavement.
	off = 30
	// flatsFrom is how much ground a building of flats covers at least: what is smaller and only called residential is somebody's house.
	flatsFrom = 2600
)

func isBar(t Trade) bool { return t == "bar" || t == "pub" || t == "club" || t == "garden" }

// holds says whether a building may have a shop of some trade in it. What people do at home is no shop where a building is likely to be
// one: a small one without a kind, and in America also one with flats. Except where they are all in a row over the shops.
func holds(b string, size float64, look string) func(Trade) bool {
	shop := !noShop.MatchString(b) && (b != "residential" || size >= flatsFrom)
	quiet := (look == "american" && flats.MatchString(b)) || (oneOf(look, "", "american") && b == "yes" && size < 4500)
	return func(t Trade) bool {
		return isBar(t) || (shop && (!quiet || !slices.Contains(content.Earth().Brands.Homely, string(t))))
	}
}

// tenants finds the shops that are only a point on the map, somewhere in a building that says nothing about itself: it is theirs.
// Several of them share it. By the number of a building, which is that of an outline of something on the map.
func tenants(elements []Element, at func(LatLon) Point, sold map[int64]station, signs map[key]int) map[int64][]tenant {
	out := map[int64][]tenant{}
	// far: how far off the closest wall is so far, of those that may have it. id: whose that is. in: it is in some building.
	type stray struct {
		tenant
		far float64
		id  int64
		in  bool
	}
	var shops []stray
	for i := range elements {
		e := &elements[i]
		if e.Type != "node" {
			continue
		}
		trade := tradeAt(e)
		if p, ok := e.At(); ok && trade != "" && content.Earth().Brands.Names[string(trade)] != "" {
			shops = append(shops, stray{tenant: tenant{trade, at(p), signs[e.key()]}, far: off})
		}
	}
	if len(shops) == 0 {
		return out
	}
	for i := range elements {
		e := &elements[i]
		b := e.Tags["building"]
		if b == "" || e.Type == "node" {
			continue
		}
		_, known := sold[e.ID]
		taken := known || e.Tags["amenity"] != "" || TradeOf(e.Tags) != "" || noBar.MatchString(b)
		for k, g := range e.outer() {
			if len(g) < 4 {
				continue
			}
			q := geo2(g, at)
			x0, z0, x1, z1 := math.Inf(1), math.Inf(1), math.Inf(-1), math.Inf(-1)
			for _, p := range q {
				x0, z0, x1, z1 = min(x0, p[0]), min(z0, p[1]), max(x1, p[0]), max(z1, p[1])
			}
			may := holds(b, math.Abs(geo.Area(q)), LookAt(g[0].Lat, g[0].Lon))
			id := e.ID*8 + int64(k)
			for i := range shops {
				s := &shops[i]
				if s.p[0] < x0-off || s.p[0] > x1+off || s.p[1] < z0-off || s.p[1] > z1+off {
					continue
				}
				if geo.Inside(q, s.p) {
					s.in = true
					if !taken && may(s.trade) {
						out[id] = append(out[id], s.tenant)
					}
				} else if !s.in && !taken && may(s.trade) {
					if _, far := nearestOn(q, s.p); far < s.far {
						s.far, s.id = far, id
					}
				}
			}
		}
	}
	for _, s := range shops {
		if !s.in && s.id != 0 {
			out[s.id] = append(out[s.id], s.tenant)
		}
	}
	return out
}

// Row is all of the shops in one building: the ends of the line through the middle of it, and how deep it is.
type Row struct {
	From Point   `json:"from"`
	To   Point   `json:"to"`
	Deep float64 `json:"deep"`
}
type unit struct {
	outline []Point
	trade   Trade
	sign    int
	row     *Row
}

// isRow says whether it can be a row of shops at all. A tower with a bank and a café at its foot is one building.
func isRow(high, levels float64) bool { return high <= 45 && levels <= 3 }

// isStrip says whether it may be a strip mall, which has more shops in it than the map knows: low, and built for shops or for nobody
// knows what.
func isStrip(building, look string, levels float64) bool {
	return oneOf(look, "", "american") && oneOf(building, "yes", "retail", "commercial", "shop") && levels <= 1
}

// How wide a shop in a strip mall is at most, by what it sells, the narrowest one that is there for nobody's sake, and how long the
// whole may be. In feet.
const (
	usualUnit  = 50.0
	anchorUnit = 140.0
	gapUnit    = 18.0
	longest    = 480.0
)

// units is a row of shops: a building cut up along its longest side, halfway between one shop and the next. At most eight, as that is
// how many numbers a building has. In a strip mall none is wider than such a shop is, and what is left over is for lease, or some other
// shop.
func units(q []Point, shops []tenant, id int64, strip bool) []unit {
	dx, dz, long := 1.0, 0.0, 0.0
	for i, a := range q {
		b := q[(i+1)%len(q)]
		if l := geo.Dist(a, b); l > long+0.05 {
			dx, dz, long = (b[0]-a[0])/l, (b[1]-a[1])/l, l
		}
	}
	u0, u1, v0, v1 := math.Inf(1), math.Inf(-1), math.Inf(1), math.Inf(-1)
	for _, p := range q {
		u, v := p[0]*dx+p[1]*dz, p[1]*dx-p[0]*dz
		u0, u1, v0, v1 = min(u0, u), max(u1, u), min(v0, v-9), max(v1, v+9)
	}
	wide, deep := u1-u0, v1-v0-18
	type spot struct {
		u     float64
		trade Trade
		sign  int
	}
	sorted := make([]spot, len(shops))
	for i, s := range shops {
		sorted[i] = spot{s.p[0]*dx + s.p[1]*dz, s.trade, s.sign}
	}
	slices.SortStableFunc(sorted, func(a, b spot) int { return cmp.Compare(a.u, b.u) })
	least := max(24, wide/8.01)
	var row []spot
	for _, s := range sorted {
		if len(row) == 0 || s.u-row[len(row)-1].u >= least {
			row = append(row, s)
		}
	}
	brands := content.Earth().Brands
	most := func(t Trade) float64 {
		if slices.Contains(brands.Anchors, string(t)) {
			return anchorUnit
		}
		return usualUnit
	}
	strip = strip && wide <= longest
	// one shop alone is only part of a building that is long and shallow
	if len(row) < 2 && !(strip && wide >= 110 && wide >= deep*2 && wide > most(shops[0].trade)*1.8) {
		return []unit{{q, shops[0].trade, shops[0].sign, nil}}
	}
	type span struct {
		a, b  float64
		trade Trade
		sign  int
	}
	spans := make([]*span, len(row))
	used := map[Trade]bool{}
	for i, s := range row {
		lo, hi := u0, u1
		if i > 0 {
			lo = (row[i-1].u + s.u) / 2
		}
		if i+1 < len(row) {
			hi = (s.u + row[i+1].u) / 2
		}
		w := hi - lo
		if strip {
			w = min(w, most(s.trade))
		}
		a := max(lo, min(hi-w, s.u-w/2))
		spans[i] = &span{a, a + w, s.trade, s.sign}
		used[s.trade] = true
	}
	gaps, room, left := make([]float64, len(spans)+1), 8-len(spans), 0
	for i := range gaps {
		from, to := u0, u1
		if i > 0 {
			from = spans[i-1].b
		}
		if i < len(spans) {
			to = spans[i].a
		}
		if gaps[i] = to - from; gaps[i] >= gapUnit {
			left++
		}
	}
	var all []*span
	roll := Dice(id)
	for i, g := range gaps {
		var before, after *span
		from, n := u0, 0
		if i > 0 {
			before = spans[i-1]
			from = before.b
		}
		if i < len(spans) {
			after = spans[i]
		}
		if g >= gapUnit {
			n = min(int(math.Ceil(g/60)), max(1, room-left+1), room)
			left--
		}
		room -= n
		for k := range n {
			s := &span{from + g*float64(k)/float64(n), from + g*float64(k+1)/float64(n), "vacant", 0}
			free, which, name := roll(), roll(), roll()
			if free >= 0.35 || (len(all) > 0 && all[len(all)-1].trade == "vacant") {
				at := int(which * float64(len(brands.Fillers)))
				for used[Trade(brands.Fillers[at])] {
					at = (at + 1) % len(brands.Fillers)
				}
				s.trade = Trade(brands.Fillers[at])
				used[s.trade] = true
				s.sign = 1 + int(name*float64(manyOf(brands.Own[string(s.trade)])))
			}
			all = append(all, s)
		}
		if n == 0 {
			// too narrow for anybody: the ones beside it have it
			mid := from + g/2
			if before == nil {
				mid = u0
			} else if after == nil {
				mid = u1
			}
			if before != nil {
				before.b = mid
			}
			if after != nil {
				after.a = mid
			}
		}
		if after != nil {
			all = append(all, after)
		}
	}
	at := func(a, b float64) Point { return Point{dx*a - dz*b, dz*a + dx*b} }
	var out []unit
	for i, s := range all {
		lo, hi := s.a, s.b
		if i == 0 {
			lo -= 9
		}
		if i+1 == len(all) {
			hi += 9
		}
		cut := geo.Clip(q, []Point{at(lo, v0), at(hi, v0), at(hi, v1), at(lo, v1)})
		for k := range cut {
			cut[k] = geo.Tenths(cut[k])
		}
		if len(cut) > 2 && geo.Area(cut) > 300 {
			out = append(out, unit{cut, s.trade, s.sign, nil})
		}
	}
	if len(out) > 1 {
		whole := &Row{geo.Tenths(at(u0, (v0+v1)/2)), geo.Tenths(at(u1, (v0+v1)/2)), geo.Round(deep*10) / 10}
		for i := range out {
			out[i].row = whole
		}
	}
	return out
}

func geo2(g []LatLon, at func(LatLon) Point) []Point {
	out := make([]Point, len(g))
	for i, p := range g {
		out[i] = at(p)
	}
	return out
}

// ReadTile reads the map. place: from the earth to the feet of the tile. here: whether a point belongs to this tile, since what crosses
// an edge is in both. all: the outline of the tile, which lakes and rivers are cut to, if there is one.
func ReadTile(elements []Element, place func(LatLon) Point, here func(Point) bool, all []Point) Tile {
	return Read(elements, place, here, all, func(int64, string) {})
}

// Streets are only the roads of a tile, for much less work.
func Streets(elements []Element, place func(LatLon) Point, here func(Point) bool) []Road {
	var ways []Element
	for _, e := range elements {
		if e.Tags["highway"] != "" {
			ways = append(ways, e)
		}
	}
	return read(ways, elements, place, here, nil, func(int64, string) {}).Roads
}

// Read is ReadTile, and tells what it leaves out or draws as something else, and why.
func Read(elements []Element, place func(LatLon) Point, here func(Point) bool, all []Point, left func(id int64, why string)) Tile {
	return read(elements, elements, place, here, all, left)
}

// read reads some elements, with everything that is known there to tell how wide a street is and how it ends.
func read(elements, known []Element, place func(LatLon) Point, here func(Point) bool, all []Point, left func(id int64, why string)) Tile {
	out := Tile{Buildings: []Building{}, Roads: []Road{}, Areas: []Area{}, Channels: []Channel{}, Trees: []Point{}}
	round := func(p LatLon) Point { return geo.Tenths(place(p)) }
	ring := func(g []LatLon) []Point {
		q := geo2(g, round)
		if len(q) > 1 && q[0] == q[len(q)-1] {
			q = q[:len(q)-1]
		}
		return geo.Clockwise(q)
	}
	// ---------- bridges ----------
	var bridges []int
	var ways []way
	for i := range elements {
		e := &elements[i]
		if _, ok := widths[e.Tags["highway"]]; !ok || len(e.Geometry) < 2 || oneOf(e.Tags["bridge"], "", "no", "abandoned") {
			continue
		}
		cut, on := e.Tags["cut"], [2]bool{}
		if cut != "" {
			on = [2]bool{cut != "end", cut != "start"}
		}
		bridges = append(bridges, i)
		ways = append(ways, way{e.Geometry[0], e.Geometry[len(e.Geometry)-1], geo2(e.Geometry, round), on})
	}
	over := map[int]Over{}
	for k, o := range spans(ways) {
		over[bridges[k]] = o
	}
	// piece by piece, so that what is long is shared out over the tiles it crosses
	shared := func(g []Point, keep func(line []Point, from int)) {
		from := -1
		for i := range g {
			mine := i+1 < len(g) && here(Point{(g[i][0] + g[i+1][0]) / 2, (g[i][1] + g[i+1][1]) / 2})
			if mine && from < 0 {
				from = i
			}
			if mine || from < 0 {
				continue
			}
			keep(slices.Clone(g[from:i+1]), from)
			from = -1
		}
	}
	// ---------- water that runs ----------
	type run struct {
		t    Tags
		line []Point
	}
	var streams []run
	for _, e := range elements {
		if runs[e.Tags["waterway"]] > 0 && len(e.Geometry) > 1 {
			streams = append(streams, run{e.Tags, geo2(e.Geometry, round)})
		}
	}
	for _, r := range streams {
		t := r.t
		if !oneOf(t["tunnel"], "", "no") {
			continue // what runs in a pipe under a street still tells which way goes with it
		}
		feet := runs[t["waterway"]]
		if w := number(t["width"]); w > 0 {
			k := 3.28
			if feetSign.MatchString(t["width"]) {
				k = 1
			}
			feet = max(3, min(400, w*k))
		}
		sometimes, ok := t["intermittent"]
		if !ok {
			sometimes = t["seasonal"]
		}
		dry := oneOf(sometimes, "yes", "1", "dry") && t["waterway"] != "canal"
		shared(r.line, func(part []Point, _ int) {
			out.Channels = append(out.Channels, Channel{part, feet, dry})
			for _, q := range ribbon(part, feet/2) {
				if geo.Area(q) > 0.5 {
					kind := "water"
					if dry {
						kind = "sand"
					}
					out.Areas = append(out.Areas, Area{kind, q})
				}
			}
		})
	}
	// a track on the bank of a canal: closed to cars, and where everybody goes for a walk
	towpath := func(g []Point) bool {
		marks, wet := 0, 0
		for i := 1; i < len(g); i++ {
			n := max(1, int(math.Ceil(geo.Dist(g[i], g[i-1])/60)))
			for k := range n {
				f := (float64(k) + 0.5) / float64(n)
				p := Point{g[i-1][0] + (g[i][0]-g[i-1][0])*f, g[i-1][1] + (g[i][1]-g[i-1][1])*f}
				if !here(p) {
					continue
				}
				marks++
				if slices.ContainsFunc(streams, func(r run) bool {
					_, far := nearestOn(r.line, p)
					return far < alongWater+number(r.t["width"])*1.64
				}) {
					wet++
				}
			}
		}
		return float64(wet) > max(0, float64(marks)*0.6-0.01)
	}
	// ---------- streets ----------
	type pace struct {
		c, e      Point
		low, high Point
		long      float64
	}
	var walks []pace
	for _, e := range elements {
		if len(e.Geometry) > 1 && widths[e.Tags["highway"]].kind == "walk" && !oneOf(e.Tags["footway"], "crossing", "no") {
			w := geo2(e.Geometry, round)
			for k := 1; k < len(w); k++ {
				if c, e := w[k-1], w[k]; geo.Dist(c, e) >= 1 {
					walks = append(walks, pace{c, e, Point{min(c[0], e[0]), min(c[1], e[1])}, Point{max(c[0], e[0]), max(c[1], e[1])}, geo.Dist(c, e)})
				}
			}
		}
	}
	// out in the country a road is as wide as its two lanes, and has no room for a third: only what the map says of it makes it wider
	built, other := 0, false
	for i := range known {
		if known[i].Tags["building"] != "" {
			built++
		}
		other = other || known[i].Tags["highway"] == "" // whoever asks for streets alone doesn't know what stands beside them
	}
	country := other && built < 8
	// how wide a street is, by the sidewalks along it: the map knows where those are, and hardly ever the width
	between := func(g []Point, usual float64, kind string) float64 {
		if kind != "street" && kind != "main" {
			return usual
		}
		most, count := usual/2+24, 0
		var seen []float64
		for i := 1; i < len(g); i++ {
			a, b := g[i-1], g[i]
			l := geo.Dist(a, b)
			dx, dz := 0.0, 0.0
			if l > 0 {
				dx, dz = (b[0]-a[0])/l, (b[1]-a[1])/l
			}
			for u := 25.0; u < l; u += 50 {
				p := Point{a[0] + dx*u, a[1] + dz*u}
				if !here(p) {
					continue
				}
				count++
				best := math.Inf(1)
				for i := range walks {
					w := &walks[i]
					// most of them are nowhere near, and that is told the fastest
					if p[0] < w.low[0]-most || p[0] > w.high[0]+most || p[1] < w.low[1]-most || p[1] > w.high[1]+most {
						continue
					}
					c, e, long := w.c, w.e, w.long
					// only what runs beside it, and is level with this spot
					if math.Abs(((e[0]-c[0])*dx+(e[1]-c[1])*dz)/long) < 0.95 {
						continue
					}
					at := ((p[0]-c[0])*(e[0]-c[0]) + (p[1]-c[1])*(e[1]-c[1])) / long
					if at < 0 || at > long {
						continue
					}
					if far := math.Abs((p[0]-c[0])*(e[1]-c[1])-(p[1]-c[1])*(e[0]-c[0])) / long; far > usual/2-4 && far < best {
						best = far
					}
				}
				if best < most {
					seen = append(seen, best)
				}
			}
		}
		if len(seen) == 0 || float64(len(seen)) < float64(count)*0.4 {
			return usual
		}
		slices.Sort(seen)
		far := seen[len(seen)/2]
		return max(min(geo.Round(usual*0.72), 22), min(geo.Round(usual*1.3), geo.Round(far-edge-grass-halfWalk)*2))
	}
	// the tile that a street stops in has the whole circle, and where the map is cut off no street stops
	atEdge := func(p Point) bool {
		const by = 6
		return !here(Point{p[0] - by, p[1] - by}) || !here(Point{p[0] + by, p[1] - by}) || !here(Point{p[0] - by, p[1] + by}) || !here(Point{p[0] + by, p[1] + by})
	}
	var stops *ends
	type address struct {
		b      int
		street string
	}
	var homes []address
	signs := signsOf(elements, place)
	sold := stations(elements, round, signs)
	rented := tenants(elements, round, sold, signs)
	ground, pieces := groundOf(elements, ring), partsOf(elements)
	var private [][]Point // driveways, which nobody passes through
	for i := range elements {
		e := &elements[i]
		t := e.Tags
		if e.Type == "node" {
			at, ok := e.At()
			if ok && t["natural"] == "tree" && here(round(at)) {
				out.Trees = append(out.Trees, round(at))
			}
			if kind := thingOf(t); ok && (kind != "" || gateLike.MatchString(t["barrier"])) && here(round(at)) {
				if kind != "" {
					out.Things = append(out.Things, Thing{kind, round(at)})
				} else {
					out.Gates = append(out.Gates, Gate{round(at), oneOf(t["barrier"], "entrance", "sally_port")})
				}
			}
			continue
		}
		if t["building:part"] != "" && t["building"] == "" {
			continue
		}
		if t["building"] == "" && all != nil && out.outside(e, all, round, ring, here) {
			continue
		}
		if t["building"] != "" || t["natural"] == "water" || oneOf(t["leisure"], "swimming_pool", "pitch", "playground") || oneOf(t["natural"], "sand", "beach") || (t["amenity"] == "parking" && !strings.Contains(t["parking"], "underground") && !strings.Contains(t["parking"], "multi-storey")) {
			inner, outer := e.holes(ring), e.outer()
			for k, g := range outer {
				outline := ring(g)
				if all != nil && t["natural"] == "water" {
					var holes [][]Point
					for _, q := range inner {
						if geo.Inside(outline, q[0]) {
							holes = append(holes, q)
						}
					}
					// a shore is cut up before it is cut off at the edge of a tile: the other way around it would run along that edge again
					// and again, and end up on dry land
					for _, part := range geo.CutUp(outline, holes) {
						if kept := geo.Clip(part, all); len(kept) > 2 && geo.Area(kept) > 0.5 {
							out.Areas = append(out.Areas, Area{"water", kept})
						}
					}
					continue
				}
				if len(outline) < 3 || !here(geo.Middle(outline)) {
					continue
				}
				if t["building"] == "" {
					out.Areas = append(out.Areas, Area{areaKind(t), outline})
					continue
				}
				// what is under the ground isn't seen, and a wall is no house
				if t["building"] == "no" || t["location"] == "underground" || (number(t["layer"]) < 0 && !oneOf(t["building"], "roof", "bridge")) {
					left(e.ID, "is under the ground")
					continue
				}
				var holes [][]Point
				for _, q := range inner {
					if geo.Inside(outline, q[0]) {
						holes = append(holes, q)
					}
				}
				shape, on := shapeOf(outline, holes), ground(geo.Middle(outline))
				if isWall(t, shape) {
					b := Barrier{Kind: "wall", Of: "stone", High: feetOf(t["height"]), Wide: geo.Round(shape.Thick*10) / 10, Outline: outline}
					if t["building"] == "city_wall" {
						b.Kind = "city_wall"
					}
					if on("ruins") || t["historic"] != "" || ruined.MatchString(t["building"]) {
						b.Of = "ruin"
					}
					if b.High == 0 {
						b.High = 7
					}
					out.Barriers = append(out.Barriers, b)
					left(e.ID, "is a wall, and no building")
					continue
				}
				same := Building{Outline: outline, Look: LookAt(g[0].Lat, g[0].Lon), Looks: looksOf(t), Holes: holes}
				same.Is, same.Sure = whatOf(t, shape, on)
				if shops := rented[e.ID*8+int64(k)]; shops != nil {
					row := []unit{{outline, shops[0].trade, shops[0].sign, nil}}
					if len(outer) == 1 && isRow(same.High, whole(t["building:levels"])) {
						row = units(outline, shops, e.ID, isStrip(t["building"], string(same.Look), whole(t["building:levels"])))
					}
					for i, u := range row {
						i += k
						b := same
						if len(row) > 1 {
							b.Holes = nil
						} else {
							b.Parts = piecesOn(pieces, t, outline, len(outer) == 1, ring, b.High)
						}
						b.ID, b.Outline, b.Trade, b.Sign, b.Row, b.Kind, b.Levels = e.ID*8+int64(i), u.outline, u.trade, u.sign, u.row, "hall", whole(t["building:levels"])
						out.Buildings = append(out.Buildings, b)
					}
					continue
				}
				size := geo.Area(outline)
				b := same
				b.ID, b.Levels, b.Trade = e.ID*8+int64(k), whole(t["building:levels"]), tradeAt(e)
				b.Parts = piecesOn(pieces, t, outline, len(outer) == 1, ring, b.High)
				other, isOther := sold[e.ID]
				if isOther {
					b.Trade, b.Pumps = other.trade, other.pumps
				}
				if b.Trade != "" {
					if b.Sign = signs[e.key()]; isOther {
						b.Sign = other.sign
					}
				}
				kind := "house"
				switch v := t["building"]; {
				case strings.Contains(v, "roof") || strings.Contains(v, "carport") || b.Is == "canopy":
					kind = "roof"
				case size < 420 || (size < 1000 && smallOnes.MatchString(b.Is)):
					kind = "shed"
				case size > 7000 || b.Trade != "" || (b.Is != "" && !homely.MatchString(b.Is)):
					kind = "hall"
				}
				b.Kind = kind
				out.Buildings = append(out.Buildings, b)
				if kind == "house" {
					homes = append(homes, address{len(out.Buildings) - 1, plain(t["addr:street"])})
				}
			}
			continue
		}
		usual, ok := widths[t["highway"]]
		if !ok || len(e.Geometry) == 0 || oneOf(t["footway"], "crossing", "no") || t["tunnel"] != "" || t["area"] == "yes" {
			continue
		}
		g := geo2(e.Geometry, round)
		if t["service"] == "driveway" {
			private = append(private, g)
			continue
		}
		soft := softGround.MatchString(t["surface"]) || (t["highway"] == "track" && t["surface"] == "")
		feet, kind := 10.0, "walk"
		if usual.kind != "lane" || (t["motor_vehicle"] != "no" && (!soft || (!trail.MatchString(t["name"]) && !towpath(g)))) {
			feet, kind = between(g, wide(t), usual.kind), usual.kind
			if country && whole(t["lanes"]) <= 0 && oneOf(t["highway"], "primary", "secondary", "tertiary", "residential", "unclassified") {
				feet = min(feet, rural)
			}
		}
		high, up := over[i]
		if kind == "street" && !up && len(g) > 1 {
			if stops == nil {
				stops = endsOf(known, round)
			}
			g = slices.Clone(g)
			for range 2 {
				slices.Reverse(g)
				if c, ok := stops.at(g, feet); ok && !atEdge(g[len(g)-1]) {
					if line, ring := c.into(g); line != nil {
						g = line
						out.Roads = append(out.Roads, Road{Line: ring, Width: c.round, Kind: kind, Name: t["name"], Soft: soft, One: 1, Round: true})
					}
				}
			}
		}
		shared(g, func(line []Point, from int) {
			r := Road{Line: line, Width: feet, Kind: kind, Name: t["name"], Soft: soft, Aisle: kind == "lane" && t["service"] == "parking_aisle", Steps: t["highway"] == "steps"}
			if kind != "walk" {
				r.One = oneWay(t)
			}
			climb(&r, t, g)
			if up && high.Long > 25 {
				o := high
				o.Part = make([]float64, len(line))
				for k := range line {
					o.Part[k] = geo.Round(high.Part[from+k]*1e4) / 1e4
				}
				r.Over = &o
			}
			out.Roads = append(out.Roads, r)
		})
	}
	// a driveway belongs to the house at its end; without one it is a way like any other
	for _, line := range private {
		best, to, far := -1, Point{}, 30.0
		for _, p := range []Point{line[0], line[len(line)-1]} {
			for _, h := range homes {
				q := out.Buildings[h.b].Outline
				if _, d := nearestOn(append(slices.Clone(q), q[0]), p); d < far {
					best, to, far = h.b, p, d
				}
			}
		}
		if best >= 0 {
			if out.Buildings[best].Drive == nil {
				out.Buildings[best].Drive = &to
			}
			out.Drives = append(out.Drives, line)
		} else if here(line[len(line)/2]) {
			out.Roads = append(out.Roads, Road{Line: line, Width: widths["service"].feet, Kind: "lane"})
		}
	}
	// a house looks at the street in its address, which on a corner isn't always the closest
	type street struct {
		names []string
		line  []Point
	}
	var streets []street
	for _, e := range elements {
		if w, ok := widths[e.Tags["highway"]]; !ok || w.kind == "walk" || len(e.Geometry) == 0 {
			continue
		}
		var names []string
		for _, key := range []string{"name", "name:full", "alt_name", "alt_name:full"} {
			if n := e.Tags[key]; n != "" {
				for one := range strings.SplitSeq(n, ";") {
					names = append(names, plain(one))
				}
			}
		}
		streets = append(streets, street{names, geo2(e.Geometry, round)})
	}
	for _, h := range homes {
		if h.street == "" {
			continue
		}
		b := &out.Buildings[h.b]
		c, far := geo.Middle(b.Outline), 250.0
		for _, s := range streets {
			if slices.Contains(s.names, h.street) {
				if at, d := nearestOn(s.line, c); d < far {
					at = geo.Tenths(at)
					b.Front, far = &at, d
				}
			}
		}
	}
	out.Buildings = once(out.Buildings, left)
	return out
}

// outside puts what is no building, street or water where it belongs: walls, rails, rows of trees and the ground. It says whether that is
// all there is to say about it.
func (out *Tile) outside(e *Element, all []Point, round func(LatLon) Point, ring func([]LatLon) []Point, here func(Point) bool) bool {
	t := e.Tags
	lines := [][]LatLon{e.Geometry}
	if e.Geometry == nil {
		lines = nil
		for _, m := range e.Members {
			if m.Role != "inner" && m.Geometry != nil {
				lines = append(lines, m.Geometry)
			}
		}
	}
	tenths := func(q []Point) []Point { return geo.Map(q, geo.Tenths) }
	if fenced, ok := barrierOf(t); ok {
		for _, g := range lines {
			line := geo2(g, round)
			if len(line) > 3 && line[0] == line[len(line)-1] && fenced.Kind != "fence" && fenced.Kind != "rail" {
				// drawn as thick as it is
				if q := ring(g); len(q) > 2 {
					if s := shapeOf(q, nil); s.Thick < 14 && s.Around > s.Thick*14 {
						if here(geo.Middle(q)) {
							b := fenced
							b.Wide, b.Outline = geo.Round(s.Thick*10)/10, q
							out.Barriers = append(out.Barriers, b)
						}
						continue
					}
				}
			}
			for _, part := range cutLine(line, all) {
				b := fenced
				b.Line = tenths(part)
				out.Barriers = append(out.Barriers, b)
			}
		}
	}
	if t["natural"] == "tree_row" {
		for _, g := range lines {
			for _, p := range marksOn(geo2(g, round), 26) {
				if here(p) {
					out.Trees = append(out.Trees, p)
				}
			}
		}
	}
	if kind := railKinds[t["railway"]]; kind != "" && e.Geometry != nil && t["tunnel"] == "" && t["bridge"] == "" {
		for _, part := range cutLine(geo2(e.Geometry, round), all) {
			out.Rails = append(out.Rails, Rail{tenths(part), kind})
		}
	}
	cover := coverOf(t)
	if cover == "" || (t["highway"] != "" && t["area"] != "yes") {
		return false
	}
	lay := func(q []Point) {
		if len(q) > 2 && geo.Area(q) > 2 {
			out.Areas = append(out.Areas, Area{cover, tenths(q)})
		}
	}
	for _, g := range e.outer() {
		if len(g) > 3 && g[0] == g[len(g)-1] {
			outline := ring(g)
			if len(outline) < 3 {
				continue
			}
			var holes [][]Point
			for _, q := range e.holes(ring) {
				if geo.Inside(outline, q[0]) {
					holes = append(holes, q)
				}
			}
			if holes == nil && !slices.ContainsFunc(outline, func(p Point) bool { return !geo.Inside(all, p) }) {
				lay(outline)
				continue
			}
			for _, part := range geo.CutUp(outline, holes) {
				lay(geo.Clip(part, all))
			}
		} else if cover == "pier" && len(g) > 1 {
			for _, q := range ribbon(geo2(g, round), 4) {
				if here(geo.Middle(q)) {
					lay(q)
				}
			}
		}
	}
	return true
}
func areaKind(t Tags) string {
	switch {
	case t["natural"] == "water":
		return "water"
	case t["natural"] != "" || t["leisure"] == "playground":
		return "sand"
	case t["amenity"] != "":
		return "parking"
	case t["leisure"] == "pitch":
		return "court"
	}
	return "pool"
}

// climb tells of a walkway what stairs.ts has to know to say whether it is a flight of stairs. whole: all of it, as the map has it.
func climb(r *Road, t Tags, all []Point) {
	if r.Kind != "walk" {
		return
	}
	if !r.Steps {
		// what was a road for something once is still one
		r.Rolls = t["highway"] == "cycleway" || widths[t["highway"]].kind == "lane" || oneOf(t["wheelchair"], "yes", "designated") || oneOf(t["bicycle"], "yes", "designated")
		return
	}
	long := 0.0
	for i := 1; i < len(all); i++ {
		long += math.Hypot(all[i][0]-all[i-1][0], all[i][1]-all[i-1][1])
	}
	if n := whole(t["step_count"]); n >= 2 && long > 0 {
		r.Tread = math.Round(long/n*100) / 100
	}
	switch {
	case t["handrail"] == "no":
		r.Rail = -1
	case t["handrail"] != "" || oneOf("yes", t["handrail:left"], t["handrail:right"], t["handrail:center"]):
		r.Rail = 1
	}
	r.Slide = oneOf("yes", t["ramp"], t["ramp:stroller"], t["ramp:bicycle"], t["ramp:wheelchair"])
}
