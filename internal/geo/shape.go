package geo

import (
	"cmp"
	"math"
	"slices"
)

// Point is a spot on a plan, in feet: to the right, and down.
type Point [2]float64

func Dist(a, b Point) float64 { return math.Hypot(a[0]-b[0], a[1]-b[1]) }

// Rect is an outline from its corner and its size.
func Rect(x, z, w, d float64) []Point { return []Point{{x, z}, {x + w, z}, {x + w, z + d}, {x, z + d}} }

// Inside is whether a spot is in an outline.
func Inside(q []Point, p Point) bool {
	odd := false
	for i, j := 0, len(q)-1; i < len(q); j, i = i, i+1 {
		a, b := q[i], q[j]
		if (a[1] > p[1]) != (b[1] > p[1]) && p[0] < (b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0] {
			odd = !odd
		}
	}
	return odd
}

// Turned goes from beside and in front of the middle of something to the plan.
func Turned(x, z, degrees float64, p Point) Point {
	s, c := math.Sincos(degrees * math.Pi / 180)
	return Point{x + p[0]*c - p[1]*s, z + p[0]*s + p[1]*c}
}

// Area is positive for what runs clockwise as one looks at the plan.
func Area(q []Point) float64 {
	sum := 0.0
	for i, p := range q {
		n := q[(i+1)%len(q)]
		sum += p[0]*n[1] - n[0]*p[1]
	}
	return sum / 2
}

// Middle is the center of gravity of an outline.
func Middle(q []Point) Point {
	a := Area(q) * 6
	if a == 0 {
		a = 1
	}
	var m Point
	for i, p := range q {
		n := q[(i+1)%len(q)]
		k := p[0]*n[1] - n[0]*p[1]
		m[0] += (p[0] + n[0]) * k
		m[1] += (p[1] + n[1]) * k
	}
	return Point{m[0] / a, m[1] / a}
}

// Clockwise turns an outline around that runs the other way. It changes the outline itself.
func Clockwise(q []Point) []Point {
	if Area(q) < 0 {
		slices.Reverse(q)
	}
	return q
}

// OnLine is the closest spot between two others, and how much of the way there lies before it.
func OnLine(a, b, p Point) (Point, float64) {
	ex, ez := b[0]-a[0], b[1]-a[1]
	long := ex*ex + ez*ez
	if long == 0 {
		long = 1
	}
	k := max(0, min(1, ((p[0]-a[0])*ex+(p[1]-a[1])*ez)/long))
	return Point{a[0] + ex*k, a[1] + ez*k}, k
}

// Clip is the part of an outline inside a convex one that runs clockwise.
func Clip(q, to []Point) []Point {
	for i, a := range to {
		b := to[(i+1)%len(to)]
		side := func(p Point) float64 { return (b[0]-a[0])*(p[1]-a[1]) - (b[1]-a[1])*(p[0]-a[0]) }
		var out []Point
		for k, p := range q {
			n := q[(k+1)%len(q)]
			s, t := side(p), side(n)
			if s >= 0 {
				out = append(out, p)
			}
			if (s >= 0) != (t >= 0) {
				out = append(out, Point{p[0] + (n[0]-p[0])*s/(s-t), p[1] + (n[1]-p[1])*s/(s-t)})
			}
		}
		q = out
	}
	return q
}

// Around is the shape of a string that is pulled around some spots.
func Around(points []Point) []Point {
	all := slices.Clone(points)
	slices.SortFunc(all, func(a, b Point) int { return cmp.Or(cmp.Compare(a[0], b[0]), cmp.Compare(a[1], b[1])) })
	half := func(list []Point) []Point {
		var out []Point
		for _, p := range list {
			for len(out) > 1 {
				a, b := out[len(out)-2], out[len(out)-1]
				if (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]) > 0 {
					break
				}
				out = out[:len(out)-1]
			}
			out = append(out, p)
		}
		return out[:max(0, len(out)-1)]
	}
	there := half(all)
	slices.Reverse(all)
	return append(there, half(all)...)
}

// Close is whether two shapes come closer to each other than some feet.
func Close(a, b []Point, feet float64) bool {
	walk := func(q []Point) []Point {
		var out []Point
		for i, p := range q {
			to := q[(i+1)%len(q)]
			n := max(1, int(math.Ceil(Dist(to, p)/3)))
			for k := range n {
				f := float64(k) / float64(n)
				out = append(out, Point{p[0] + (to[0]-p[0])*f, p[1] + (to[1]-p[1])*f})
			}
		}
		return out
	}
	p, q := walk(a), walk(b)
	if slices.ContainsFunc(p, func(s Point) bool { return Inside(b, s) }) || slices.ContainsFunc(q, func(s Point) bool { return Inside(a, s) }) {
		return true
	}
	return feet > 0 && slices.ContainsFunc(p, func(s Point) bool {
		return slices.ContainsFunc(q, func(t Point) bool { return Dist(s, t) < feet })
	})
}

// Map does something to every spot of an outline.
func Map(q []Point, by func(Point) Point) []Point {
	out := make([]Point, len(q))
	for i, p := range q {
		out[i] = by(p)
	}
	return out
}

// Round is to the nearest whole number, halves up, as clients do it.
func Round(v float64) float64 { return math.Floor(v + 0.5) }

// Tenths rounds a spot to a tenth of a foot.
func Tenths(p Point) Point { return Point{Round(p[0]*10) / 10, Round(p[1]*10) / 10} }
