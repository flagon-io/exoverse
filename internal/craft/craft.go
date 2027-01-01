// Package craft makes a blueprint of what somebody put together in the game: walls, doors, floors and furniture on a grid of feet, with
// the street towards the front. So whatever is built is a house like any other. src/rules/home/craft.ts does the same for whoever is
// building, to show it at once; a test holds the two against each other.
package craft

import (
	"cmp"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"math"
	"slices"
	"strings"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/geo"
)

type Point = geo.Point

type Wall struct {
	Floor string  `json:"floor"`
	Along string  `json:"along"`
	Line  float64 `json:"line"`
	From  float64 `json:"from"`
	To    float64 `json:"to"`
	Thick float64 `json:"thick"`
}
type Door struct {
	Name   string  `json:"name"`
	X      float64 `json:"x"`
	Z      float64 `json:"z"`
	Width  float64 `json:"width"`
	Closed float64 `json:"closed"`
	Open   float64 `json:"open"`
	Y      float64 `json:"y"`
	Shut   bool    `json:"shut"`
	Jammed bool    `json:"jammed,omitzero"`
}
type Opening struct {
	Floor string  `json:"floor"`
	Along string  `json:"along"`
	Line  float64 `json:"line"`
	From  float64 `json:"from"`
	To    float64 `json:"to"`
	Sill  float64 `json:"sill"`
	Head  float64 `json:"head"`
	Door  *Door   `json:"door,omitzero"`
}
type Room struct {
	Floor  string  `json:"floor"`
	X      float64 `json:"x"`
	Z      float64 `json:"z"`
	W      float64 `json:"w"`
	D      float64 `json:"d"`
	Finish string  `json:"finish"`
	Paint  string  `json:"paint,omitzero"`
}
type Placed struct {
	Floor string  `json:"floor"`
	Name  string  `json:"name,omitzero"`
	Kind  string  `json:"kind"`
	X     float64 `json:"x"`
	Z     float64 `json:"z"`
	W     float64 `json:"w"`
	D     float64 `json:"d"`
	H     float64 `json:"h"`
	Turn  float64 `json:"turn"`
	Up    float64 `json:"up"`
	Fixed *bool   `json:"fixed,omitzero"`
}
type Stairs struct {
	X  float64 `json:"x"`
	Z  float64 `json:"z"`
	Up string  `json:"up"`
}
type Plant struct {
	Kind string  `json:"kind"`
	X    float64 `json:"x"`
	Z    float64 `json:"z"`
	R    float64 `json:"r"`
}
type Solid struct {
	Floor   string  `json:"floor"`
	Outline []Point `json:"outline"`
	Low     float64 `json:"low"`
	High    float64 `json:"high"`
	Kind    string  `json:"kind"`
}
type Deck struct {
	X float64 `json:"x"`
	Z float64 `json:"z"`
	W float64 `json:"w"`
	D float64 `json:"d"`
}

// Craft is what somebody put down.
type Craft struct {
	Base     string         `json:"base,omitzero"`
	Name     string         `json:"name"`
	Walls    []Wall         `json:"walls"`
	Openings []Opening      `json:"openings"`
	Rooms    []Room         `json:"rooms"`
	Things   []Placed       `json:"things"`
	Stairs   []Stairs       `json:"stairs"`
	Plants   []Plant        `json:"plants"`
	Solids   []Solid        `json:"solids"`
	Fences   [][2]Point     `json:"fences"`
	Decks    []Deck         `json:"decks"`
	Roof     string         `json:"roof"`
	Colors   jsontext.Value `json:"colors"`
	// old is the plan of the home that it goes on from, with Base.
	old    object
	floors map[string][]zone
}

// On says which home it is an extension of, if it is one.
func (c *Craft) On(home []byte) {
	if c.Base != "" {
		c.old = parsed[object](home)
	}
}

