package geo

import (
	"cmp"
	"math"
	"slices"
)

// CutUp makes triangles of an outline with holes in it, all of them clockwise. It cuts off ears, as Earcut by Mapbox does (ISC
// licence), which is what clients use.
func CutUp(outline []Point, holes [][]Point) [][]Point {
	if len(outline) < 3 {
		return nil
	}
	e := &ears{}
	start := e.ring(outline, true)
	if start == nil || start.next == start.prev {
		return nil
	}
	if len(holes) > 0 {
		start = e.join(start, holes)
	}
	e.cut(start, 0)
	return e.out
}

type corner struct {
	at         Point
	prev, next *corner
	alone      bool
}
type ears struct{ out [][]Point }

func (e *ears) ring(q []Point, clockwise bool) *corner {
	if len(q) == 0 {
		return nil
	}
	var last *corner
	add := func(p Point) {
		c := &corner{at: p}
		if last == nil {
			c.prev, c.next = c, c
		} else {
			c.next, c.prev = last.next, last
			last.next.prev, last.next = c, c
		}
		last = c
	}
	if clockwise == (Area(q) > 0) {
		for _, p := range q {
			add(p)
		}
	} else {
		for _, v := range slices.Backward(q) {
			add(v)
		}
	}
	if last.at == last.next.at {
		drop(last)
		last = last.next
	}
	return last
}
func drop(c *corner) { c.next.prev, c.prev.next = c.prev, c.next }

// bend is how much three spots turn, less than nothing for an ear.
func bend(p, q, r *corner) float64 {
	return (q.at[1]-p.at[1])*(r.at[0]-q.at[0]) - (q.at[0]-p.at[0])*(r.at[1]-q.at[1])
}
func within(a, b, c, p Point) bool {
	return (c[0]-p[0])*(a[1]-p[1]) >= (a[0]-p[0])*(c[1]-p[1]) && (a[0]-p[0])*(b[1]-p[1]) >= (b[0]-p[0])*(a[1]-p[1]) && (b[0]-p[0])*(c[1]-p[1]) >= (c[0]-p[0])*(b[1]-p[1])
}

// tidy leaves out corners that are none.
func tidy(start, end *corner) *corner {
	if start == nil {
		return nil
	}
	if end == nil {
		end = start
	}
	p := start
	for again := true; again || p != end; {
		again = false
		if !p.alone && (p.at == p.next.at || bend(p.prev, p, p.next) == 0) {
			drop(p)
			p, end = p.prev, p.prev
			if p == p.next {
				break
			}
			again = true
		} else {
			p = p.next
		}
	}
	return end
}

func (e *ears) cut(ear *corner, pass int) {
	if ear == nil {
		return
	}
	stop := ear
	for ear.prev != ear.next {
		prev, next := ear.prev, ear.next
		if isEar(ear) {
			e.add(prev, ear, next)
			drop(ear)
			ear, stop = next.next, next.next
			continue
		}
		ear = next
		if ear == stop {
			switch pass {
			case 0:
				e.cut(tidy(ear, nil), 1)
			case 1:
				e.cut(e.uncross(tidy(ear, nil)), 2)
			case 2:
				e.split(ear)
			}
			return
		}
	}
}
func (e *ears) add(a, b, c *corner) {
	e.out = append(e.out, Clockwise([]Point{a.at, b.at, c.at}))
}
func isEar(ear *corner) bool {
	a, b, c := ear.prev, ear, ear.next
	if bend(a, b, c) >= 0 {
		return false
	}
	x0, x1 := min(a.at[0], b.at[0], c.at[0]), max(a.at[0], b.at[0], c.at[0])
	y0, y1 := min(a.at[1], b.at[1], c.at[1]), max(a.at[1], b.at[1], c.at[1])
	for p := c.next; p != a; p = p.next {
		if p.at[0] >= x0 && p.at[0] <= x1 && p.at[1] >= y0 && p.at[1] <= y1 && p.at != a.at && within(a.at, b.at, c.at, p.at) && bend(p.prev, p, p.next) >= 0 {
			return false
		}
	}
	return true
}

// uncross takes out small places where an outline runs over itself.
func (e *ears) uncross(start *corner) *corner {
	if start == nil {
		return nil
	}
	p := start
	for {
		a, b := p.prev, p.next.next
		if a.at != b.at && cross(a, p, p.next, b) && inward(a, b) && inward(b, a) {
			e.add(a, p, b)
			drop(p)
			drop(p.next)
			p, start = b, b
		}
		if p = p.next; p == start {
			return tidy(p, nil)
		}
	}
}

