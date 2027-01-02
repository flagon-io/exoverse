package land

import (
	"math"
	"regexp"
	"slices"
	"strings"

	"github.com/flagon-io/exoverse/internal/geo"
)

// What a thing on the map really is: the one place that turns tags, a shape and what lies around it into a word, and says how sure it is.
// Where nobody can know, it says nothing: a plain building is honest, a wrong church isn't. The same as what.ts in the client.

// words turns a list of the map's words for each of ours around.
func words(all map[string]string) map[string]string {
	out := map[string]string{}
	for is, own := range all {
		for w := range strings.FieldsSeq(own) {
			out[w] = is
		}
	}
	return out
}

type says struct {
	key  string
	says map[string]string
}

var (
	// builtOf is what people write behind building=.
	builtOf = words(map[string]string{"house": "house detached semidetached_house semi bungalow villa houseboat presbytery manor", "terrace": "terrace terraced row_house", "apartments": "apartments dormitory tenement residential", "hut": "cabin hut static_caravan trullo tent ger beach_hut", "farmhouse": "farm farmhouse", "shop": "retail shop supermarket", "mall": "mall", "office": "office commercial", "hotel": "hotel", "warehouse": "warehouse", "factory": "industrial manufacture factory", "kiosk": "kiosk", "church": "church chapel cathedral basilica monastery convent", "mosque": "mosque", "temple": "temple pagoda", "synagogue": "synagogue", "shrine": "shrine wayside_shrine", "castle": "castle palace", "tower": "tower bell_tower gatehouse", "fort": "fort fortress", "monument": "monument triumphal_arch memorial", "school": "school kindergarten college", "university": "university", "hospital": "hospital clinic", "civic": "civic public government townhall courthouse library fire_station police post_office community_centre sports_hall sports_centre military barracks prison", "station": "train_station transportation station bus_station", "stadium": "stadium grandstand", "theater": "theatre cinema entertainment", "museum": "museum", "shed": "shed outbuilding allotment_house", "garage": "garage garages", "barn": "barn cowshed sty farm_auxiliary agricultural", "stable": "stable", "greenhouse": "greenhouse glasshouse", "boathouse": "boathouse", "hangar": "hangar", "parking": "parking", "service": "service transformer_tower guardhouse substation", "toilets": "toilets", "bunker": "bunker", "tank": "storage_tank digester gasometer", "silo": "silo", "watertower": "water_tower", "chimney": "chimney", "windmill": "windmill", "lighthouse": "lighthouse", "canopy": "roof carport canopy shelter", "site": "construction"})
	// alsoOf is what else says it, and says it better: building=yes with historic=castle is a castle.
	alsoOf = []says{
		{"man_made", words(map[string]string{"tank": "storage_tank gasometer", "silo": "silo", "watertower": "water_tower", "chimney": "chimney", "windmill": "windmill", "lighthouse": "lighthouse", "tower": "tower", "factory": "works"})},
		{"historic", words(map[string]string{"castle": "castle palace", "house": "manor", "fort": "fort", "tower": "tower city_gate", "monument": "monument memorial tomb", "church": "church", "mosque": "mosque", "temple": "temple", "shrine": "wayside_shrine", "ruin": "aqueduct archaeological_site ruins"})},
		{"amenity", words(map[string]string{"school": "school kindergarten college", "university": "university", "hospital": "hospital clinic", "theater": "theatre cinema", "civic": "townhall courthouse library fire_station police post_office community_centre", "toilets": "toilets", "canopy": "shelter", "station": "bus_station", "parking": "parking"})},
		{"tourism", words(map[string]string{"hotel": "hotel motel hostel", "museum": "museum gallery"})},
		{"leisure", words(map[string]string{"stadium": "stadium", "civic": "sports_centre sports_hall"})},
		{"shop", words(map[string]string{"mall": "mall", "shop": "supermarket", "kiosk": "kiosk"})},
		{"railway", words(map[string]string{"station": "station"})},
		{"power", words(map[string]string{"service": "substation transformer"})},
	}
	worship = words(map[string]string{"mosque": "muslim", "synagogue": "jewish", "temple": "buddhist hindu jain sikh taoist", "shrine": "shinto"})
	// vague are those that say hardly more than that somebody built it.
	vague = regexp.MustCompile(`^(yes|residential|religious|commercial|entertainment|transportation|civic|public|historic|service|school|hospital|military|industrial|farm_auxiliary|outbuilding)$`)
	// loose are those that say nothing about what is in there.
	loose     = regexp.MustCompile(`^(yes|commercial|residential|public)$`)
	wallish   = regexp.MustCompile(`^(yes|ruins?|historic|castle|fort)$`)
	homely    = regexp.MustCompile(`^(house|terrace|apartments|hut|farmhouse)$`)
	smallOnes = regexp.MustCompile(`^(garage|shed|service|toilets|kiosk|hut)$`)
	cityWall  = regexp.MustCompile(`^city_?walls?$`)
	ruined    = regexp.MustCompile(`^(ruins?|castle|fort|historic)$`)
	gateLike  = regexp.MustCompile(`^(gate|entrance|lift_gate|swing_gate|kissing_gate|sally_port|full-height_turnstile)$`)
	hex       = regexp.MustCompile(`^#([0-9a-f]{3}|[0-9a-f]{6})$`)

	roofs   = words(map[string]string{"flat": "flat sawtooth", "gabled": "gabled saltbox double_saltbox", "hipped": "half_hipped half-hipped hipped side_hipped", "pyramidal": "pyramidal cone", "dome": "dome spherical", "onion": "onion", "round": "round", "skillion": "skillion lean_to", "gambrel": "gambrel", "mansard": "mansard"})
	matters = words(map[string]string{"brick": "brick", "stone": "stone sandstone limestone marble granite", "wood": "wood timber_framing log", "glass": "glass mirror", "metal": "metal steel aluminium", "concrete": "concrete cement_block", "plaster": "plaster stucco render"})
	paints  = map[string]string{"white": "#f4f1ea", "black": "#33312f", "grey": "#9a9a98", "gray": "#9a9a98", "red": "#b4473a", "brown": "#8a6141", "yellow": "#e8cf7a", "beige": "#e3d6b8", "green": "#6f9464", "blue": "#6d93bb", "orange": "#d98a4b", "pink": "#e2a9a4", "cream": "#f1e7cb", "silver": "#c0c3c6"}
	fences  = words(map[string]string{"wood": "wood split_rail pole slatted", "chain": "chain_link wire barbed_wire electric", "iron": "railing bars metal_bars wrought_iron", "metal": "metal", "concrete": "concrete"})
	stuffs  = words(map[string]string{"stone": "stone dry_stone sandstone limestone", "brick": "brick", "concrete": "concrete cement_block", "wood": "wood", "metal": "metal steel", "iron": "iron"})
	covers  = []says{
		{"man_made", words(map[string]string{"pier": "pier", "plaza": "quay", "rock": "breakwater groyne"})},
		{"natural", words(map[string]string{"wood": "wood", "scrub": "scrub", "rock": "bare_rock scree shingle", "marsh": "wetland", "meadow": "grassland heath"})},
		{"landuse", words(map[string]string{"wood": "forest", "lawn": "grass village_green recreation_ground flowerbed", "graves": "cemetery", "field": "farmland plant_nursery", "meadow": "meadow basin", "orchard": "orchard", "vineyard": "vineyard", "gravel": "construction brownfield landfill farmyard", "ballast": "railway", "rock": "quarry"})},
		{"amenity", words(map[string]string{"graves": "grave_yard"})},
		{"leisure", words(map[string]string{"lawn": "park garden dog_park golf_course common", "track": "track"})},
		{"golf", words(map[string]string{"lawn": "fairway green tee", "meadow": "rough"})},
		{"place", words(map[string]string{"plaza": "square"})},
		{"highway", words(map[string]string{"plaza": "pedestrian footway platform"})},
		{"railway", words(map[string]string{"plaza": "platform"})},
		{"historic", words(map[string]string{"meadow": "archaeological_site"})},
	}
	landUse = map[string]string{"industrial": "works", "port": "works", "garages": "garages", "allotments": "allotments", "farmyard": "farmyard", "greenhouse_horticulture": "greenhouses", "retail": "retail", "residential": "homes"}
	campus  = map[string]string{"school": "school", "kindergarten": "school", "college": "school", "university": "university", "hospital": "hospital"}
)

