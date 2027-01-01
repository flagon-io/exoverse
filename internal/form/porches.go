package form

import (
	"cmp"
	"fmt"
	"math"
	"slices"
	"strings"
)

// What stands in front of a door, and the boards on the outside of a house. The same as web/play/src/rules/home/porches.ts, which says why.

type look struct {
	width, more, depth float64
	made               string
	roof               bool
}

var porches = map[string]look{
	"step":  {0, 1, 3, "stone", false},
	"stoop": {6, 2, 4.5, "stone", false},
	"porch": {12, 4, 6, "wood", true},
	"deck":  {14, 2, 10, "wood", false},
}

const (
	board = 0.36 // how wide a frame is
	rise  = 0.62 // the most that a step may be high
	tread = 1.0
)

// side is a straight piece of wall with its openings.
type side struct {
	run
	half     float64
	openings []*Opening
}

func onward(p, q Point, k float64) Point { return Point{p[0] + q[0]*k, p[1] + q[1]*k} }
func turnedIn(p, q Point) float64        { return p[0]*q[0] + p[1]*q[1] }

// wayOut is the way out of the house from a spot in a wall, if it is in an outer one.
func wayOut(rings [][]Point, p, dir Point, half float64) (Point, bool) {
	n := Point{-dir[1], dir[0]}
	in := func(s float64) bool {
		return slices.ContainsFunc(rings, func(q []Point) bool { return within(q, onward(p, n, s*(half+0.3))) })
	}
	one, two := in(1), in(-1)
	if one {
		n = Point{-n[0], -n[1]}
	}
	return n, one != two
}
func (o *Opening) opensOut() bool { return o.Kind == "door" || o.Kind == "slider" || o.Kind == "arch" }

// front is how one stands before a door: which way is right and which is out, and how far the wall goes on to either side.
type front struct {
	mid, right, out Point
	left, rest      float64
}

func (f front) at(u, v float64) Point {
	return Point{round(f.mid[0] + f.right[0]*u + f.out[0]*v), round(f.mid[1] + f.right[1]*u + f.out[1]*v)}
}
func (f front) box(u0, u1, v0, v1 float64) []Point {
	return []Point{f.at(u0, v0), f.at(u1, v0), f.at(u1, v1), f.at(u0, v1)}
}
func (s *side) front(rings [][]Point, at float64) (front, bool) {
	mid := s.on(at)
	out, ok := wayOut(rings, mid, s.dir, s.half)
	f := front{mid, Point{out[1], -out[0]}, out, at - s.from, s.to - at}
	if turnedIn(f.right, s.dir) <= 0 {
		f.left, f.rest = f.rest, f.left
	}
	return f, ok
}

// size is how large it is, as far as there is wall for it.
func (p *Porch) size(door float64, f front) (u0, u1, deep float64) {
	like := porches[p.Kind]
	wide := max(door, min(or(p.Width, max(like.width, door+like.more)), f.left+f.rest))
	u0 = min(max(p.Shift-wide/2, -f.left, door/2-wide), -door/2, max(door/2, f.rest)-wide)
	return round(u0), round(u0 + wide), or(p.Depth, like.depth)
}

// outsides puts up what is on the outside of a building: porches and boards.
func (m *maker) outsides(all []*storey) {
	b := m.b
	for i, l := range all {
		if l.floor == "" {
			continue
		}
		var next, under *storey
		if i+1 < len(all) {
			next = all[i+1]
		}
		if l.floor == "up" && i > 0 {
			under = all[i-1]
		}
		var walls []*side
		for j := range b.Walls {
			w := &b.Walls[j]
			if w.Level != l.ID {
				continue
			}
			for _, r := range runs(m.path(w.Path), w.Short) {
				if r.to-r.from < 0.02 {
					continue
				}
				s := &side{run: r, half: w.Thick / 2}
				for k := range b.Openings {
					if o := &b.Openings[k]; o.Wall == w.ID && o.At-o.Width/2 >= r.from-0.02 && o.At+o.Width/2 <= r.to+0.02 {
						s.openings = append(s.openings, o)
					}
				}
				slices.SortStableFunc(s.openings, func(p, q *Opening) int { return cmp.Compare(p.At, q.At) })
				walls = append(walls, s)
			}
		}
		if l.floor == "main" {
			for _, s := range walls {
				for _, o := range s.openings {
					if o.Porch != nil && o.opensOut() {
						m.porch(l, next, s, o)
					}
				}
			}
		}
		if b.Trim != nil {
			m.dress(l, under, walls)
		}
	}
}