// split tries to go on with two halves.
func (e *ears) split(start *corner) {
	a := start
	for {
		for b := a.next.next; b != a.prev; b = b.next {
			if a.at != b.at && sound(a, b) {
				c := bridge(a, b)
				a, c = tidy(a, a.next), tidy(c, c.next)
				e.cut(a, 0)
				e.cut(c, 0)
				return
			}
		}
		if a = a.next; a == start {
			return
		}
	}
}
func (e *ears) join(outer *corner, holes [][]Point) *corner {
	var all []*corner
	for _, h := range holes {
		list := e.ring(h, false)
		if list == nil {
			continue
		}
		if list == list.next {
			list.alone = true
		}
		left := list
		for p := list.next; p != list; p = p.next {
			if p.at[0] < left.at[0] || (p.at[0] == left.at[0] && p.at[1] < left.at[1]) {
				left = p
			}
		}
		all = append(all, left)
	}
	slices.SortStableFunc(all, func(a, b *corner) int { return cmp.Compare(a.at[0], b.at[0]) })
	for _, h := range all {
		if to := reach(h, outer); to != nil {
			back := bridge(to, h)
			tidy(back, back.next)
			outer = tidy(to, to.next)
		}
	}
	return outer
}

// reach finds a corner of the outline that a hole can be tied to.
func reach(hole, outer *corner) *corner {
	p, hx, hy, qx := outer, hole.at[0], hole.at[1], math.Inf(-1)
	var m *corner
	if hole.at == p.at {
		return p
	}
	for {
		if hole.at == p.next.at {
			return p.next
		}
		if hy <= p.at[1] && hy >= p.next.at[1] && p.next.at[1] != p.at[1] {
			x := p.at[0] + (hy-p.at[1])*(p.next.at[0]-p.at[0])/(p.next.at[1]-p.at[1])
			if x <= hx && x > qx {
				qx, m = x, p
				if p.next.at[0] > p.at[0] {
					m = p
				} else {
					m = p.next
				}
				if x == hx {
					return m
				}
			}
		}
		if p = p.next; p == outer {
			break
		}
	}
	if m == nil {
		return nil
	}
	stop, mx, my, least := m, m.at[0], m.at[1], math.Inf(1)
	a, c := Point{hx, hy}, Point{qx, hy}
	if hy >= my {
		a, c = c, a
	}
	for p = m; ; {
		if hx >= p.at[0] && p.at[0] >= mx && hx != p.at[0] && within(a, Point{mx, my}, c, p.at) {
			steep := math.Abs(hy-p.at[1]) / (hx - p.at[0])
			if inward(p, hole) && (steep < least || (steep == least && (p.at[0] > m.at[0] || (p.at[0] == m.at[0] && bend(m.prev, m, p.prev) < 0 && bend(p.next, m, m.next) < 0)))) {
				m, least = p, steep
			}
		}
		if p = p.next; p == stop {
			return m
		}
	}
}
func sound(a, b *corner) bool {
	if a.next.at == b.at || a.prev.at == b.at || crossed(a, b) {
		return false
	}
	return (inward(a, b) && inward(b, a) && halfway(a, b) && (bend(a.prev, a, b.prev) != 0 || bend(a, b.prev, b) != 0)) || (a.at == b.at && bend(a.prev, a, a.next) > 0 && bend(b.prev, b, b.next) > 0)
}
func sign(v float64) int {
	switch {
	case v > 0:
		return 1
	case v < 0:
		return -1
	}
	return 0
}
func cross(p1, q1, p2, q2 *corner) bool {
	o1, o2, o3, o4 := sign(bend(p1, q1, p2)), sign(bend(p1, q1, q2)), sign(bend(p2, q2, p1)), sign(bend(p2, q2, q1))
	on := func(p, q, r *corner) bool {
		return q.at[0] <= max(p.at[0], r.at[0]) && q.at[0] >= min(p.at[0], r.at[0]) && q.at[1] <= max(p.at[1], r.at[1]) && q.at[1] >= min(p.at[1], r.at[1])
	}
	return (o1 != o2 && o3 != o4) || (o1 == 0 && on(p1, p2, q1)) || (o2 == 0 && on(p1, q2, q1)) || (o3 == 0 && on(p2, p1, q2)) || (o4 == 0 && on(p2, q1, q2))
}
func crossed(a, b *corner) bool {
	for p := a; ; {
		if !slices.Contains([]*corner{a, b}, p) && p.next != a && p.next != b && cross(p, p.next, a, b) {
			return true
		}
		if p = p.next; p == a {
			return false
		}
	}
}
func inward(a, b *corner) bool {
	if bend(a.prev, a, a.next) < 0 {
		return bend(a, b, a.next) >= 0 && bend(a, a.prev, b) >= 0
	}
	return bend(a, b, a.prev) < 0 || bend(a, a.next, b) < 0
}
func halfway(a, b *corner) bool {
	odd, m := false, Point{(a.at[0] + b.at[0]) / 2, (a.at[1] + b.at[1]) / 2}
	for p := a; ; {
		if (p.at[1] > m[1]) != (p.next.at[1] > m[1]) && p.next.at[1] != p.at[1] && m[0] < (p.next.at[0]-p.at[0])*(m[1]-p.at[1])/(p.next.at[1]-p.at[1])+p.at[0] {
			odd = !odd
		}
		if p = p.next; p == a {
			return odd
		}
	}
}

// bridge ties two corners together, and what comes back is the other side of it.
func bridge(a, b *corner) *corner {
	c, d, an, bp := &corner{at: a.at}, &corner{at: b.at}, a.next, b.prev
	a.next, b.prev = b, a
	c.next, an.prev = an, c
	d.next, c.prev = c, d
	bp.next, d.prev = d, bp
	return d
}