// Shape is that of an outline: square feet, how thick it is on average, how long all around, and whether it is a circle.
type Shape struct {
	Size, Thick, Around float64
	Round               bool
}

func shapeOf(outline []Point, holes [][]Point) Shape {
	long := func(q []Point) (sum float64) {
		for i, p := range q {
			sum += geo.Dist(p, q[(i+1)%len(q)])
		}
		return
	}
	s := Shape{Size: math.Abs(geo.Area(outline)), Around: long(outline)}
	edges := s.Around
	for _, h := range holes {
		s.Size -= math.Abs(geo.Area(h))
		edges += long(h)
	}
	if edges > 0 {
		s.Thick = 2 * s.Size / edges
	}
	s.Round = len(outline) > 7 && len(holes) == 0 && s.Around > 0 && 4*math.Pi*s.Size/(s.Around*s.Around) > 0.93
	return s
}

// isWall says whether what is drawn as a building is really a wall: nobody lives in five feet, nor in eight that go on and on.
func isWall(t Tags, s Shape) bool {
	if oneOf(t["building"], "wall", "city_wall") {
		return true
	}
	if t["building:levels"] != "" || !wallish.MatchString(t["building"]) || t["amenity"] != "" || t["shop"] != "" {
		return false
	}
	// a small shed isn't thick either, but as long as it is wide
	return s.Around > 28 && s.Around > s.Thick*14 && (s.Thick < 5.5 || (s.Thick < 8 && s.Around > s.Thick*20))
}

