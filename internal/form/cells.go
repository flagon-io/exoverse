package form

import (
	"cmp"
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

// The rooms that lines make. The same as web/play/src/rules/base/cells.ts, step by step and in the same order.

type Point = geo.Point
type line [2]Point

// cell is a closed shape. holes are what stands inside of it by itself.
type cell struct {
	outline []Point
	holes   [][]Point
}

const near = 0.01

func round(v float64) float64 { return math.Floor(v*1e4+0.5) / 1e4 }
func areaOf(q []Point) float64 {
	s := 0.0
	for i, p := range q {
		n := q[(i+1)%len(q)]
		s += p[0]*n[1] - n[0]*p[1]
	}
	return s / 2
}

// beside is how far along a line a spot is, from 0 to 1, and how far off it.
func beside(a, b, p Point) (along, off float64) {
	u, v := b[0]-a[0], b[1]-a[1]
	k := max(0, min(1, ((p[0]-a[0])*u+(p[1]-a[1])*v)/cmp.Or(u*u+v*v, 1)))
	return k, math.Hypot(p[0]-a[0]-u*k, p[1]-a[1]-v*k)
}
func within(q []Point, p Point) bool {
	odd := false
	for i := range q {
		a, c := q[i], q[(i+len(q)-1)%len(q)]
		if (a[1] > p[1]) != (c[1] > p[1]) && p[0] < (c[0]-a[0])*(p[1]-a[1])/(c[1]-a[1])+a[0] {
			odd = !odd
		}
	}
	return odd
}
func (c cell) holds(p Point) bool {
	return within(c.outline, p) && !slices.ContainsFunc(c.holes, func(h []Point) bool { return within(h, p) })
}
func offEdge(q []Point, p Point) float64 {
	least := math.Inf(1)
	for i, a := range q {
		_, off := beside(a, q[(i+1)%len(q)], p)
		least = min(least, off)
	}
	return least
}

func tidy(q []Point) []Point {
	out := slices.Clone(q)
	for i := 0; i < len(out) && len(out) > 3; {
		a, b, c := out[(i+len(out)-1)%len(out)], out[i], out[(i+1)%len(out)]
		if math.Abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])) < 1e-6 && (b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]) > 0 {
			out = slices.Delete(out, i, i+1)
		} else {
			i++
		}
	}
	return out
}

// crossing is where two lines meet, along each of them.
func crossing(a, b, c, d Point) (s, t float64, ok bool) {
	ux, uz, vx, vz := b[0]-a[0], b[1]-a[1], d[0]-c[0], d[1]-c[1]
	x := ux*vz - uz*vx
	if math.Abs(x) < 1e-9 {
		return 0, 0, false
	}
	return ((c[0]-a[0])*vz - (c[1]-a[1])*vx) / x, ((c[0]-a[0])*uz - (c[1]-a[1])*ux) / x, true
}

