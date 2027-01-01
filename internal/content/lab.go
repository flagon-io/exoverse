package content

import (
	"cmp"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"math"
	"sync"

	"github.com/flagon-io/exoverse/internal/geo"
)

// Lab is what stands in everybody's lab to begin with, and what has to be so in it: see web/play/src/rules/lab/labwork.ts and labplan.ts, which
// this goes along with. In feet, around the middle of the hall. An angle counts from the gate, to the right.
type Lab struct {
	Items []LabItem `json:"items"`
	Keep  []struct {
		Key   string    `json:"key"`
		Why   string    `json:"why"`
		Reach geo.Point `json:"reach"` // where one stands to use it, on its own plan
	} `json:"keep"`
	Gate string  `json:"gate"`
	Hang float64 `json:"hang"` // how high up a thing can be
	Hall struct {
		R float64 `json:"r"`
	} `json:"hall"`
	Stage struct {
		X     float64 `json:"x"`
		Z     float64 `json:"z"`
		R     float64 `json:"r"`
		Y     float64 `json:"y"`
		Steps float64 `json:"steps"`
		Tread float64 `json:"tread"`
	} `json:"stage"`
	Gallery struct {
		Y    float64 `json:"y"`
		R    float64 `json:"r"`
		From float64 `json:"from"`
		To   float64 `json:"to"`
	} `json:"gallery"`
	Stair struct {
		From  float64 `json:"from"`
		Solid float64 `json:"solid"`
	} `json:"stair"`
	Niche struct {
		Half float64 `json:"half"`
		To   float64 `json:"to"`
	} `json:"niche"`
	Door struct {
		Half float64 `json:"half"`
		From float64 `json:"from"`
	} `json:"door"`
	Rooms []struct {
		At   float64 `json:"at"`
		Half float64 `json:"half"`
		Long float64 `json:"long"`
	} `json:"rooms"`
	Fixed [][]geo.Point `json:"fixed"` // what is built in, or has to stay clear
}

// LabItem is something that stands in it.
type LabItem struct {
	Key   string  `json:"key"`
	Kind  string  `json:"kind"`
	Layer string  `json:"layer"`
	X     float64 `json:"x"`
	Y     float64 `json:"y"`
	Z     float64 `json:"z"`
	Turn  float64 `json:"turn"`
	W     float64 `json:"w"`
	D     float64 `json:"d"`
	H     float64 `json:"h"`
}

// Wrong is something that can't be where it is, or gone, and why not.
type Wrong struct {
	Key string `json:"key"`
	Why string `json:"why"`
}

const (
	labEdge  = 0.6
	labFlat  = 0.15 // what is lower lies on the floor, and is in nobody's way
	labSlack = 0.12
	labCell  = 0.5
	labSpan  = 320
	labMid   = labSpan / 2
)

func rad(d float64) float64                   { return d * math.Pi / 180 }
func polar(deg, r float64) (float64, float64) { return math.Sin(rad(deg)) * r, math.Cos(rad(deg)) * r }

// round is how a browser rounds.
func round(v float64) int             { return int(math.Floor(v + 0.5)) }
func between(v, a, b float64) float64 { return math.Max(a, math.Min(b, v)) }

func (l *Lab) floorAt(x, z float64) float64 {
	d := math.Hypot(x-l.Stage.X, z-l.Stage.Z) - l.Stage.R
	if d <= 0 {
		return l.Stage.Y
	}
	return math.Max(0, l.Stage.Y-l.Stage.Y/l.Stage.Steps*math.Ceil(d/l.Stage.Tread))
}
func aside(x, z float64) float64 { return math.Abs(math.Atan2(x, z) * 180 / math.Pi) }

