package land

import (
	"cmp"
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

// Thin spots are places where the world has worn through a little. Which places those are comes out of the open map, by what is really
// there. What stands on one is ours: a box beside the closest street, never on the thing itself, which has a fence for good reasons.

// ThinSquare is how many tiles the square is on a side that has one of each kind: about two miles.
const ThinSquare = 8

func has(key string, values ...string) func(Tags) bool {
	return func(t Tags) bool { return oneOf(t[key], values...) }
}

// quiet is where nobody goes for fun: a prayer, a lesson, a hospital bed and a grave are left in peace.
func quiet(t Tags) bool {
	return t["military"] != "" || t["landuse"] == "cemetery" ||
		oneOf(t["amenity"], "place_of_worship", "school", "kindergarten", "hospital", "clinic", "hospice", "prison", "grave_yard", "monastery", "shelter", "social_facility") ||
		oneOf(t["building"], "church", "cathedral", "mosque", "synagogue", "temple", "chapel", "house", "residential", "apartments", "school", "hospital", "prison")
}

// ThinSize is the ground that the box on one takes. It stands right behind the curb, as such boxes do: farther back begin the fences.
var ThinSize = Size{12, 7, 1, 3}

type thinKind struct {
	id, what string
	worth    float64 // in feet that one would go farther for it
	is       func(Tags) bool
}

var thinKinds = []thinKind{
	{"hot", "the substation", 4000, has("power", "substation")},
	{"hot", "the transformer", 1500, has("power", "transformer")},
	{"hot", "the power line", 0, has("power", "tower")},
	{"wet", "the water tower", 4000, has("man_made", "water_tower")},
	{"wet", "the pumping station", 3500, has("man_made", "pumping_station", "water_works", "reservoir_covered")},
	{"wet", "the canal", 3000, has("waterway", "canal")},
	{"wet", "the weir", 3000, has("waterway", "dam", "weir", "lock_gate")},
	{"wet", "the pond", 1000, has("natural", "water")},
	{"wet", "the creek", 500, has("waterway", "river", "stream")},
}

// Thin is what a map is asked for, to find them.
const Thin = `nwr["power"~"^(substation|transformer|tower)$"];nwr["man_made"~"^(water_tower|pumping_station|water_works|reservoir_covered)$"];nwr["waterway"~"^(canal|dam|weir|lock_gate|river|stream)$"];nwr["natural"="water"];`

// Worn is a place that would do for a thin spot.
type Worn struct {
	ID int64
	LatLon
	What string // what one calls it
	far  float64
}

// WornPlaces are those of a kind, the best first: what stands for it most, and is not at the edge of the square. The same map always
// gives the same order.
func WornPlaces(all []Element, kind string, middle LatLon) []Worn {
	frame := geo.Anchor{Lat: middle.Lat, Lon: middle.Lon}
	var out []Worn
	for _, e := range all {
		at, ok := e.Middle()
		// what is under the ground or in somebody's cellar is not a place to go to
		if !ok || e.Tags["location"] == "underground" || e.Tags["location"] == "indoor" || e.Tags["tunnel"] != "" || e.Tags["intermittent"] == "yes" || quiet(e.Tags) {
			continue
		}
		i := slices.IndexFunc(thinKinds, func(k thinKind) bool { return k.id == kind && k.is(e.Tags) })
		if i < 0 {
			continue
		}
		p := frame.ToPlan(at)
		out = append(out, Worn{e.ID, at, thinKinds[i].what, math.Hypot(p[0], p[1]) - thinKinds[i].worth})
	}
	slices.SortStableFunc(out, func(a, b Worn) int { return cmp.Or(cmp.Compare(a.far, b.far), cmp.Compare(a.ID, b.ID)) })
	return out
}
