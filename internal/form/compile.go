package form

import (
	"cmp"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"maps"
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/craft"
	"github.com/flagon-io/exoverse/internal/geo"
)

// From a home as somebody edits it to the blueprint of it. The same as web/play/src/rules/home/forming.ts, which says why.

type box = craft.Box
type object = map[string]any

// face is a piece of a roof: its shape, and its height as a + b·x + c·z.
type face struct {
	outline []Point
	plane   [3]float64
}

func (f *face) UnmarshalJSONFrom(d *jsontext.Decoder) error {
	var parts [2]jsontext.Value
	if err := json.UnmarshalDecode(d, &parts); err != nil {
		return err
	}
	return cmp.Or(json.Unmarshal(parts[0], &f.outline), json.Unmarshal(parts[1], &f.plane))
}

// Problem is something that has to be put right before anybody can live there, and what it is about.
type Problem struct {
	At  string `json:"at"`
	Say string `json:"say"`
}

var names = []string{"base", "main", "up"}

// floorOf is which of the three floors of a blueprint a level is, or none.
func (b *Building) floorOf(level string) string {
	n := 0
	for _, l := range b.Levels {
		switch {
		case l.ID == level && l.Basement:
			return "base"
		case l.ID == level && n < 2:
			return names[1+n]
		case !l.Basement:
			n++
		}
	}
	return ""
}

func clean(v float64) float64 {
	if math.Abs(v) < 1e-9 {
		return 0
	}
	return v
}

// placing leads from the plan of a building to that of the lot.
type placing struct {
	at   Point
	c, s float64
	same bool
}

func (b *Building) placing() placing {
	s, c := math.Sincos(b.Turn * math.Pi / 180)
	return placing{b.At, c, s, b.Turn == 0 && b.At == Point{}}
}
func (k placing) put(p Point) Point {
	if k.same {
		return p
	}
	return Point{round(k.at[0] + p[0]*k.c - p[1]*k.s), round(k.at[1] + p[0]*k.s + p[1]*k.c)}
}
func (k placing) tip(p [3]float64) [3]float64 {
	if k.same {
		return p
	}
	u, v := clean(p[1]*k.c-p[2]*k.s), clean(p[1]*k.s+p[2]*k.c)
	return [3]float64{round(p[0] - u*k.at[0] - v*k.at[1]), u, v}
}

// run is a straight piece of a wall, and how far along it that begins.
type run struct {
	a, dir   Point
	from, to float64
}

func runs(path []Point, short [2]float64) (out []run) {
	done := 0.0
	for i := 1; i < len(path); i++ {
		a, b := path[i-1], path[i]
		long := math.Hypot(b[0]-a[0], b[1]-a[1])
		if long < 1e-6 {
			continue
		}
		dir := Point{(b[0] - a[0]) / long, (b[1] - a[1]) / long}
		if n := len(out); n > 0 && math.Abs(out[n-1].dir[0]*dir[1]-out[n-1].dir[1]*dir[0]) < 0.002 && out[n-1].dir[0]*dir[0]+out[n-1].dir[1]*dir[1] > 0 {
			out[n-1].to = done + long
		} else {
			out = append(out, run{a, dir, done, done + long})
		}
		done += long
	}
	if len(out) > 0 {
		h, t := &out[0], &out[len(out)-1]
		h.a = Point{h.a[0] + h.dir[0]*short[0], h.a[1] + h.dir[1]*short[0]}
		h.from += short[0]
		t.to -= short[1]
	}
	return out
}
func (r run) on(d float64) Point {
	return Point{r.a[0] + r.dir[0]*(d-r.from), r.a[1] + r.dir[1]*(d-r.from)}
}

func (s *Stairs) dir() (u, v float64) {
	u, v = math.Sincos(s.Turn * math.Pi / 180)
	return u, -v
}
func (s *Stairs) cover() []Point {
	if s.bends() {
		return s.around()
	}
	u, v := s.dir()
	at := func(far, side float64) Point {
		return Point{round(s.At[0] + u*far - v*side), round(s.At[1] + v*far + u*side)}
	}
	return []Point{at(0, -s.Width/2), at(s.Length, -s.Width/2), at(s.Length, s.Width/2), at(0, s.Width/2)}
}
func boxAround(q []Point) box {
	b := box{math.Inf(1), math.Inf(1), math.Inf(-1), math.Inf(-1)}
	for _, p := range q {
		b = box{min(b[0], p[0]), min(b[1], p[1]), max(b[2], p[0]), max(b[3], p[1])}
	}
	return b
}
func cornersOf(b box) []Point {
	return []Point{{b[0], b[1]}, {b[2], b[1]}, {b[2], b[3]}, {b[0], b[3]}}
}

func (r *Roof) eaves() (e [4]float64) {
	var one float64
	if r.Eave == nil {
		return
	}
	if json.Unmarshal(r.Eave, &one) == nil {
		return [4]float64{one, one, one, one}
	}
	_ = json.Unmarshal(r.Eave, &e)
	return
}

type gable struct {
	line []([4]float64)
}

