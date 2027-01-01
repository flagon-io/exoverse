package form

import (
	"cmp"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"math"
	"slices"
	"strings"
)

// What a home looks like from outside and floor by floor, as plain faces, for whoever has no browser to look at it with: the AI that somebody
// has build their house (internal/sketch). It is good enough to hold against a photo, and no more than that: the game draws it properly.

// Spot3 is x to the right, y up and z to the front, in feet on the lot.
type Spot3 = [3]float64

// Seen is one flat piece of it. Level is the storey it belongs to, and Top is for a roof.
type Seen struct {
	Around []Spot3
	Color  string
	Level  string
	Kind   string // wall, glass, door, roof, floor, ground, thing, plant, fence, and board for what is only on the outside of a wall
}

const (
	glassy = "#8fc4dc"
	grassy = "#a9cf8a"
	paved  = "#cfc9bd"
	woody  = "#b98a58"
	leafy  = "#6fae5e"
	thingy = "#d9b98c"
	bricky = "#9c6b52"
	stony  = "#b9b2a6"
)

func (f *Form) color(name, other string) string {
	if c, ok := f.Colors[name].(string); ok {
		return c
	}
	return other
}
func upright(a, b Point, low, high [2]float64) []Spot3 {
	return []Spot3{{a[0], low[0], a[1]}, {b[0], low[1], b[1]}, {b[0], high[1], b[1]}, {a[0], high[0], a[1]}}
}

// skin is how far the outside of a wall may be from the line that its facing or its frames are drawn along.
const skin = 0.35

// shifted is a line moved to its left: where the outside of the wall is that it runs along.
func shifted(a, b Point, by float64) (Point, Point) {
	long := max(1e-6, math.Hypot(b[0]-a[0], b[1]-a[1]))
	u, v := (b[1]-a[1])/long*by, -(b[0]-a[0])/long*by
	return Point{a[0] + u, a[1] + v}, Point{b[0] + u, b[1] + v}
}
func lying(q []Point, y float64) []Spot3 {
	out := make([]Spot3, len(q))
	for i, p := range q {
		out[i] = Spot3{p[0], y, p[1]}
	}
	return out
}

