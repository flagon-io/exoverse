package land

import (
	"cmp"
	"math"
	"regexp"
	"slices"
	"strings"

	"github.com/flagon-io/exoverse/internal/geo"
)

// District is how many tiles a district is on a side. Each has one mark and one Visitors' Bureau, a few miles from the next.
const District = 16

// kind is one of a place that everybody around knows. own: whether it goes by its own name; the rest is named after whoever pays for it.
type kind struct {
	id, what string
	worth    int
	own      bool
	is       func(Tags) bool
}

func has(key string, values ...string) func(Tags) bool {
	return func(t Tags) bool { return oneOf(t[key], values...) }
}

var kinds = []kind{
	{"capitol", "the capitol", 9, true, func(t Tags) bool {
		return t["building"] == "capitol" || (t["office"] == "government" && t["government"] == "legislative" && t["wikidata"] != "")
	}},
	{"lighthouse", "the lighthouse", 7, true, has("man_made", "lighthouse")},
	{"castle", "the castle", 7, true, has("historic", "castle", "fort", "palace", "city_gate")},
	{"windmill", "the mill", 5, true, has("man_made", "windmill")},
	{"observatory", "the observatory", 5, true, has("man_made", "observatory")},
	{"townhall", "the city hall", 5, true, has("amenity", "townhall")},
	{"courthouse", "the courthouse", 4, true, has("amenity", "courthouse")},
	{"monument", "the monument", 4, true, has("historic", "monument", "ruins", "archaeological_site", "building", "mill")},
	{"museum", "the museum", 4, true, has("tourism", "museum")},
	{"tower", "the tower", 3, true, has("man_made", "tower", "water_tower")},
	{"library", "the library", 3, true, has("amenity", "library")},
	{"station", "the old station", 3, true, has("building", "train_station")},
	{"stadium", "the stadium", 4, false, has("leisure", "stadium")},
	{"zoo", "the zoo", 4, false, has("tourism", "zoo", "aquarium")},
	{"rides", "the theme park", 3, false, has("tourism", "theme_park")},
	{"theatre", "the theater", 2, false, has("amenity", "theatre", "arts_centre")},
}

// Marked is what the map is asked for, as Overpass wants it: only what could be a mark, and only with a name.
var Marked = func() string {
	var b strings.Builder
	for _, k := range [][2]string{{"tourism", "museum|zoo|aquarium|theme_park"}, {"historic", "castle|fort|palace|city_gate|monument|ruins|archaeological_site|building|mill"}, {"amenity", "townhall|courthouse|library|theatre|arts_centre"}, {"man_made", "lighthouse|windmill|observatory|tower|water_tower"}, {"leisure", "stadium"}, {"office", "government"}, {"building", "capitol|train_station"}} {
		b.WriteString(`nwr["` + k[0] + `"~"^(` + k[1] + `)$"]["name"];`)
	}
	return b.String()
}()

// quiet is where nobody goes for fun: a prayer, a lesson, a hospital bed and a grave are left in peace, and so is whoever lives in an
// old house.
func quiet(t Tags) bool {
	_, abandoned := t["abandoned"]
	return abandoned || t["religion"] != "" || t["healthcare"] != "" || t["memorial"] != "" || t["military"] != "" || t["landuse"] == "cemetery" || oneOf(t["access"], "private", "no") ||
		oneOf(t["amenity"], "place_of_worship", "school", "kindergarten", "hospital", "clinic", "hospice", "prison", "grave_yard", "monastery", "shelter", "social_facility") ||
		oneOf(t["historic"], "memorial", "tomb", "wayside_cross", "wayside_shrine") ||
		oneOf(t["building"], "church", "cathedral", "mosque", "synagogue", "temple", "chapel", "house", "residential", "apartments", "school", "hospital", "prison")
}

// Known is a place that people know, and how well known it is.
type Known struct {
	ID   int64
	Kind string
	Name string
	LatLon
	Fame int
}