func (r *Roof) over(b box, base float64, e [4]float64) (faces []face, gables []gable) {
	x0, z0, x1, z1 := b[0], b[1], b[2], b[3]
	X0, X1, Z0, Z1 := x0-e[3], x1+e[1], z0-e[0], z1+e[2]
	if r.Kind == "flat" {
		return []face{{cornersOf(box{X0, Z0, X1, Z1}), [3]float64{round(base), 0, 0}}}, nil
	}
	flat := x1-x0 >= z1-z0
	if r.Ridge != "" {
		flat = r.Ridge == "x"
	}
	slope := r.Pitch / 12
	flip := func(u, v float64) Point {
		if flat {
			return Point{round(u), round(v)}
		}
		return Point{round(v), round(u)}
	}
	add := func(a, bu, cv float64, q ...[2]float64) {
		f := face{plane: [3]float64{round(a), bu, cv}}
		if !flat {
			f.plane = [3]float64{round(a), cv, bu}
		}
		for _, p := range q {
			f.outline = append(f.outline, flip(p[0], p[1]))
		}
		faces = append(faces, f)
	}
	u0, u1, v0, v1, U0, U1, V0, V1 := x0, x1, z0, z1, X0, X1, Z0, Z1
	if !flat {
		u0, u1, v0, v1, U0, U1, V0, V1 = z0, z1, x0, x1, Z0, Z1, X0, X1
	}
	m := (v0 + v1) / 2
	hip := 0.0
	h0, h1 := U0, U1
	if r.Kind == "hip" {
		hip = min(m-v0, (u1-u0)/2)
		h0, h1 = u0+hip, u1-hip
	}
	add(base-slope*v0, 0, slope, [2]float64{U0, V0}, [2]float64{U1, V0}, [2]float64{h1, m}, [2]float64{h0, m})
	add(base+slope*v1, 0, -slope, [2]float64{h0, m}, [2]float64{h1, m}, [2]float64{U1, V1}, [2]float64{U0, V1})
	if hip != 0 {
		add(base-slope*u0, slope, 0, [2]float64{U0, V0}, [2]float64{h0, m}, [2]float64{U0, V1})
		add(base+slope*u1, -slope, 0, [2]float64{U1, V0}, [2]float64{U1, V1}, [2]float64{h1, m})
		return faces, nil
	}
	if string(r.Gables) == "false" {
		return faces, nil
	}
	var less float64
	_ = json.Unmarshal(r.Gables, &less)
	low := base - less
	top := low + slope*(m-v0)
	for _, u := range []float64{u0, u1} {
		g := gable{}
		for i, v := range []float64{v0, m, v1} {
			p, h := flip(u, v), low
			if i == 1 {
				h = top
			}
			g.line = append(g.line, [4]float64{p[0], p[1], round(low), round(h)})
		}
		gables = append(gables, g)
	}
	return faces, gables
}

func (b *Building) boxOf(r *Roof) (box, bool) {
	if len(r.Corners) != 4 {
		return box{}, false
	}
	q := geo.Map(make([]Point, 4), func(Point) Point { return Point{} })
	for i, c := range r.Corners {
		q[i] = b.Corners[c]
	}
	o := boxAround(q)
	if o[2]-o[0] <= 1 || o[3]-o[1] <= 1 {
		return o, false
	}
	for _, c := range cornersOf(o) {
		if !slices.ContainsFunc(q, func(p Point) bool { return math.Hypot(p[0]-c[0], p[1]-c[1]) < 0.05 }) {
			return o, false
		}
	}
	return o, true
}

// shaped is a room and the shape that the walls make of it.
type shaped struct {
	*Room
	cell cell
}

// storey is everything about the rooms of a level.
type storey struct {
	*Level
	floor  string
	lines  []line
	around [][]Point
	rooms  []shaped
}

func (l *storey) at(p Point) float64 {
	for _, r := range l.rooms {
		if r.cell.holds(p) {
			return l.Floor + r.Room.Floor
		}
	}
	return l.Floor
}

// maker is a blueprint on its way.
type maker struct {
	problems []Problem
	house    object
	floors   map[string]object
	levels   object
	zones    object
	roofs    object
	b        *Building
	usual    [3]float64 // door, sill and head
	more     [][]Point  // outlines of other buildings
	own      int        // roofs with a color or a cover of their own
	covers   int        // doors of garages
}

func (m *maker) wrong(at, say string) { m.problems = append(m.problems, Problem{at, say}) }
func put(o object, key string, v ...any) {
	all, _ := o[key].([]any)
	o[key] = append(all, v...)
}

func (m *maker) storey(b *Building, level *Level) *storey {
	l := &storey{Level: level, floor: b.floorOf(level.ID)}
	path := func(p []string) {
		for i := 1; i < len(p); i++ {
			l.lines = append(l.lines, line{b.Corners[p[i-1]], b.Corners[p[i]]})
		}
	}
	for _, w := range b.Walls {
		if w.Level == level.ID {
			path(w.Path)
		}
	}
	for _, w := range b.Lines {
		if w.Level == level.ID {
			path(w.Path)
		}
	}
	all, around := cells(l.lines)
	l.around = around
	taken := map[int]bool{}
	for i := range b.Rooms {
		r := &b.Rooms[i]
		if r.Level != level.ID {
			continue
		}
		if r.Outline != nil {
			l.rooms = append(l.rooms, shaped{r, cell{outline: r.Outline}})
			continue
		}
		switch k := slices.IndexFunc(all, func(c cell) bool { return c.holds(r.At) }); {
		case k < 0:
			m.wrong(r.ID, "No walls close this room")
		case taken[k]:
			m.wrong(r.ID, "There is no wall between this room and the next")
		default:
			taken[k] = true
			l.rooms = append(l.rooms, shaped{r, all[k]})
		}
	}
	return l
}