// Tall is from how many floors on nobody has a home, a shop or a shed all to themselves.
const Tall = 10

// Storeys is how many floors the map gives it, or its height makes likely. 0: it says neither.
func Storeys(t Tags) float64 {
	if n := whole(t["building:levels"]); n != 0 {
		return n
	}
	return geo.Round(max(0, feetOf(t["height"])-4) / 12)
}

// whatOf is what the building is, and how sure that is: 3 if the map says so, 2 if it follows from what is around it, 1 for a guess from
// its shape. on: whether the ground it stands on is used for something, as usesOf calls it.
func whatOf(t Tags, s Shape, on func(string) bool) (string, int) {
	b, floors := t["building"], Storeys(t)
	if oneOf(b, "ruin", "ruins", "collapsed") || !oneOf(t["ruins"], "", "no") {
		return "ruin", 3
	}
	known := builtOf[b]
	if known == "" || vague.MatchString(b) {
		if t["amenity"] == "place_of_worship" || b == "religious" {
			is, sure := worship[t["religion"]], 2
			if is == "" {
				is = "church"
			}
			if t["religion"] != "" {
				sure = 3
			}
			return is, sure
		}
		for _, o := range alsoOf {
			if is := o.says[t[o.key]]; is != "" {
				return is, 3
			}
		}
	}
	// what is in it, where the map only has a word for any building: the places inside were counted (found.go in internal/maps)
	if found := t["our:is"]; found != "" && loose.MatchString(b) {
		return found, 2
	}
	switch {
	case b == "residential" && s.Size < 2600:
		return "house", 2
	case b == "residential":
		return "apartments", 2
	case b == "commercial" && s.Size < 9000 && floors <= 3:
		return "shop", 2 // whoever sells there: a small one is a shop more often than an office
	case b == "commercial":
		return "office", 2
	case b == "industrial" && s.Round:
		return "tank", 2
	case known != "":
		return known, 3
	}
	// the map only knows that there is something: whatever it stands on says more
	yard := func(round, large string, from float64, small string) (string, int) {
		switch {
		case s.Round:
			return round, 2
		case s.Size > from && (large != "warehouse" || floors < Tall):
			return large, 2
		case s.Size < 420:
			return small, 1
		}
		return "", 0
	}
	switch {
	case on("ruins"):
		return "ruin", 2
	case on("garages"):
		return "garage", 2
	case on("allotments") && s.Size < 700:
		return "shed", 2
	case on("allotments"):
		return "", 0
	case on("works"):
		return yard("tank", "warehouse", 4000, "service")
	case on("farmyard"):
		return yard("silo", "barn", 2600, "shed")
	case on("greenhouses") && s.Size > 1500:
		return "greenhouse", 2
	}
	if s.Size >= 1200 {
		for _, use := range [][2]string{{"hospital", "hospital"}, {"university", "university"}, {"school", "school"}, {"retail", "shop"}} {
			if on(use[0]) && (use[1] != "shop" || floors <= 3) {
				return use[1], 2
			}
		}
	}
	// a tower that says nothing of itself: flats where people live, and somebody's offices anywhere else
	if floors >= Tall && s.Size >= 1200 {
		if on("homes") {
			return "apartments", 2
		}
		return "office", 1
	}
	if s.Size < 420 {
		if floors < 4 {
			return "shed", 1
		}
		return "", 0
	}
	if s.Size < 3600 && floors < Tall && on("homes") {
		return "house", 2
	}
	return "", 0
}

