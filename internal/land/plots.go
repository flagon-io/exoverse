package land

import (
	"math"

	"github.com/flagon-io/exoverse/internal/geo"
)

// Plot is a lot. Why: what is there, where the ground is everybody's and nobody can have it.
type Plot struct {
	ID      string  `json:"id"`
	Outline []Point `json:"outline"`
	Why     Public  `json:"why,omitzero"`
}

// PriceOf is what a lot costs whoever moves there. The first one somebody has is a present, which is not decided here.
func PriceOf(acres float64) int {
	return int(geo.Round((300+min(acres, 4)*2200)/50) * 50)
}

// Guess is a lot that nobody has a map of, and the middle of the building it is around.
type Guess struct {
	Of      Point
	Outline []Point
}

// Guessed makes lots for where nobody gives away a map of them: around each building as far as the street in front, halfway to the
// next house, and a backyard deep. within: the outline of the tile, which they don't cross.
func Guessed(buildings []Building, roads []Road, within []Point) []Guess {
	type home struct {
		at Point
		q  []Point
	}
	var all []home
	for _, b := range buildings {
		if b.Kind == "house" || b.Kind == "hall" {
			all = append(all, home{geo.Middle(b.Outline), b.Outline})
		}
	}
	var out []Guess
	for i, h := range all {
		c := h.at
		u, v := 0.0, 1.0
		if road, ok := NearestRoad(roads, c); ok && road.Far > 1 {
			l := geo.Dist(road.At, c)
			u, v = (road.At[0]-c[0])/l, (road.At[1]-c[1])/l
		}
		reach := 0.0
		for _, p := range h.q {
			reach = max(reach, geo.Dist(p, c))
		}
		side, back := reach+24, reach+42
		q := geo.Clockwise(geo.Map([]Point{{-side, -back}, {side, -back}, {side, back}, {-side, back}}, func(p Point) Point {
			return Point{c[0] - v*p[0] + u*p[1], c[1] + u*p[0] + v*p[1]}
		}))
		// keeps what is no further than so many feet from the middle that way
		cut := func(dx, dz, far float64) {
			off := func(p Point) float64 { return (p[0]-c[0])*dx + (p[1]-c[1])*dz - far }
			var left []Point
			for k, p := range q {
				n := q[(k+1)%len(q)]
				s, t := off(p), off(n)
				if s <= 0 {
					left = append(left, p)
				}
				if (s <= 0) != (t <= 0) {
					left = append(left, Point{p[0] + (n[0]-p[0])*s/(s-t), p[1] + (n[1]-p[1])*s/(s-t)})
				}
			}
			q = left
		}
		for j, o := range all {
			if d := geo.Dist(o.at, c); j != i && d > 1 && d < back*2.9 {
				cut((o.at[0]-c[0])/d, (o.at[1]-c[1])/d, d/2)
			}
		}
		for _, r := range roads {
			if r.Kind == "walk" {
				continue
			}
			for k := 1; k < len(r.Line); k++ {
				on, _ := geo.OnLine(r.Line[k-1], r.Line[k], c)
				d := geo.Dist(on, c)
				if d > r.Width/2+8 && d < back*1.5 {
					cut((on[0]-c[0])/d, (on[1]-c[1])/d, d-r.Width/2-3)
				}
			}
		}
		if len(q) > 2 {
			q = geo.Clip(q, within)
		}
		if len(q) > 2 && geo.Area(q) > 900 {
			out = append(out, Guess{c, q})
		}
	}
	return out
}

// Acres is how much land an outline is around.
func Acres(q []Point) float64 { return math.Abs(geo.Area(q)) / 43_560 }