func (m *maker) porch(l, next *storey, s *side, o *Opening) {
	f, ok := s.front(l.around, o.At)
	if !ok {
		return
	}
	p, like, door, half := o.Porch, porches[o.Porch.Kind], o.Width, s.half
	usual := m.usual[0]
	if o.Kind == "slider" {
		usual = m.usual[2]
	}
	head, top := or(o.Head, usual), l.Floor+l.Height
	floor := l.at(onward(f.mid, f.out, -1))
	u0, u1, deep := p.size(door, f)
	wide, front := u1-u0, round(half+deep)
	for _, u := range []float64{u0 + 0.2, (u0 + u1) / 2, u1 - 0.2} {
		for _, v := range []float64{half + 0.5, front} {
			if slices.ContainsFunc(l.around, func(q []Point) bool { return within(q, f.at(u, v)) }) {
				m.wrong(o.ID, "What is in front of this door runs into a wall")
				return
			}
		}
	}
	made := cmp.Or(p.Made, like.made)
	high := round(max(0.1, floor-0.05))
	lay := func(q []Point, y float64) { put(m.house, "outside", []any{q, y, 0.0, made}) }
	lay(f.box(u0, u1, 0, front), high)

	// ---------- steps ----------
	down := cmp.Or(p.Down, "front")
	if p.Kind == "step" {
		down = "front"
	}
	rises := int(max(1, math.Ceil(high/rise-1e-6)))
	broad := wide
	if p.Kind != "step" {
		broad = min(deep, door+2)
		if down == "front" {
			broad = min(wide, door+2)
		}
	}
	foot := [2]float64{front - broad, front}
	if down == "front" {
		at := min(max(-broad/2, u0), u1-broad)
		foot = [2]float64{at, at + broad}
	}
	for i := range rises - 1 {
		near, far := float64(rises-2-i)*tread, float64(rises-1-i)*tread
		y := round(high * float64(i+1) / float64(rises))
		switch down {
		case "front":
			lay(f.box(foot[0], foot[1], front+near, front+far), y)
		case "left":
			lay(f.box(u0-far, u0-near, foot[0], foot[1]), y)
		default:
			lay(f.box(u1+near, u1+far, foot[0], foot[1]), y)
		}
	}

	// ---------- rails and posts ----------
	roof, rails := like.roof, p.Kind == "porch" || p.Kind != "step" && high > 2
	if p.Roof != nil {
		roof = *p.Roof
	}
	if p.Rails != nil {
		rails = *p.Rails
	}
	left, right, e := u0+0.25, u1-0.25, front-0.25
	var posts []Point // on the plan of whoever stands before it
	post := func(u, v float64) {
		if q := (Point{round(u), round(v)}); !slices.Contains(posts, q) {
			posts = append(posts, q)
		}
	}
	if rails {
		rail := func(a, b Point) {
			if math.Hypot(b[0]-a[0], b[1]-a[1]) > 0.6 {
				put(m.house, "rails", []any{"main", f.at(a[0], a[1]), f.at(b[0], b[1]), high, round(high + 3), 0.0, 0.05})
			}
		}
		edge := func(gap bool, a, b float64, line func(k float64) Point) {
			if !gap {
				rail(line(a), line(b))
				return
			}
			g0, g1 := max(a, foot[0]), min(b, foot[1])
			rail(line(a), line(g0))
			rail(line(g1), line(b))
			if g0-a > 0.6 {
				post(line(g0)[0], line(g0)[1])
			}
			if b-g1 > 0.6 {
				post(line(g1)[0], line(g1)[1])
			}
		}
		edge(down == "left", half, e, func(v float64) Point { return Point{left, v} })
		edge(down == "right", half, e, func(v float64) Point { return Point{right, v} })
		edge(down == "front", left, right, func(u float64) Point { return Point{u, e} })
	}
	if rails || roof {
		post(left, e)
		post(right, e)
	}
	beam := floor + head + 0.3
	if roof && wide > 13 {
		n := math.Ceil((wide - 0.5) / 9)
		for i := 1.0; i < n; i++ {
			if u := left + (right-left)*i/n; math.Abs(u) > door/2+0.5 && !slices.ContainsFunc(posts, func(q Point) bool { return q[1] == round(e) && math.Abs(q[0]-u) <= 3 }) {
				post(u, e)
			}
		}
	}
	for _, q := range posts {
		y := high + 3.2
		if roof && q[1] == round(e) && (wide > 9 || q[0] == round(left) || q[0] == round(right)) {
			y = beam
		}
		put(m.house, "posts", []any{f.at(q[0], q[1]), high, round(y), "trim"})
	}
	if !roof {
		return
	}

	// ---------- a roof ----------
	bit := func(u0, u1, v0, v1 float64) {
		put(m.house, "trims", []any{"main", f.box(u0, u1, v0, v1), round(beam), round(beam + 0.4), "trim"})
	}
	bit(u0+0.05, u1-0.05, e-0.2, e+0.2)
	for _, u := range []float64{left, right} {
		bit(u-0.2, u+0.2, half-0.02, e-0.2)
	}
	n := 1
	for k := range m.roofs {
		if strings.HasPrefix(k, "porch ") {
			n++
		}
	}
	name := fmt.Sprintf("porch %d", n)
	const over = 0.6
	eave := beam + 0.7
	behind := f.at(0, -1)
	storey := next != nil && slices.ContainsFunc(next.around, func(q []Point) bool { return within(q, behind) })
	plane := func(y, a, b float64) [3]float64 {
		x, z := f.right[0]*a+f.out[0]*b, f.right[1]*a+f.out[1]*b
		return [3]float64{round(y - x*f.mid[0] - z*f.mid[1]), round(x), round(z)}
	}
	gable := func(line ...[4]float64) {
		for i, c := range line {
			p := f.at(c[0], c[1])
			line[i] = [4]float64{p[0], p[1], round(c[2]), round(c[3])}
		}
		put(m.house, "gables", []any{line, []bool{false, false}})
	}
	wall := max(top, m.pointed(f.mid))
	pointed := wall > top+0.3
	limit := math.Inf(1)
	if storey {
		limit = top + 3
	} else if pointed {
		limit = wall
	}
	sloped := slices.ContainsFunc(m.b.Roofs, func(r Roof) bool { return r.Kind != "flat" && r.Kind != "none" })
	kind := cmp.Or(p.Top, "gable")
	if p.Top == "" && storey && wide > 14 || !storey && !sloped && !pointed {
		kind = "shed"
	}
	if kind == "shed" {
		most := top - 0.1
		if storey || pointed {
			most = limit
		}
		y := max(eave+0.15, min(most, eave+(front-half)*0.33))
		slope := (eave - y) / (front - half)
		put(m.roofs, name, []any{f.box(u0-over, u1+over, half, front+over), plane(y-slope*half, 0, slope)})
		for _, u := range []float64{left, right} {
			gable([4]float64{u, half, beam + 0.4, y}, [4]float64{u, e, beam + 0.4, eave + slope*(e-front)})
		}
		return
	}
	mid := (u0 + u1) / 2
	slope := min(0.5, max(0.15, (limit-eave)/(wide/2)))
	ridge := eave + slope*wide/2
	back, u := 0.0, 0.0
	if !storey && !pointed && ridge > top {
		back = min(9, 3*(ridge-top))
		u = min(wide/2, (ridge-top)/slope)
	}
	for _, s := range []float64{-1, 1} {
		q := []Point{f.at(mid+s*(wide/2+over), front+over), f.at(mid, front+over)}
		if back > 0 {
			q = append(q, f.at(mid, half-back), f.at(mid+s*u, half))
		} else {
			q = append(q, f.at(mid, half))
		}
		q = append(q, f.at(mid+s*(wide/2+over), half))
		if s > 0 {
			slices.Reverse(q)
		}
		put(m.roofs, name, []any{q, plane(ridge+s*slope*mid, -s*slope, 0)})
	}
	gable([4]float64{left, e, beam + 0.4, eave + slope*(left-u0)}, [4]float64{mid, e, beam + 0.4, ridge}, [4]float64{right, e, beam + 0.4, eave + slope*(u1-right)})
}