// placed is a building on the plan of the lot, but for its roofs.
func (b Building) placed() *Building {
	k := b.placing()
	corners := make(map[string]Point, len(b.Corners))
	for id, p := range b.Corners {
		corners[id] = k.put(p)
	}
	b.Corners = corners
	b.Rooms = slices.Clone(b.Rooms)
	for i := range b.Rooms {
		r := &b.Rooms[i]
		r.At = k.put(r.At)
		if r.Outline != nil {
			r.Outline = geo.Map(r.Outline, k.put)
		}
		if r.Under != nil {
			r.Under = geo.Map(r.Under, k.put)
		}
	}
	b.Stairs = slices.Clone(b.Stairs)
	for i := range b.Stairs {
		s := &b.Stairs[i]
		s.At, s.Turn = k.put(s.At), s.Turn+b.Turn
		s.over = s.cover()
	}
	return &b
}

func or(v *float64, other float64) float64 {
	if v == nil {
		return other
	}
	return *v
}
func points(q []Point) []Point {
	if q == nil {
		return []Point{}
	}
	return q
}

// Compile makes the blueprint. What can't be built is left out, and said.
func (f *Form) Compile() (jsontext.Value, []Problem, error) {
	u := f.Buildings[0].Usual
	m := &maker{house: object{}, floors: map[string]object{}, usual: [3]float64{u.Door, u.Sill, u.Head}}
	for _, k := range []string{"basement", "lowered", "infill", "wells", "shaped", "yard", "posts", "cables", "steps", "flights", "outside", "gables", "rails"} {
		m.house[k] = []any{}
	}
	maps.Copy(m.house, f.Kept.House)
	m.levels = object{"basement": 0.0, "garage": 0.0}
	if l, ok := m.house["levels"].(object); ok {
		maps.Copy(m.levels, l)
	}
	m.zones = object{"base": []any{}, "main": []any{}, "up": []any{}}
	if z, ok := m.house["zones"].(object); ok {
		maps.Copy(m.zones, z)
	}
	m.roofs = object{}
	if r, ok := m.house["roofs"].(object); ok {
		maps.Copy(m.roofs, r)
	}
	maps.Copy(m.house, object{"levels": m.levels, "zones": m.zones, "roofs": m.roofs, "sill": u.Sill, "head": u.Head, "door": u.Door, "start": []float64{f.Start.At[0], f.Start.At[1], f.Start.Turn}})
	for _, k := range names {
		m.floors[k] = object{}
		for _, l := range []string{"walls", "diag", "stairs", "solids", "things", "doors", "devices", "finishes"} {
			m.floors[k][l] = []any{}
		}
		maps.Copy(m.floors[k], f.Kept.Floors[k])
	}

	known := map[string]*storey{}
	var outline []Point
	flights := 0
	for i := range f.Buildings {
		b := f.Buildings[i].placed()
		m.b = b
		var all []*storey
		for j := range b.Levels {
			all = append(all, m.storey(b, &b.Levels[j]))
		}
		for _, l := range all {
			if l.floor == "" {
				m.wrong(l.ID, "The game has room for a basement and two floors for now")
				continue
			}
			known[l.ID] = l
			if l.floor == "main" {
				around := slices.Clone(l.around)
				if outline == nil && len(around) > 0 {
					most := 0
					for i, q := range around {
						if areaOf(q) < areaOf(around[most]) {
							most = i
						}
					}
					outline = outlineOf(l.around)
					around = slices.Delete(around, most, most+1)
				}
				for _, q := range around {
					q = slices.Clone(q)
					slices.Reverse(q)
					m.more = append(m.more, q)
				}
			}
			m.walls(l)
			m.rooms(l, f.Colors["trim"])
		}
		m.cellar(all)
		for j := range b.Stairs {
			s := &b.Stairs[j]
			from, to := find(all, s.Level), find(all, s.To)
			if from.floor == "" || to.floor == "" {
				continue
			}
			u, v := s.dir()
			if math.Abs(u) > 0.001 && math.Abs(v) > 0.001 {
				m.wrong(s.ID, "Stairs can’t run at a slant yet")
				continue
			}
			if s.bends() {
				m.corner(s, from, to, func() (string, string) {
					flights++
					return fmt.Sprintf("stairs %d from", flights), fmt.Sprintf("stairs %d to", flights)
				})
				continue
			}
			deep := math.Abs(v) > 0.5
			o := boxAround(s.over)
			low, high := from.Floor+s.Low, to.Floor
			if s.High != nil {
				high = from.Floor + *s.High
			}
			flights++
			a, k := fmt.Sprintf("stairs %d from", flights), fmt.Sprintf("stairs %d to", flights)
			m.levels[a], m.levels[k] = round(low), round(high)
			foot, head := o[0], o[2]
			if deep {
				foot, head = o[1], o[3]
			}
			if deep && v < 0 || !deep && u < 0 {
				foot, head = head, foot
			}
			flight := []any{from.floor, cornersOf(o), foot, a, head, k, s.Steps}
			if deep {
				flight = append(flight, "z")
			}
			put(m.house, "flights", flight)
			if s.Rails {
				m.rails(o, head > foot, high-low, from, to, deep, b.Stairs)
			}
		}
		m.cover(&f.Buildings[i])
		m.outsides(all)
	}

	// ---------- what stands there ----------
	for _, t := range f.Things {
		if l := known[t.Level]; l != nil {
			put(m.floors[l.floor], "things", []any{t.Kind, t.At[0], t.At[1], t.Size[0], t.Size[1], t.Turn, round(l.at(t.At) + t.Up), t.Size[2], t.Part})
		}
	}
	for _, d := range f.Devices {
		l := known[d["level"].(string)]
		if l == nil {
			continue
		}
		at := d["at"].([]any)
		o := maps.Clone(d)
		delete(o, "level")
		delete(o, "up")
		o["y"] = round(l.at(Point{at[0].(float64), at[1].(float64)}) + d["up"].(float64))
		put(m.floors[l.floor], "devices", o)
	}
	for _, g := range f.Gone {
		if l := known[g[0].(string)]; l != nil {
			put(m.floors[l.floor], "gone", []any{g[1], g[2]})
		}
	}
	for _, s := range f.Solids {
		if l := known[s.Level]; l != nil {
			put(m.floors[l.floor], "solids", []any{s.Outline, round(l.Floor + s.Low), round(l.Floor + s.High), s.Kind})
		}
	}
	for _, r := range f.Rails {
		if l := known[r.Level]; l != nil {
			put(m.house, "rails", []any{l.floor, r.From, r.To, round(l.Floor + r.Low), round(l.Floor + r.High), r.Climb, r.Half})
		}
	}
	for _, d := range f.Decks {
		one := []any{d.Outline, d.Height}
		switch {
		case d.Made != "":
			one = append(one, or(d.Under, 0), d.Made)
		case d.Under != nil:
			one = append(one, *d.Under)
		}
		put(m.house, "outside", one)
	}
	for _, s := range f.Steps {
		put(m.house, "steps", []any{s.Outline, s.Up, s.Count, s.Low, s.High})
	}
	for _, p := range f.Posts {
		one := []any{p.At, p.Low, p.High}
		if p.Tone != "" {
			one = append(one, p.Tone)
		}
		put(m.house, "posts", one)
	}
	if f.Colors != nil {
		m.house["colors"] = f.Colors
	}
	if f.Model != nil && f.Model.ID != "" {
		m.house["model"] = Model{ID: f.Model.ID, At: f.Model.At, Turn: f.Model.Turn}
	}
	return m.done(f, outline)
}