// Seen is all of it. plan is what Compile made of it, which knows where the roofs ended up.
func (f *Form) Seen(plan jsontext.Value) ([]Seen, error) {
	var made struct {
		House struct {
			Roofs   map[string][]face  `json:"roofs"`
			Infill  []jsontext.Value   `json:"infill"`
			Gables  [][]jsontext.Value `json:"gables"`
			Outside [][]jsontext.Value `json:"outside"`
			Posts   [][]jsontext.Value `json:"posts"`
			Steps   [][]jsontext.Value `json:"steps"`
			Trims   [][]jsontext.Value `json:"trims"`
			Facings [][]jsontext.Value `json:"facings"`
			Framed  [][]jsontext.Value `json:"framed"`
		} `json:"house"`
	}
	if err := json.Unmarshal(plan, &made); err != nil {
		return nil, err
	}
	wall, roof, trim, door := f.color("wall", "#f0e6d2"), f.color("roof", "#7d6455"), f.color("trim", "#fffaf0"), f.color("door", "#2f8f8c")
	var out []Seen
	put := func(kind, level, color string, q []Spot3) {
		out = append(out, Seen{Around: q, Color: color, Level: level, Kind: kind})
	}
	box := func(kind, level, color string, q []Point, low, high float64) {
		for i, p := range q {
			put(kind, level, color, upright(p, q[(i+1)%len(q)], [2]float64{low, low}, [2]float64{high, high}))
		}
		put(kind, level, color, lying(q, high))
	}
	low, floors, named := math.Inf(1), map[string]float64{}, map[string]string{} // named is what the plan calls a level
	for i := range f.Buildings {
		b := f.Buildings[i].placed()
		for _, l := range b.Levels {
			floors[l.ID], named[l.ID] = l.Floor, b.floorOf(l.ID)
			if !l.Basement {
				low = min(low, l.Floor)
			}
		}
		for _, w := range b.Walls {
			at := slices.IndexFunc(b.Levels, func(l Level) bool { return l.ID == w.Level })
			if at < 0 {
				continue
			}
			l := b.Levels[at]
			foot, top := l.Floor, l.Floor+cmp.Or(w.High, l.Height)
			if !l.Basement && l.Floor == low {
				foot = 0 // down to the ground
			}
			if w.High == 0 && at+1 < len(b.Levels) && !l.Basement {
				top = max(top, b.Levels[at+1].Floor)
			}
			color := wall
			for _, s := range []*Skin{w.Left, w.Right} {
				if s != nil && s.Color != "" {
					color = s.Color
				}
			}
			done := 0.0
			for k := 1; k < len(w.Path); k++ {
				p, q := b.Corners[w.Path[k-1]], b.Corners[w.Path[k]]
				long := math.Hypot(q[0]-p[0], q[1]-p[1])
				if long < 1e-6 {
					continue
				}
				on := func(t float64) Point { return Point{p[0] + (q[0]-p[0])*t/long, p[1] + (q[1]-p[1])*t/long} }
				piece := func(from, to, y0, y1 float64, kind, color string) {
					if to-from > 0.01 && y1-y0 > 0.01 {
						put(kind, w.Level, color, upright(on(from), on(to), [2]float64{y0, y0}, [2]float64{y1, y1}))
					}
				}
				holes := slices.DeleteFunc(slices.Clone(b.Openings), func(o Opening) bool { return o.Wall != w.ID || o.At < done || o.At > done+long })
				slices.SortFunc(holes, func(a, b Opening) int { return cmp.Compare(a.At, b.At) })
				from := 0.0
				for _, o := range holes {
					a, z := max(from, o.At-done-o.Width/2), min(long, o.At-done+o.Width/2)
					if z <= a {
						continue
					}
					piece(from, a, foot, top, "wall", color)
					sill, head := 0.0, or(o.Head, b.Usual.Door)
					kind, tone := "door", door
					switch o.Kind {
					case "window":
						sill, head, kind, tone = or(o.Sill, b.Usual.Sill), or(o.Head, b.Usual.Head), "glass", glassy
					case "slider":
						kind, tone = "glass", glassy
					case "garage":
						tone = trim
					case "arch":
						kind = ""
					}
					piece(a, z, foot, l.Floor+sill, "wall", color)
					piece(a, z, l.Floor+head, top, "wall", color)
					if kind != "" {
						piece(a, z, l.Floor+sill, l.Floor+head, kind, tone)
					}
					from = z
				}
				piece(from, long, foot, top, "wall", color)
				done += long
			}
		}
	}
	for _, all := range made.House.Roofs {
		for _, r := range all {
			q := make([]Spot3, len(r.outline))
			for i, p := range r.outline {
				q[i] = Spot3{p[0], r.plane[0] + r.plane[1]*p[0] + r.plane[2]*p[1], p[1]}
			}
			put("roof", "", roof, q)
		}
	}
	// what closes the ends under a roof
	for _, raw := range made.House.Infill {
		var layer string
		var a, b Point
		var foot float64
		var tops [2]float64
		if json.Unmarshal(raw, &[]any{&layer, &a, &b, &foot, &tops}) == nil {
			put("roof", "", wall, upright(a, b, [2]float64{foot, foot}, tops))
		}
	}
	// and the wall under each end of a sloping one: x, z, foot and top from corner to corner
	for _, g := range made.House.Gables {
		var line [][4]float64
		if len(g) == 0 || json.Unmarshal(g[0], &line) != nil || len(line) < 2 {
			continue
		}
		q := make([]Spot3, 0, len(line)*2)
		for _, c := range line {
			q = append(q, Spot3{c[0], c[2], c[1]})
		}
		for _, c := range slices.Backward(line) {
			q = append(q, Spot3{c[0], c[3], c[1]})
		}
		put("roof", "", wall, q)
	}
	for _, d := range made.House.Outside {
		var q []Point
		var y float64
		if len(d) > 1 && json.Unmarshal(d[0], &q) == nil && json.Unmarshal(d[1], &y) == nil && len(q) > 2 {
			box("floor", "", woody, q, min(0, y), y)
		}
	}
	for _, p := range made.House.Posts {
		var at Point
		var y0, y1 float64
		if len(p) > 2 && json.Unmarshal(p[0], &at) == nil && json.Unmarshal(p[1], &y0) == nil && json.Unmarshal(p[2], &y1) == nil {
			box("wall", "", trim, []Point{{at[0] - 0.25, at[1] - 0.25}, {at[0] + 0.25, at[1] - 0.25}, {at[0] + 0.25, at[1] + 0.25}, {at[0] - 0.25, at[1] + 0.25}}, y0, y1)
		}
	}
	for _, s := range made.House.Steps {
		var q []Point
		var y0, y1 float64
		if len(s) > 4 && json.Unmarshal(s[0], &q) == nil && json.Unmarshal(s[3], &y0) == nil && json.Unmarshal(s[4], &y1) == nil && len(q) > 2 {
			box("floor", "", paved, q, y0, (y0+y1)/2)
		}
	}
	// stone or brick along the foot of a wall, over its footing
	for _, s := range made.House.Facings {
		var a, b Point
		var high, foot float64
		if len(s) < 5 || json.Unmarshal(s[1], &a) != nil || json.Unmarshal(s[2], &b) != nil || json.Unmarshal(s[3], &high) != nil || json.Unmarshal(s[4], &foot) != nil || a == b {
			continue
		}
		color := bricky
		if len(s) > 5 {
			_ = json.Unmarshal(s[5], &color)
		}
		var level string
		_ = json.Unmarshal(s[0], &level)
		long := math.Hypot(b[0]-a[0], b[1]-a[1])
		p, q := shifted(a, b, skin+0.15)
		on := func(t float64) Point { return Point{p[0] + (q[0]-p[0])*t/long, p[1] + (q[1]-p[1])*t/long} }
		piece := func(from, to, y0, y1 float64) {
			if from, to = max(0, from), min(long, to); to-from < 0.01 {
				return
			}
			if k := min(y1, foot); k-y0 > 0.01 {
				put("board", "", paved, upright(on(from), on(to), [2]float64{y0, y0}, [2]float64{k, k}))
			}
			if k := max(y0, foot); y1-k > 0.01 {
				put("board", "", color, upright(on(from), on(to), [2]float64{k, k}, [2]float64{y1, y1}))
			}
		}
		from := 0.0
		for _, h := range holes(out, named, a, b, level) { // it leaves doors and windows open
			piece(from, h.from, 0, high)
			piece(h.from, h.to, 0, min(high, h.foot))
			piece(h.from, h.to, h.top, high)
			from = h.to
		}
		piece(from, long, 0, high)
	}
	for _, s := range made.House.Trims {
		var q []Point
		var y0, y1 float64
		var tone string
		if len(s) > 4 && json.Unmarshal(s[1], &q) == nil && json.Unmarshal(s[2], &y0) == nil && json.Unmarshal(s[3], &y1) == nil && json.Unmarshal(s[4], &tone) == nil && len(q) > 2 {
			of, color, _ := strings.Cut(tone, ":")
			box("board", "", cmp.Or(color, map[string]string{"door": door, "wood": woody, "stone": stony, "brick": bricky}[of], trim), q, y0, y1)
		}
	}
	// wide frames: a board behind each window and door on that side of the wall
	for _, s := range made.House.Framed {
		var a, b Point
		if len(s) < 3 || json.Unmarshal(s[1], &a) != nil || json.Unmarshal(s[2], &b) != nil {
			continue
		}
		color := trim
		if len(s) > 3 {
			_ = json.Unmarshal(s[3], &color)
		}
		var level string
		if json.Unmarshal(s[0], &level) == nil && a != b {
			p, q := shifted(a, b, skin+0.05)
			u := Point{(q[0] - p[0]) / math.Hypot(q[0]-p[0], q[1]-p[1]), (q[1] - p[1]) / math.Hypot(q[0]-p[0], q[1]-p[1])}
			board := func(x0, x1, y0, y1 float64) {
				put("board", "", color, upright(Point{p[0] + u[0]*x0, p[1] + u[1]*x0}, Point{p[0] + u[0]*x1, p[1] + u[1]*x1}, [2]float64{y0, y0}, [2]float64{y1, y1}))
			}
			const wide = 0.42
			for _, h := range holes(out, named, a, b, level) {
				board(h.from-wide, h.from, h.foot, h.top)
				board(h.to, h.to+wide, h.foot, h.top)
				board(h.from-wide, h.to+wide, h.top, h.top+wide)
				if h.glass {
					board(h.from-wide, h.to+wide, h.foot-wide, h.foot)
				}
			}
		}
	}
	for _, t := range f.Things {
		s, c := math.Sincos(t.Turn * math.Pi / 180)
		q := make([]Point, 4)
		for i, k := range [4]Point{{-1, -1}, {1, -1}, {1, 1}, {-1, 1}} {
			u, v := k[0]*t.Size[0]/2, k[1]*t.Size[1]/2
			q[i] = Point{t.At[0] + u*c - v*s, t.At[1] + u*s + v*c}
		}
		box("thing", t.Level, thingy, q, floors[t.Level]+t.Up, floors[t.Level]+t.Up+t.Size[2])
	}
	for _, p := range f.Site.Plants {
		if p.Radius <= 0 {
			continue
		}
		q := make([]Point, 10)
		for i := range q {
			s, c := math.Sincos(float64(i) * math.Pi / 5)
			q[i] = Point{p.At[0] + p.Radius*c, p.At[1] + p.Radius*s}
		}
		if p.Kind == "tree" || p.Kind == "street" || p.Kind == "spruce" {
			box("plant", "", leafy, q, p.Radius*0.8, p.Radius*3)
			box("plant", "", woody, []Point{{p.At[0] - 0.4, p.At[1] - 0.4}, {p.At[0] + 0.4, p.At[1] - 0.4}, {p.At[0] + 0.4, p.At[1] + 0.4}, {p.At[0] - 0.4, p.At[1] + 0.4}}, 0, p.Radius*0.8)
		} else {
			box("plant", "", leafy, q, 0, p.Radius*1.4)
		}
	}
	for _, s := range f.Solids {
		if len(s.Outline) > 2 {
			box("wall", s.Level, wall, s.Outline, floors[s.Level]+s.Low, floors[s.Level]+s.High)
		}
	}
	for _, n := range f.Site.Fencing {
		high := cmp.Or(n.High, 4)
		for k := 1; k < len(n.Path); k++ {
			put("fence", "", woody, upright(n.Path[k-1], n.Path[k], [2]float64{}, [2]float64{high, high}))
		}
	}
	if f.Site.Walks != nil {
		for _, w := range *f.Site.Walks {
			for k := 1; k < len(w.Path); k++ {
				a, b := w.Path[k-1], w.Path[k]
				long := math.Hypot(b[0]-a[0], b[1]-a[1])
				if long < 1e-6 {
					continue
				}
				u, v := -(b[1]-a[1])/long*w.Width/2, (b[0]-a[0])/long*w.Width/2
				put("ground", "", paved, lying([]Point{{a[0] + u, a[1] + v}, {b[0] + u, b[1] + v}, {b[0] - u, b[1] - v}, {a[0] - u, a[1] - v}}, 0.12))
			}
		}
	}
	if f.Site.Ground != nil {
		for _, g := range *f.Site.Ground {
			if len(g.Outline) > 2 {
				put("ground", "", cmp.Or(map[string]string{"grass": grassy, "bed": "#8a6a4a", "road": "#8d8a94"}[g.Kind], paved), lying(g.Outline, 0.06))
			}
		}
	}
	return out, nil
}