var tongue = regexp.MustCompile(`^name:[a-z]{2}$`)

// KnownPlaces are those of a district by how well known they are. The same map always gives the same order.
func KnownPlaces(all []Element) []Known {
	var out []Known
	for _, e := range all {
		t := e.Tags
		k := slices.IndexFunc(kinds, func(k kind) bool { return k.is(t) })
		if k < 0 || quiet(t) {
			continue
		}
		at, ok := e.Middle()
		name := t["name:en"]
		if name == "" {
			name = t["name"]
		}
		name = cutTo(strings.TrimSpace(name), 80)
		if !ok || name == "" {
			continue
		}
		fame, tongues := kinds[k].worth, 0
		if t["wikipedia"] != "" {
			fame += 5
		}
		if t["wikidata"] != "" {
			fame += 2
		}
		for key := range t {
			if tongue.MatchString(key) {
				tongues++
			}
		}
		if !kinds[k].own {
			name = kinds[k].what
		}
		out = append(out, Known{e.ID, kinds[k].id, name, at, fame + min(3, tongues)})
	}
	slices.SortStableFunc(out, func(a, b Known) int { return cmp.Or(cmp.Compare(b.Fame, a.Fame), cmp.Compare(a.ID, b.ID)) })
	return out
}
func cutTo(s string, most int) string {
	if r := []rune(s); len(r) > most {
		return string(r[:most])
	}
	return s
}

// ---------- the Bureau ----------

const (
	bureauWide = 44 // how large the building is, in feet: to the sides,
	bureauDeep = 30 // and from the front to the back
	bureauRoom = 5  // and how much room it wants around it
	bureauOff  = 11 // between the street and its front: grass, the sidewalk, and a few feet to stand on
	farthest   = 1500
)

// Size is how much ground something of ours takes beside a street, in feet: to the sides, from the front to the back, and around it.
// Verge is how far its front stays from the street.
type Size struct{ Wide, Deep, Room, Verge float64 }

var bureauSize = Size{bureauWide, bureauDeep, bureauRoom, bureauOff}

func (z Size) on(s Spot, more float64) []Point {
	w, d := z.Wide/2+more, z.Deep/2+more
	return geo.Map([]Point{{-w, -d}, {w, -d}, {w, d}, {-w, d}}, s.Put)
}

// BureauOn is its outline on the ground, a little larger if asked.
func BureauOn(s Spot, more float64) []Point {
	return bureauSize.on(s, more)
}

// SiteBureau is where it goes: beside a street, facing it, as close to a spot as there is room for it. taken: what else is in the way.
func SiteBureau(m Tile, near Point, taken [][]Point, here func(Point) bool) (Spot, bool) {
	return SiteOf(bureauSize, m, near, taken, here)
}