// outlineOf is the outline of all that hangs together, from its corner at the back on the left.
func outlineOf(around [][]Point) []Point {
	if len(around) == 0 {
		return nil
	}
	ring := slices.Clone(slices.MinFunc(around, func(p, q []Point) int { return cmp.Compare(areaOf(p), areaOf(q)) }))
	slices.Reverse(ring)
	first := 0
	for i, p := range ring {
		if p[0]+p[1] < ring[first][0]+ring[first][1]-1e-6 {
			first = i
		}
	}
	return slices.Concat(ring[first:], ring[:first])
}
func find(all []*storey, id string) *storey {
	return all[slices.IndexFunc(all, func(l *storey) bool { return l.ID == id })]
}

func (m *maker) walls(l *storey) {
	for i := range m.b.Walls {
		w := &m.b.Walls[i]
		if w.Level != l.ID {
			continue
		}
		var own []*Opening
		for j := range m.b.Openings {
			if m.b.Openings[j].Wall == w.ID {
				own = append(own, &m.b.Openings[j])
			}
		}
		slices.SortStableFunc(own, func(p, q *Opening) int { return cmp.Compare(p.At, q.At) })
		for j := 1; j < len(own); j++ {
			if own[j].At-own[j].Width/2 < own[j-1].At+own[j-1].Width/2-0.01 {
				m.wrong(own[j].ID, "This is in the way of what is next to it")
			}
		}
		left := map[*Opening]bool{}
		for _, r := range runs(m.path(w.Path), w.Short) {
			if r.to-r.from < 0.02 {
				continue
			}
			var here []*Opening
			for _, o := range own {
				if o.At-o.Width/2 >= r.from-0.02 && o.At+o.Width/2 <= r.to+0.02 {
					here = append(here, o)
					left[o] = true
				}
			}
			m.wall(l, w, r, here)
			a, b := r.on(r.from), r.on(r.to)
			m.skin(l, a, b, w.Left)
			m.skin(l, b, a, w.Right)
		}
		for _, o := range own {
			if !left[o] {
				m.wrong(o.ID, "This doesn’t fit into its wall")
			}
		}
	}
}

// skin is what is on one side of a wall, which is at the left of whoever goes from a to b.
func (m *maker) skin(l *storey, a, b Point, s *Skin) {
	if s == nil {
		return
	}
	or := func(v string) any {
		if v == "" {
			return nil
		}
		return v
	}
	put(m.house, "skins", []any{l.floor, Point{round(a[0]), round(a[1])}, Point{round(b[0]), round(b[1])}, or(s.Color), or(s.Made)})
}
func (m *maker) path(ids []string) []Point {
	out := make([]Point, len(ids))
	for i, c := range ids {
		out[i] = m.b.Corners[c]
	}
	return out
}