// free says whether somebody can stand on the floor there, a foot off every wall: whether kept() in labplan.ts leaves them where they are.
func (l *Lab) free(x, z float64) bool {
	const wide = 1
	y, r, a := l.floorAt(x, z), math.Hypot(x, z), aside(x, z)
	stair, up := false, 99.0
	if r >= l.Gallery.R && r <= l.Hall.R && a >= l.Stair.From && a <= l.Gallery.To {
		stair, up = true, l.Gallery.Y
		if a < l.Gallery.From {
			up = l.Stage.Y + (l.Gallery.Y-l.Stage.Y)*(a-l.Stair.From)/(l.Gallery.From-l.Stair.From)
		}
	}
	if stair && a > l.Stair.From+3 && y > up-1.6 {
		return r > l.Gallery.R+labEdge+wide*0.6-0.007 && r < l.Hall.R-labEdge-wide+0.007 && a <= l.Gallery.To
	}
	most := l.Hall.R - labEdge - wide
	if z > 0 && a > l.Stair.From+1 && a < l.Stair.Solid && y < up-1.6 {
		most = l.Gallery.R - wide
	}
	if r <= most {
		return true
	}
	still := func(x2, z2 float64) bool { return math.Abs(x2-x)+math.Abs(z2-z) < 0.01 }
	if still(x/r*most, z/r*most) || still(between(x, -l.Niche.Half+wide, l.Niche.Half-wide), between(z, l.Niche.To+wide, -30)) {
		return true
	}
	for _, o := range l.Rooms {
		px, pz := polar(o.At, l.Hall.R)
		q := geo.Turned(0, 0, o.At-180, geo.Point{x - px, z - pz})
		u, v := q[0], -q[1]
		in := func(half, from, to float64) bool {
			return math.Hypot(between(u, -half, half)-u, between(v, from, to)-v) < 0.007
		}
		if in(l.Door.Half-wide, l.Door.From-l.Hall.R-1, 1.2+wide+0.5) || in(o.Half-wide, 1.2+wide, o.Long-wide) {
			return true
		}
	}
	return false
}

// ground is where somebody can stand with nothing in the way, by steps of half a foot.
var ground = sync.OnceValue(func() []bool {
	all, l := make([]bool, labSpan*labSpan), Earth().Lab
	for i := range labSpan {
		for j := range labSpan {
			all[i*labSpan+j] = l.free(float64(i-labMid)*labCell, float64(j-labMid)*labCell)
		}
	}
	return all
})

func (i LabItem) outline(less float64) []geo.Point {
	u, v := i.W/2-less, i.D/2-less
	out := make([]geo.Point, 4)
	for n, q := range []geo.Point{{-u, -v}, {u, -v}, {u, v}, {-u, v}} {
		out[n] = geo.Turned(i.X, i.Z, i.Turn, q)
	}
	return out
}

// share says whether two convex outlines have any ground in common.
func share(a, b []geo.Point) bool {
	for _, o := range [][]geo.Point{a, b} {
		for i, p := range o {
			q := o[(i+1)%len(o)]
			reach := func(all []geo.Point) (low, high float64) {
				low, high = math.Inf(1), math.Inf(-1)
				for _, c := range all {
					d := c[0]*(q[1]-p[1]) - c[1]*(q[0]-p[0])
					low, high = math.Min(low, d), math.Max(high, d)
				}
				return
			}
			la, ha := reach(a)
			lb, hb := reach(b)
			if ha <= lb || hb <= la {
				return false
			}
		}
	}
	return true
}

func (l *Lab) indoors(o []geo.Point) bool {
	every := func(is func(p geo.Point) bool) bool {
		for _, p := range o {
			if !is(p) {
				return false
			}
		}
		return true
	}
	r := l.Hall.R - labEdge
	if every(func(p geo.Point) bool {
		return p[0]*p[0]+p[1]*p[1] < r*r || (math.Abs(p[0]) < l.Niche.Half && p[1] < -30 && p[1] > l.Niche.To)
	}) {
		return true
	}
	for _, room := range l.Rooms {
		x, z := polar(room.At, l.Hall.R)
		if every(func(p geo.Point) bool {
			q := geo.Turned(0, 0, room.At-180, geo.Point{p[0] - x, p[1] - z})
			return math.Abs(q[0]) < room.Half && -q[1] > 1.2 && -q[1] < room.Long
		}) {
			return true
		}
	}
	return false
}