// ColorOf is a color as people write it on the map, by its name or in numbers, as #rrggbb. Nothing where it is none.
func ColorOf(s string) string {
	v := strings.TrimSpace(strings.ToLower(s))
	if !hex.MatchString(v) {
		return paints[v]
	}
	if len(v) == 4 {
		return "#" + strings.Repeat(v[1:2], 2) + strings.Repeat(v[2:3], 2) + strings.Repeat(v[3:4], 2)
	}
	return v
}

// feetOf is a length on the map in feet: meters, unless it says otherwise. Nothing where it is no number.
func feetOf(s string) float64 {
	v := number(s)
	if v <= 0 {
		return 0
	}
	if !feetSign.MatchString(s) {
		v *= 3.28084
	}
	return geo.Round(v*10) / 10
}

// Looks are how high something is, where it begins, and what it is made of, as far as the map says so. In feet, from the ground.
type Looks struct {
	High  float64 `json:"high,omitzero"`
	From  float64 `json:"from,omitzero"`
	Roof  string  `json:"roof,omitzero"`
	Wall  string  `json:"wall,omitzero"`
	Paint string  `json:"paint,omitzero"`
	Cover string  `json:"cover,omitzero"`
}

func looksOf(t Tags) Looks {
	l := Looks{High: feetOf(t["height"]), From: feetOf(t["min_height"]), Roof: roofs[t["roof:shape"]], Wall: matters[t["building:material"]], Paint: ColorOf(t["building:colour"]), Cover: ColorOf(t["roof:colour"])}
	if l.High > 0 && l.From >= l.High {
		l.From = 0
	}
	if l.High >= 3000 {
		l.High = 0
	}
	return l
}

// ---------- walls and fences ----------

// Barrier is a wall, a fence or a hedge. Line: where it runs. Outline: all around it, for one that is as thick as the map draws it.
type Barrier struct {
	Kind    string  `json:"kind"` // wall, city_wall, retaining, fence, hedge or rail
	Of      string  `json:"of"`   // stone, brick, concrete, wood, metal, chain, iron, ruin or leaf
	High    float64 `json:"high"`
	Wide    float64 `json:"wide"`
	Line    []Point `json:"line,omitempty"`
	Outline []Point `json:"outline,omitempty"`
}