// wall is one straight piece of a wall with its openings, and the doors in them.
func (m *maker) wall(l *storey, w *Wall, r run, here []*Opening) {
	to := m.floors[l.floor]
	dx, dz, long := r.dir[0], r.dir[1], r.to-r.from
	flat, deep := math.Abs(dz*long) < 0.001, math.Abs(dx*long) < 0.001
	free := w.High != 0 || !flat && !deep
	way := func(d float64) float64 {
		switch {
		case free:
			return round(d - r.from)
		case flat:
			return round(r.on(d)[0])
		}
		return round(r.on(d)[1])
	}
	door, sill, head := m.usual[0], m.usual[1], m.usual[2]
	gaps, windows := [][]float64{}, [][]float64{}
	for _, o := range here {
		p, q := way(o.At-o.Width/2), way(o.At+o.Width/2)
		p, q = min(p, q), max(p, q)
		if o.Kind == "garage" {
			m.rolls(l, r.on(o.At-o.Width/2), r.on(o.At+o.Width/2), or(o.Head, door))
		}
		if o.Kind == "door" || o.Kind == "arch" || o.Kind == "garage" {
			if top := or(o.Head, door); top == door {
				gaps = append(gaps, []float64{p, q})
			} else {
				gaps = append(gaps, []float64{p, q, top})
			}
		} else {
			usual := sill
			if o.Kind == "slider" {
				usual = 0
			}
			if low, top := or(o.Sill, usual), or(o.Head, head); low == sill && top == head {
				windows = append(windows, []float64{p, q})
			} else {
				windows = append(windows, []float64{p, q, low, top})
			}
		}
		if o.Shape != nil && !free {
			mid, side := way(o.At), dx
			if !flat {
				side = dz
			}
			at := func(c Point) Point {
				x := round(mid + side*c[0])
				if math.Abs(x-p) < 0.002 {
					x = p
				}
				return Point{x, round(l.Floor + c[1])}
			}
			ring := geo.Map(o.Shape.Around, at)
			first := max(0, slices.IndexFunc(ring, func(c Point) bool { return c[0] == p }))
			panes := [][]Point{}
			for _, q := range o.Shape.Panes {
				panes = append(panes, geo.Map(q, at))
			}
			along := r.a[0]
			if flat {
				along = r.a[1]
			}
			one := []any{l.floor, round(along), o.Shape.Thick, slices.Concat(ring[first:], ring[:first]), panes}
			if !flat {
				one = append(one, "x")
			}
			put(m.house, "shaped", one)
		} else if o.Shape != nil {
			m.wrong(o.ID, "A window with an arch can’t be in a slanted or a half wall yet")
		}
		turn := math.Atan2(dz, dx) * 180 / math.Pi
		for _, leaf := range o.Doors {
			inset, side, back := or(leaf.Inset, 0.08), 1.0, 0.0
			if leaf.Hinge != "start" {
				side, back = -1, 180
				if turn > 0 {
					back = -180
				}
			}
			hinge := r.on(o.At - side*(o.Width/2-inset))
			closed := clean(round(turn + back))
			hand := -1.0
			if leaf.Swing == "right" {
				hand = 1
			}
			room := r.on(o.At)
			y := round(l.at(Point{room[0] - dz*hand, room[1] + dx*hand}))
			if leaf.Up != nil {
				y = round(l.Floor + *leaf.Up)
			}
			wide := o.Width - 2*inset
			if len(o.Doors) > 1 {
				wide /= 2
			}
			door := []any{leaf.Name, round(hinge[0] - dz*leaf.Off), round(hinge[1] + dx*leaf.Off), round(or(leaf.Width, wide)), closed, round(closed + hand*side*or(leaf.Open, 90)), y, leaf.Shut == nil || *leaf.Shut}
			if leaf.Jammed {
				door = append(door, true)
			}
			put(to, "doors", door)
		}
	}
	for _, all := range [][][]float64{gaps, windows} {
		slices.SortStableFunc(all, func(p, q []float64) int { return cmp.Compare(p[0], q[0]) })
	}
	thick := math.Floor(w.Thick*1700+0.5) / 100
	e, f := r.on(r.from), r.on(r.to)
	switch {
	case free:
		one := []any{round(e[0]), round(e[1]), round(f[0]), round(f[1]), gaps, windows, thick}
		if w.High != 0 {
			one = append(one, w.High)
		}
		put(to, "free", one)
	case flat:
		put(to, "walls", []any{round(min(e[0], f[0])), round(e[1]), round(max(e[0], f[0])), round(e[1]), gaps, windows, thick})
	default:
		put(to, "walls", []any{round(e[0]), round(min(e[1], f[1])), round(e[0]), round(max(e[1], f[1])), gaps, windows, thick})
	}
}