// walked is what can be reached from the gate with these things in the way.
func (l *Lab) walked(items []LabItem) func(p geo.Point) bool {
	const open, been = 1, 2
	seen := make([]byte, labSpan*labSpan)
	for i, free := range ground() {
		if free {
			seen[i] = open
		}
	}
	at := func(v float64) int { return max(0, min(labSpan-1, round(v/labCell)+labMid)) }
	for _, o := range items {
		if o.H <= labFlat || o.Key == l.Gate {
			continue
		}
		reach := math.Hypot(o.W, o.D)/2 + 2
		for i := at(o.X - reach); i <= at(o.X+reach); i++ {
			for j := at(o.Z - reach); j <= at(o.Z+reach); j++ {
				q := geo.Turned(0, 0, -o.Turn, geo.Point{float64(i-labMid)*labCell - o.X, float64(j-labMid)*labCell - o.Z})
				if math.Abs(q[0]) < o.W/2+1 && math.Abs(q[1]) < o.D/2+1 {
					seen[i*labSpan+j] = 0
				}
			}
		}
	}
	// off the plan is nowhere
	cell := func(p geo.Point) int {
		i, j := round(p[0]/labCell)+labMid, round(p[1]/labCell)+labMid
		if i < 3 || j < 3 || i > labSpan-4 || j > labSpan-4 {
			return -1
		}
		return i*labSpan + j
	}
	gate := l.Items[0]
	for _, o := range items {
		if o.Key == l.Gate {
			gate = o
		}
	}
	for _, k := range l.Keep {
		if k.Key == l.Gate {
			if c := cell(geo.Turned(gate.X, gate.Z, gate.Turn, k.Reach)); c >= 0 && seen[c] == open {
				seen[c] = been
				for todo := []int{c}; len(todo) > 0; {
					q := todo[len(todo)-1]
					todo = todo[:len(todo)-1]
					for _, n := range []int{q - labSpan, q + labSpan, q - 1, q + 1} {
						if n >= 0 && n < len(seen) && seen[n] == open {
							seen[n] = been
							todo = append(todo, n)
						}
					}
				}
			}
		}
	}
	return func(p geo.Point) bool {
		c := cell(p)
		if c < 0 {
			return false
		}
		for i := -2; i <= 2; i++ {
			for j := -2; j <= 2; j++ {
				if seen[c+i*labSpan+j] == been {
					return true
				}
			}
		}
		return false
	}
}

// LabWrongs is everything that is in the way of furnishing the lab like that.
func LabWrongs(layout jsontext.Value) ([]Wrong, error) {
	var to struct {
		Moved   map[string]LabItem `json:"moved"`
		Removed []string           `json:"removed"`
		Added   []LabItem          `json:"added"`
	}
	if err := json.Unmarshal(layout, &to); err != nil {
		return nil, err
	}
	l := &Earth().Lab
	out, gone := []Wrong{}, map[string]bool{}
	for _, key := range to.Removed {
		gone[key] = true
		for _, k := range l.Keep {
			if k.Key == key {
				out = append(out, Wrong{key, k.Why})
			}
		}
	}
	var items []LabItem
	for _, i := range l.Items {
		if gone[i.Key] {
			continue
		}
		i.Layer = "main"
		if m, ok := to.Moved[i.Key]; ok {
			i.Layer, i.X, i.Y, i.Z, i.Turn = m.Layer, m.X, m.Y, m.Z, m.Turn
			i.W, i.D, i.H = cmp.Or(m.W, i.W), cmp.Or(m.D, i.D), cmp.Or(m.H, i.H)
		}
		items = append(items, i)
	}
	items = append(items, to.Added...)
	outlines := make([][]geo.Point, len(items))
	for n, i := range items {
		outlines[n] = i.outline(labSlack)
	}
	get := l.walked(items)
	cut := false
	for _, k := range l.Keep {
		for _, i := range items {
			cut = cut || (i.Key == k.Key && !get(geo.Turned(i.X, i.Z, i.Turn, k.Reach)))
		}
	}
	for n, i := range items {
		if why := l.wrong(items, outlines, n, cut); why != "" {
			out = append(out, Wrong{i.Key, why})
		}
	}
	return out, nil
}

func (l *Lab) wrong(items []LabItem, outlines [][]geo.Point, n int, cut bool) string {
	i, mine := items[n], outlines[n]
	if i.Layer != "main" || i.Y < -0.5 || i.Y > l.Hang || !l.indoors(mine) {
		return "Outside the lab"
	}
	if i.H <= labFlat {
		return ""
	}
	if i.Key != l.Gate {
		for _, f := range l.Fixed {
			if share(mine, f) {
				return "Has to stay clear"
			}
		}
	}
	for m, o := range items {
		if o.Key != i.Key && o.H > labFlat && o.Y < i.Y+i.H && o.Y+o.H > i.Y && share(mine, outlines[m]) {
			return "Something stands there"
		}
	}
	if cut {
		return "Nobody gets past it"
	}
	return ""
}