var barriers = map[string]Barrier{
	"wall": {Kind: "wall", Of: "stone", High: 5.5, Wide: 1}, "city_wall": {Kind: "city_wall", Of: "stone", High: 20, Wide: 8}, "retaining_wall": {Kind: "retaining", Of: "stone", High: 3, Wide: 1.2},
	"fence": {Kind: "fence", Of: "metal", High: 4.5, Wide: 0.2}, "hedge": {Kind: "hedge", Of: "leaf", High: 4.5, Wide: 2.6},
	"guard_rail": {Kind: "rail", Of: "metal", High: 2.4, Wide: 0.4}, "handrail": {Kind: "rail", Of: "metal", High: 3, Wide: 0.2}, "jersey_barrier": {Kind: "wall", Of: "concrete", High: 2.8, Wide: 1.8},
}

func barrierOf(t Tags) (Barrier, bool) {
	b, ok := barriers[t["barrier"]]
	if !ok {
		if !cityWall.MatchString(t["historic"]) {
			return b, false
		}
		b = barriers["city_wall"]
	}
	by := stuffs[t["wall"]]
	if b.Kind == "fence" {
		by = fences[t["fence_type"]]
	}
	switch {
	case b.Kind == "hedge":
	case t["ruins"] == "yes" || t["historic"] == "ruins":
		b.Of = "ruin"
	case stuffs[t["material"]] != "":
		b.Of = stuffs[t["material"]]
	case by != "":
		b.Of = by
	}
	if high := feetOf(t["height"]); high > 0 {
		b.High = min(60, max(1, high))
	}
	if wide := feetOf(t["width"]); wide > 0 {
		b.Wide = min(20, wide)
	}
	return b, true
}

// ---------- the ground ----------

// coverOf is what one sees of the ground there, or nothing.
func coverOf(t Tags) string {
	for _, o := range covers {
		if is := o.says[t[o.key]]; is != "" {
			return is
		}
	}
	return ""
}

// usesOf is what an area says about the buildings on it, or nothing.
func usesOf(t Tags) string {
	if oneOf(t["historic"], "archaeological_site", "ruins") {
		return "ruins"
	}
	if use := landUse[t["landuse"]]; use != "" {
		return use
	}
	return campus[t["amenity"]]
}

// Thing is what stands about: a bench, a fountain, a statue or a lamp.
type Thing struct {
	Kind string `json:"kind"`
	At   Point  `json:"at"`
}

func thingOf(t Tags) string {
	switch {
	case t["amenity"] == "bench" || t["amenity"] == "fountain":
		return t["amenity"]
	case t["highway"] == "street_lamp":
		return "lamp"
	case t["tourism"] == "artwork" && oneOf(t["artwork_type"], "", "statue", "sculpture", "bust"), t["historic"] == "monument", t["historic"] == "memorial" && oneOf(t["memorial"], "statue", "bust", "obelisk", "column"):
		return "statue"
	}
	return ""
}

// Gate is a way through a wall. Open: nothing closes it.
type Gate struct {
	At   Point `json:"at"`
	Open bool  `json:"open,omitzero"`
}

// Rail is a track: rail or tram.
type Rail struct {
	Line []Point `json:"line"`
	Kind string  `json:"kind"`
}

// Part is a piece of a building with a height of its own.
type Part struct {
	Looks
	Outline []Point   `json:"outline"`
	Holes   [][]Point `json:"holes,omitempty"`
}

// marksOn are spots along a line, so far apart.
func marksOn(line []Point, apart float64) (out []Point) {
	left := apart / 2
	for i := 1; i < len(line); i++ {
		a, b := line[i-1], line[i]
		long := geo.Dist(a, b)
		for ; left < long; left += apart {
			out = append(out, geo.Tenths(Point{a[0] + (b[0]-a[0])*left/long, a[1] + (b[1]-a[1])*left/long}))
		}
		left -= long
	}
	return
}

