package form

import (
	"cmp"
	"math"
	"slices"
)

// A roof over any outline: the straight skeleton of it. The same as web/play/src/rules/home/slopes.ts, which says how it works.

const met = 1e-3

// corner is one of an outline that moves in, with the number of the edge that begins there.
type corner struct {
	p Point
	e int
}

func along(p, v Point, k float64) Point { return Point{p[0] + v[0]*k, p[1] + v[1]*k} }
func dot(a, b Point) float64            { return a[0]*b[0] + a[1]*b[1] }
func sub(a, b Point) Point              { return Point{a[0] - b[0], a[1] - b[1]} }
func far(a, b Point) float64            { return math.Hypot(a[0]-b[0], a[1]-b[1]) }

// way is the way an edge runs, and the way in from it.
type way struct{ d, n Point }

func waysOf(q []Point) []way {
	out := make([]way, len(q))
	for i, a := range q {
		b := q[(i+1)%len(q)]
		l := far(a, b)
		d := Point{(b[0] - a[0]) / l, (b[1] - a[1]) / l}
		out[i] = way{d, Point{-d[1], d[0]}}
	}
	return out
}

// skeleton is what each edge covers, nothing for one that stands still, or nothing at all if it can't be worked out.
func skeleton(q []Point, moves []bool) [][]Point {
	ways := waysOf(q)
	pace := func(e int) float64 {
		if moves[e] {
			return 1
		}
		return 0
	}
	var bones []line
	loop := make([]corner, len(q))
	want := 0
	for i, p := range q {
		bones = append(bones, line{p, q[(i+1)%len(q)]})
		loop[i] = corner{p, i}
		if moves[i] {
			want++
		}
	}
	loops := [][]corner{loop}
	for round := 0; len(loops) > 0; round++ {
		if round > len(q)*6+12 {
			return nil
		}
		soon := math.Inf(1)
		speeds := make([][]Point, len(loops))
		for l, loop := range loops {
			n := len(loop)
			v := make([]Point, n)
			for i := range loop {
				a, b := loop[(i+n-1)%n].e, loop[i].e
				m, k := ways[a].n, ways[b].n
				cross := m[0]*k[1] - m[1]*k[0]
				if math.Abs(cross) < 1e-6 {
					if dot(m, k) < 0 || pace(a) != pace(b) {
						return nil
					}
					v[i] = Point{m[0] * pace(a), m[1] * pace(a)}
				} else {
					v[i] = Point{(pace(a)*k[1] - pace(b)*m[1]) / cross, (pace(b)*m[0] - pace(a)*k[0]) / cross}
				}
			}
			speeds[l] = v
			for i := range loop {
				j := (i + 1) % n
				w := ways[loop[i].e]
				if less := dot(sub(v[j], v[i]), w.d); less < -1e-9 {
					if t := dot(sub(loop[j].p, loop[i].p), w.d) / -less; t > 1e-7 {
						soon = min(soon, t)
					}
				}
				for k := range loop {
					if k == i || k == j {
						continue
					}
					off := dot(sub(loop[k].p, loop[i].p), w.n)
					by := dot(v[k], w.n) - pace(loop[i].e)
					if by > -1e-9 {
						continue
					}
					t := off / -by
					if t < 1e-7 || t >= soon {
						continue
					}
					a := along(loop[i].p, v[i], t)
					if u := dot(sub(along(loop[k].p, v[k], t), a), w.d); u > -met && u < dot(sub(along(loop[j].p, v[j], t), a), w.d)+met {
						soon = t
					}
				}
			}
		}
		if math.IsInf(soon, 1) {
			return nil
		}
		var next [][]corner
		for l, loop := range loops {
			moved := make([]corner, len(loop))
			for i, c := range loop {
				to := along(c.p, speeds[l][i], soon)
				if far(c.p, to) > 1e-9 {
					bones = append(bones, line{c.p, to})
				}
				moved[i] = corner{to, c.e}
			}
			next = append(next, part(moved, &bones)...)
		}
		loops = next
	}
	all, _ := cells(bones)
	if len(all) != want || slices.ContainsFunc(all, func(c cell) bool { return len(c.holes) > 0 }) {
		return nil
	}
	faces := make([][]Point, len(q))
	seen := map[int]bool{}
	for i, a := range q {
		if !moves[i] {
			continue
		}
		b := q[(i+1)%len(q)]
		own := -1
		for k, c := range all {
			if offEdge(c.outline, Point{(a[0] + b[0]) / 2, (a[1] + b[1]) / 2}) < near {
				if own >= 0 {
					return nil
				}
				own = k
			}
		}
		if own < 0 || seen[own] {
			return nil
		}
		seen[own] = true
		faces[i] = all[own].outline
	}
	return faces
}

// part takes a shape apart where it touches itself. What has no room left in it is a ridge.
func part(loop []corner, bones *[]line) [][]corner {
	n := len(loop)
	for i := range n {
		for j := i + 1; j < n; j++ {
			if far(loop[i].p, loop[j].p) < met {
				return append(part(slices.Clone(loop[i:j]), bones), part(slices.Concat(loop[j:], loop[:i]), bones)...)
			}
		}
	}
	if n > 2 {
		for i := range n {
			for k := range n {
				j := (k + 1) % n
				if i == k || i == j {
					continue
				}
				if _, off := beside(loop[k].p, loop[j].p, loop[i].p); off > met {
					continue
				}
				return part(slices.Concat(loop[:k+1], []corner{{loop[i].p, loop[k].e}}, loop[k+1:]), bones)
			}
		}
		q := make([]Point, n)
		for i, c := range loop {
			q[i] = c.p
		}
		if math.Abs(areaOf(q)) > 1e-4 {
			return [][]corner{loop}
		}
	}
	for i, c := range loop {
		if to := loop[(i+1)%n].p; far(c.p, to) > 1e-9 {
			*bones = append(*bones, line{c.p, to})
		}
	}
	return nil
}

