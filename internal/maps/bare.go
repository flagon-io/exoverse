package maps

import (
	"math"
	"slices"
	"strconv"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

// The lasers of the survey see the ground between the houses. The rest of the world was measured from space: one height for a hundred
// feet and more, and that of the roofs where those are what one sees from up there. So a tall quarter is a hill there that isn't, and
// a street leans by whatever stands beside it. This is where the towers are taken out again, and where a town gets the kind of ground a
// town is built on: the hills stay, and what is steeper than a street can be is spread over more ground.

const (
	reach     = 680.0 // meters: how far away something can be and still matter to a height. Whoever knows that much comes to the same one
	lumpWide  = 1500  // square meters under one roof, from where on it shows in what was measured
	lumpHigh  = 20    // or meters
	townFrom  = 0.05  // the share of the ground under roofs from which on it begins to be a town,
	townWhole = 0.16  // and is one
	tooSteep  = 0.12  // meters up over a meter, for a town
)

// field is a piece of the land by the pixel.
type field struct {
	all        []float64
	wide, high int
}

func newField(wide, high int) field { return field{make([]float64, wide*high), wide, high} }

// blurred is what it is like around each pixel, with a bell so many pixels wide. Past the edge nothing counts.
func (f field) blurred(sigma float64) field {
	r := int(math.Ceil(sigma * 2.5))
	bell := make([]float64, r+1)
	for i := range bell {
		bell[i] = math.Exp(-float64(i*i) / (2 * sigma * sigma))
	}
	run := func(from, to []float64, n, step, lines, next int) {
		for l := range lines {
			for i := range n {
				sum, all := 0.0, 0.0
				for k := max(-r, -i); k <= min(r, n-1-i); k++ {
					w := bell[max(k, -k)]
					sum, all = sum+w*from[l*next+(i+k)*step], all+w
				}
				to[l*next+i*step] = sum / all
			}
		}
	}
	mid, out := newField(f.wide, f.high), newField(f.wide, f.high)
	run(f.all, mid.all, f.wide, 1, f.high, f.wide)
	run(mid.all, out.all, f.high, f.wide, f.wide, 1)
	return out
}

// steep is how many meters it climbs over a meter.
func (f field) steep(px float64) field {
	out := newField(f.wide, f.high)
	for j := range f.high {
		for i := range f.wide {
			w, e, n, s := max(0, i-1), min(f.wide-1, i+1), max(0, j-1), min(f.high-1, j+1)
			x := (f.all[j*f.wide+e] - f.all[j*f.wide+w]) / (float64(e-w) * px)
			y := (f.all[s*f.wide+i] - f.all[n*f.wide+i]) / (float64(s-n) * px)
			out.all[j*f.wide+i] = math.Hypot(x, y)
		}
	}
	return out
}
func soft(from, to, v float64) float64 {
	k := max(0, min(1, (v-from)/(to-from)))
	return k * k * (3 - 2*k)
}

// withoutTowers takes out what isn't land. lumps: where something stands that shows, from 0 to 1. The ground under it is that of the
// open ground around it, the closest first.
func withoutTowers(high, lumps field, px float64) field {
	// what was measured beside a tower has some of it in it as well
	wide := newField(high.wide, high.high)
	r := int(math.Ceil(38 / px))
	for j := range high.high {
		for i := range high.wide {
			if lumps.all[j*high.wide+i] < 0.3 {
				continue
			}
			for v := max(0, j-r); v <= min(high.high-1, j+r); v++ {
				for u := max(0, i-r); u <= min(high.wide-1, i+r); u++ {
					if far := math.Hypot(float64(u-i), float64(v-j)) / float64(r+1); far < 1 {
						wide.all[v*high.wide+u] = max(wide.all[v*high.wide+u], 1-far*far*far)
					}
				}
			}
		}
	}
	open, land := newField(high.wide, high.high), newField(high.wide, high.high)
	for k, m := range wide.all {
		open.all[k] = (1 - m) * (1 - m)
		land.all[k] = open.all[k] * high.all[k]
	}
	fill := slices.Clone(high.all)
	known := make([]float64, len(fill))
	for _, meters := range []float64{30, 60, 100} {
		a, b := land.blurred(meters/px), open.blurred(meters/px)
		for k, share := range b.all {
			if share < 1e-6 {
				continue
			}
			// the wider look only has a say where the closer one saw too little
			say := (1 - known[k]) * soft(0, 0.2, share)
			if known[k]+say == 0 {
				continue
			}
			fill[k] = (fill[k]*known[k] + a.all[k]/share*say) / (known[k] + say)
			known[k] += say
		}
	}
	out := newField(high.wide, high.high)
	for k, h := range high.all {
		// a tower never makes the land lower
		out.all[k] = h - max(0, h-fill[k])*wide.all[k]*min(1, known[k]*2)
	}
	return out
}

// forTown is ground that streets can be on, where there is a town. built: the share of each pixel under a roof. The hills are as high
// as they were, but for the last few feet; only what is steeper than a town would have it goes up over a longer way.
func forTown(high, built field, px float64) field {
	town := built.blurred(100 / px)
	calm := high.blurred(40 / px)
	for _, step := range []struct{ meters, from, to float64 }{{80, tooSteep, 0.22}, {125, tooSteep * 1.2, 0.26}} {
		steep, more := calm.steep(px).blurred(20/px), high.blurred(step.meters/px)
		for k := range calm.all {
			calm.all[k] += (more.all[k] - calm.all[k]) * soft(step.from, step.to, steep.all[k])
		}
	}
	out := newField(high.wide, high.high)
	for k, h := range high.all {
		out.all[k] = h + (calm.all[k]-h)*soft(townFrom, townWhole, town.all[k])
	}
	return out
}

// roofs are the buildings on a tile of the great map, by the pixel: how much of each is under one, and under one that shows from space.
func roofs(all []land.Feature, px float64, built, lumps field, x0, y0 int) {
	for i := range all {
		f := &all[i]
		if f.Layer != "building" || f.Type != 3 || len(f.Rings) == 0 {
			continue
		}
		if deep, _ := f.Tags["is_underground"].(bool); deep {
			continue
		}
		size := 0.0
		for _, r := range f.Rings {
			if len(r) > 2 {
				size += geo.Area(r)
			}
		}
		size = math.Abs(size) * pngSize * pngSize * px * px
		tall, _ := f.Number("height")
		floors, _ := f.Number("num_floors")
		shows := size > lumpWide || (max(tall, floors*3.2) > lumpHigh && size > 400)
		a0, b0, a1, b1 := bounds(f.Rings)
		const n = 3
		for v := max(0, int(b0*pngSize)); v <= min(pngSize-1, int(b1*pngSize)); v++ {
			for u := max(0, int(a0*pngSize)); u <= min(pngSize-1, int(a1*pngSize)); u++ {
				i, j := u+x0, v+y0
				if i < 0 || j < 0 || i >= built.wide || j >= built.high {
					continue
				}
				in := 0
				for s := range n * n {
					p := point{(float64(u) + (float64(s%n)+0.5)/n) / pngSize, (float64(v) + (float64(s/n)+0.5)/n) / pngSize}
					odd := false
					for _, r := range f.Rings {
						odd = odd != geo.Inside(r, p)
					}
					if odd {
						in++
					}
				}
				k, share := j*built.wide+i, float64(in)/(n*n)
				built.all[k] = min(1, built.all[k]+share)
				if shows {
					lumps.all[k] = min(1, lumps.all[k]+share)
				}
			}
		}
	}
}

// Bare is Relief where nobody will ever survey it, without what is built on it. Whoever asks for the piece next to it gets the same
// heights along the edge.
func (m *Maps) Bare(t Tile) ([]float32, error) {
	return m.bare.get(strconv.Itoa(t[0])+"-"+strconv.Itoa(t[1]), func() ([]float32, error) {
		const each = pngSize >> (geo.Zoom - fineZoom)
		lat := t.Corner().Lat
		px := around * math.Cos(lat*rad) / float64(int(pngSize)<<fineZoom)
		// by the row of the map and not by the piece, so that two pieces beside each other go by the same measure
		more := int(math.Ceil(reach/px)) + 4
		u0, v0 := t[0]*each-more, t[1]*each-more
		wide := piece*each + 1 + 2*more
		x0, y0, x1, y1 := over(u0, pngSize), over(v0, pngSize), over(u0+wide, pngSize), over(v0+wide, pngSize)
		pixel, err := m.sheet(fineZoom, x0, y0, x1, y1)
		if err != nil {
			return nil, err
		}
		high, built, lumps := newField(wide, wide), newField(wide, wide), newField(wide, wide)
		for k := range high.all {
			high.all[k] = pixel(u0+k%wide, v0+k/wide)
		}
		n := 1 << fineZoom
		for y := max(0, y0); y <= min(n-1, y1); y++ {
			for x := x0; x <= x1; x++ {
				all, err := m.features("buildings", fineZoom, (x%n+n)%n, y)
				if err != nil {
					return nil, err
				}
				roofs(all, px, built, lumps, x*pngSize-u0, y*pngSize-v0)
			}
		}
		done := forTown(withoutTowers(high, lumps, px), built, px)
		out := make([]float32, PieceRow*PieceRow)
		for i := range out {
			sum := 0.0
			for _, a := range blur {
				for _, b := range blur {
					sum += done.all[(i/PieceRow+more+int(b[0]))*wide+i%PieceRow+more+int(a[0])] * a[1] * b[1]
				}
			}
			out[i] = float32(sum)
		}
		return out, nil
	})
}

// surveyable is roughly where the survey has been: the states, and the islands that belong to them. Elsewhere nobody has to ask.
func surveyable(at LatLon) bool {
	for _, b := range [][4]float64{{15, 72, -180, -64}, {51, 56, 172, 180}, {12, 21, 144, 147}, {-15, -10, -172, -167}} {
		if at.Lat > b[0] && at.Lat < b[1] && at.Lon >= b[2] && at.Lon < b[3] {
			return true
		}
	}
	return false
}