func cells(lines []line) (out []cell, around [][]Point) {
	var spots []Point
	spot := func(p Point) {
		if !slices.ContainsFunc(spots, func(q Point) bool { return math.Hypot(q[0]-p[0], q[1]-p[1]) < near }) {
			spots = append(spots, p)
		}
	}
	for _, l := range lines {
		spot(l[0])
		spot(l[1])
	}
	for i, l := range lines {
		for _, m := range lines[i+1:] {
			if s, t, ok := crossing(l[0], l[1], m[0], m[1]); ok && s > 0 && s < 1 && t > 0 && t < 1 {
				spot(Point{round(l[0][0] + (l[1][0]-l[0][0])*s), round(l[0][1] + (l[1][1]-l[0][1])*s)})
			}
		}
	}
	next := make([][]int, len(spots))
	for _, l := range lines {
		type hit struct {
			i  int
			at float64
		}
		var on []hit
		for i, p := range spots {
			if at, off := beside(l[0], l[1], p); off < near {
				on = append(on, hit{i, at})
			}
		}
		slices.SortStableFunc(on, func(p, q hit) int { return cmp.Or(cmp.Compare(p.at, q.at), cmp.Compare(p.i, q.i)) })
		for k := 1; k < len(on); k++ {
			i, j := on[k-1].i, on[k].i
			if !slices.Contains(next[i], j) {
				next[i], next[j] = append(next[i], j), append(next[j], i)
			}
		}
	}
	// what leads nowhere closes nothing
	for i := range next {
		for at := i; len(next[at]) == 1; {
			to := next[at][0]
			next[at] = nil
			next[to] = slices.DeleteFunc(next[to], func(o int) bool { return o == at })
			at = to
		}
	}
	for i, all := range next {
		turn := func(o int) float64 { return math.Atan2(spots[o][1]-spots[i][1], spots[o][0]-spots[i][0]) }
		slices.SortStableFunc(all, func(p, q int) int { return cmp.Compare(turn(p), turn(q)) })
	}
	seen := map[[2]int]bool{}
	for from, all := range next {
		for _, to := range all {
			var ring []Point
			for a, b := from, to; !seen[[2]int{a, b}]; {
				seen[[2]int{a, b}] = true
				ring = append(ring, spots[a])
				ways := next[b]
				a, b = b, ways[(slices.Index(ways, a)+len(ways)-1)%len(ways)]
			}
			if size := areaOf(ring); size > 0.05 {
				out = append(out, cell{outline: tidy(ring)})
			} else if size < -0.05 {
				around = append(around, tidy(ring))
			}
		}
	}
	for _, ring := range around {
		p := spotIn(cell{outline: ring})
		home := -1
		for i, c := range out {
			if size := areaOf(c.outline); size > -areaOf(ring)+0.05 && within(c.outline, p) && (home < 0 || size < areaOf(out[home].outline)) {
				home = i
			}
		}
		if home < 0 {
			continue
		}
		o := out[home].outline
		if !slices.ContainsFunc(ring, func(q Point) bool { return offEdge(o, q) <= near && !within(o, q) }) {
			out[home].holes = append(out[home].holes, ring)
		}
	}
	return out, around
}

// spotIn is a spot in the middle of a shape, as far from its sides as it gets.
func spotIn(c cell) Point {
	rings := append([][]Point{c.outline}, c.holes...)
	var zs []float64
	for _, q := range rings {
		for _, p := range q {
			zs = append(zs, p[1])
		}
	}
	slices.Sort(zs)
	zs = slices.Compact(zs)
	best, far := c.outline[0], -1.0
	for i := 1; i < len(zs); i++ {
		if zs[i]-zs[i-1] < 1e-6 {
			continue
		}
		z := (zs[i] + zs[i-1]) / 2
		var xs []float64
		for _, q := range rings {
			for k, a := range q {
				if d := q[(k+1)%len(q)]; (a[1] > z) != (d[1] > z) {
					xs = append(xs, a[0]+(d[0]-a[0])*(z-a[1])/(d[1]-a[1]))
				}
			}
		}
		slices.Sort(xs)
		for k := 1; k < len(xs); k += 2 {
			p := Point{(xs[k] + xs[k-1]) / 2, z}
			off := math.Inf(1)
			for _, q := range rings {
				off = min(off, offEdge(q, p))
			}
			if off > far+1e-9 {
				best, far = p, off
			}
		}
	}
	return Point{round(best[0]), round(best[1])}
}

// whole is one outline for a shape with holes, with a cut from its edge to each of them.
func whole(c cell) []Point {
	ring, left := c.outline, slices.Clone(c.holes)
	clear := func(p, q Point) bool {
		for _, r := range append([][]Point{ring}, left...) {
			for k, a := range r {
				if s, t, ok := crossing(p, q, a, r[(k+1)%len(r)]); ok && s > 1e-6 && s < 1-1e-6 && t > -1e-6 && t < 1+1e-6 {
					return false
				}
			}
		}
		return true
	}
	for len(left) > 0 {
		far, hole, at, to := math.Inf(1), 0, 0, 0
		for n, h := range left {
			for i, p := range ring {
				for j, q := range h {
					if d := math.Hypot(p[0]-q[0], p[1]-q[1]); d < far-1e-9 && clear(p, q) {
						far, hole, at, to = d, n, i, j
					}
				}
			}
		}
		if math.IsInf(far, 1) {
			return ring
		}
		h := left[hole]
		left = slices.Delete(left, hole, hole+1)
		ring = slices.Concat(ring[:at+1], h[to:], h[:to+1], ring[at:])
	}
	return ring
}