// Read checks what came in, and reads it.
func Read(raw []byte) (*Craft, error) {
	if err := content.Check("craft", raw); err != nil {
		return nil, err
	}
	c := &Craft{}
	if err := json.Unmarshal(raw, c); err != nil {
		return nil, err
	}
	if c.Name = strings.TrimSpace(c.Name); c.Name == "" {
		return nil, fmt.Errorf("name: a house needs one")
	}
	return c, nil
}

const (
	tall      = 9.0 // feet from floor to ceiling
	main_     = 1.0 // how high the floors are
	up_       = 11.0
	stairLong = 12.5
	stairWide = 3.6
	stairs    = 15
	slope     = 0.45
)

var floors = []string{"base", "main", "up"}
var levels = map[string]float64{"base": -8, "main": main_, "up": up_}

func rect(x, z, w, d float64) []Point { return []Point{{x, z}, {x + w, z}, {x + w, z + d}, {x, z + d}} }

func on(f, along string, line float64, g, across string, other float64) bool {
	return f == g && along == across && math.Abs(line-other) < 0.05
}
func slides(o Opening) bool { return o.Head > 6 && o.To-o.From >= 5.5 }

type box [4]float64

func (r Room) box() box { return box{r.X, r.Z, r.X + r.W, r.Z + r.D} }
func (b box) corners() []Point {
	return []Point{{b[0], b[1]}, {b[2], b[1]}, {b[2], b[3]}, {b[0], b[3]}}
}

// minus is what is left of a box without another one.
func minus(a, b box) []box {
	if b[0] >= a[2] || b[2] <= a[0] || b[1] >= a[3] || b[3] <= a[1] {
		return []box{a}
	}
	u, v := max(a[1], b[1]), min(a[3], b[3])
	var out []box
	for _, k := range []box{{a[0], a[1], a[2], b[1]}, {a[0], b[3], a[2], a[3]}, {a[0], u, b[0], v}, {b[2], u, a[2], v}} {
		if k[2]-k[0] > 0.05 && k[3]-k[1] > 0.05 {
			out = append(out, k)
		}
	}
	return out
}
func without(all, gone []box) []box {
	for _, g := range gone {
		var left []box
		for _, b := range all {
			left = append(left, minus(b, g)...)
		}
		all = left
	}
	return all
}

// wings are the fewest large boxes over the same ground, for the roofs.
func wings(all []box) []box {
	marks := func(k int) []float64 {
		var m []float64
		for _, b := range all {
			m = append(m, b[k], b[k+2])
		}
		slices.Sort(m)
		return slices.Compact(m)
	}
	xs, zs := marks(0), marks(1)
	if len(xs) < 2 || len(zs) < 2 {
		return nil
	}
	full, open := make([][]bool, len(xs)-1), make([][]bool, len(xs)-1)
	for i := range full {
		full[i] = make([]bool, len(zs)-1)
		for j := range full[i] {
			full[i][j] = slices.ContainsFunc(all, func(b box) bool {
				return b[0] <= xs[i]+0.01 && b[2] >= xs[i+1]-0.01 && b[1] <= zs[j]+0.01 && b[3] >= zs[j+1]-0.01
			})
		}
		open[i] = slices.Clone(full[i])
	}
	var out []box
	for len(out) < 40 && slices.ContainsFunc(open, func(r []bool) bool { return slices.Contains(r, true) }) {
		var score float64
		var bi, bj, bk, bl int
		for i := range full {
			for j := range full[i] {
				for k, deep := i, len(zs)-1; k < len(full) && full[k][j]; k++ {
					l := j
					for l < deep && full[k][l] {
						l++
					}
					deep = l
					fresh := 0.0
					for a := i; a <= k; a++ {
						for b := j; b < l; b++ {
							if open[a][b] {
								fresh += (xs[a+1] - xs[a]) * (zs[b+1] - zs[b])
							}
						}
					}
					if fresh == 0 {
						continue
					}
					if s := fresh*2 + (xs[k+1]-xs[i])*(zs[l]-zs[j]); s > score {
						score, bi, bj, bk, bl = s, i, j, k+1, l
					}
				}
			}
		}
		if score == 0 {
			break
		}
		for a := bi; a < bk; a++ {
			for b := bj; b < bl; b++ {
				open[a][b] = false
			}
		}
		out = append(out, box{xs[bi], zs[bj], xs[bk], zs[bl]})
	}
	return out
}