// TakeOver is the shop that a Bureau has moved into: a gas station or a corner shop that has closed, or else any other small one, as close to
// a spot as there is one. It stands right where that stood, and looks to where people used to drive up. An empty lot is somebody's, and a
// shop has a way in and somewhere to park. taken: what else is in the way.
func TakeOver(m Tile, near Point, taken [][]Point, here func(Point) bool) (Spot, bool) {
	type try struct {
		Spot
		far float64
	}
	var all []try
	for _, b := range m.Buildings {
		mid, size := geo.Middle(b.Outline), geo.Area(b.Outline)
		if b.Kind != "hall" || b.Trade == "" || b.Trade == "bed" || b.Joined || size < 500 || size > 6000 || !here(mid) {
			continue
		}
		far := geo.Dist(mid, near)
		if far > farthest {
			continue
		}
		if b.Trade != "fuel" && b.Trade != "corner" {
			far += 1000
		}
		to := b.Pumps
		if to == nil {
			to = b.Front
		}
		if to == nil {
			road, ok := Facing(m.Roads, m.Buildings, mid)
			if !ok {
				continue
			}
			to = &road.At
		}
		// square with the walls that stood there
		way, best := grain(b.Outline), math.Inf(-1)
		turn := 0.0
		for i := range 4 {
			sin, cos := math.Sincos((way + float64(i)*90) * math.Pi / 180)
			if straight := cos*(to[0]-mid[0]) + sin*(to[1]-mid[1]); straight > best {
				best, turn = straight, math.Atan2(-cos, sin)*180/math.Pi
			}
		}
		p := geo.Tenths(mid)
		all = append(all, try{Spot{p[0], p[1], geo.Round(turn*10) / 10}, far})
	}
	slices.SortStableFunc(all, func(a, b try) int {
		return cmp.Or(cmp.Compare(a.far, b.far), cmp.Compare(a.X, b.X), cmp.Compare(a.Z, b.Z))
	})
	// what goes away with the shop is not in its way
	var busy [][]Point
	for _, o := range taken {
		mid := geo.Middle(o)
		if !slices.ContainsFunc(m.Buildings, func(b Building) bool { return b.Kind == "roof" && geo.Dist(geo.Middle(b.Outline), mid) < 2 }) {
			busy = append(busy, o)
		}
	}
	for _, s := range all {
		q := BureauOn(s.Spot, 1)
		mid := Point{s.X, s.Z}
		if slices.ContainsFunc(busy, func(o []Point) bool { return geo.Dist(geo.Middle(o), mid) > 2 && geo.Close(q, o, 0) }) {
			continue
		}
		if !slices.ContainsFunc(m.Roads, func(r Road) bool { return r.Over == nil && r.Kind != "walk" && r.crosses(bureauSize, s.Spot, 0) }) {
			return s.Spot, true
		}
	}
	return Spot{}, false
}

// Cleared is whether something gives way to a Bureau: the shop that was there before, and the roof over its pumps.
func Cleared(b Building, s Spot) bool {
	q := BureauOn(s, 1)
	if b.Kind == "roof" {
		const front = 34 // feet before its door, where one looks up at its name
		p := geo.Map([]Point{{-bureauWide / 2, 0}, {bureauWide / 2, 0}, {bureauWide / 2, bureauDeep/2 + front}, {-bureauWide / 2, bureauDeep/2 + front}}, s.Put)
		return geo.Close(q, b.Outline, 0) || geo.Close(p, b.Outline, 0)
	}
	return geo.Close(q, b.Outline, 0)
}

// crosses is whether a road runs over the ground of something that stands there.
func (r Road) crosses(size Size, s Spot, room float64) bool {
	for i := 1; i < len(r.Line); i++ {
		a, b := r.Line[i-1], r.Line[i]
		long := geo.Dist(a, b)
		for d := 0.0; d <= long; d += 4 {
			f := 0.0
			if long > 0 {
				f = d / long
			}
			u := geo.Turned(0, 0, -s.Turn, Point{a[0] + (b[0]-a[0])*f - s.X, a[1] + (b[1]-a[1])*f - s.Z})
			if math.Abs(u[0]) < size.Wide/2+room+r.Width/2 && math.Abs(u[1]) < size.Deep/2+room+r.Width/2 {
				return true
			}
		}
	}
	return false
}

// Standing is the outline of every building that a tile's map has any part of. A building belongs to the tile its middle is in, and a
// large one reaches far into the next: whoever only looks at a tile's own puts a Bureau into a department store.
func Standing(all []Element, plan func(LatLon) Point) [][]Point {
	var out [][]Point
	for _, b := range ReadTile(all, plan, func(Point) bool { return true }, nil).Buildings {
		out = append(out, b.Outline)
	}
	return out
}

