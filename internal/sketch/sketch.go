// Package sketch draws a home as a picture, for whoever can look at one but has no browser with the game in it: the AI that somebody has
// build their house. It is a plain drawing in flat colors with ink edges, true to scale, so that it can be held against a photo.
package sketch

import (
	"bytes"
	"image"
	"image/color"
	"image/png"
	"math"
	"slices"
	"strconv"

	"github.com/flagon-io/exoverse/internal/form"
	"github.com/flagon-io/exoverse/internal/geo"
)

type (
	vec   = form.Spot3
	Point = geo.Point
)

// Wide and High are how many dots a picture has.
const Wide, High = 1100, 825

// View is from where one looks at it.
type View struct {
	// From is above, front, back, left or right, all without any perspective, or camera.
	From string
	// Level cuts the house open over one storey, seen from above.
	Level string
	// Turn is how the plan is turned, in degrees clockwise: with that of the lot north is up, as on a satellite photo.
	Turn float64
	// A camera stands At a spot on the lot, so many feet Up, and looks Toward another one. Lens is how much it sees from left to right, in degrees.
	At, Toward Point
	Up, Lens   float64
	// Of is what has to be in the picture seen from above or from a side: the lot, or nothing for the house alone.
	Of []Point
}

// Drawn is the picture, and what one has to know to measure in it.
type Drawn struct {
	PNG []byte
	// Scale is how many dots a foot is, and nothing for a camera.
	Scale float64
	// Grid is how many feet lie between two lines on the ground.
	Grid int
}

type eye struct {
	right, up, ahead, at vec
	scale, lens          float64 // lens: 0 without perspective
	mid                  [2]float64
}

func dot(a, b vec) float64 { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2] }
func sub(a, b vec) vec     { return vec{a[0] - b[0], a[1] - b[1], a[2] - b[2]} }
func cross(a, b vec) vec {
	return vec{a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]}
}
func unit(a vec) vec {
	l := math.Max(1e-9, math.Sqrt(dot(a, a)))
	return vec{a[0] / l, a[1] / l, a[2] / l}
}
func (e *eye) seen(p vec) vec {
	q := sub(p, e.at)
	return vec{dot(q, e.right), dot(q, e.up), dot(q, e.ahead)}
}
func (e *eye) onto(q vec) (x, y float64) {
	k := e.scale
	if e.lens > 0 {
		k = e.lens / q[2]
	}
	return Wide/2 + (q[0]-e.mid[0])*k, High/2 - (q[1]-e.mid[1])*k
}

// near is where a camera begins to see.
const near = 0.5

// clipped leaves out what lies behind a camera.
func clipped(q []vec) []vec {
	var out []vec
	for i, a := range q {
		b := q[(i+1)%len(q)]
		if a[2] >= near {
			out = append(out, a)
		}
		if (a[2] >= near) != (b[2] >= near) {
			k := (near - a[2]) / (b[2] - a[2])
			out = append(out, vec{a[0] + (b[0]-a[0])*k, a[1] + (b[1]-a[1])*k, near})
		}
	}
	return out
}

func tone(hex string) color.RGBA {
	n, err := strconv.ParseUint(hex[min(1, len(hex)):], 16, 32)
	if err != nil || len(hex) != 7 {
		return color.RGBA{200, 200, 200, 255}
	}
	return color.RGBA{uint8(n >> 16), uint8(n >> 8), uint8(n), 255}
}
func shaded(c color.RGBA, k float64) color.RGBA {
	return color.RGBA{uint8(float64(c.R) * k), uint8(float64(c.G) * k), uint8(float64(c.B) * k), 255}
}

type paper struct {
	dots  *image.RGBA
	depth []float64 // one over it for a camera, so that it stays straight along a face
	which []int32
}