// wide says whether a shape is more than a sliver.
func wide(q []Point) bool {
	s := 0.0
	for i, p := range q {
		n := q[(i+1)%len(q)]
		s += p[0]*n[1] - n[0]*p[1]
	}
	return len(q) > 2 && math.Abs(s) > 0.02
}

// outside is what is left of a convex shape without a box, in convex pieces.
func outside(shape []Point, b box) [][]Point {
	var out [][]Point
	rest := shape
	for _, far := range []func(Point) float64{
		func(p Point) float64 { return b[0] - p[0] }, func(p Point) float64 { return p[0] - b[2] },
		func(p Point) float64 { return b[1] - p[1] }, func(p Point) float64 { return p[1] - b[3] },
	} {
		var keep, inner []Point
		for i, p := range rest {
			q := rest[(i+1)%len(rest)]
			a, c := far(p), far(q)
			if a >= 0 {
				keep = append(keep, p)
			}
			if a <= 0 {
				inner = append(inner, p)
			}
			if a*c < 0 {
				m := Point{p[0] + (q[0]-p[0])*a/(a-c), p[1] + (q[1]-p[1])*a/(a-c)}
				keep, inner = append(keep, m), append(inner, m)
			}
		}
		if wide(keep) {
			out = append(out, keep)
		}
		if !wide(inner) {
			if len(out) > 0 {
				return out
			}
			return [][]Point{shape}
		}
		rest = inner
	}
	return out
}

type face struct {
	shape []Point
	plane [3]float64
}

func (f face) MarshalJSON() ([]byte, error) { return json.Marshal([]any{f.shape, f.plane}) }

func thousandths(v float64) float64 { return geo.Round(v*1000)/1000 + 0 }

func roofOver(w box, eave float64, kind string, taken []box) (faces []face, gables []any) {
	x0, z0, x1, z1 := w[0], w[1], w[2], w[3]
	// no eaves where the wall of a higher storey is
	over := func(x, z float64) float64 {
		if slices.ContainsFunc(taken, func(b box) bool { return x > b[0] && x < b[2] && z > b[1] && z < b[3] }) {
			return 0
		}
		return 1.3
	}
	mx, mz := (x0+x1)/2, (z0+z1)/2
	X0, X1, Z0, Z1 := x0-over(x0-0.5, mz), x1+over(x1+0.5, mz), z0-over(mx, z0-0.5), z1+over(mx, z1+0.5)
	if kind == "flat" {
		return []face{{[]Point{{X0, Z0}, {X1, Z0}, {X1, Z1}, {X0, Z1}}, [3]float64{eave + 0.3, 0, 0}}}, nil
	}
	along := x1-x0 >= z1-z0
	// worked out along x, and turned over for the other way
	flip := func(p Point) Point {
		if !along {
			p[0], p[1] = p[1], p[0]
		}
		return Point{thousandths(p[0]), thousandths(p[1])}
	}
	plane := func(a, u, v float64) [3]float64 {
		if !along {
			u, v = v, u
		}
		return [3]float64{thousandths(a), u, v}
	}
	put := func(p [3]float64, q ...Point) { faces = append(faces, face{geo.Map(q, flip), p}) }
	u0, u1, v0, v1, U0, U1, V0, V1 := x0, x1, z0, z1, X0, X1, Z0, Z1
	if !along {
		u0, u1, v0, v1, U0, U1, V0, V1 = z0, z1, x0, x1, Z0, Z1, X0, X1
	}
	m := (v0 + v1) / 2
	h0, h1 := U0, U1
	if kind == "hip" && m != v0 {
		h0, h1 = u0+m-v0, u1-(m-v0)
	}
	put(plane(eave-slope*v0, 0, slope), Point{U0, V0}, Point{U1, V0}, Point{h1, m}, Point{h0, m})
	put(plane(eave+slope*v1, 0, -slope), Point{h0, m}, Point{h1, m}, Point{U1, V1}, Point{U0, V1})
	if kind == "hip" && m != v0 {
		put(plane(eave-slope*u0, slope, 0), Point{U0, V0}, Point{h0, m}, Point{U0, V1})
		put(plane(eave+slope*u1, -slope, 0), Point{U1, V0}, Point{U1, V1}, Point{h1, m})
		return faces, nil
	}
	for _, u := range []float64{u0, u1} {
		var q [][4]float64
		for i, v := range []float64{v0, m, v1} {
			p, top := flip(Point{u, v}), eave
			if i == 1 {
				top = eave + slope*(m-v0)
			}
			q = append(q, [4]float64{p[0], p[1], thousandths(eave), thousandths(top)})
		}
		gables = append(gables, []any{q, [2]bool{}})
	}
	return faces, gables
}