func (m *maker) rooms(l *storey, trim any) {
	var holes, under []*Stairs
	lines := slices.Clone(l.lines)
	for i := range m.b.Stairs {
		if s := &m.b.Stairs[i]; s.Open && s.To == l.ID {
			holes = append(holes, s)
		} else if s.Open && s.Level == l.ID {
			under = append(under, s)
		}
	}
	for _, s := range slices.Concat(holes, under) {
		for i, p := range s.over {
			lines = append(lines, line{p, s.over[(i+1)%len(s.over)]})
		}
	}
	var cut []cell
	if len(holes)+len(under) > 0 {
		cut, _ = cells(lines)
	}
	in := func(all []*Stairs, p Point) bool {
		return slices.ContainsFunc(all, func(s *Stairs) bool { return within(s.over, p) })
	}
	for _, r := range l.rooms {
		y := l.Floor + r.Room.Floor
		low, high := round(y), round(y+or(r.Height, l.Height))
		parts := []cell{r.cell}
		if r.Outline == nil && len(cut) > 0 {
			parts = nil
			for _, c := range cut {
				if r.cell.holds(spotIn(c)) {
					parts = append(parts, c)
				}
			}
		}
		for _, c := range parts {
			p := spotIn(c)
			if r.Outline == nil && in(holes, p) {
				continue
			}
			zone := []any{whole(c), low, high}
			if r.Outline == nil && in(under, p) {
				zone = append(zone, []any{})
			} else if r.Under != nil {
				zone = append(zone, r.Under)
			}
			put(m.zones, l.floor, zone)
			if r.Finish != "" && l.floor == "up" {
				put(m.floors[l.floor], "finishes", []any{r.Finish, whole(c)})
			}
		}
		if r.Finish != "" && l.floor != "up" {
			put(m.floors[l.floor], "finishes", []any{r.Finish, whole(r.cell)})
		}
		if r.Paint != "" {
			foot := trim
			if r.Foot != nil {
				foot = r.Foot
			}
			put(m.house, "paint", []any{l.floor, whole(r.cell), r.Paint, foot})
		}
	}
}

// cellar opens the ground over a basement.
func (m *maker) cellar(all []*storey) {
	for _, l := range all {
		if pit, _ := m.house["basement"].([]any); l.floor != "base" || len(pit) > 0 || len(l.around) == 0 {
			continue
		}
		most := slices.Clone(slices.MinFunc(l.around, func(p, q []Point) int { return cmp.Compare(areaOf(p), areaOf(q)) }))
		slices.Reverse(most)
		pit := []any{}
		for _, p := range most {
			pit = append(pit, p)
		}
		m.house["basement"], m.levels["basement"] = pit, l.Floor
	}
}

// rolls is the door of a garage, which rolls up into its opening.
func (m *maker) rolls(l *storey, p, q Point, top float64) {
	name := "Garage door"
	if m.covers++; m.covers > 1 {
		name = fmt.Sprintf("Garage door %d", m.covers)
	}
	garage, _ := m.levels["garage"].(float64)
	put(m.floors[l.floor], "devices", object{
		"id": fmt.Sprintf("cover.form %d", m.covers), "kind": "cover", "name": name, "room": "Garage", "at": Point{round((p[0] + q[0]) / 2), round((p[1] + q[1]) / 2)}, "y": round(l.Floor + 4), "turn": 0.0,
		"span": []float64{round(p[0]), round(p[1]), round(q[0]), round(q[1]), round(l.Floor + top - garage)},
	})
}

// rails are those that come with stairs. deep: they climb along z, and it is the same with both turned around. all: every stairs of the building.
func (m *maker) rails(o box, east bool, climb float64, from, to *storey, deep bool, all []Stairs) {
	swap := func(p Point) Point {
		if deep {
			return Point{p[1], p[0]}
		}
		return p
	}
	low, far := swap(Point{o[0], o[1]}), swap(Point{o[2], o[3]})
	x0, z0, x1, z1 := low[0], low[1], far[0], far[1]
	indoors := func(x, z float64) bool {
		return slices.ContainsFunc(to.rooms, func(r shaped) bool { return r.cell.holds(swap(Point{x, z})) })
	}
	y := to.Floor
	end := [2]Point{{x1, z0}, {x1, z1}}
	if east {
		end = [2]Point{{x0, z0}, {x0, z1}}
	}
	// where the next stairs begin right over these, one has to get onto them: no rail before their foot, and none beside their own
	s0, s1, on := x0, x1, false
	for i := range all {
		next := &all[i]
		u, v := next.dir()
		if along := math.Abs(v) > 0.5; next.Level != to.ID || next.bends() || on || along != deep || (deep && v > 0 || !deep && u > 0) != east {
			continue
		}
		b := boxAround(next.over)
		p, q := swap(Point{b[0], b[1]}), swap(Point{b[2], b[3]})
		foot, own := q[0], x1
		if east {
			foot, own = p[0], x0
		}
		if math.Abs(foot-own) >= 1.5 || p[1] >= (z0+z1)/2 || q[1] <= (z0+z1)/2 {
			continue
		}
		past := 2.6
		if next.Rails {
			past = (q[0] - p[0]) * 0.62
		}
		on = true
		if east {
			s0 = p[0] + past
		} else {
			s1 = q[0] - past
		}
	}
	edges := [][2]Point{}
	if s1-s0 > 0.5 {
		edges = append(edges, [2]Point{{s0, z0}, {s1, z0}}, [2]Point{{s0, z1}, {s1, z1}})
	}
	if !on {
		edges = append(edges, end)
	}
	for _, e := range edges {
		p, q := e[0], e[1]
		x, z, dx, dz := (p[0]+q[0])/2, (p[1]+q[1])/2, 0.0, 0.0
		if p[0] == q[0] {
			dx = 0.6
		}
		if p[1] == q[1] {
			dz = 0.6
		}
		if indoors(x-dx, z-dz) && indoors(x+dx, z+dz) {
			put(m.house, "rails", []any{to.floor, swap(Point{round(p[0]), p[1]}), swap(Point{round(q[0]), q[1]}), round(y), round(y + 3), 0, 0.1})
		}
	}
	for _, z := range []float64{z0, z1} {
		if slices.ContainsFunc(m.b.Walls, func(w Wall) bool {
			return w.Level == from.ID && slices.ContainsFunc(runs(geo.Map(m.path(w.Path), swap), w.Short), func(r run) bool {
				a, b := r.a[0], r.on(r.to)[0]
				return math.Abs(r.dir[1]) < 0.01 && math.Abs(r.a[1]-z) < 0.6 && min(a, b) < x0+2 && max(a, b) > x1-2
			})
		}) {
			continue
		}
		a, k := x1, -1.0
		if east {
			a, k = x0, 1
		}
		put(m.house, "rails", []any{from.floor, swap(Point{round(a + k*0.4), z}), swap(Point{round(a + k*(x1-x0)*0.62), z}), round(from.Floor + 0.9), round(from.Floor + 3.6), round(climb * 0.6), 0.08})
	}
}