// meeting is where two edges meet once both were moved out.
func meeting(q []Point, ways []way, out []float64, i int) Point {
	h := (i + len(q) - 1) % len(q)
	a, b := ways[h].n, ways[i].n
	cross := a[0]*b[1] - a[1]*b[0]
	if math.Abs(cross) < 1e-6 {
		return along(q[i], b, -out[i])
	}
	by := Point{(-out[h]*b[1] + out[i]*a[1]) / cross, (-out[i]*a[0] + out[h]*b[0]) / cross}
	k, long, most := 1.0, math.Hypot(by[0], by[1]), 3*max(out[h], out[i])
	if long > most && long > 0 {
		k = most / long
	}
	return along(q[i], by, k)
}
func rounded(p Point) Point { return Point{round(p[0]), round(p[1])} }
func grown(q []Point, out []float64) []Point {
	ways := waysOf(q)
	all := make([]Point, len(q))
	for i := range q {
		all[i] = rounded(meeting(q, ways, out, i))
	}
	return all
}

// cover is a roof and the pieces of wall that close its ends.
type cover struct {
	faces []face
	ends  [][][4]float64
}

func slopes(q []Point, base, pitch float64, out []float64, leans []bool, gabled bool) *cover {
	n := len(q)
	ways := waysOf(q)
	moves := make([]bool, n)
	for i, l := range leans {
		moves[i] = !l
	}
	if !slices.Contains(moves, true) {
		return nil
	}
	made := skeleton(q, moves)
	if made == nil {
		return nil
	}
	if gabled {
		long := func(i int) float64 { return round(far(q[i], q[(i+1)%n])) }
		var some []int
		for i := range q {
			if made[i] != nil && len(tidy(made[i])) == 3 {
				some = append(some, i)
			}
		}
		slices.SortStableFunc(some, func(a, b int) int { return cmp.Compare(long(a), long(b)) })
		ends := map[int]bool{}
		for _, i := range some {
			if a, b := (i+n-1)%n, (i+1)%n; !ends[a] && !ends[b] && !leans[a] && !leans[b] {
				ends[i] = true
			}
		}
		next := make([]bool, n)
		for i, m := range moves {
			next[i] = m && !ends[i]
		}
		if len(ends) > 0 && slices.Contains(next, true) {
			if better := skeleton(q, next); better != nil {
				made, moves = better, next
			}
		}
	}
	slope := pitch / 12
	planes := make([][3]float64, n)
	for i, p := range q {
		planes[i] = [3]float64{base - slope*dot(ways[i].n, p), slope * ways[i].n[0], slope * ways[i].n[1]}
	}
	on := func(i int, p Point) bool { _, off := beside(q[i], q[(i+1)%n], p); return off < near }
	c := &cover{}
	for i, f := range made {
		if f == nil {
			continue
		}
		var ring []Point
		for k, p := range f {
			at := slices.IndexFunc(q, func(o Point) bool { return far(o, p) < near })
			if at == i {
				if moves[(i+n-1)%n] {
					ring = append(ring, p)
				}
				ring = append(ring, meeting(q, ways, out, at))
				continue
			}
			if at == (i+1)%n {
				ring = append(ring, meeting(q, ways, out, at))
				if moves[at] {
					ring = append(ring, p)
				}
				continue
			}
			still := -1
			for e := range q {
				if !moves[e] && out[e] > 0 && on(e, p) {
					still = e
					break
				}
			}
			if still < 0 || at >= 0 {
				ring = append(ring, p)
				continue
			}
			from := f[(k+1)%len(f)]
			if on(still, from) {
				if from = f[(k+len(f)-1)%len(f)]; on(still, from) {
					ring = append(ring, p)
					continue
				}
			}
			d := sub(p, from)
			if by := dot(d, ways[still].n); math.Abs(by) < 1e-6 {
				ring = append(ring, p)
			} else {
				ring = append(ring, along(p, d, out[still]/-by))
			}
		}
		ring = slices.Clone(tidy(ring))
		for k := range ring {
			ring[k] = rounded(ring[k])
		}
		c.faces = append(c.faces, face{ring, [3]float64{round(planes[i][0]), planes[i][1], planes[i][2]}})
	}
	type spot struct {
		p    Point
		high float64
	}
	for i, a := range q {
		if moves[i] || leans[i] {
			continue
		}
		b := q[(i+1)%n]
		var spots []spot
		for e, f := range made {
			for _, p := range f {
				if on(i, p) && far(p, a) > near && far(p, b) > near {
					spots = append(spots, spot{p, planes[e][0] + planes[e][1]*p[0] + planes[e][2]*p[1]})
				}
			}
		}
		slices.SortStableFunc(spots, func(u, v spot) int { return cmp.Compare(far(u.p, a), far(v.p, a)) })
		line := slices.Concat([]spot{{a, base}}, spots, []spot{{b, base}})
		var end [][4]float64
		for k, s := range line {
			if k == 0 || far(s.p, line[k-1].p) > near {
				end = append(end, [4]float64{round(s.p[0]), round(s.p[1]), round(base), round(s.high)})
			}
		}
		c.ends = append(c.ends, end)
	}
	return c
}