// SiteOf is the same for something of any size.
func SiteOf(size Size, m Tile, near Point, taken [][]Point, here func(Point) bool) (Spot, bool) {
	busy := slices.Clone(taken)
	var homes []Point
	for _, b := range m.Buildings {
		busy = append(busy, b.Outline)
		if b.Kind == "house" {
			homes = append(homes, geo.Middle(b.Outline))
		}
	}
	for _, a := range m.Areas {
		if oneOf(a.Kind, "water", "pool", "court") {
			busy = append(busy, a.Outline)
		}
	}
	type try struct {
		Spot
		far float64
	}
	var spots []try
	for _, r := range m.Roads {
		if r.Kind == "walk" || r.Over != nil {
			continue
		}
		off := r.Width/2 + size.Verge + size.Deep/2
		for i := 1; i < len(r.Line); i++ {
			a, b := r.Line[i-1], r.Line[i]
			long := geo.Dist(a, b)
			if long < 1 {
				continue
			}
			dx, dz := (b[0]-a[0])/long, (b[1]-a[1])/long
			for d := min(9, long/2); d < long; d += 18 {
				for _, side := range []float64{-1, 1} {
					p := Point{a[0] + dx*d - dz*side*off, a[1] + dz*d + dx*side*off}
					far := geo.Dist(p, near)
					if far > farthest || !here(p) {
						continue
					}
					// not in anybody's front yard, if there is another way
					if slices.ContainsFunc(homes, func(h Point) bool { return geo.Dist(h, p) < 75 }) {
						far += 500
					}
					// its front looks back at the street
					spots = append(spots, try{Spot{p[0], p[1], math.Atan2(-dz*side, -dx*side) * 180 / math.Pi}, far})
				}
			}
		}
	}
	slices.SortStableFunc(spots, func(a, b try) int {
		return cmp.Or(cmp.Compare(a.far, b.far), cmp.Compare(a.X, b.X), cmp.Compare(a.Z, b.Z))
	})
	free := func(s Spot) bool {
		q := size.on(s, size.Room)
		if slices.ContainsFunc(busy, func(o []Point) bool { return geo.Close(q, o, 0) }) {
			return false
		}
		// no street or path through it
		return !slices.ContainsFunc(m.Roads, func(r Road) bool { return r.Over == nil && r.crosses(size, s, size.Room) })
	}
	for _, s := range spots {
		if free(s.Spot) {
			p := geo.Tenths(Point{s.X, s.Z})
			return Spot{p[0], p[1], geo.Round(s.Turn*10) / 10}, true
		}
	}
	return Spot{}, false
}

// ---------- ground that is everybody's ----------

// Public is why a lot can't be had.
type Public string

// Says is what one tells whoever wants it.
var Says = map[Public]string{
	"park": "A park", "school": "A school", "worship": "A place of worship", "hospital": "A hospital", "cemetery": "A cemetery", "civic": "A public building", "station": "A station", "landmark": "A landmark", "bureau": "The Visitors’ Bureau",
}

// CommonOf is what the spare map calls such a place, by the class of its area or its dot.
var CommonOf = map[string]Public{
	"school": "school", "college": "school", "university": "school", "kindergarten": "school", "education": "school", "hospital": "hospital", "cemetery": "cemetery", "place_of_worship": "worship", "park": "park", "public_park": "park",
	"playground": "park", "town_hall": "civic", "library": "civic", "fire_station": "civic", "police": "civic", "museum": "civic", "railway": "station", "stadium": "civic", "zoo": "park", "military": "civic",
}

// Common is ground that is everybody's: one spot, or an outline.
type Common struct {
	Why Public
	At  []Point
}

// IsPublic is whether a lot is public ground: it lies in some, or somebody marked a spot on it. A dot alone counts only where nobody
// lives, since a park has its dot in the middle, but some of them end up on the house across the street.
func IsPublic(outline []Point, all []Common, lived bool) Public {
	m := geo.Middle(outline)
	for _, c := range all {
		if (len(c.At) > 2 && geo.Inside(c.At, m)) || (len(c.At) <= 2 && !lived && geo.Inside(outline, c.At[0])) {
			return c.Why
		}
	}
	return ""
}