// edgesOf are the sides of a shape.
func edgesOf(all ...[]Point) (out []line) {
	for _, q := range all {
		for i, p := range q {
			out = append(out, line{p, q[(i+1)%len(q)]})
		}
	}
	return out
}
func (b *Building) linesOn(level string) (out []line) {
	path := func(l string, p []string) {
		if l != level {
			return
		}
		for i := 1; i < len(p); i++ {
			out = append(out, line{b.Corners[p[i-1]], b.Corners[p[i]]})
		}
	}
	for _, w := range b.Walls {
		path(w.Level, w.Path)
	}
	for _, w := range b.Lines {
		path(w.Level, w.Path)
	}
	return out
}

// region is a part of a level with nothing over it. leans: which of its edges are against something higher.
type region struct {
	outline []Point
	leans   []bool
}

func (b *Building) uncovered(level int, above bool) ([]region, bool) {
	l := &b.Levels[level]
	_, own := cells(b.linesOn(l.ID))
	var taken [][]Point
	if above && level+1 < len(b.Levels) {
		_, taken = cells(b.linesOn(b.Levels[level+1].ID))
	}
	for i := range b.Roofs {
		if r := &b.Roofs[i]; r.Level == l.ID && r.Kind != "faces" && r.Corners != nil {
			taken = append(taken, b.quadOf(r))
		}
	}
	in := func(all [][]Point, p Point) bool {
		return slices.ContainsFunc(all, func(q []Point) bool { return within(q, p) })
	}
	rings := own
	if len(taken) > 0 {
		all, _ := cells(slices.Concat(edgesOf(own...), edgesOf(taken...)))
		var lines []line
		want, got := 0.0, 0.0
		for _, c := range all {
			if p := spotIn(c); !in(own, p) || in(taken, p) {
				continue
			}
			lines = append(lines, edgesOf(append([][]Point{c.outline}, c.holes...)...)...)
			want += math.Abs(areaOf(c.outline))
			for _, h := range c.holes {
				want -= math.Abs(areaOf(h))
			}
		}
		_, rings = cells(lines)
		for _, q := range rings {
			got += math.Abs(areaOf(q))
		}
		if got > want+0.5 {
			return nil, false
		}
	}
	var out []region
	for _, q := range rings {
		q = slices.Clone(q)
		slices.Reverse(q)
		round := 0.0
		for _, e := range edgesOf(q) {
			round += far(e[0], e[1])
		}
		if areaOf(q) <= 0.4*round {
			continue
		}
		r := region{outline: q}
		for _, e := range edgesOf(q) {
			mid := Point{(e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2}
			r.leans = append(r.leans, slices.ContainsFunc(taken, func(t []Point) bool { return offEdge(t, mid) < 0.05 }))
		}
		out = append(out, r)
	}
	return out, true
}
func (b *Building) quadOf(r *Roof) []Point {
	q := make([]Point, len(r.Corners))
	var mid Point
	for i, c := range r.Corners {
		q[i] = b.Corners[c]
		mid = Point{mid[0] + q[i][0], mid[1] + q[i][1]}
	}
	n := float64(len(q))
	at := func(p Point) float64 { return math.Atan2(p[1]-mid[1]/n, p[0]-mid[0]/n) }
	slices.SortStableFunc(q, func(p, o Point) int { return cmp.Compare(at(p), at(o)) })
	return q
}
func each(n int, v float64) []float64 { return slices.Repeat([]float64{v}, n) }

// roofing is what a roof is made of that has corners of its own and isn't laid together with the others. roofs.go has those.
func (b *Building) roofing(r *Roof) *cover {
	at := slices.IndexFunc(b.Levels, func(l Level) bool { return l.ID == r.Level })
	level := b.Levels[at]
	e := r.eaves()
	base, eave := level.Floor+level.Height+or(r.Up, 0.05), max(e[0], e[1], e[2], e[3])
	over := func(o box) *cover {
		c := &cover{}
		faces, gables := r.over(o, base, e)
		c.faces = faces
		for _, g := range gables {
			c.ends = append(c.ends, g.line)
		}
		return c
	}
	level_ := func(q []Point, out []float64) *cover {
		return &cover{faces: []face{{grown(q, out), [3]float64{round(base), 0, 0}}}}
	}
	if o, ok := b.boxOf(r); ok {
		return over(o)
	}
	q := b.quadOf(r)
	switch out := each(len(q), eave); {
	case areaOf(q) < 4:
		return nil
	case r.Kind == "flat":
		return level_(q, out)
	default:
		return slopes(q, base, r.Pitch, out, make([]bool, len(q)), false)
	}
}

// cover puts the roofs on a building.
func (m *maker) cover(b *Building) {
	k := b.placing()
	laid := b.roofed()
	for i := range b.Roofs {
		r := &b.Roofs[i]
		name := cmp.Or(r.Name, "house")
		if r.Color != "" || r.Made != "" {
			m.own++
			name = fmt.Sprintf("%s %d", name, m.own)
			like := object{}
			if r.Color != "" {
				like["color"] = r.Color
			}
			if r.Made != "" {
				like["made"] = r.Made
			}
			if m.house["covers"] == nil {
				m.house["covers"] = object{}
			}
			m.house["covers"].(object)[name] = like
		}
		add := func(faces []face) {
			if _, ok := m.roofs[name]; !ok {
				m.roofs[name] = []any{}
			}
			for _, f := range faces {
				put(m.roofs, name, []any{geo.Map(f.outline, k.put), k.tip(f.plane)})
			}
		}
		if r.Kind == "faces" {
			add(r.Faces)
			continue
		}
		made := laid[r]
		if made.failed {
			if r.Last == nil {
				m.wrong(r.ID, "No roof can be worked out over these walls yet")
			} else {
				m.wrong(r.ID, "The roof can’t follow these walls yet, and stays as it was")
			}
			add(r.Last)
			continue
		}
		m.problems = append(m.problems, made.wrong...)
		for _, q := range made.panes {
			put(m.house, "panes", mapped(q, func(c [3]float64) [3]float64 { at := k.put(Point{c[0], c[1]}); return [3]float64{at[0], at[1], c[2]} }))
		}
		if r.Gutters {
			if all := b.gutters(laid, r, k); all != nil {
				put(m.house, "gutters", all...)
			}
		}
		o, square := box{}, false
		if r.Corners != nil && !b.together(r.Level) {
			o, square = b.boxOf(r)
		}
		// the eaves of one would hang in the rooms under the next
		var rooms []box
		for j := range b.Roofs {
			if n := &b.Roofs[j]; square && j != i && n.Level == r.Level && n.Kind != "faces" {
				if q, ok := b.boxOf(n); ok {
					rooms = append(rooms, craft.Without([]box{q}, []box{o})...)
				}
			}
		}
		var faces []face
		for _, f := range made.faces {
			left := [][]Point{f.outline}
			for _, q := range rooms {
				var next [][]Point
				for _, s := range left {
					next = append(next, craft.Outside(s, q)...)
				}
				left = next
			}
			for _, q := range left {
				faces = append(faces, face{geo.Map(q, func(p Point) Point { return Point{round(p[0]), round(p[1])} }), f.plane})
			}
		}
		add(faces)
		for _, g := range made.ends {
			line := make([][4]float64, len(g))
			for i, p := range g {
				at := k.put(Point{p[0], p[1]})
				line[i] = [4]float64{at[0], at[1], p[2], p[3]}
			}
			put(m.house, "gables", []any{line, []bool{false, false}})
		}
	}
}

// done puts what is around the house to it.
func (m *maker) done(f *Form, outline []Point) (jsontext.Value, []Problem, error) {
	s := &f.Site
	plants := map[string][]any{}
	for _, p := range s.Plants {
		plants[p.Kind] = append(plants[p.Kind], []float64{p.At[0], p.At[1], p.Radius})
	}
	kind := func(k string) []any { return append([]any{}, plants[k]...) }
	walls := s.House
	if walls == nil {
		walls = outline
	}
	if walls == nil {
		walls = cornersOf(box{-12, -12, 12, 12})
	}
	gates, swing, solids := []any{}, []string{}, []any{}
	for _, g := range s.Gates {
		gates = append(gates, []Point{g.From, g.To})
		if g.Swing != "" {
			swing = append(swing, g.Swing)
		}
	}
	for _, o := range s.Solids {
		solids = append(solids, []any{o.Kind, o.Outline, o.Low, o.High})
	}
	site := object{
		"house": walls, "shed": points(s.Shed), "planned": points(s.Planned), "fences": s.Fences, "gates": gates, "swing": swing, "solids": solids,
		"trees": kind("tree"), "street": kind("street"), "shrubs": kind("shrub"), "spruces": kind("spruce"), "junipers": kind("juniper"),
	}
	if s.Ground != nil {
		all := []any{}
		for _, g := range *s.Ground {
			all = append(all, []any{g.Kind, g.Outline})
		}
		site["grounds"] = all
	}
	for k, v := range map[string]any{"shed_door": s.ShedDoor, "lot": s.Lot, "sidewalk": s.Sidewalk, "apron": s.Apron, "mailbox": s.Mailbox} {
		if v != nil {
			site[k] = v
		}
	}
	if s.Walks != nil {
		site["walks"] = *s.Walks
	}
	if s.Fencing != nil {
		site["fencing"] = s.Fencing
	}
	if m.more != nil {
		site["more"] = m.more
	}
	window := f.Page
	if window == nil {
		b := boxAround(walls)
		window = []float64{round(b[0] - 20), round(b[1] - 20), round(max(b[2]-b[0], b[3]-b[1]) + 40)}
	}
	plan, err := json.Marshal(object{"format": "house-blueprint", "version": 1, "id": "home", "name": f.Name, "window": window, "site": site, "house": m.house, "floors": m.floors})
	return plan, m.problems, err
}