// fill paints one face where nothing nearer is.
func (p *paper) fill(e *eye, all []vec, c color.RGBA, id int32, ahead float64) {
	if e.lens > 0 {
		all = clipped(all)
	}
	if len(all) < 3 {
		return
	}
	type corner struct{ x, y, z float64 }
	q := make([]corner, len(all))
	low, high := math.Inf(1), math.Inf(-1)
	for i, a := range all {
		x, y := e.onto(a)
		z := -a[2]
		if e.lens > 0 {
			z = 1 / a[2]
		}
		q[i] = corner{x, y, z}
		low, high = min(low, y), max(high, y)
	}
	// the depth over the picture is a plane as well
	var n vec
	for i := range q {
		a, b := q[i], q[(i+1)%len(q)]
		n[0] += (a.y - b.y) * (a.z + b.z)
		n[1] += (a.z - b.z) * (a.x + b.x)
		n[2] += (a.x - b.x) * (a.y + b.y)
	}
	if math.Abs(n[2]) < 1e-7 {
		return // seen from its edge
	}
	var mid corner
	for _, a := range q {
		mid.x, mid.y, mid.z = mid.x+a.x/float64(len(q)), mid.y+a.y/float64(len(q)), mid.z+a.z/float64(len(q))
	}
	var hits []float64
	for y := max(0, int(math.Ceil(low-0.5))); y < min(High, int(math.Ceil(high-0.5))); y++ {
		at := float64(y) + 0.5
		hits = hits[:0]
		for i, a := range q {
			b := q[(i+1)%len(q)]
			if (a.y <= at) != (b.y <= at) {
				hits = append(hits, a.x+(b.x-a.x)*(at-a.y)/(b.y-a.y))
			}
		}
		slices.Sort(hits)
		for i := 0; i+1 < len(hits); i += 2 {
			for x := max(0, int(math.Ceil(hits[i]-0.5))); x < min(Wide, int(math.Ceil(hits[i+1]-0.5))); x++ {
				z := mid.z - (n[0]*(float64(x)+0.5-mid.x)+n[1]*(at-mid.y))/n[2] + ahead
				if k := y*Wide + x; z > p.depth[k] {
					p.depth[k], p.which[k] = z, id
					p.dots.SetRGBA(x, y, c)
				}
			}
		}
	}
}

// ink draws a line wherever one face ends and another begins.
func (p *paper) ink(alike []int32) {
	line := color.RGBA{38, 30, 50, 255}
	of := func(k int) int32 {
		if p.which[k] < 0 {
			return -1
		}
		return alike[p.which[k]]
	}
	for y := range High - 1 {
		for x := range Wide - 1 {
			k := y*Wide + x
			if a := of(k); a != of(k+1) || a != of(k+Wide) {
				p.dots.SetRGBA(x, y, line)
			}
		}
	}
}

func box(all []vec) (low, high vec) {
	low, high = vec{math.Inf(1), math.Inf(1), math.Inf(1)}, vec{math.Inf(-1), math.Inf(-1), math.Inf(-1)}
	for _, p := range all {
		for i := range p {
			low[i], high[i] = min(low[i], p[i]), max(high[i], p[i])
		}
	}
	return
}