// ---------- the first house ----------

type object map[string]jsontext.Value
type rows []jsontext.Value

func (o object) sub(key string) object { return parsed[object](o[key]) }
func (o object) list(key string) rows  { return parsed[rows](o[key]) }
func parsed[T any](raw jsontext.Value) (out T) {
	if len(raw) > 0 {
		if err := json.Unmarshal(raw, &out); err != nil {
			panic(fmt.Sprintf("craft: the plan of the first house: %v", err)) // it is built in
		}
	}
	return out
}

type zone struct {
	outline []Point
	low     float64
}

// zoned are the floors that the home has already.
func (c *Craft) zoned() map[string][]zone {
	if c.floors != nil {
		return c.floors
	}
	all := map[string][]zone{}
	zones := c.old.sub("house").sub("zones")
	for _, f := range floors {
		for _, z := range zones.list(f) {
			r := parsed[rows](z)
			all[f] = append(all[f], zone{parsed[[]Point](r[0]), parsed[float64](r[1])})
		}
	}
	c.floors = all
	return all
}

func (c *Craft) indoors(floor string, p Point) bool {
	return slices.ContainsFunc(c.Rooms, func(r Room) bool {
		return r.Floor == floor && p[0] > r.X && p[0] < r.X+r.W && p[1] > r.Z && p[1] < r.Z+r.D
	}) || c.Base != "" && slices.ContainsFunc(c.zoned()[floor], func(z zone) bool { return geo.Inside(z.outline, p) })
}

// add puts more things behind the ones a list has.
func add[T any](to rows, more ...T) []any {
	out := make([]any, 0, len(to)+len(more))
	for _, r := range to {
		out = append(out, r)
	}
	for _, m := range more {
		out = append(out, m)
	}
	return out
}

// spread is a copy of an object to put more into.
func spread(o object) map[string]any {
	out := map[string]any{}
	for k, v := range o {
		out[k] = v
	}
	return out
}

type laid struct {
	box           box
	finish, paint string
}