// hole is a window or a door in a wall: from where to where along a line, and between which heights.
type hole struct {
	from, to, foot, top float64
	glass               bool
}

// holes are those in the wall that a line runs along, from its beginning on. floor is one of the plan, and named says which level is which.
func holes(all []Seen, named map[string]string, a, b Point, floor string) []hole {
	long := math.Hypot(b[0]-a[0], b[1]-a[1])
	if long < 1e-6 {
		return nil
	}
	u := Point{(b[0] - a[0]) / long, (b[1] - a[1]) / long}
	along := func(p Spot3) (at, off float64) {
		x, z := p[0]-a[0], p[2]-a[1]
		return x*u[0] + z*u[1], math.Abs(x*u[1] - z*u[0])
	}
	var out []hole
	for _, s := range all {
		if s.Kind != "glass" && s.Kind != "door" || named[s.Level] != floor || len(s.Around) != 4 {
			continue
		}
		from, off := along(s.Around[0])
		to, far := along(s.Around[1])
		from, to = min(from, to), max(from, to)
		if off < 0.8 && far < 0.8 && from+to > 0 && from+to < 2*long {
			out = append(out, hole{from, to, s.Around[0][1], s.Around[2][1], s.Kind == "glass"})
		}
	}
	slices.SortFunc(out, func(p, q hole) int { return cmp.Compare(p.from, q.from) })
	return out
}

func tenth(v float64) float64 { return math.Round(v*10) / 10 }

// Measured is a room, and how large it is.
type Measured struct {
	Name  string  `json:"name"`
	Level string  `json:"level"`
	At    Point   `json:"at"`
	Wide  float64 `json:"wide"`
	Deep  float64 `json:"deep"`
	Area  float64 `json:"square_feet"`
}

// Measure is how wide and deep each room came out, with what is wrong. The walls around it are its shape, so whoever drew them can see here
// whether that is the room they meant.
func (f *Form) Measure() []Measured {
	var out []Measured
	m := &maker{house: object{}, floors: map[string]object{}}
	for i := range f.Buildings {
		b := f.Buildings[i].placed()
		m.b = b
		for j := range b.Levels {
			l := m.storey(b, &b.Levels[j])
			for _, r := range l.rooms {
				q := r.cell.outline
				if len(q) < 3 {
					continue
				}
				o := boxAround(q)
				out = append(out, Measured{cmp.Or(r.Name, r.ID), r.Level, r.At, tenth(o[2] - o[0]), tenth(o[3] - o[1]), math.Round(math.Abs(areaOf(q)))})
			}
		}
	}
	return out
}
