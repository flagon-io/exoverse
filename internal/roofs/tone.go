package roofs

import (
	"cmp"
	"math"
	"slices"
)

// What color a roof has, out of a picture from the air. The picture is not kept, and neither is the color: all that is said is which of
// some colors of ours comes closest.

// Picture is a square one, three bytes a dot, row by row from the north.
type Picture struct {
	Side int
	Dots []byte
}

// Tone is a color as an eye tells it apart from others (Oklab): how light it is, from green to red, and from blue to yellow.
type Tone [3]float64

// ToneOf is that of a color with three bytes.
func ToneOf(r, g, b byte) Tone {
	line := func(c byte) float64 {
		v := float64(c) / 255
		if v <= 0.04045 {
			return v / 12.92
		}
		return math.Pow((v+0.055)/1.055, 2.4)
	}
	x, y, z := line(r), line(g), line(b)
	l := math.Cbrt(0.4122214708*x + 0.5363325363*y + 0.0514459929*z)
	m := math.Cbrt(0.2119034982*x + 0.6806995451*y + 0.1073969566*z)
	s := math.Cbrt(0.0883024619*x + 0.2817188376*y + 0.6299787005*z)
	return Tone{0.2104542553*l + 0.7936177850*m - 0.0040720468*s, 1.9779984951*l - 2.4285922050*m + 0.4505937099*s, 0.0259040371*l + 0.7827717662*m - 0.8086757660*s}
}

const (
	dark   = 0.36 // what is darker than that lies in the shade
	least  = 4    // dots that have to be left
	lively = 2.2  // how much more a different color counts than a different light
)

// leaves says whether a dot is grass or a tree. A green roof of metal is more blue than any of them.
func leaves(t Tone) bool { return t[1] < -0.012 && t[2] > 0.018 }

// inside goes over the middles of the dots inside some rings, by even and odd, that are so far from any edge. The rings are in dots.
func (p *Picture) inside(rings [][]Point, off float64, see func(x, y int)) {
	low, high := Point{math.Inf(1), math.Inf(1)}, Point{math.Inf(-1), math.Inf(-1)}
	for _, q := range rings {
		a, b := box(q)
		low, high = Point{min(low[0], a[0]), min(low[1], a[1])}, Point{max(high[0], b[0]), max(high[1], b[1])}
	}
	for y := max(0, int(low[1])); y < min(p.Side, int(high[1])+1); y++ {
	next:
		for x := max(0, int(low[0])); x < min(p.Side, int(high[0])+1); x++ {
			in := false
			u, v := float64(x)+0.5, float64(y)+0.5
			for _, q := range rings {
				for i, a := range q {
					b := q[(i+1)%len(q)]
					if (a[1] > v) != (b[1] > v) && u < a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]) {
						in = !in
					}
					dx, dy := b[0]-a[0], b[1]-a[1]
					k := 0.0
					if long := dx*dx + dy*dy; long > 0 {
						k = max(0, min(1, ((u-a[0])*dx+(v-a[1])*dy)/long))
					}
					if math.Hypot(u-a[0]-dx*k, v-a[1]-dy*k) < off {
						continue next
					}
				}
			}
			if in {
				see(x, y)
			}
		}
	}
}

// Look is the color of a roof, and whether one can tell: under trees and in the shade of a tower nobody can.
func (p *Picture) Look(rings [][]Point) (Tone, bool) {
	var all []Tone
	most := 0
	// the edge is half street, and on a small one there is little else
	for _, off := range []float64{1.6, 1, 0.5} {
		all, most = all[:0], 0
		p.inside(rings, off, func(x, y int) {
			k := (y*p.Side + x) * 3
			most++
			if t := ToneOf(p.Dots[k], p.Dots[k+1], p.Dots[k+2]); t[0] > dark && !leaves(t) {
				all = append(all, t)
			}
		})
		if most >= 3*least {
			break
		}
	}
	if len(all) < least || len(all)*4 < most {
		return Tone{}, false
	}
	// the side that lies in the sun: of a pitched roof the other one is darker, and so is what a chimney throws its shadow on
	slices.SortFunc(all, func(a, b Tone) int { return cmp.Compare(a[0], b[0]) })
	all = all[len(all)*2/5 : max(len(all)*2/5+1, len(all)*19/20)]
	var out Tone
	for i := range out {
		one := make([]float64, len(all))
		for j, t := range all {
			one[j] = t[i]
		}
		slices.Sort(one)
		out[i] = one[len(one)/2]
	}
	return out, true
}

// Nearest is which of some colors comes closest, each of them as the several it can look like, or -1 where none is as close as most.
func Nearest(t Tone, all [][]Tone, most float64) int {
	best, far := -1, most
	for i, looks := range all {
		for j, a := range looks {
			// anything between two of its looks is the same roof in another light
			b := looks[min(j+1, len(looks)-1)]
			d := Tone{b[0] - a[0], b[1] - a[1], b[2] - a[2]}
			k := 0.0
			if long := d[0]*d[0] + d[1]*d[1] + d[2]*d[2]; long > 0 {
				k = max(0, min(1, ((t[0]-a[0])*d[0]+(t[1]-a[1])*d[1]+(t[2]-a[2])*d[2])/long))
			}
			off := math.Hypot(t[0]-a[0]-d[0]*k, lively*math.Hypot(t[1]-a[1]-d[1]*k, t[2]-a[2]-d[2]*k))
			if off < far {
				best, far = i, off
			}
		}
	}
	return best
}
