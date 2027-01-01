package form

import (
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

// Stairs that go around a corner: a flight, a landing as deep as they are wide, and a second flight to the left or right. The plan of a
// home knows only flights, so they become two of those, with the landing and what closes them underneath as steps that lie beside them.
// web/play/src/rules/home/landings.ts does the same in the browser.

// Bend is where stairs go around a corner: to which side, and after how many steps.
type Bend struct {
	To    string `json:"to"`
	After int    `json:"after"`
}

const closed = 3.0 // feet; a lower step reaches the ground by itself

func (s *Stairs) bends() bool { return s.Bend != nil && s.Steps > 1 }

func (s *Stairs) along(far, side float64) Point {
	u, v := s.dir()
	return Point{round(s.At[0] + u*far - v*side), round(s.At[1] + v*far + u*side)}
}

// bend is the two flights of stairs around a corner, and their landing. after: how many steps come before it.
func (s *Stairs) bend() (after int, first, second Stairs, landing []Point) {
	after = max(1, min(s.Steps-1, s.Bend.After))
	long, k, w := round(s.Length*float64(after)/float64(s.Steps)), -1.0, s.Width/2
	if s.Bend.To == "right" {
		k = 1
	}
	first = Stairs{At: s.At, Turn: s.Turn, Length: long, Width: s.Width}
	second = Stairs{At: s.along(long+w, k*w), Turn: s.Turn + 90*k, Length: round(s.Length - long), Width: s.Width}
	return after, first, second, []Point{s.along(long, -w), s.along(long+s.Width, -w), s.along(long+s.Width, w), s.along(long, w)}
}

// around is the ground they cover. The third side is where one steps off.
func (s *Stairs) around() []Point {
	_, first, second, _ := s.bend()
	a, b, w := first.Length, second.Length, s.Width/2
	if s.Bend.To == "right" {
		return []Point{s.along(0, -w), s.along(a+s.Width, -w), s.along(a+s.Width, w+b), s.along(a, w+b), s.along(a, w), s.along(0, w)}
	}
	return []Point{s.along(0, -w), s.along(a, -w), s.along(a, -w-b), s.along(a+s.Width, -w-b), s.along(a+s.Width, w), s.along(0, w)}
}

// corner puts them into the plan. name: what the next two heights are called.
func (m *maker) corner(s *Stairs, from, to *storey, name func() (string, string)) {
	ground := from.Floor
	low, high := ground+s.Low, to.Floor
	if s.High != nil {
		high = ground + *s.High
	}
	after, first, second, landing := s.bend()
	middle := low + (high-low)*float64(after)/float64(s.Steps)
	shut := func(q []Point, top float64) {
		put(m.house, "wider", []any{from.floor, q, round(ground), round(top)})
	}
	shut(cornersOf(boxAround(landing)), middle)
	for _, f := range []struct {
		*Stairs
		steps int
		a, k  float64
	}{{&first, after, low, middle}, {&second, s.Steps - after, middle, high}} {
		start, end := name()
		m.levels[start], m.levels[end] = round(f.a), round(f.k)
		p, q := f.along(0, 0), f.along(f.Length, 0)
		flight := []any{from.floor, cornersOf(boxAround(f.cover())), p[0], start, q[0], end, f.steps}
		if math.Abs(q[1]-p[1]) > math.Abs(q[0]-p[0]) {
			flight[2], flight[4] = p[1], q[1]
			flight = append(flight, "z")
		}
		put(m.house, "flights", flight)
		run, rise := f.Length/float64(f.steps), (f.k-f.a)/float64(f.steps)
		for i := range f.steps {
			if top := f.a + (float64(i)+0.5)*rise; top-ground >= closed {
				shut(cornersOf(boxAround([]Point{f.along(float64(i)*run, -f.Width/2), f.along(float64(i+1)*run, f.Width/2)})), top-rise-0.02)
			}
		}
	}
	if !s.Rails {
		return
	}

	// around the opening above, but not where one steps off
	near := func(level string, p, q Point) bool {
		mid, l := Point{(p[0] + q[0]) / 2, (p[1] + q[1]) / 2}, geo.Dist(p, q)
		return slices.ContainsFunc(m.b.Walls, func(w Wall) bool {
			return w.Level == level && slices.ContainsFunc(runs(m.path(w.Path), w.Short), func(r run) bool {
				x, z := mid[0]-r.a[0], mid[1]-r.a[1]
				d := x*r.dir[0] + z*r.dir[1]
				return math.Abs(((q[0]-p[0])*r.dir[1]-(q[1]-p[1])*r.dir[0])/l) < 0.01 && math.Abs(x*r.dir[1]-z*r.dir[0]) < 0.6 && d > 0 && d < r.to-r.from
			})
		})
	}
	indoors := func(p Point) bool {
		return slices.ContainsFunc(to.rooms, func(r shaped) bool { return r.cell.holds(p) })
	}
	y := to.Floor
	for i, p := range s.over {
		q := s.over[(i+1)%len(s.over)]
		l := geo.Dist(p, q)
		if i == 2 || l < 0.3 {
			continue
		}
		mid, n := Point{(p[0] + q[0]) / 2, (p[1] + q[1]) / 2}, Point{(q[1] - p[1]) / l * 0.6, -(q[0] - p[0]) / l * 0.6}
		if indoors(Point{mid[0] + n[0], mid[1] + n[1]}) && indoors(Point{mid[0] - n[0], mid[1] - n[1]}) && !near(to.ID, p, q) {
			put(m.house, "rails", []any{to.floor, p, q, round(y), round(y + 3), 0, 0.1})
		}
	}
	// and up along both flights, for as far as there is room under the floor above
	const foot, top = 0.9, 3.6
	room := high - low - top
	rail := func(p, q Point, at, climb float64) {
		if !near(from.ID, p, q) {
			foot := foot
			if climb == 0 {
				foot = 0.15 // a level one goes down to the landing. From 3.5 feet on it would be drawn as a wall
			}
			put(m.house, "rails", []any{from.floor, p, q, round(at + foot), round(at + top), round(climb), 0.08})
		}
	}
	w, up, on := s.Width/2, middle-low, high-middle
	if far := first.Length * min(1, room/up); far > 1 {
		for _, k := range []float64{-1, 1} {
			rail(first.along(0.4, k*w), first.along(far, k*w), low, up*(far-0.4)/first.Length)
		}
	}
	if room < up {
		return
	}
	k := -1.0
	if s.Bend.To == "right" {
		k = 1
	}
	rail(first.along(first.Length, -k*w), first.along(first.Length+s.Width, -k*w), middle, 0)
	rail(first.along(first.Length+s.Width, -k*w), first.along(first.Length+s.Width, k*w), middle, 0)
	if last := second.Length * min(1, (room-up)/on); last > 1 {
		for _, e := range []float64{-1, 1} {
			rail(second.along(0, e*w), second.along(last, e*w), middle, on*last/second.Length)
		}
	}
}
