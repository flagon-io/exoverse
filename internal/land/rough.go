package land

import (
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

// Dice gives numbers from 0 to 1 that only look random: the same ones for the same seed, here and in every client.
func Dice(seed int64) func() float64 {
	a := uint32(seed) ^ 0x9e3779b9
	return func() float64 {
		a += 0x6d2b79f5
		t := (a ^ a>>15) * (1 | a)
		t = (t + (t^t>>7)*(61|t)) ^ t
		return float64(t^t>>14) / (1 << 32)
	}
}

// grain is the way most of an outline runs, in degrees.
func grain(q []Point) float64 {
	s, c := 0.0, 0.0
	for i, p := range q {
		n := q[(i+1)%len(q)]
		a, l := math.Atan2(n[1]-p[1], n[0]-p[0])*4, geo.Dist(n, p)
		s += math.Sin(a) * l
		c += math.Cos(a) * l
	}
	return math.Atan2(s, c) / 4 * (180 / math.Pi)
}

// Beside is the closest spot of a street.
type Beside struct {
	At         Point
	Far, Width float64
}

// NearestRoad is the closest point on any road that a house may face.
func NearestRoad(roads []Road, p Point) (Beside, bool) {
	best, found := Beside{Far: math.Inf(1)}, false
	for _, r := range roads {
		if r.Kind == "walk" {
			continue
		}
		for i := 1; i < len(r.Line); i++ {
			at, _ := geo.OnLine(r.Line[i-1], r.Line[i], p)
			far := geo.Dist(at, p)
			if r.Kind == "main" {
				far *= 1.6 // backs onto a main road rather than facing it
			}
			if far < best.Far {
				best, found = Beside{at, far, r.Width}, true
			}
		}
	}
	return best, found
}

// Facing is the closest road that can be seen from p, past the other houses: a front door looks at a street, not at whoever lives
// between the two. If there is none, the closest one has to do.
func Facing(roads []Road, houses []Building, p Point) (Beside, bool) {
	hidden := func(to Point) bool {
		n := max(1, int(geo.Dist(p, to)/3))
		return slices.ContainsFunc(houses, func(b Building) bool {
			if b.Kind != "house" && b.Kind != "hall" || geo.Inside(b.Outline, p) {
				return false
			}
			for i := range n {
				f := float64(i) / float64(n)
				if geo.Inside(b.Outline, Point{p[0] + (to[0]-p[0])*f, p[1] + (to[1]-p[1])*f}) {
					return true
				}
			}
			return false
		})
	}
	var best Beside
	found := false
	for i := range roads {
		if b, ok := NearestRoad(roads[i:i+1], p); ok && (!found || b.Far < best.Far) && !hidden(b.At) {
			best, found = b, true
		}
	}
	if !found || best.Far > 300 {
		return NearestRoad(roads, p)
	}
	return best, true
}

// Off is how far a spot is from the middle of a road, whatever kind of road that is.
func (r Road) Off(p Point) float64 {
	if len(r.Line) < 2 {
		return math.Inf(1)
	}
	_, far := nearestOn(r.Line, p)
	return far
}
