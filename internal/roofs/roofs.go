package roofs

import (
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

// Step is a piece of a building that ends at one height. The first is the whole of it, and each of the others stands on what is below.
type Step struct {
	Outline []Point
	From    float64 // feet above the ground, 0 for what stands on it
	High    float64
	Roof    string // flat, gabled, hipped or pyramidal; only what stands on nothing else can be anything but flat
}

const (
	thin      = 7.0   // feet: what is narrower than that is an edge, a pipe or a ladder
	near      = 4     // in twos of feet: two roofs closer than that are one, to the eye
	smallest  = 350.0 // square feet of a step
	mostSteps = 7
	lowest    = 7.0 // feet: below that nothing stands there
)

// Read is what stands on an outline. Nothing, if the scan is older than the house, or didn't see enough of it.
func (f *Field) Read(outline []Point) []Step {
	outline = geo.Clockwise(outline)
	if len(outline) < 3 || geo.Area(outline) < 200 {
		return nil
	}
	foot, ok := f.foot(outline)
	if !ok {
		return nil
	}
	g := f.raster(outline, foot)
	if g == nil {
		return nil
	}
	inner := g.heights(true)
	if len(inner) < 12 {
		return nil
	}
	slices.Sort(inner)
	at := func(share float64) float64 { return float64(inner[min(len(inner)-1, int(share*float64(len(inner))))]) }
	if at(0.35) < lowest {
		return nil // no house, or a tree over one
	}
	space := geo.Area(outline)
	if space < 6000 && at(0.95) < 48 {
		return []Step{{Outline: outline, High: tenth(at(0.97)), Roof: g.shape(at)}}
	}
	return g.steps(outline, inner, space)
}

func tenth(v float64) float64 { return geo.Round(v*10) / 10 }

// levels are the heights that much of a building ends at, from the lowest up.
func levels(all []float32, cells float64) []float64 {
	high := float64(all[len(all)-1])
	bins := make([]float64, int(high/2)+4)
	for _, h := range all {
		if h > 0 {
			bins[int(h/2)]++
		}
	}
	soft := func(i int) (sum float64) {
		for j := max(0, i-1); j <= min(len(bins)-1, i+1); j++ {
			sum += bins[j]
		}
		return
	}
	type peak struct{ at, much float64 }
	var found []peak
	for i := range bins {
		if n := soft(i); n >= max(smallest/cells*0.6, float64(len(all))*0.02) && float64(2*i) >= lowest {
			top := true
			for j := max(0, i-near); j <= min(len(bins)-1, i+near); j++ {
				top = top && (soft(j) < n || (soft(j) == n && j >= i))
			}
			if top {
				found = append(found, peak{float64(2*i) + 1, n})
			}
		}
	}
	slices.SortFunc(found, func(a, b peak) int { return int(b.much - a.much) })
	found = found[:min(len(found), mostSteps)]
	var out []float64
	for _, p := range found {
		// the middle of what is around it, as a square of two feet is coarse
		sum, n := 0.0, 0.0
		for _, h := range all {
			if math.Abs(float64(h)-p.at) < 3 {
				sum += float64(h)
				n++
			}
		}
		out = append(out, sum/n)
	}
	slices.Sort(out)
	return out
}

func (g *raster) steps(outline []Point, inner []float32, space float64) []Step {
	all := levels(inner, g.cell*g.cell)
	if len(all) == 0 {
		return []Step{{Outline: outline, High: tenth(float64(inner[len(inner)*9/10])), Roof: "flat"}}
	}
	out := []Step{{Outline: outline, High: tenth(all[0]), Roof: "flat"}}
	below := all[0]
	for i, h := range all[1:] {
		// halfway up from the roof below, it is this one's
		mask := g.above((all[i] + h) / 2)
		for _, q := range g.outlines(mask) {
			a := geo.Area(q)
			if a < smallest {
				continue
			}
			if a > space*0.9 {
				q = outline
			}
			out = append(out, Step{Outline: q, From: tenth(below), High: tenth(h), Roof: "flat"})
		}
		below = h
	}
	// what covers all of it is no step but the house itself
	for len(out) > 1 && len(out[1].Outline) == len(outline) && &out[1].Outline[0] == &outline[0] {
		out[0].High = out[1].High
		out = slices.Delete(out, 1, 2)
	}
	return out
}

// shape is what the roof of a small house is like. at: the height that a share of it stays below.
func (g *raster) shape(at func(float64) float64) string {
	rise := at(0.95) - at(0.12)
	if rise < 3.2 {
		return "flat"
	}
	// along its long side a gable is as high at the end as in the middle, and a hip comes down
	long, short := g.wide, g.deep
	look := func(i, j int) (float32, bool) { return g.at(i, j) }
	if g.deep > g.wide {
		long, short = short, long
		look = func(i, j int) (float32, bool) { return g.at(j, i) }
	}
	ridge := func(from, to float64) float64 {
		var sum, n float64
		for i := int(from * float64(long)); i < int(math.Ceil(to*float64(long))); i++ {
			best, seen := float32(0), false
			for j := range short {
				if h, ok := look(i, j); ok {
					best, seen = max(best, h), true
				}
			}
			if seen {
				sum += float64(best)
				n++
			}
		}
		return sum / max(1, n)
	}
	middle, ends := ridge(0.4, 0.6), min(ridge(0.06, 0.14), ridge(0.86, 0.94))
	switch {
	case middle-ends < rise*0.38:
		return "gabled"
	case float64(long) < float64(short)*1.15:
		return "pyramidal"
	}
	return "hipped"
}
