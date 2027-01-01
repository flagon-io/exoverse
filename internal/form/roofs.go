package form

import (
	"cmp"
	"math"
	"slices"
)

// How the roofs of a level come together. The same as web/play/src/rules/home/roofs.ts, step by step and in the same order; it says why.

type pane [][3]float64

// laid is what one roof is made of.
type laid struct {
	roof   *Roof
	faces  []face
	ends   [][][4]float64
	panes  []pane
	rings  [][]Point
	wrong  []Problem
	failed bool
}

const (
	storeyBeside = 1
	partBeside   = 2
	eaveEdge     = 0.45
	clearance    = 0.4
)

var outward = [4]Point{{0, -1}, {1, 0}, {0, 1}, {-1, 0}}

// hung is something that stands on a roof.
type hung struct {
	ID    string  `json:"id"`
	Kind  string  `json:"kind"`
	At    Point   `json:"at"`
	Width float64 `json:"width"`
	High  float64 `json:"high"`
	Top   string  `json:"top,omitzero"`
}

func mapped[T, U any](all []T, to func(T) U) []U {
	out := make([]U, len(all))
	for i, v := range all {
		out[i] = to(v)
	}
	return out
}
func up(p [3]float64, at Point) float64 { return p[0] + p[1]*at[0] + p[2]*at[1] }
func midOf(e line) Point                { return Point{(e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2} }
func outOf(e line) Point {
	l := cmp.Or(far(e[0], e[1]), 1)
	return Point{(e[1][1] - e[0][1]) / l, -(e[1][0] - e[0][0]) / l}
}
func between(e line, k float64) Point {
	return Point{e[0][0] + (e[1][0]-e[0][0])*k, e[0][1] + (e[1][1]-e[0][1])*k}
}
func reversed(all [][]Point) [][]Point {
	return mapped(all, func(q []Point) []Point { q = slices.Clone(q); slices.Reverse(q); return q })
}
func inAny(all [][]Point, p Point) bool {
	return slices.ContainsFunc(all, func(q []Point) bool { return within(q, p) })
}
func squareOf(q []Point) []Point {
	c := cornersOf(boxAround(q))
	if len(q) != 4 || slices.ContainsFunc(c, func(p Point) bool {
		return !slices.ContainsFunc(q, func(o Point) bool { return far(p, o) < 0.05 })
	}) {
		return nil
	}
	return c
}

// partOf is a stretch of the house with one roof. against: what each edge is against. reach: how far it goes on past one it shares.
type partOf struct {
	roof    *Roof
	ring    []Point
	base    float64
	against []int
	reach   []float64
}

func (r *Roof) sloped() bool { return r.Kind == "gable" || r.Kind == "hip" }

// together is whether the roofs of a level are laid together.
func (b *Building) together(level string) bool {
	return slices.ContainsFunc(b.Roofs, func(r Roof) bool {
		return r.Level == level && r.Kind != "faces" && r.Name != "shed" && (r.Corners == nil || r.Meets || r.On != nil || r.Kind == "shed" || r.Kind == "none")
	})
}

type tried struct {
	p     *partOf
	c     *cover
	pitch float64
}

func (b *Building) lay(at int, above bool) []*laid {
	level := &b.Levels[at]
	var all []*Roof
	var auto *Roof
	for i := range b.Roofs {
		if r := &b.Roofs[i]; r.Level == level.ID && r.Kind != "faces" && r.Name != "shed" {
			all = append(all, r)
			if auto == nil && r.Corners == nil {
				auto = r
			}
		}
	}
	var next *Level
	var storey [][]Point
	if at+1 < len(b.Levels) {
		next = &b.Levels[at+1]
		_, around := cells(b.linesOn(next.ID))
		storey = reversed(around)
	}
	top := level.Floor + level.Height
	var tall []shaped
	if slices.ContainsFunc(b.Rooms, func(r Room) bool {
		return r.Level == level.ID && r.Floor+or(r.Height, level.Height) > level.Height+0.01
	}) {
		tall = (&maker{}).storey(b, level).rooms
	}

	// ---------- which part of the house each of them is over ----------
	var parts []*partOf
	for _, r := range all {
		var rings [][]Point
		if r.Corners != nil {
			if q := b.quadOf(r); areaOf(q) > 4 {
				rings = [][]Point{q}
			}
		} else if r == auto {
			rings = b.rest(at, above)
		}
		for _, q := range rings {
			if s := squareOf(q); s != nil {
				q = s
			}
			more := 0.0
			for _, t := range tall {
				if within(q, spotIn(t.cell)) {
					more = max(more, t.Floor+or(t.Height, level.Height)-level.Height)
				}
			}
			parts = append(parts, &partOf{roof: r, ring: q, base: top + more + max(0.05, or(r.Up, 0))})
		}
	}
	for _, p := range parts {
		n := len(p.ring)
		for i, e := range edgesOf(p.ring) {
			m, w := midOf(e), outOf(e)
			// only partly beside it, a slope goes on past its corner and there has to be an end to it
			if inAny(storey, along(m, w, 0.06)) && inAny(storey, along(between(e, 0.06), w, 0.06)) && inAny(storey, along(between(e, 0.94), w, 0.06)) {
				p.against, p.reach = append(p.against, storeyBeside), append(p.reach, 0)
				continue
			}
			var o *partOf
			for _, c := range parts {
				if c != p && within(c.ring, along(m, w, 0.06)) {
					o = c
					break
				}
			}
			joins := o != nil
			for _, k := range []float64{0.06, 0.3, 0.7, 0.94} {
				joins = joins && within(o.ring, along(between(e, k), w, 0.06))
			}
			long := func(k int) float64 { return far(p.ring[(i+k+n)%n], p.ring[(i+k+1+n)%n]) }
			joins = joins && o.roof.sloped() && p.roof.sloped() && p.base < o.base+0.5 && (n != 4 || p.roof.Ridge != "" || long(0) <= min(long(1), long(-1))+0.01 || p.sharesOne(parts))
			if !joins {
				p.against, p.reach = append(p.against, 0), append(p.reach, 0)
				continue
			}
			most := math.Inf(-1)
			for _, q := range o.ring {
				most = max(most, (q[0]-m[0])*w[0]+(q[1]-m[1])*w[1])
			}
			p.against, p.reach = append(p.against, partBeside), append(p.reach, most/2)
		}
	}

	// ---------- each by itself, and as steep as the storey beside it lets it be ----------
	made := mapped(parts, func(p *partOf) tried { return b.fit(p, next, storey) })
	if above && next != nil && slices.ContainsFunc(made, func(t tried) bool { return t.c == nil && t.p.roof.Corners == nil }) {
		return b.lay(at, false)
	}

	// ---------- all of them together ----------
	near := len(storey) > 0 && slices.ContainsFunc(parts, func(p *partOf) bool { return covered(p.ring, storey) })
	for i, p := range parts {
		near = near || slices.ContainsFunc(parts[i+1:], func(o *partOf) bool { return touches(boxAround(p.ring), boxAround(o.ring)) })
	}
	var faces map[*partOf][]face
	var closing map[*partOf][][][4]float64
	if near {
		var some []tried
		for _, t := range made {
			if t.c != nil {
				some = append(some, t)
			}
		}
		faces, closing = meet(some, storey, parts, top)
	}
	return mapped(all, func(r *Roof) *laid {
		out := &laid{roof: r}
		var mine []tried
		for _, t := range made {
			if t.p.roof == r {
				mine = append(mine, t)
				out.rings = append(out.rings, t.p.ring)
			}
		}
		if (r.Corners != nil && len(mine) == 0) || slices.ContainsFunc(mine, func(t tried) bool { return t.c == nil }) {
			out.failed = true
			return out
		}
		for _, t := range mine {
			p := t.p
			if near {
				out.faces = append(out.faces, faces[p]...)
			} else {
				out.faces = append(out.faces, t.c.faces...)
			}
			// the walls go up to where it begins
			knee := p.base > top+0.3
			var ends [][][4]float64
			for _, l := range t.c.ends {
				l = slices.Clone(l)
				for i := range l {
					if knee && math.Abs(l[i][2]-round(p.base)) < 1e-3 {
						l[i][2] = round(top)
					}
				}
				ends = append(ends, l)
			}
			out.ends = append(out.ends, ends...)
			if knee {
				for i, e := range edgesOf(p.ring) {
					same := func(l [][4]float64) bool {
						on := func(c Point) bool {
							return slices.ContainsFunc(l, func(v [4]float64) bool { return far(Point{v[0], v[1]}, c) < 0.02 })
						}
						return on(e[0]) && on(e[1])
					}
					if p.against[i] != storeyBeside && !slices.ContainsFunc(ends, same) {
						out.ends = append(out.ends, [][4]float64{{round(e[0][0]), round(e[0][1]), round(top), round(p.base)}, {round(e[1][0]), round(e[1][1]), round(top), round(p.base)}})
					}
				}
			}
			out.ends = append(out.ends, closing[p]...)
		}
		return out
	})
}

func (b *Building) fit(p *partOf, next *Level, storey [][]Point) tried {
	asked := p.roof.Pitch
	first := p.alone(asked)
	if first == nil || next == nil || asked == 0 || p.roof.Kind == "flat" || p.roof.Kind == "none" {
		return tried{p, first, asked}
	}
	eave, hang := 0.0, 0.0
	for i := range b.Roofs {
		if r := &b.Roofs[i]; r.Level == next.ID && r.Kind != "faces" && r.Name != "shed" {
			e := r.eaves()
			most := max(e[0], e[1], e[2], e[3])
			eave = max(eave, most)
			if r.Kind != "flat" && r.Kind != "none" {
				hang = max(hang, r.Pitch/12*most)
			}
		}
	}
	low, slope := next.Floor+next.Height+0.05-hang, asked/12
	run := func(q Point) float64 {
		d := 0.0
		for _, f := range first.faces {
			if within(f.outline, q) || offEdge(f.outline, q) < 0.05 {
				d = max(d, (up(f.plane, q)-p.base)/slope)
			}
		}
		return d
	}
	most := asked
	for _, e := range edgesOf(storey...) {
		spots := []Point{e[0], e[1], midOf(e)}
		for _, f := range first.faces {
			for _, l := range edgesOf(f.outline) {
				if s, t, ok := crossing(e[0], e[1], l[0], l[1]); ok && s >= 0 && s <= 1 && t >= 0 && t <= 1 {
					spots = append(spots, between(e, s))
				}
			}
		}
		for _, s := range spots {
			if d := run(s); d > 0.01 {
				most = min(most, 12*(low-eaveEdge-p.base)/(d+eave))
			}
		}
	}
	// and below the windows up there, if that leaves a roof
	sills := most
	for i := range b.Openings {
		o := &b.Openings[i]
		at := slices.IndexFunc(b.Walls, func(w Wall) bool { return w.ID == o.Wall })
		if at < 0 || b.Walls[at].Level != next.ID || o.Kind != "window" {
			continue
		}
		sill := or(o.Sill, b.Usual.Sill)
		if sill < 0.6 {
			continue
		}
		path := mapped(b.Walls[at].Path, func(c string) Point { return b.Corners[c] })
		for _, s := range []float64{o.At - o.Width/2, o.At, o.At + o.Width/2} {
			if d := run(onPath(path, s)); d > 0.01 {
				sills = min(sills, 12*(next.Floor+sill-eaveEdge-p.base)/d)
			}
		}
	}
	if sills >= min(2, most) {
		most = sills
	}
	if most >= asked-1e-6 {
		return tried{p, first, asked}
	}
	pitch := max(0.5, math.Floor(most*100)/100)
	return tried{p, p.alone(pitch), pitch}
}

// sharesOne: a part that goes with all of one side against another one turns its ridge to it, whichever way it is longer.
func (p *partOf) sharesOne(all []*partOf) bool {
	a, c := far(p.ring[0], p.ring[1]), far(p.ring[1], p.ring[2])
	own := 0
	for _, e := range edgesOf(p.ring) {
		at := along(midOf(e), outOf(e), 0.06)
		if slices.ContainsFunc(all, func(o *partOf) bool { return o != p && within(o.ring, at) }) {
			own++
		}
	}
	return own == 1 && max(a, c) < min(a, c)*1.6
}
func touches(a, b box) bool {
	return a[0] < b[2]+3 && b[0] < a[2]+3 && a[1] < b[3]+3 && b[1] < a[3]+3
}
func covered(ring []Point, storey [][]Point) bool {
	return slices.ContainsFunc(storey, func(s []Point) bool {
		all, _ := cells(edgesOf(ring, s))
		return slices.ContainsFunc(all, func(c cell) bool { p := spotIn(c); return within(ring, p) && within(s, p) })
	})
}
func onPath(q []Point, d float64) Point {
	for i := 1; i < len(q); i++ {
		l := far(q[i-1], q[i])
		if d <= l || i == len(q)-1 {
			return along(q[i-1], Point{(q[i][0] - q[i-1][0]) / cmp.Or(l, 1), (q[i][1] - q[i-1][1]) / cmp.Or(l, 1)}, d)
		}
		d -= l
	}
	return q[0]
}

// rest is what no other roof of the level is over.
func (b *Building) rest(at int, above bool) [][]Point {
	var left []region
	ok := false
	if above {
		left, ok = b.uncovered(at, true)
	}
	if !ok {
		left, ok = b.uncovered(at, false)
	}
	if !ok {
		_, around := cells(b.linesOn(b.Levels[at].ID))
		return reversed(around)
	}
	return mapped(left, func(r region) []Point { return r.outline })
}

// alone is a part as if it stood by itself.
func (p *partOf) alone(pitch float64) *cover {
	r, ring := p.roof, p.ring
	own := r.eaves()
	eave := max(own[0], own[1], own[2], own[3])
	square := squareOf(ring) != nil
	out := make([]float64, len(ring))
	for i, a := range p.against {
		switch {
		case a == storeyBeside:
		case a == partBeside:
			out[i] = p.reach[i]
		case square:
			out[i] = own[i]
		default:
			out[i] = eave
		}
	}
	base := p.base
	switch r.Kind {
	case "none":
		return &cover{}
	case "flat":
		return &cover{faces: []face{{grown(ring, out), [3]float64{round(base), 0, 0}}}}
	case "shed":
		slope := pitch / 12
		lean := slices.Index(p.against, storeyBeside)
		falls := outward[2]
		if at := slices.Index([]string{"back", "right", "front", "left"}, r.Falls); at >= 0 {
			falls = outward[at]
		} else if lean >= 0 {
			falls = outOf(edgesOf(ring)[lean])
			falls = Point{-falls[0], -falls[1]}
		}
		u, v := round(falls[0]), round(falls[1])
		low := math.Inf(-1)
		for _, q := range ring {
			low = max(low, q[0]*u+q[1]*v)
		}
		plane := [3]float64{round(base + slope*low), -slope * u, -slope * v}
		c := &cover{faces: []face{{grown(ring, out), plane}}}
		for i, e := range edgesOf(ring) {
			h, k := up(plane, e[0]), up(plane, e[1])
			if p.against[i] != storeyBeside && max(h, k) >= base+0.02 {
				c.ends = append(c.ends, [][4]float64{{round(e[0][0]), round(e[0][1]), round(base), round(h)}, {round(e[1][0]), round(e[1][1]), round(base), round(k)}})
			}
		}
		return c
	}
	if square && !slices.Contains(p.against, storeyBeside) {
		// its ridge runs to the one it is built on to
		var shared []int
		for i, a := range p.against {
			if a == partBeside {
				shared = append(shared, i)
			}
		}
		like := *r
		like.Pitch = pitch
		if r.Kind != "gable" {
			like.Ridge = ""
		}
		if like.Ridge == "" && len(shared) > 0 && !slices.ContainsFunc(shared, func(i int) bool { return i%2 != shared[0]%2 }) {
			like.Ridge = "z"
			if shared[0]%2 == 1 {
				like.Ridge = "x"
			}
		}
		o := boxAround(ring)
		flat := o[2]-o[0] >= o[3]-o[1]
		if like.Ridge != "" {
			flat = like.Ridge == "x"
		}
		ends := [2]int{0, 2}
		if flat {
			ends = [2]int{3, 1}
		}
		if r.Kind == "gable" || len(shared) == 0 {
			e := own
			for _, i := range ends {
				if p.against[i] == partBeside {
					e[i] = p.reach[i]
				}
			}
			faces, gables := like.over(o, base, e)
			c := &cover{faces: faces}
			for k, g := range gables {
				if p.against[ends[k]] != partBeside {
					c.ends = append(c.ends, g.line)
				}
			}
			return c
		}
	}
	leans := mapped(p.against, func(a int) bool { return a != 0 })
	if !slices.Contains(leans, false) {
		for i, a := range p.against {
			if a == partBeside {
				leans[i], out[i] = false, eave
			}
		}
	}
	if c := slopes(ring, base, pitch, out, leans, r.Kind == "gable"); c != nil {
		return c
	}
	return slopes(ring, base, pitch, out, leans, false)
}

type sheet struct {
	k     int
	shape []Point
	plane [3]float64
	box   box
}

// piece is a bit of a slope that shows. inside: over its own part, or going on over the next.
type piece struct {
	o, k   int
	cell   cell
	spot   Point
	high   float64
	inside bool
}

// meet lays them over each other: the highest shows, but an eave may hang over a lower roof.
func meet(all []tried, storey [][]Point, parts []*partOf, top float64) (map[*partOf][]face, map[*partOf][][][4]float64) {
	var flat []sheet
	var lines []line
	for k, t := range all {
		for _, f := range t.c.faces {
			flat = append(flat, sheet{k, f.outline, f.plane, boxAround(f.outline)})
			lines = append(lines, edgesOf(f.outline)...)
		}
	}
	for _, p := range parts {
		lines = append(lines, edgesOf(p.ring)...)
	}
	lines = append(lines, edgesOf(storey...)...)
	for i, o := range flat {
		for _, u := range flat[i+1:] {
			if u.k == o.k {
				continue
			}
			if l, ok := through(o.plane, u.plane, box{max(o.box[0], u.box[0]), max(o.box[1], u.box[1]), min(o.box[2], u.box[2]), min(o.box[3], u.box[3])}); ok {
				lines = append(lines, l)
			}
		}
	}
	var kept []piece
	closed, _ := cells(lines)
	for _, c := range closed {
		spot := spotIn(c)
		if inAny(storey, spot) {
			continue
		}
		var here []piece
		for at, o := range flat {
			if !within(o.shape, spot) {
				continue
			}
			p := all[o.k].p
			past := false
			for i, e := range edgesOf(p.ring) {
				by := past_(spot, e)
				past = past || p.against[i] == partBeside && within(p.ring, along(spot, outOf(e), -by-0.01)) && by > 0
			}
			inside := within(p.ring, spot) || past && slices.ContainsFunc(parts, func(q *partOf) bool { return q != p && within(q.ring, spot) })
			here = append(here, piece{at, o.k, c, spot, up(o.plane, spot), inside})
		}
		lowest := math.Inf(-1)
		for _, q := range parts {
			if within(q.ring, spot) {
				lowest = max(lowest, q.base)
			}
		}
		for i, a := range here {
			if !a.inside && a.high < lowest+0.02 {
				continue
			}
			hidden := false
			for j, o := range here {
				if !a.inside && o.inside {
					gap := math.Inf(-1)
					for _, p := range c.outline {
						gap = max(gap, up(flat[a.o].plane, p)-up(flat[o.o].plane, p))
					}
					hidden = hidden || gap < clearance
				}
				hidden = hidden || (o.high > a.high+1e-6 || o.high > a.high-1e-6 && j < i) && (o.inside || !a.inside && o.high-a.high < clearance)
			}
			if !hidden {
				kept = append(kept, a)
			}
		}
	}
	faces, ends := map[*partOf][]face{}, map[*partOf][][][4]float64{}
	var corners []Point
	for _, u := range flat {
		corners = append(corners, u.shape...)
	}
	for _, p := range parts {
		corners = append(corners, p.ring...)
	}
	inHouse := func(p Point) bool {
		return slices.ContainsFunc(parts, func(o *partOf) bool { return within(o.ring, p) })
	}
	for at, o := range flat {
		var mine []piece
		var own []line
		size := 0.0
		for _, c := range kept {
			if c.o != at {
				continue
			}
			mine = append(mine, c)
			size += areaOf(c.cell.outline)
			own = append(own, edgesOf(c.cell.outline)...)
			for _, h := range c.cell.holes {
				size -= math.Abs(areaOf(h))
				own = append(own, edgesOf(h)...)
			}
		}
		if mine == nil {
			continue
		}
		p := all[o.k].p
		rooms, around := cells(own)
		var rings [][]Point
		got := 0.0
		for i, q := range around {
			at := spotIn(cell{outline: q})
			inner := false
			for j, u := range around {
				inner = inner || i != j && math.Abs(areaOf(u)) > math.Abs(areaOf(q)) && within(u, at)
			}
			if !inner {
				q = slices.Clone(q)
				slices.Reverse(q)
				rings = append(rings, q)
				got += areaOf(q)
			}
		}
		// one that goes around something is cut open from there to its edge
		var gaps [][]Point
		if got >= size+0.05 {
			for _, c := range rooms {
				if s := spotIn(c); !slices.ContainsFunc(mine, func(m piece) bool { return m.cell.holds(s) }) {
					gaps = append(gaps, c.outline)
				}
			}
		}
		for i, q := range rings {
			c := cell{outline: q}
			for _, g := range gaps {
				if within(q, spotIn(cell{outline: g})) {
					g = slices.Clone(g)
					slices.Reverse(g)
					c.holes = append(c.holes, g)
				}
			}
			rings[i] = whole(c)
			faces[p] = append(faces[p], face{mapped(rings[i], rounded), o.plane})
		}
		// what is left open where it ends above another one
		for _, e := range edgesOf(rings...) {
			n := outOf(e)
			stops := []float64{0, 1}
			for _, c := range corners {
				if k, off := alongOf(e, c); off < 0.02 && k > 0.001 && k < 0.999 {
					stops = append(stops, k)
				}
			}
			for _, l := range lines {
				if s, t, ok := crossing(e[0], e[1], l[0], l[1]); ok && s >= 0 && s <= 1 && t >= 0 && t <= 1 && s > 0.001 && s < 0.999 {
					stops = append(stops, s)
				}
			}
			slices.Sort(stops)
			for i := 1; i < len(stops); i++ {
				s, t := between(e, stops[i-1]), between(e, stops[i])
				if far(s, t) < 0.05 {
					continue
				}
				m := midOf(line{s, t})
				here, there := along(m, n, -0.04), along(m, n, 0.04)
				if !slices.ContainsFunc(mine, func(c piece) bool { return c.inside && c.cell.holds(here) }) || !inHouse(there) || inAny(storey, there) {
					continue
				}
				var most *piece
				for j := range kept {
					if c := &kept[j]; c.cell.holds(there) && (most == nil || c.high > most.high) {
						most = c
					}
				}
				under := func(p Point) float64 {
					if most == nil {
						return top
					}
					return up(flat[most.o].plane, p)
				}
				h, k, a, z := up(o.plane, s), up(o.plane, t), under(s), under(t)
				if max(h-a, k-z) < 0.04 || min(h-a, k-z) < -0.02 {
					continue
				}
				ends[p] = append(ends[p], [][4]float64{{round(s[0]), round(s[1]), round(a), round(h)}, {round(t[0]), round(t[1]), round(z), round(k)}})
			}
		}
	}
	return faces, ends
}

// past_ is how far past an edge a spot is.
func past_(p Point, e line) float64 { return dot(sub(p, e[0]), outOf(e)) }
func alongOf(e line, p Point) (k, off float64) {
	d := sub(e[1], e[0])
	k = dot(sub(p, e[0]), d) / cmp.Or(dot(d, d), 1)
	return k, math.Hypot(p[0]-e[0][0]-d[0]*k, p[1]-e[0][1]-d[1]*k)
}

// through is the line where two planes are as high as each other, as much of it as is in a box.
func through(a, b [3]float64, o box) (line, bool) {
	x0, z0, x1, z1 := o[0], o[1], o[2], o[3]
	c, p, q := a[0]-b[0], a[1]-b[1], a[2]-b[2]
	if x1-x0 < 0.01 || z1-z0 < 0.01 || math.Hypot(p, q) < 1e-6 {
		return line{}, false
	}
	var spots []Point
	if math.Abs(q) > 1e-9 {
		for _, x := range []float64{x0, x1} {
			if z := -(c + p*x) / q; z >= z0-1e-6 && z <= z1+1e-6 {
				spots = append(spots, rounded(Point{x, z}))
			}
		}
	}
	if math.Abs(p) > 1e-9 {
		for _, z := range []float64{z0, z1} {
			if x := -(c + q*z) / p; x >= x0-1e-6 && x <= x1+1e-6 {
				spots = append(spots, rounded(Point{x, z}))
			}
		}
	}
	if len(spots) == 0 {
		return line{}, false
	}
	t := spots[0]
	for _, u := range spots {
		if far(u, spots[0]) > far(t, spots[0]) {
			t = u
		}
	}
	return line{spots[0], t}, far(spots[0], t) > 0.02
}

// ---------- what stands on them ----------

type stood struct {
	covers, feet []Point
	faces        []face
	ends         [][][4]float64
	panes        []pane
	high         float64
}

func (o *hung) on(plane [3]float64) *stood {
	s := math.Hypot(plane[1], plane[2])
	rise := Point{0, -1}
	if s >= 0.02 {
		rise = Point{plane[1] / s, plane[2] / s}
	}
	side := Point{-rise[1], rise[0]}
	at := func(u, v float64) Point {
		return Point{o.At[0] + side[0]*u + rise[0]*v, o.At[1] + side[1]*u + rise[1]*v}
	}
	h := func(u, v float64) float64 { return up(plane, at(u, v)) }
	w := o.Width / 2
	if o.Kind == "skylight" {
		l := o.High / math.Hypot(1, s) / 2
		out := &stood{high: h(0, l) + 0.3, feet: []Point{o.At}, panes: []pane{nil}}
		for _, q := range [][2]float64{{-w, -l}, {w, -l}, {w, l}, {-w, l}} {
			p := rounded(at(q[0], q[1]))
			out.covers = append(out.covers, at(q[0]*1.08, q[1]*1.08))
			out.panes[0] = append(out.panes[0], [3]float64{p[0], p[1], round(h(q[0], q[1]) + 0.18)})
		}
		return out
	}
	if s < 0.12 {
		return nil
	}
	const over = 0.6
	front := up(plane, o.At)
	eave := front + o.High
	foot := -0.3*s - 0.15
	lit := func(top float64) (out pane) {
		for _, q := range [][2]float64{{-w + 0.45, front + 0.55}, {w - 0.45, front + 0.55}, {w - 0.45, top}, {-w + 0.45, top}} {
			p := rounded(at(q[0], -0.3))
			out = append(out, [3]float64{p[0], p[1], round(q[1])})
		}
		return out
	}
	planeOf := func(base, du, dv float64) [3]float64 {
		p, q := side[0]*du+rise[0]*dv, side[1]*du+rise[1]*dv
		return [3]float64{round(base - p*o.At[0] - q*o.At[1]), p, q}
	}
	wall := func(q ...[3]float64) (out [][4]float64) {
		for _, c := range q {
			p := rounded(at(c[0], c[1]))
			out = append(out, [4]float64{p[0], p[1], round(min(c[2], h(c[0], c[1])+foot)), round(c[2])})
		}
		return out
	}
	feet := []Point{at(-w, 0), at(w, 0)}
	if o.Top == "shed" {
		own := min(s*0.3, 0.25)
		back := o.High / (s - own)
		covers := []Point{at(-w-over, -over), at(w+over, -over), at(w+over, back), at(-w-over, back)}
		return &stood{covers: covers, feet: feet, faces: []face{{mapped(covers, rounded), planeOf(eave, 0, own)}}, panes: []pane{lit(eave - 0.4)}, high: eave + own*back,
			ends: [][][4]float64{wall([3]float64{-w, 0, eave}, [3]float64{w, 0, eave}), wall([3]float64{-w, 0, eave}, [3]float64{-w, back, eave + own*back}), wall([3]float64{w, 0, eave}, [3]float64{w, back, eave + own*back})}}
	}
	own := max(0.4, min(1, s))
	ridge, back := eave+own*w, (o.High+own*w)/s
	low := (o.High - own*over) / s
	return &stood{
		covers: []Point{at(-w-over, -over), at(w+over, -over), at(w+over, low), at(0, back), at(-w-over, low)}, feet: feet,
		faces: []face{
			{mapped([]Point{at(-w-over, -over), at(0, -over), at(0, back), at(-w-over, low)}, rounded), planeOf(ridge, own, 0)},
			{mapped([]Point{at(0, -over), at(w+over, -over), at(w+over, low), at(0, back)}, rounded), planeOf(ridge, -own, 0)},
		},
		ends:  [][][4]float64{wall([3]float64{-w, 0, eave}, [3]float64{0, 0, ridge}, [3]float64{w, 0, eave}), wall([3]float64{-w, 0, eave}, [3]float64{-w, o.High / s, eave}), wall([3]float64{w, 0, eave}, [3]float64{w, o.High / s, eave})},
		panes: []pane{lit(eave - 0.25)}, high: ridge,
	}
}

func withMiddles(q []Point) (out []Point) {
	for _, e := range edgesOf(q) {
		out = append(out, e[0], midOf(e))
	}
	return out
}

// furnish puts everything on a roof that was laid. over: the roofs above it.
func (l *laid) furnish(over []face) {
	var taken [][]Point
	var more []face
	for i := range l.roof.On {
		o := &l.roof.On[i]
		wrong := func(say string) { l.wrong = append(l.wrong, Problem{o.ID, say}) }
		at := slices.IndexFunc(l.faces, func(f face) bool { return within(f.outline, o.At) })
		if at < 0 || !inAny(l.rings, o.At) {
			wrong("There is no roof under this any more")
			continue
		}
		on := l.faces[at]
		made := o.on(on.plane)
		if made == nil {
			wrong("A dormer needs a roof with a slope")
			continue
		}
		spots := withMiddles(made.covers)
		if slices.ContainsFunc(spots, func(p Point) bool { return !within(on.outline, p) }) || slices.ContainsFunc(made.feet, func(p Point) bool { return !inAny(l.rings, p) }) {
			wrong("This doesn’t fit on the roof here")
			continue
		}
		if slices.ContainsFunc(taken, func(q []Point) bool {
			return within(q, o.At) || slices.ContainsFunc(spots, func(p Point) bool { return within(q, p) }) || slices.ContainsFunc(q, func(p Point) bool { return within(made.covers, p) })
		}) {
			wrong("This is in the way of what is next to it")
			continue
		}
		if slices.ContainsFunc(spots, func(p Point) bool {
			return slices.ContainsFunc(over, func(f face) bool {
				return within(f.outline, p) && up(f.plane, p) < made.high+eaveEdge && up(f.plane, p) > up(on.plane, p)
			})
		}) {
			wrong("The roof above is in the way of this")
			continue
		}
		taken = append(taken, spots)
		more = append(more, made.faces...)
		l.ends = append(l.ends, made.ends...)
		l.panes = append(l.panes, made.panes...)
	}
	l.faces = append(l.faces, more...)
}

// roofed is every roof of a building, except for the ones that were drawn by hand.
func (b *Building) roofed() map[*Roof]*laid {
	out := map[*Roof]*laid{}
	var over []face
	for at := len(b.Levels) - 1; at >= 0; at-- {
		level := &b.Levels[at]
		if b.together(level.ID) {
			for _, l := range b.lay(at, true) {
				out[l.roof] = l
			}
		}
		var here []face
		for i := range b.Roofs {
			r := &b.Roofs[i]
			if r.Level != level.ID {
				continue
			}
			if r.Kind == "faces" {
				here = append(here, r.Faces...)
				continue
			}
			l := out[r]
			if l == nil {
				l = &laid{roof: r, rings: [][]Point{b.quadOf(r)}}
				if c := b.roofing(r); c != nil {
					l.faces, l.ends = c.faces, c.ends
				} else {
					l.failed = true
				}
				out[r] = l
			}
			l.furnish(over)
			here = append(here, l.faces...)
		}
		over = append(over, here...)
	}
	return out
}

// gutters are where the rain comes off a roof: the lowest edges of its slopes, if they hang over the ground.
func (b *Building) gutters(all map[*Roof]*laid, r *Roof, k placing) (out []any) {
	var rings [][]Point
	for i := range b.Roofs {
		if l := all[&b.Roofs[i]]; l != nil && l.roof.Level == r.Level {
			rings = append(rings, l.rings...)
		}
	}
	for _, f := range all[r].faces {
		if math.Hypot(f.plane[1], f.plane[2]) < 0.02 {
			continue
		}
		low := math.Inf(1)
		for _, c := range f.outline {
			low = min(low, up(f.plane, c))
		}
		for _, e := range edgesOf(f.outline) {
			n := outOf(e)
			in, off := along(midOf(e), n, -0.02), along(midOf(e), n, 0.1)
			if far(e[0], e[1]) < 1.5 || up(f.plane, e[0]) > low+0.02 || up(f.plane, e[1]) > low+0.02 || slices.ContainsFunc(rings, func(q []Point) bool { return within(q, in) && within(q, off) }) {
				continue
			}
			from, to := k.put(Point{0, 0}), k.put(rounded(n))
			out = append(out, []any{"roofs", k.put(e[0]), k.put(e[1]), round(low), rounded(sub(to, from))})
		}
	}
	return out
}
