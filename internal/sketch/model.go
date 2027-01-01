package sketch

import (
	"bytes"
	"image"
	"image/color"
	"image/png"
	"math"

	"github.com/flagon-io/exoverse/internal/hull"
)

// Model draws a 3D model that somebody brought, from a corner of its front and a little above, for a letter: 550 by 412 dots.
func Model(faces []hull.Face) ([]byte, error) {
	corners := make([]vec, 0, len(faces)*3)
	for _, f := range faces {
		corners = append(corners, f.At[0], f.At[1], f.At[2])
	}
	low, high := box(corners)
	mid := vec{(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2}
	across := math.Sqrt(dot(sub(high, low), sub(high, low)))
	from := unit(vec{0.62, 0.34, 1})
	e := eye{at: vec{mid[0] + from[0]*across*1.8, mid[1] + from[1]*across*1.8, mid[2] + from[2]*across*1.8}, ahead: vec{-from[0], -from[1], -from[2]}}
	e.right = unit(cross(e.ahead, vec{0, 1, 0}))
	e.up = cross(e.right, e.ahead)
	e.lens = math.Inf(1)
	for _, c := range corners { // all of it is in the picture, with some room around it
		q := e.seen(c)
		e.lens = min(e.lens, (Wide/2-60)*q[2]/max(1e-6, math.Abs(q[0])), (High/2-50)*q[2]/max(1e-6, math.Abs(q[1])))
	}

	p := &paper{dots: image.NewRGBA(image.Rect(0, 0, Wide, High)), depth: make([]float64, Wide*High), which: make([]int32, Wide*High)}
	for i := range p.depth {
		p.depth[i], p.which[i] = math.Inf(-1), -1
	}
	for y := range High {
		for x := range Wide {
			p.dots.SetRGBA(x, y, color.RGBA{214, 232, 242, 255})
		}
	}
	type side struct {
		n, on vec
		color [3]uint8
	}
	ground := max(high[0]-low[0], high[2]-low[2]) * 0.22
	sides := make([]side, 0, len(faces)+1)
	put := func(q []vec, n vec, c color.RGBA, of [3]uint8) {
		at := make([]vec, len(q))
		for i, a := range q {
			at[i] = e.seen(a)
		}
		p.fill(&e, at, c, int32(len(sides)), 0)
		sides = append(sides, side{n, q[0], of})
	}
	lawn := color.RGBA{178, 212, 148, 255}
	floor := min(0, low[1]) - across*0.0005
	put([]vec{{low[0] - ground, floor, low[2] - ground}, {high[0] + ground, floor, low[2] - ground}, {high[0] + ground, floor, high[2] + ground}, {low[0] - ground, floor, high[2] + ground}}, vec{0, 1, 0}, lawn, [3]uint8{lawn.R, lawn.G, lawn.B})
	sun := unit(vec{-0.45, 0.8, 0.4})
	for _, f := range faces {
		q := []vec{f.At[0], f.At[1], f.At[2]}
		n := normal(q)
		if dot(n, e.ahead) > 0 {
			n = vec{-n[0], -n[1], -n[2]}
		}
		put(q, n, shaded(color.RGBA{f.Color[0], f.Color[1], f.Color[2], 255}, 0.66+0.34*max(0, dot(n, sun))), f.Color)
	}
	// a line wherever the color changes, the surface bends, or something stands in front of something else. What is round stays clean
	line := color.RGBA{38, 30, 50, 255}
	apart := func(i, j int32) bool {
		if i == j {
			return false
		}
		if i < 0 || j < 0 {
			return true
		}
		a, b := sides[i], sides[j]
		return a.color != b.color || dot(a.n, b.n) < 0.8 || math.Abs(dot(a.n, sub(b.on, a.on))) > across*0.05 && math.Abs(dot(b.n, sub(b.on, a.on))) > across*0.05
	}
	for y := range High - 1 {
		for x := range Wide - 1 {
			if k := y*Wide + x; apart(p.which[k], p.which[k+1]) || apart(p.which[k], p.which[k+Wide]) {
				p.dots.SetRGBA(x, y, line)
			}
		}
	}
	// drawn twice as large, so that no edge has steps
	small := image.NewRGBA(image.Rect(0, 0, Wide/2, High/2))
	for y := range High / 2 {
		for x := range Wide / 2 {
			var sum [3]int
			for _, d := range [][2]int{{0, 0}, {1, 0}, {0, 1}, {1, 1}} {
				c := p.dots.RGBAAt(x*2+d[0], y*2+d[1])
				sum[0], sum[1], sum[2] = sum[0]+int(c.R), sum[1]+int(c.G), sum[2]+int(c.B)
			}
			small.SetRGBA(x, y, color.RGBA{uint8(sum[0] / 4), uint8(sum[1] / 4), uint8(sum[2] / 4), 255})
		}
	}
	var out bytes.Buffer
	err := (&png.Encoder{CompressionLevel: png.BestCompression}).Encode(&out, small)
	return out.Bytes(), err
}
