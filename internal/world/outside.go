package world

import (
	"cmp"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

// Everybody sees a home from the street, and only whoever may go in is sent what is inside. outside makes one out of the other: a plan
// that looks the same from out there and says nothing else. What isn't known here to be seen from outside is left out.

type (
	lists   = [][]jsontext.Value
	section = map[string]jsontext.Value
)

// as reads one part of a line of a plan. The plan was checked as it came in.
func as[T any](v jsontext.Value) (out T) { _ = json.Unmarshal(v, &out); return out }
func to(v any) jsontext.Value {
	raw, err := json.Marshal(v)
	if err != nil {
		panic(err) // these are numbers and words
	}
	return raw
}

// kept is a list without what isn't seen.
func kept(raw jsontext.Value, seen func(q []jsontext.Value) bool) jsontext.Value {
	all := as[lists](raw)
	return to(append(lists{}, slices.DeleteFunc(all, func(q []jsontext.Value) bool { return !seen(q) })...))
}
func only(from section, names ...string) section {
	out := section{}
	for _, n := range names {
		if v, ok := from[n]; ok {
			out[n] = v
		}
	}
	return out
}

// line is a wall: its ends and half of how thick it is.
type line struct {
	a, b Point
	half float64
}

func (l line) long() float64 { return geo.Dist(l.a, l.b) }

// at is a spot so far along it, and so far off to the side.
func (l line) at(k, off float64) Point {
	n := cmp.Or(l.long(), 1)
	u, v := (l.b[0]-l.a[0])/n, (l.b[1]-l.a[1])/n
	return Point{l.a[0] + u*k - v*off, l.a[1] + v*k + u*off}
}

// storey is one floor on squared paper: where the house is, and what of its walls is seen.
type storey struct {
	x, z       float64 // the corner of the paper
	size       float64
	wide, deep int
	out        []bool // the open air
	zone       []int  // which room is there, counting from 1; 0: none
	walls      []line // those with the open air on one side
}

func (s *storey) cell(p Point) (int, bool) {
	i, j := int(math.Floor((p[0]-s.x)/s.size)), int(math.Floor((p[1]-s.z)/s.size))
	return j*s.wide + i, i >= 0 && j >= 0 && i < s.wide && j < s.deep
}
func (s *storey) open(p Point) bool {
	i, on := s.cell(p)
	return !on || s.out[i]
}
func (s *storey) anyOpen(q []Point) bool { return slices.ContainsFunc(q, s.open) }

// within calls for every square whose middle is in an outline.
func (s *storey) within(q []Point, do func(i int)) {
	x0, x1, z0, z1 := math.Inf(1), math.Inf(-1), math.Inf(1), math.Inf(-1)
	for _, p := range q {
		x0, x1, z0, z1 = min(x0, p[0]), max(x1, p[0]), min(z0, p[1]), max(z1, p[1])
	}
	for j := max(0, int((z0-s.z)/s.size)-1); j < s.deep && s.z+float64(j)*s.size < z1; j++ {
		for i := max(0, int((x0-s.x)/s.size)-1); i < s.wide && s.x+float64(i)*s.size < x1; i++ {
			if geo.Inside(q, Point{s.x + (float64(i)+0.5)*s.size, s.z + (float64(j)+0.5)*s.size}) {
				do(j*s.wide + i)
			}
		}
	}
}

// next calls for the squares beside one.
func (s *storey) next(i int, do func(j int)) {
	if i%s.wide > 0 {
		do(i - 1)
	}
	if i%s.wide < s.wide-1 {
		do(i + 1)
	}
	if i >= s.wide {
		do(i - s.wide)
	}
	if i < len(s.out)-s.wide {
		do(i + s.wide)
	}
}

// band is the ground a wall stands on, with so much on either side.
func (l line) band(more float64) []Point {
	h, n := l.half+more, l.long()
	return []Point{l.at(-h, h), l.at(n+h, h), l.at(n+h, -h), l.at(-h, -h)}
}

// seen says whether a wall has the open air beside it, for more than the corner it ends in.
func (s *storey) seen(l line) bool {
	const step = 0.5
	n := 0
	for k := step / 2; k < l.long(); k += step {
		if s.open(l.at(k, l.half+0.4)) || s.open(l.at(k, -l.half-0.4)) {
			n++
		}
	}
	return n >= 2 || n == 1 && l.long() < 2*step
}

func survey(rooms, stairs [][]Point, walls []line) *storey {
	x0, x1, z0, z1 := math.Inf(1), math.Inf(-1), math.Inf(1), math.Inf(-1)
	for _, q := range append(slices.Concat(rooms, stairs), bands(walls)...) {
		for _, p := range q {
			x0, x1, z0, z1 = min(x0, p[0]), max(x1, p[0]), min(z0, p[1]), max(z1, p[1])
		}
	}
	if x0 > x1 {
		return &storey{size: 1}
	}
	s := &storey{size: 0.25}
	for (x1-x0)*(z1-z0)/s.size/s.size > 2e6 {
		s.size *= 2
	}
	s.x, s.z = x0-2*s.size, z0-2*s.size
	s.wide, s.deep = int((x1-x0)/s.size)+5, int((z1-z0)/s.size)+5
	s.out, s.zone = make([]bool, s.wide*s.deep), make([]int, s.wide*s.deep)
	solid := make([]bool, len(s.out))
	for i, q := range rooms {
		s.within(q, func(c int) {
			solid[c] = true
			if s.zone[c] == 0 {
				s.zone[c] = i + 1
			}
		})
	}
	for _, q := range stairs {
		s.within(q, func(c int) { solid[c] = true })
	}
	for _, l := range walls {
		// never so thin that the air comes in between two squares
		s.within(line{l.a, l.b, max(l.half, 0.8*s.size)}.band(0), func(c int) { solid[c] = true })
	}
	// the air comes in from the edge of the paper
	todo := []int{0}
	s.out[0] = true
	for len(todo) > 0 {
		c := todo[len(todo)-1]
		todo = todo[:len(todo)-1]
		s.next(c, func(j int) {
			if !s.out[j] && !solid[j] {
				s.out[j] = true
				todo = append(todo, j)
			}
		})
	}
	for _, l := range walls {
		if s.seen(l) {
			s.walls = append(s.walls, l)
		}
	}
	return s
}
func outlines(rooms []room) [][]Point {
	out := make([][]Point, len(rooms))
	for i, r := range rooms {
		out[i] = r.outline
	}
	return out
}
func bands(walls []line) [][]Point {
	out := make([][]Point, len(walls))
	for i, l := range walls {
		out[i] = l.band(0)
	}
	return out
}

// height is all that a room tells about itself on the outside of a house: its floor, its ceiling, and whether it has one.
type height struct {
	floor, ceiling float64
	bare           bool
}

// bodies are rooms that are none: as high as the real ones wherever that shows on a wall outside, and parted anywhere.
func (s *storey) bodies(rooms []room, walls []line) lists {
	out := lists{}
	if len(s.out) == 0 || len(rooms) == 0 {
		return out
	}
	heights := []height{}
	is := make([]int, len(s.out)) // 0: nothing yet, or else one more than the place in heights
	todo := []int{}
	from := func(c int) {
		if s.zone[c] == 0 || is[c] > 0 {
			return
		}
		r := rooms[s.zone[c]-1]
		h := height{r.floor, r.ceiling, r.under != nil && !geo.Inside(r.under, s.middle(c))}
		k := slices.Index(heights, h)
		if k < 0 {
			k, heights = len(heights), append(heights, h)
		}
		is[c] = k + 1
		todo = append(todo, c)
	}
	for _, l := range walls {
		s.within(l.band(1.5), from)
	}
	taken := make([]bool, len(s.out)) // by a wall that is seen
	for _, l := range s.walls {
		s.within(l.band(0), func(c int) { taken[c] = s.zone[c] == 0 })
	}
	for i := 0; i < len(todo); i++ {
		s.next(todo[i], func(j int) {
			if is[j] == 0 && !s.out[j] && !taken[j] {
				is[j] = is[todo[i]]
				todo = append(todo, j)
			}
		})
	}
	type body struct {
		outline []Point
		height
		area float64
	}
	all := []body{}
	done := make([]bool, len(s.out))
	for _, c := range todo {
		if done[c] {
			continue
		}
		piece := []int{c}
		done[c] = true
		for i := 0; i < len(piece); i++ {
			s.next(piece[i], func(j int) {
				if !done[j] && is[j] == is[c] {
					done[j] = true
					piece = append(piece, j)
				}
			})
		}
		if q := s.outline(piece); math.Abs(geo.Area(q)) > 0.5 {
			all = append(all, body{q, heights[is[c]-1], math.Abs(geo.Area(q))})
		}
	}
	// whoever looks for the room at a spot takes the first, so one within another comes before it
	slices.SortStableFunc(all, func(a, b body) int { return cmp.Compare(a.area, b.area) })
	for _, b := range all {
		q := []jsontext.Value{to(b.outline), to(b.floor), to(b.ceiling)}
		if b.bare {
			q = append(q, to([]Point{}))
		}
		out = append(out, q)
	}
	return out
}
func (s *storey) middle(c int) Point {
	return Point{s.x + (float64(c%s.wide)+0.5)*s.size, s.z + (float64(c/s.wide)+0.5)*s.size}
}

// outline goes around squares that touch.
func (s *storey) outline(piece []int) []Point {
	has := make(map[int]bool, len(piece))
	for _, c := range piece {
		has[c] = true
	}
	type corner [2]int
	ways := map[corner][]corner{} // from each corner along the edge, with the squares at the right
	edge := func(a, b corner) { ways[a] = append(ways[a], b) }
	for _, c := range piece {
		i, j := c%s.wide, c/s.wide
		if !has[c-s.wide] {
			edge(corner{i, j}, corner{i + 1, j})
		}
		if !has[c+1] {
			edge(corner{i + 1, j}, corner{i + 1, j + 1})
		}
		if !has[c+s.wide] {
			edge(corner{i + 1, j + 1}, corner{i, j + 1})
		}
		if !has[c-1] {
			edge(corner{i, j + 1}, corner{i, j})
		}
	}
	// the topmost square of all is on the outer edge
	first := slices.Min(piece)
	start := corner{first % s.wide, first / s.wide}
	at, ring := start, []Point{}
	way := corner{1, 0}
	for {
		ring = append(ring, Point{s.x + float64(at[0])*s.size, s.z + float64(at[1])*s.size})
		ends := ways[at]
		pick := 0
		for i, n := range ends { // where two corners touch it stays with its own square: to the right
			if d := (corner{n[0] - at[0], n[1] - at[1]}); d == (corner{-way[1], way[0]}) {
				pick = i
			}
		}
		next := ends[pick]
		ways[at] = slices.Delete(ends, pick, pick+1)
		way = corner{next[0] - at[0], next[1] - at[1]}
		if at = next; at == start {
			break
		}
	}
	return s.snapped(straight(ring, 1.5*s.size))
}

// snapped draws the corners of an outline to the walls around it, and best to where one of those ends. Otherwise the last inches of a wall
// had no room beside them, and began at another height.
func (s *storey) snapped(q []Point) []Point {
	const reach = 0.65
	out := []Point{}
	for _, p := range q {
		best, far, end := p, reach, false
		for _, l := range s.walls {
			for _, e := range []Point{l.a, l.b} {
				if d := geo.Dist(e, p); d < reach && (!end || d < far) {
					best, far, end = e, d, true
				}
			}
			if on, _ := geo.OnLine(l.a, l.b, p); !end && geo.Dist(on, p) < far {
				best, far = on, geo.Dist(on, p)
			}
		}
		if len(out) == 0 || geo.Dist(out[len(out)-1], best) > 0.01 && geo.Dist(out[0], best) > 0.01 {
			out = append(out, best)
		}
	}
	return out
}

// straight leaves out the corners of a ring that hardly are any, so that the edge of a slanted wall is a line again.
func straight(ring []Point, most float64) []Point {
	far := 0
	for i, p := range ring {
		if geo.Dist(p, ring[0]) > geo.Dist(ring[far], ring[0]) {
			far = i
		}
	}
	var cut func(q []Point) []Point
	cut = func(q []Point) []Point {
		k, worst := 0, most
		for i := 1; i < len(q)-1; i++ {
			on, _ := geo.OnLine(q[0], q[len(q)-1], q[i])
			if d := geo.Dist(on, q[i]); d > worst {
				k, worst = i, d
			}
		}
		if k == 0 {
			return q[:1]
		}
		return append(slices.Clone(cut(q[:k+1])), cut(q[k:])...)
	}
	return append(slices.Clone(cut(ring[:far+1])), cut(append(slices.Clone(ring[far:]), ring[0]))...)
}

type room struct {
	outline        []Point
	floor, ceiling float64
	under          []Point // where its ceiling is, if that isn't everywhere
}

var floorNames = []string{"base", "main", "up"}

// facadeLights are the lamps that hang on a house outside. Whatever else somebody has there, a camera or a lock, is nobody's business.
var facadeLights = []string{"light", "sconce"}

func outside(raw jsontext.Value) (jsontext.Value, error) {
	var plan struct {
		Format  jsontext.Value     `json:"format"`
		Version jsontext.Value     `json:"version"`
		Window  jsontext.Value     `json:"window"`
		Site    jsontext.Value     `json:"site"`
		House   jsontext.Value     `json:"house"`
		Floors  map[string]section `json:"floors"`
	}
	if err := json.Unmarshal(raw, &plan); err != nil {
		return nil, fmt.Errorf("the outside of a home: %w", err)
	}
	site, house := as[section](plan.Site), as[section](plan.House)
	zones := as[map[string]lists](house["zones"])
	flights := map[string][][]Point{}
	for _, f := range as[lists](house["flights"]) {
		name := as[string](f[0])
		flights[name] = append(flights[name], as[[]Point](f[1]))
	}

	rooms, on := map[string][]room{}, map[string]*storey{}
	var facade []line
	for _, name := range floorNames {
		f := plan.Floors[name]
		for _, z := range zones[name] {
			r := room{outline: as[[]Point](z[0]), floor: as[float64](z[1]), ceiling: as[float64](z[2])}
			if len(z) > 3 {
				r.under = append([]Point{}, as[[]Point](z[3])...)
			}
			rooms[name] = append(rooms[name], r)
		}
		var walls []line
		for _, w := range slices.Concat(as[lists](f["walls"]), as[lists](f["free"]), as[lists](f["diag"])) {
			walls = append(walls, wallOf(w))
		}
		on[name] = survey(outlines(rooms[name]), flights[name], walls)
		facade = append(facade, on[name].walls...)
	}
	// where a layer is a yard or a roof, everything is out in the open
	open := func(layer string, q ...Point) bool { s := on[layer]; return s == nil || s.anyOpen(q) }
	layered := func(k int) func(q []jsontext.Value) bool { // its layer comes first, and its outline or a spot of it next
		return func(q []jsontext.Value) bool {
			if q[k].Kind() == '[' && as[[]jsontext.Value](q[k])[0].Kind() == '[' {
				return open(as[string](q[0]), as[[]Point](q[k])...)
			}
			return open(as[string](q[0]), as[Point](q[k]))
		}
	}
	beside := func(q []jsontext.Value) bool { // a line on a layer, with the open air on either side
		l := line{as[Point](q[1]), as[Point](q[2]), 0.25}
		return open(as[string](q[0]), l.at(l.long()/2, 0.7), l.at(l.long()/2, -0.7))
	}

	floors := map[string]section{}
	for _, name := range floorNames {
		f, s := plan.Floors[name], on[name]
		seen := func(q []jsontext.Value) bool { return slices.Contains(s.walls, wallOf(q)) }
		o := section{"walls": kept(f["walls"], seen), "diag": kept(f["diag"], seen), "stairs": to(lists{}), "things": to(lists{})}
		if v, ok := f["free"]; ok {
			o["free"] = kept(v, seen)
		}
		o["solids"] = kept(f["solids"], func(q []jsontext.Value) bool { return s.anyOpen(as[[]Point](q[0])) })
		o["finishes"] = kept(f["finishes"], func(q []jsontext.Value) bool { return s.open(geo.Middle(as[[]Point](q[1]))) })
		doors := lists{}
		for _, d := range as[lists](f["doors"]) {
			at, wide, turn := Point{as[float64](d[1]), as[float64](d[2])}, as[float64](d[3]), as[float64](d[4])*math.Pi/180
			mid := Point{at[0] + math.Cos(turn)*wide/2, at[1] + math.Sin(turn)*wide/2}
			if slices.ContainsFunc(s.walls, func(l line) bool { on, _ := geo.OnLine(l.a, l.b, mid); return geo.Dist(on, mid) < l.half+0.4 }) {
				d[0], d[7] = to(fmt.Sprintf("Door %d", len(doors)+1)), to(true)
				doors = append(doors, d)
			}
		}
		o["doors"] = to(doors)
		devices := []section{}
		for _, d := range as[[]section](f["devices"]) {
			kind := as[string](d["kind"])
			_, wide := d["span"]
			if !wide && !(slices.Contains(facadeLights, kind) && s.open(as[Point](d["at"]))) {
				continue
			}
			d = only(d, "kind", "at", "y", "turn", "size", "span")
			d["id"], d["name"], d["room"] = to(fmt.Sprintf("%s %d", name, len(devices)+1)), to("Outside"), to("")
			devices = append(devices, d)
		}
		o["devices"] = to(devices)
		floors[name] = o
	}

	h := only(house, "levels", "basement", "bay_window", "slider", "start", "infill", "steps", "sill", "head", "door", "roofs", "covers", "panes",
		"gables", "shaped", "trims", "gutters", "pipes", "facings", "framed", "clipped")
	for _, name := range []string{"lowered", "flights", "wells"} {
		h[name] = to(lists{})
	}
	bodies := map[string]lists{}
	for _, name := range floorNames {
		bodies[name] = on[name].bodies(rooms[name], facade)
	}
	h["zones"] = to(bodies)
	h["outside"] = kept(house["outside"], func(q []jsontext.Value) bool { return open("main", as[[]Point](q[0])...) })
	h["posts"] = kept(house["posts"], func(q []jsontext.Value) bool { return open("main", as[Point](q[0])) })
	h["yard"] = kept(house["yard"], func(q []jsontext.Value) bool { return open(as[string](q[3]), as[[]Point](q[0])...) })
	h["rails"] = kept(house["rails"], beside)
	cables := []lists{}
	for _, c := range as[[]lists](house["cables"]) {
		if slices.ContainsFunc(c, func(q []jsontext.Value) bool {
			return open(as[string](q[0]), Point{as[float64](q[1]), as[float64](q[2])})
		}) {
			cables = append(cables, c)
		}
	}
	h["cables"] = to(cables)
	for name, seen := range map[string]func([]jsontext.Value) bool{
		"newels": layered(1), "sides": layered(1),
		// what one side of a wall looks like, for the side at its left
		"skins": func(q []jsontext.Value) bool {
			l := line{as[Point](q[1]), as[Point](q[2]), 0}
			for k := 0.25; k < l.long(); k += 0.5 {
				if open(as[string](q[0]), l.at(k, -0.9)) {
					return true
				}
			}
			return false
		},
	} {
		if v, ok := house[name]; ok {
			h[name] = kept(v, seen)
		}
	}
	if v, ok := house["colors"]; ok {
		h["colors"] = to(only(as[section](v), "wall", "roof", "trim", "door"))
	}

	land := only(site, "house", "shed", "shed_door", "fences", "gates", "swing", "trees", "street", "shrubs", "spruces", "junipers", "lot", "sidewalk",
		"more", "apron", "grounds", "mailbox", "walks", "fencing")
	land["planned"] = to([]Point{})
	shed := as[[]Point](site["shed"])
	land["solids"] = kept(site["solids"], func(q []jsontext.Value) bool {
		return slices.Contains([]string{"siding", "batten", "slab", "glass", "wall", "post"}, as[string](q[0])) || len(shed) == 0 || !geo.Inside(shed, geo.Middle(as[[]Point](q[1])))
	})
	return to(section{
		"format": plan.Format, "version": plan.Version, "id": to("outside"), "name": to("A home"), "window": plan.Window,
		"site": to(land), "house": to(h), "floors": to(floors),
	}), nil
}

// wallOf is a wall of a plan as a line. Those that run askew and have a doorway at most say no thickness.
func wallOf(q []jsontext.Value) line {
	n := func(i int) float64 { return as[float64](q[i]) }
	l := line{Point{n(0), n(1)}, Point{n(2), n(3)}, 0.15}
	if len(q) > 6 {
		l.half = n(6) / 34
	}
	return l
}