// pointed is how high a wall goes on up to the roof at a spot, if it does.
func (m *maker) pointed(p Point) float64 {
	best := math.Inf(-1)
	all, _ := m.house["gables"].([]any)
	for _, g := range all {
		line := lineOf(g)
		for i := 1; i < len(line); i++ {
			c, d := line[i-1], line[i]
			if k, off := beside(Point{c[0], c[1]}, Point{d[0], d[1]}, p); off < 0.3 {
				best = max(best, c[3]+(d[3]-c[3])*k)
			}
		}
	}
	return best
}

// lineOf reads the line of a gable: one that was just made, or one that was kept as it came.
func lineOf(g any) [][4]float64 {
	parts, _ := g.([]any)
	if len(parts) == 0 {
		return nil
	}
	switch line := parts[0].(type) {
	case [][4]float64:
		return line
	case []any:
		out := make([][4]float64, 0, len(line))
		for _, c := range line {
			var p [4]float64
			for i, v := range c.([]any)[:4] {
				p[i], _ = v.(float64)
			}
			out = append(out, p)
		}
		return out
	}
	return nil
}

// dress puts boards around the windows and doors of a storey, at its corners and along its foot.
func (m *maker) dress(l, under *storey, walls []*side) {
	trim, door, sill, head := m.b.Trim, m.usual[0], m.usual[1], m.usual[2]
	bit := func(q []Point, y0, y1 float64, tone string) {
		if y1-y0 > 0.02 {
			put(m.house, "trims", []any{l.floor, q, round(y0), round(y1), tone})
		}
	}
	top := l.Floor + l.Height
	type way struct {
		o *Opening
		f front
		s *side
	}
	var outer []way
	for _, s := range walls {
		for _, o := range s.openings {
			if f, ok := s.front(l.around, o.At); ok && o.Shape == nil {
				outer = append(outer, way{o, f, s})
			}
		}
	}
	if trim.Windows != "" {
		for _, t := range outer {
			o, f, w := t.o, t.f, t.o.Width/2
			low, usual := l.Floor, door
			if o.Kind == "window" {
				low += or(o.Sill, sill)
			}
			if o.Kind == "window" || o.Kind == "slider" {
				usual = head
			}
			high := l.Floor + or(o.Head, usual)
			free := func(s float64) float64 {
				way, most := -1.0, f.left-w
				if s*turnedIn(f.right, t.s.dir) > 0 {
					way = 1
				}
				if s > 0 {
					most = f.rest - w
				}
				for _, q := range t.s.openings {
					if d := (q.At - o.At) * way; q != o && d > 0 {
						most = min(most, (d-q.Width/2-w)/2)
					}
				}
				return max(0, most)
			}
			face := t.s.half
			box := func(a, b, far, y0, y1 float64, tone string) { bit(f.box(a, b, face-0.02, face+far), y0, y1, tone) }
			rl, rr := free(-1), free(1)
			left, right := min(board, rl), min(board, rr)
			foot := low
			if o.Kind != "window" {
				foot = l.at(onward(f.mid, f.out, -(t.s.half + 0.3)))
			}
			if left > 0.05 {
				box(-w-left, -w, 0.1, foot, high, "trim")
			}
			if right > 0.05 {
				box(w, w+right, 0.1, foot, high, "trim")
			}
			a, b := min(rl, left+0.06), min(rr, right+0.06)
			box(-w-a, w+b, 0.13, high, min(high+0.42, top), "trim")
			if high+0.56 < top {
				box(-w-min(rl, a+0.1), w+min(rr, b+0.1), 0.26, high+0.42, high+0.54, "trim")
			}
			if o.Kind != "window" {
				continue
			}
			box(-w-a, w+b, 0.28, low-0.18, low, "trim")
			leaf := min(1.5, max(0.8, w))
			if need := board + leaf + 0.14; trim.Windows != "shutters" || o.Width > 6.5 || rl <= need || rr <= need {
				continue
			}
			for _, s := range []float64{-1, 1} {
				c, d := s*(w+board+0.08), s*(w+board+0.08+leaf)
				c, d = min(c, d), max(c, d)
				box(c, d, 0.13, low-0.05, high+0.15, "door")
				mid := (low + high) / 2
				box(c+0.16, d-0.16, 0.18, low+0.15, mid-0.08, "door")
				box(c+0.16, d-0.16, 0.18, mid+0.08, high-0.05, "door")
			}
		}
	}

	// ---------- along the outline ----------
	footed := l.floor == "main" && trim.Foot && l.Floor >= 0.5
	for _, ring := range l.around {
		type edge struct {
			p, q, dir, mid, out Point
			long, half          float64
			outer               bool
		}
		n := len(ring)
		edges := make([]edge, n)
		for i, p := range ring {
			q := ring[(i+1)%n]
			e := edge{p: p, q: q, long: cmp.Or(math.Hypot(q[0]-p[0], q[1]-p[1]), 1), mid: Point{(p[0] + q[0]) / 2, (p[1] + q[1]) / 2}}
			e.dir = Point{(q[0] - p[0]) / e.long, (q[1] - p[1]) / e.long}
			if k := slices.IndexFunc(walls, func(s *side) bool { return offEdge([]Point{s.on(s.from), s.on(s.to)}, e.mid) < 0.05 }); k >= 0 {
				e.half = walls[k].half
				e.out, e.outer = wayOut([][]Point{ring}, e.mid, e.dir, e.half)
			}
			edges[i] = e
		}
		sticks := make([]bool, n)
		for i, e := range edges {
			g := edges[(i+1)%n]
			sticks[i] = e.outer && g.outer && turnedIn(e.out, g.dir) < -0.3
		}
		for i, e := range edges {
			g, before, first := edges[(i+1)%n], edges[(i+n-1)%n], sticks[(i+n-1)%n]
			if trim.Corners && sticks[i] && l.floor != "base" && math.Abs(turnedIn(e.dir, g.dir)) < 0.95 {
				cross := e.dir[0]*g.dir[1] - e.dir[1]*g.dir[0]
				a, b := onward(e.q, e.out, e.half+0.1), onward(e.q, g.out, g.half+0.1)
				k := ((b[0]-a[0])*g.dir[1] - (b[1]-a[1])*g.dir[0]) / cross
				tip := onward(a, e.dir, k)
				q := []Point{onward(tip, e.dir, -0.55), tip, onward(tip, g.dir, 0.55), e.q}
				for j, c := range q {
					q[j] = Point{round(c[0]), round(c[1])}
				}
				low := 0.0
				switch {
				case footed:
					low = l.Floor - 0.1
				case l.floor != "main" && under != nil:
					low = under.Floor + under.Height
				case l.floor != "main":
					low = l.Floor
				}
				bit(q, low, top, "trim")
			}
			if !e.outer {
				continue
			}
			from, to := before.half, e.long-g.half
			if first {
				from = -before.half
			}
			if sticks[i] {
				to = e.long + g.half
			}
			// past the corners that stick out it goes a little on
			ends := func(by float64) (a, b float64) {
				a, b = from, to
				if first {
					a -= by
				}
				if sticks[i] {
					b += by
				}
				return a, b
			}
			strip := func(a, b, far, y0, y1 float64, tone string) {
				if b-a <= 0.05 {
					return
				}
				on := func(d, v float64) Point {
					p := onward(onward(e.p, e.dir, d), e.out, v)
					return Point{round(p[0]), round(p[1])}
				}
				bit([]Point{on(a, e.half-0.02), on(b, e.half-0.02), on(b, e.half+far), on(a, e.half+far)}, y0, y1, tone)
			}
			if footed {
				var cuts [][2]float64
				for _, t := range outer {
					if _, off := beside(e.p, e.q, t.f.mid); t.o.Kind != "window" && off < 0.05 && l.at(onward(t.f.mid, t.f.out, -1)) < l.Floor-0.2 {
						d := (t.f.mid[0]-e.p[0])*e.dir[0] + (t.f.mid[1]-e.p[1])*e.dir[1]
						cuts = append(cuts, [2]float64{d - t.o.Width/2 - board, d + t.o.Width/2 + board})
					}
				}
				slices.SortStableFunc(cuts, func(p, q [2]float64) int { return cmp.Compare(p[0], q[0]) })
				a, b := ends(0.12)
				for _, c := range cuts {
					strip(a, c[0], 0.12, 0, l.Floor-0.1, "stone")
					a = max(a, c[1])
				}
				strip(a, b, 0.12, 0, l.Floor-0.1, "stone")
			}
			if l.floor == "up" && trim.Band && under != nil && slices.ContainsFunc(under.around, func(q []Point) bool { return offEdge(q, e.mid) < 0.1 }) {
				a, b := ends(0.14)
				strip(a, b, 0.14, under.Floor+under.Height-0.1, l.Floor-0.1, "trim")
			}
		}
	}
}