// cutLine gives the parts of a line inside a convex outline that runs clockwise on the plan.
func cutLine(line, to []Point) (out [][]Point) {
	var run []Point
	end := func() {
		if len(run) > 0 {
			out = append(out, run)
		}
		run = nil
	}
	for i := 1; i < len(line); i++ {
		a, b := line[i-1], line[i]
		lo, hi := 0.0, 1.0
		for k, p := range to {
			q := to[(k+1)%len(to)]
			s, t := (q[0]-p[0])*(a[1]-p[1])-(q[1]-p[1])*(a[0]-p[0]), (q[0]-p[0])*(b[1]-p[1])-(q[1]-p[1])*(b[0]-p[0])
			switch {
			case s < 0 && t < 0:
				hi = -1
			case s < 0:
				lo = max(lo, s/(s-t))
			case t < 0:
				hi = min(hi, s/(s-t))
			}
		}
		if lo >= hi {
			end()
			continue
		}
		if len(run) == 0 || lo > 0 {
			end()
			run = []Point{{a[0] + (b[0]-a[0])*lo, a[1] + (b[1]-a[1])*lo}}
		}
		run = append(run, Point{a[0] + (b[0]-a[0])*hi, a[1] + (b[1]-a[1])*hi})
		if hi < 1 {
			end()
		}
	}
	end()
	return
}

// Outlines are the outlines of something, however the map tells them.
func (e *Element) Outlines() [][]LatLon { return e.outer() }
func (e *Element) outer() [][]LatLon {
	if e.Geometry != nil {
		return [][]LatLon{e.Geometry}
	}
	return e.rings("outer")
}

// groundOf says what the ground is used for at a spot.
func groundOf(elements []Element, ring func([]LatLon) []Point) func(Point) func(string) bool {
	type lot struct {
		use string
		q   []Point
	}
	var all []lot
	for i := range elements {
		e := &elements[i]
		use := usesOf(e.Tags)
		if e.Type == "node" || e.Tags["building"] != "" || use == "" {
			continue
		}
		for _, g := range e.outer() {
			if q := ring(g); len(q) > 2 {
				all = append(all, lot{use, q})
			}
		}
	}
	return func(p Point) func(string) bool {
		var here []string
		for _, l := range all {
			if !slices.Contains(here, l.use) && geo.Inside(l.q, p) {
				here = append(here, l.use)
			}
		}
		return func(use string) bool { return slices.Contains(here, use) }
	}
}

// partsOf are the pieces of buildings, by the building they say they are of. Those that say nothing belong to whoever is around them.
func partsOf(elements []Element) map[string][]*Element {
	out := map[string][]*Element{}
	for i := range elements {
		if t := elements[i].Tags; t["building"] == "" && !oneOf(t["building:part"], "", "no") {
			out[t["part_of"]] = append(out[t["part_of"]], &elements[i])
		}
	}
	return out
}

// over says whether a part stands on an outline: its middle, or, where it goes around a corner, any of it a little inside its edge.
func over(outline, part []Point) bool {
	mid := geo.Middle(part)
	return geo.Inside(outline, mid) || slices.ContainsFunc(part, func(p Point) bool {
		return geo.Inside(outline, Point{p[0] + (mid[0]-p[0])*0.1, p[1] + (mid[1]-p[1])*0.1})
	})
}

