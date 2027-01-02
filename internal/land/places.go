package land

import (
	"cmp"
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

// ---------- what we put beside a street ----------

// farthest is how far from where it was wanted something may end up, in feet.
const farthest = 1500

// Size is how much ground something of ours takes beside a street, in feet: to the sides, from the front to the back, and around it.
// Verge is how far its front stays from the street.
type Size struct{ Wide, Deep, Room, Verge float64 }

func (z Size) on(s Spot, more float64) []Point {
	w, d := z.Wide/2+more, z.Deep/2+more
	return geo.Map([]Point{{-w, -d}, {w, -d}, {w, d}, {-w, d}}, s.Put)
}

// Station is whether a building is a gas station one could walk into: not the roof over its pumps.
func Station(b Building) bool { return b.Trade == "fuel" && b.Kind != "roof" }

// Called is what a shop has over its door, as far as the map says what it is.
func Called(b Building) string { return ours(b.ID, b.Trade, b.Sign) }

// RoadBy is the name of the closest road that has one, or nothing where there is none for a few hundred feet.
func RoadBy(roads []Road, p Point) string {
	best, name := 400.0, ""
	for _, r := range roads {
		if r.Name == "" || r.Kind == "walk" {
			continue
		}
		for i := 1; i < len(r.Line); i++ {
			at, _ := geo.OnLine(r.Line[i-1], r.Line[i], p)
			if far := geo.Dist(at, p); far < best {
				best, name = far, r.Name
			}
		}
	}
	return name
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
// large one reaches far into the next: whoever only looks at a tile's own puts something into a department store.
func Standing(all []Element, plan func(LatLon) Point) [][]Point {
	var out [][]Point
	for _, b := range ReadTile(all, plan, func(Point) bool { return true }, nil).Buildings {
		out = append(out, b.Outline)
	}
	return out
}

// SiteOf is where something of ours goes: beside a street, facing it, as close to a spot as there is room for it. taken: what else is in the way.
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
	"park": "A park", "school": "A school", "worship": "A place of worship", "hospital": "A hospital", "cemetery": "A cemetery", "civic": "A public building", "station": "A station", "landmark": "A landmark", "fuel": "A gas station",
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
