package world

import (
	"math"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

// poured is how many feet from a garage one would still pour concrete straight on to the street (walks.ts has the same).
const poured = 130

// garage is a door that cars go through, by its two ends, or the end of a driveway: from there it goes straight on to the street.
type garage [2]Point

// walk is what a home says of one of its walks.
type walk struct {
	Path  []Point `json:"path"`
	Width float64 `json:"width"`
	From  any     `json:"from"`
	To    any     `json:"to"`
}

// drives are where cars get to a home: the driveway its file has, with what leads from there to the street, or a strip from each garage door
// straight out. Everything is on the plan of the home. walls: the outlines of what stands there.
func drives(apron []Point, walks []walk, spans [][]float64, walls [][]Point) (drawn [][]Point, ends []garage) {
	if len(apron) > 2 {
		drawn = [][]Point{apron}
	}
	for _, w := range walks {
		if w.From != "drive" || w.To != "street" || len(w.Path) < 2 {
			continue
		}
		p, q := w.Path[len(w.Path)-2], w.Path[len(w.Path)-1]
		if l := geo.Dist(p, q); l > 0.1 {
			x, z := -(q[1]-p[1])/l*w.Width/2, (q[0]-p[0])/l*w.Width/2
			ends = append(ends, garage{{p[0] - x, p[1] - z}, {p[0] + x, p[1] + z}})
		}
	}
	if len(drawn)+len(ends) > 0 {
		return drawn, ends
	}
	for _, s := range spans {
		if len(s) < 4 {
			continue
		}
		a, b := Point{s[0], s[1]}, Point{s[2], s[3]}
		l := geo.Dist(a, b)
		if l < 1 {
			continue
		}
		// from here on the way out is always at the same side of it
		out := Point{(b[1] - a[1]) / l, (a[0] - b[0]) / l}
		p := Point{(a[0]+b[0])/2 + out[0]*1.5, (a[1]+b[1])/2 + out[1]*1.5}
		for _, q := range walls {
			if len(q) > 2 && geo.Inside(q, p) {
				a, b = b, a
				break
			}
		}
		// the concrete is a foot wider than the door, at both sides
		x, z := (b[0]-a[0])/l, (b[1]-a[1])/l
		ends = append(ends, garage{{a[0] - x, a[1] - z}, {b[0] + x, b[1] + z}})
	}
	return nil, ends
}

// toStreet is the strip from there to the middle of the first street straight ahead, or nil if there is none.
func (g garage) toStreet(roads []land.Road) []Point {
	a, b := g[0], g[1]
	l := geo.Dist(a, b)
	out := Point{(b[1] - a[1]) / l, (a[0] - b[0]) / l}
	mid := Point{(a[0] + b[0]) / 2, (a[1] + b[1]) / 2}
	far := math.Inf(1)
	for _, r := range roads {
		if r.Over != nil || r.Aisle || r.Kind == "walk" {
			continue
		}
		for i := 1; i < len(r.Line); i++ {
			p, q := r.Line[i-1], r.Line[i]
			ex, ez := q[0]-p[0], q[1]-p[1]
			by := out[0]*ez - out[1]*ex
			if by == 0 {
				continue
			}
			dx, dz := p[0]-mid[0], p[1]-mid[1]
			t, u := (dx*ez-dz*ex)/by, (dx*out[1]-dz*out[0])/by
			if t > 0 && u >= 0 && u <= 1 {
				far = min(far, t)
			}
		}
	}
	if far > poured {
		return nil
	}
	on := func(p Point) Point { return Point{p[0] + out[0]*far, p[1] + out[1]*far} }
	return []Point{a, b, on(b), on(a)}
}