// Compile makes the blueprint.
func (c *Craft) Compile() ([]byte, error) {
	old := c.old
	house, site, storeys := old.sub("house"), old.sub("site"), old.sub("floors")
	var hole *box
	var stair Stairs
	if len(c.Stairs) > 0 {
		stair = c.Stairs[0]
		hole = &box{stair.X, stair.Z, stair.X + stairLong, stair.Z + stairWide}
	}
	// rooms put down later lie over earlier ones
	flat := map[string][]laid{}
	for _, r := range slices.Backward(c.Rooms) {
		for _, b := range without([]box{r.box()}, boxes(flat[r.Floor])) {
			flat[r.Floor] = append(flat[r.Floor], laid{b, r.Finish, r.Paint})
		}
	}
	doorHead := 6.8
	if old != nil {
		doorHead = parsed[float64](house["door"])
	}
	zones, plans := map[string]any{}, map[string]any{}
	oldZones := house.sub("zones")
	for _, f := range floors {
		was := storeys.sub(f)
		var shown []laid
		if f != "base" {
			for _, r := range flat[f] {
				if f != "up" || hole == nil {
					shown = append(shown, r)
					continue
				}
				for _, b := range without([]box{r.box}, []box{*hole}) {
					shown = append(shown, laid{b, r.finish, ""})
				}
			}
		}
		var fresh []any
		y := levels[f]
		for _, r := range shown {
			if f != "main" || hole == nil {
				fresh = append(fresh, []any{r.box.corners(), y, y + tall})
				continue
			}
			for _, b := range without([]box{r.box}, []box{*hole}) {
				fresh = append(fresh, []any{b.corners(), y, y + tall})
			}
			over := box{max(r.box[0], hole[0]), max(r.box[1], hole[1]), min(r.box[2], hole[2]), min(r.box[3], hole[3])}
			if over[2]-over[0] > 0.05 && over[3]-over[1] > 0.05 {
				fresh = append(fresh, []any{over.corners(), y, y + tall, []any{}})
			}
		}
		zones[f] = add(oldZones.list(f), fresh...)
		finishes := []any{}
		for _, r := range shown {
			finishes = append(finishes, []any{r.finish, r.box.corners()})
		}
		walls, doors, things, solids := []any{}, []any{}, []any{}, []any{}
		for _, w := range c.Walls {
			if w.Floor != f {
				continue
			}
			var here []Opening
			for _, o := range c.Openings {
				if on(o.Floor, o.Along, o.Line, w.Floor, w.Along, w.Line) && w.From <= o.From+0.02 && w.To >= o.To-0.02 {
					here = append(here, o)
				}
			}
			slices.SortStableFunc(here, func(a, b Opening) int { return cmp.Compare(a.From, b.From) })
			gaps, windows := []any{}, []any{}
			for _, o := range here {
				switch {
				case o.Sill != 0 || (o.Door == nil && slides(o)):
					windows = append(windows, []float64{o.From, o.To, o.Sill, o.Head})
				case o.Head == doorHead:
					gaps = append(gaps, []float64{o.From, o.To})
				default:
					gaps = append(gaps, []float64{o.From, o.To, o.Head})
				}
			}
			line := [4]float64{w.From, w.Line, w.To, w.Line}
			if w.Along != "x" {
				line = [4]float64{w.Line, w.From, w.Line, w.To}
			}
			walls = append(walls, []any{line[0], line[1], line[2], line[3], gaps, windows, w.Thick})
		}
		for _, o := range c.Openings {
			if d := o.Door; d != nil && o.Floor == f {
				door := []any{d.Name, d.X, d.Z, d.Width, d.Closed, d.Open, d.Y, d.Shut}
				if d.Jammed {
					door = append(door, true)
				}
				doors = append(doors, door)
			}
		}
		for _, t := range c.Things {
			if t.Floor == f {
				part := "today"
				if t.Fixed != nil && *t.Fixed {
					part = "fixture"
				}
				things = append(things, []any{t.Kind, t.X, t.Z, t.W, t.D, t.Turn, t.Up, t.H, part})
			}
		}
		for _, s := range c.Solids {
			if s.Floor == f {
				solids = append(solids, []any{s.Outline, s.Low, s.High, s.Kind})
			}
		}
		plans[f] = map[string]any{"walls": walls, "diag": add[any](was.list("diag")), "stairs": add[any](was.list("stairs")), "solids": solids, "things": things, "doors": doors, "devices": add[any](was.list("devices")), "finishes": add(was.list("finishes"), finishes...)}
	}

	low, high := boxes(flat["main"]), boxes(flat["up"])
	var roofs []face
	var gables []any
	if c.Roof != "none" {
		put := func(all []box, eave float64, taken []box) {
			all = wings(all)
			for i, w := range all {
				faces, ends := roofOver(w, eave, c.Roof, taken)
				// the eaves of one wing would hang in the rooms of the next
				var rooms []box
				for j, o := range all {
					if j != i {
						rooms = append(rooms, minus(o, w)...)
					}
				}
				for _, f := range faces {
					left := [][]Point{f.shape}
					for _, r := range rooms {
						var next [][]Point
						for _, q := range left {
							next = append(next, outside(q, r)...)
						}
						left = next
					}
					for _, q := range left {
						roofs = append(roofs, face{q, f.plane})
					}
				}
				gables = append(gables, ends...)
			}
		}
		put(without(low, high), main_+tall+0.05, high)
		put(high, up_+tall+0.05, nil)
	}
	bounds := box{-12, -12, 12, 12}
	for i, b := range append(slices.Clone(low), high...) {
		if i == 0 {
			bounds = b
		}
		bounds = box{min(bounds[0], b[0]), min(bounds[1], b[1]), max(bounds[2], b[2]), max(bounds[3], b[3])}
	}
	level := []any{}
	if old == nil { // a stoop in front of every door that leads out
		for _, o := range c.Openings {
			if o.Floor != "main" || o.Sill != 0 {
				continue
			}
			mid, half := (o.From+o.To)/2, (o.To-o.From)/2+1
			for _, side := range []float64{-1, 1} {
				at := func(off float64) Point {
					if o.Along == "x" {
						return Point{mid, o.Line + off}
					}
					return Point{o.Line + off, mid}
				}
				if c.indoors("main", at(side)) || !c.indoors("main", at(-side)) {
					continue
				}
				from := o.Line
				if side < 0 {
					from -= 4
				}
				q := rect(from, mid-half, 4, half*2)
				if o.Along == "x" {
					q = rect(mid-half, from, half*2, 4)
				}
				level = append(level, []any{q, 0.55})
			}
		}
	}
	for _, d := range c.Decks {
		level = append(level, []any{rect(d.X, d.Z, d.W, d.D), 0.95})
	}
	rails, flights := []any{}, []any{}
	if h := hole; h != nil {
		east := stair.Up == "E"
		if slices.ContainsFunc(high, func(b box) bool { return b[0] < h[2] && b[2] > h[0] && b[1] < h[3] && b[3] > h[1] }) {
			foot := h[2]
			if east {
				foot = h[0]
			}
			for _, l := range [][2]Point{{{h[0], h[1]}, {h[2], h[1]}}, {{h[0], h[3]}, {h[2], h[3]}}, {{foot, h[1]}, {foot, h[3]}}} {
				rails = append(rails, []any{"up", l[0], l[1], up_, up_ + 3, 0, 0.1})
			}
		}
		// and a rail up the open side of the stairs, for as far as there is room over it
		for _, z := range []float64{h[1], h[3]} {
			if slices.ContainsFunc(c.Walls, func(w Wall) bool {
				return w.Floor == "main" && w.Along == "x" && math.Abs(w.Line-z) < 0.6 && w.From < h[0]+2 && w.To > h[2]-2
			}) {
				continue
			}
			a, k := h[2], -1.0
			if east {
				a, k = h[0], 1
			}
			rails = append(rails, []any{"main", Point{a + k*0.4, z}, Point{a + k*stairLong*0.62, z}, main_ + 0.9, main_ + 3.6, (up_ - main_) * 0.6, 0.08})
		}
		from, to := stair.X+stairLong, stair.X
		if east {
			from, to = to, from
		}
		flights = append(flights, []any{"main", rect(stair.X, stair.Z, stairLong, stairWide), from, "craft main", to, "craft up", stairs})
	}

	frame := map[string]any{"levels": nil, "basement": []any{}, "lowered": []any{}, "infill": []any{}, "wells": []any{}, "shaped": []any{}, "yard": []any{}, "posts": []any{}, "cables": []any{}, "steps": []any{}, "sill": 2.8, "head": 6.8, "door": 6.8, "start": []float64{0, bounds[3] + 14, 0}}
	roofed := map[string]any{}
	var oldGables rows
	if old != nil {
		frame = spread(house)
		if c.Roof != "none" {
			roofed, oldGables = spread(house.sub("roofs")), house.list("gables")
		}
		var shaped []any
		for _, s := range house.list("shaped") {
			r := parsed[rows](s)
			layer, line := parsed[string](r[0]), parsed[float64](r[1])
			from := parsed[[]Point](r[3])[0][0]
			if layer == "roofs" || (layer == "main" && line == 29) || slices.ContainsFunc(c.Openings, func(q Opening) bool {
				return q.Floor == layer && math.Abs(q.Line-line) < 0.05 && math.Abs(q.From-from) < 0.05
			}) {
				shaped = append(shaped, s)
			}
		}
		frame["shaped"] = add(nil, shaped...)
	}
	if len(roofs) > 0 {
		roofed["house"] = roofs
	}
	steps := map[string]any{"basement": 0, "garage": 0}
	for k, v := range house.sub("levels") {
		steps[k] = v
	}
	steps["craft main"], steps["craft up"] = main_, up_
	frame["levels"], frame["zones"], frame["roofs"], frame["gables"] = steps, zones, roofed, add(oldGables, gables...)
	frame["flights"] = add(house.list("flights"), flights...)
	frame["outside"] = add(house.list("outside"), level...)
	frame["rails"] = add(house.list("rails"), rails...)
	frame["colors"] = c.Colors
	if slices.ContainsFunc(c.Rooms, func(r Room) bool { return r.Paint != "" }) {
		var colors struct {
			Trim string `json:"trim"`
		}
		_ = json.Unmarshal(c.Colors, &colors)
		var paint []any
		for _, f := range floors {
			for _, r := range flat[f] {
				if r.paint != "" {
					paint = append(paint, []any{f, r.box.corners(), r.paint, colors.Trim})
				}
			}
		}
		frame["paint"] = add(house.list("paint"), paint...)
	}

	ground := map[string]any{"shed": []any{}, "planned": []any{}, "swing": []any{}, "gates": []any{}, "solids": []any{}, "street": []any{}, "junipers": []any{}, "house": bounds.corners()}
	var window any = []float64{bounds[0] - 20, bounds[1] - 20, max(bounds[2]-bounds[0], bounds[3]-bounds[1]) + 40}
	if old != nil {
		ground, window = spread(site), old["window"]
		ground["street"] = []any{}
	}
	for key, kind := range map[string]string{"trees": "tree", "spruces": "spruce", "shrubs": "bush"} {
		all := []any{}
		for _, p := range c.Plants {
			if p.Kind == kind {
				all = append(all, [3]float64{p.X, p.Z, p.R})
			}
		}
		ground[key] = all
	}
	ground["fences"] = add(site.list("fences"), c.Fences...)
	return json.Marshal(map[string]any{"format": "house-blueprint", "version": 1, "id": "craft", "name": c.Name, "window": window, "site": ground, "house": frame, "floors": plans, "craft": c})
}
func boxes(all []laid) []box {
	out := make([]box, len(all))
	for i, l := range all {
		out[i] = l.box
	}
	return out
}

// Box is what a room or a roof covers. Without and Outside are what is left of some, and of any convex shape: internal/form needs them too.
type Box = box

func Without(all, gone []Box) []Box          { return without(all, gone) }
func Outside(shape []Point, b Box) [][]Point { return outside(shape, b) }