// piecesOn are the parts of a building. alone: whether it is all in one. Where it isn't, each outline has only what stands on it: the
// house next to a church would wear all of its towers otherwise.
func piecesOn(all map[string][]*Element, t Tags, outline []Point, alone bool, ring func([]LatLon) []Point, tall float64) (out []Part) {
	own := all[t["parts"]]
	if t["parts"] == "" || own == nil {
		own = all[""]
	}
	ground, low := 0.0, math.Inf(1)
	for _, e := range own {
		if e.Tags["location"] == "underground" || number(e.Tags["layer"]) < 0 {
			continue
		}
		inner := e.holes(ring)
		for _, g := range e.outer() {
			q := ring(g)
			if len(q) < 3 || geo.Area(q) < 4 || (e.Tags["part_of"] == "" && !geo.Inside(outline, geo.Middle(q))) || (!alone && !over(outline, q)) {
				continue
			}
			p := Part{Looks: looksOf(e.Tags), Outline: q}
			if p.High == 0 {
				p.High = tall
				if tall == 0 {
					p.High = 20
				}
				if n := whole(e.Tags["building:levels"]); n > 0 {
					p.High = n * 11
				}
				p.High = max(p.From+9, p.High)
			}
			for _, h := range inner {
				if geo.Inside(q, h[0]) {
					p.Holes = append(p.Holes, h)
				}
			}
			if p.From < 10 {
				ground += geo.Area(q)
			}
			if p.From > 0 {
				low = min(low, p.From)
			}
			out = append(out, p)
		}
	}
	// where they leave out what the rest stands on
	if len(out) > 0 && ground < geo.Area(outline)*0.5 {
		if math.IsInf(low, 1) {
			low = 14
			if tall > 0 {
				low = min(tall, 14)
			}
		}
		out = append(out, Part{Looks: Looks{High: low}, Outline: outline})
	}
	return
}
func (e *Element) holes(ring func([]LatLon) []Point) (out [][]Point) {
	for _, g := range e.rings("inner") {
		if q := ring(g); len(q) > 2 {
			out = append(out, q)
		}
	}
	return
}

// once leaves out buildings that are there twice, and small ones that somebody drew inside a large one: only what sticks out of it is seen.
func once(all []Building, left func(int64, string)) []Building {
	type box struct{ x0, z0, x1, z1, size float64 }
	boxes := make([]box, len(all))
	for i, b := range all {
		o := box{math.Inf(1), math.Inf(1), math.Inf(-1), math.Inf(-1), geo.Area(b.Outline)}
		for _, p := range b.Outline {
			o.x0, o.z0, o.x1, o.z1 = min(o.x0, p[0]), min(o.z0, p[1]), max(o.x1, p[0]), max(o.z1, p[1])
		}
		boxes[i] = o
	}
	out := make([]Building, 0, len(all))
	for i, b := range all {
		p := boxes[i]
		hidden := b.Trade == "" && func() bool {
			for j := range all {
				o, q := &all[j], boxes[j]
				if j == i || q.x0 > p.x0+2 || q.z0 > p.z0+2 || q.x1 < p.x1-2 || q.z1 < p.z1-2 || q.size < p.size || (q.size == p.size && j > i) || (o.Kind == "roof") != (b.Kind == "roof") {
					continue
				}
				if b.High > o.High+6 || o.From > 0 || slices.ContainsFunc(o.Holes, func(h []Point) bool { return geo.Inside(h, geo.Middle(b.Outline)) }) {
					continue
				}
				edge := append(slices.Clone(o.Outline), o.Outline[0])
				if !slices.ContainsFunc(b.Outline, func(c Point) bool {
					if geo.Inside(o.Outline, c) {
						return false
					}
					_, far := nearestOn(edge, c)
					return far >= 2
				}) {
					return true
				}
			}
			return false
		}()
		if hidden {
			left(b.ID/8, "is inside another building")
			continue
		}
		out = append(out, b)
	}
	corners := map[Point]int{}
	for _, b := range out {
		for k, p := range b.Outline {
			if !slices.Contains(b.Outline[:k], p) {
				corners[p]++
			}
		}
	}
	for i := range out {
		out[i].Joined = slices.ContainsFunc(out[i].Outline, func(p Point) bool { return corners[p] > 1 })
	}
	amidst(out)
	return out
}