// Draw makes the picture. lot is the land under it on the same plan, if anybody knows it. floors are the storeys with the height of each.
func Draw(all []form.Seen, lot []Point, floors map[string]float64, v View) (*Drawn, error) {
	cut, open := floors[v.Level]
	open = open && v.From == "above"
	shown := slices.DeleteFunc(slices.Clone(all), func(s form.Seen) bool {
		if !open {
			return s.Level != "" && floors[s.Level] < 0 || s.Kind == "thing" && s.Level != "" // what is inside can't be seen from outside
		}
		return s.Kind == "board" || s.Kind == "fence" || s.Level != v.Level && s.Kind != "ground" && !(s.Kind == "floor" && cut >= 0)
	})
	if open { // walls end a little over the floor, so that one looks into the rooms
		for i := range shown {
			s := &shown[i]
			s.Around = slices.Clone(s.Around)
			for j := range s.Around {
				if s.Level == v.Level {
					s.Around[j][1] = min(s.Around[j][1], cut+4)
				}
			}
		}
	}
	ground := lot
	var body []vec
	for _, s := range shown {
		if s.Kind != "ground" && s.Kind != "plant" && s.Kind != "fence" { // the house fills the picture, and its yard may be cut off
			body = append(body, s.Around...)
		}
	}
	for _, p := range v.Of {
		body = append(body, vec{p[0], 0, p[1]})
	}
	if len(body) == 0 {
		body = []vec{{-20, 0, -20}, {20, 10, 20}}
	}

	e := eye{scale: 1}
	s, c := math.Sincos(v.Turn * math.Pi / 180)
	switch v.From {
	case "above":
		e.right, e.up, e.ahead = vec{c, 0, -s}, vec{-s, 0, -c}, vec{0, -1, 0}
	case "back":
		e.right, e.up, e.ahead = vec{-1, 0, 0}, vec{0, 1, 0}, vec{0, 0, 1}
	case "left":
		e.right, e.up, e.ahead = vec{0, 0, 1}, vec{0, 1, 0}, vec{1, 0, 0}
	case "right":
		e.right, e.up, e.ahead = vec{0, 0, -1}, vec{0, 1, 0}, vec{-1, 0, 0}
	case "camera":
		e.at = vec{v.At[0], v.Up, v.At[1]}
		low, high := box(body)
		way := vec{v.Toward[0] - v.At[0], max(0, (high[1]-low[1])*0.4) - v.Up, v.Toward[1] - v.At[1]}
		e.ahead = unit(way)
		e.right = unit(cross(e.ahead, vec{0, 1, 0}))
		e.up = cross(e.right, e.ahead)
		e.lens = Wide / 2 / math.Tan(v.Lens*math.Pi/360)
	default:
		e.right, e.up, e.ahead = vec{1, 0, 0}, vec{0, 1, 0}, vec{0, 0, -1}
	}
	if e.lens == 0 {
		turned := make([]vec, len(body))
		for i, p := range body {
			turned[i] = e.seen(p)
		}
		low, high := box(turned)
		e.mid = [2]float64{(low[0] + high[0]) / 2, (low[1] + high[1]) / 2}
		e.scale = min((Wide-70)/max(1, high[0]-low[0]), (High-70)/max(1, high[1]-low[1]))
	}

	p := &paper{dots: image.NewRGBA(image.Rect(0, 0, Wide, High)), depth: make([]float64, Wide*High), which: make([]int32, Wide*High)}
	sky := color.RGBA{214, 232, 242, 255}
	if v.From == "above" {
		sky = color.RGBA{232, 228, 216, 255}
	}
	for i := range p.depth {
		p.depth[i], p.which[i] = math.Inf(-1), -1
	}
	for y := range High {
		for x := range Wide {
			p.dots.SetRGBA(x, y, sky)
		}
	}
	var alike []int32
	put := func(q []vec, c color.RGBA, group int32, ahead float64) {
		at := make([]vec, len(q))
		for i, a := range q {
			at[i] = e.seen(a)
		}
		p.fill(&e, at, c, int32(len(alike)), ahead)
		alike = append(alike, group)
	}
	next := int32(0)
	fresh := func() int32 { next++; return next }
	far := func(k float64) float64 { // so much nearer than what lies in the same place
		if e.lens > 0 {
			return k * 1e-5
		}
		return k * 0.01
	}

	// the ground, and what is known of the lot
	low, high := box(body)
	x0, x1, z0, z1 := low[0]-60, high[0]+60, low[2]-60, high[2]+60
	grid := 10
	if e.lens == 0 && e.scale < 3 {
		grid = 50
	}
	if v.From == "above" || e.lens > 0 {
		put([]vec{{x0, -0.02, z0}, {x1, -0.02, z0}, {x1, -0.02, z1}, {x0, -0.02, z1}}, color.RGBA{206, 214, 188, 255}, fresh(), 0)
		if len(ground) > 2 {
			q := make([]vec, len(ground))
			for i, a := range ground {
				q[i] = vec{a[0], 0, a[1]}
			}
			put(q, color.RGBA{178, 212, 148, 255}, fresh(), 0)
		}
		if v.From == "above" {
			wide := max(0.08, 0.6/e.scale)
			g := fresh()
			for x := math.Ceil(x0/float64(grid)) * float64(grid); x <= x1; x += float64(grid) {
				put([]vec{{x - wide, 0.01, z0}, {x + wide, 0.01, z0}, {x + wide, 0.01, z1}, {x - wide, 0.01, z1}}, color.RGBA{150, 178, 126, 255}, g, 0)
			}
			for z := math.Ceil(z0/float64(grid)) * float64(grid); z <= z1; z += float64(grid) {
				put([]vec{{x0, 0.01, z - wide}, {x1, 0.01, z - wide}, {x1, 0.01, z + wide}, {x0, 0.01, z + wide}}, color.RGBA{150, 178, 126, 255}, g, 0)
			}
		}
	} else {
		put([]vec{{x0, -0.3, z0}, {x1, -0.3, z0}, {x1, 0, z0}, {x0, 0, z0}}, color.RGBA{178, 212, 148, 255}, fresh(), -1e6)
		put([]vec{{x0, -0.3, z1}, {x0, -0.3, z0}, {x0, 0, z0}, {x0, 0, z1}}, color.RGBA{178, 212, 148, 255}, next, -1e6)
	}
	groups := map[string]int32{}
	sun := unit(vec{-0.45, 0.8, 0.4})
	for _, s := range shown {
		n := normal(s.Around)
		if dot(n, e.ahead) > 0 {
			n = vec{-n[0], -n[1], -n[2]}
		}
		c := shaded(tone(s.Color), 0.72+0.28*max(0, dot(n, sun)))
		ahead, group := 0.0, int32(0)
		switch s.Kind {
		case "glass", "door":
			group, ahead = fresh(), far(4)
		case "wall": // pieces of one wall have no lines between them
			key := s.Color + "|" + s.Level + "|" + plane(n, s.Around[0])
			if groups[key] == 0 {
				groups[key] = fresh()
			}
			group = groups[key]
		default:
			group = fresh()
		}
		if s.Kind == "ground" {
			ahead = far(1)
		}
		put(s.Around, c, group, ahead)
	}
	if open { // seen from above a wall is only its edge, so it gets some width
		for _, s := range shown {
			if n := normal(s.Around); s.Level == v.Level && math.Abs(n[1]) < 0.1 && s.Kind != "thing" && len(s.Around) == 4 {
				a, b := s.Around[0], s.Around[1]
				w := 0.22
				c := color.RGBA{52, 42, 66, 255}
				y := cut + 4.1
				switch s.Kind {
				case "glass":
					c, y = color.RGBA{110, 184, 216, 255}, cut+4.3
				case "door":
					c, y = color.RGBA{226, 148, 70, 255}, cut+4.3
				case "wall":
					if s.Around[2][1] < cut+1 || a[1] > cut+3.9 {
						continue // under a window, or over a door
					}
				}
				put([]vec{{a[0] - n[0]*w, y, a[2] - n[2]*w}, {b[0] - n[0]*w, y, b[2] - n[2]*w}, {b[0] + n[0]*w, y, b[2] + n[2]*w}, {a[0] + n[0]*w, y, a[2] + n[2]*w}}, c, fresh(), 0)
			}
		}
	}
	p.ink(alike)
	var out bytes.Buffer
	if err := (&png.Encoder{CompressionLevel: png.BestSpeed}).Encode(&out, p.dots); err != nil {
		return nil, err
	}
	d := &Drawn{PNG: out.Bytes(), Scale: math.Round(e.scale*100) / 100, Grid: grid}
	if e.lens > 0 {
		d.Scale = 0
	}
	return d, nil
}

func normal(q []vec) vec {
	var n vec
	for i, a := range q {
		b := q[(i+1)%len(q)]
		n[0] += (a[1] - b[1]) * (a[2] + b[2])
		n[1] += (a[2] - b[2]) * (a[0] + b[0])
		n[2] += (a[0] - b[0]) * (a[1] + b[1])
	}
	return unit(n)
}

// plane is a name for the plane that a face lies in.
func plane(n, on vec) string {
	return strconv.FormatFloat(math.Round(n[0]*50), 'f', 0, 64) + "," + strconv.FormatFloat(math.Round(n[1]*50), 'f', 0, 64) + "," + strconv.FormatFloat(math.Round(n[2]*50), 'f', 0, 64) + "," + strconv.FormatFloat(math.Round(dot(n, on)*4), 'f', 0, 64)
}
