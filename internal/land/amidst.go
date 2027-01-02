package land

import (
	"math"
	"slices"
)

// amidst gives a height to what stands between others, such as the hall in a courtyard, and has none on the map: that of the lowest of
// those around it. As a house of one floor it would lie at the bottom of a shaft.
func amidst(all []Building) {
	type tall struct {
		high  float64
		lines [][]Point
	}
	highs := make([]float64, len(all))
	var known []tall
	for i := range all {
		b := &all[i]
		if highs[i] = b.High; highs[i] == 0 && b.Levels > 0 {
			highs[i] = b.Levels*11.6 + 4
		}
		if highs[i] <= 30 || b.Kind == "roof" || b.From != 0 {
			continue
		}
		o := tall{high: highs[i]}
		for _, q := range append([][]Point{b.Outline}, b.Holes...) {
			o.lines = append(o.lines, append(slices.Clone(q), q[0]))
		}
		known = append(known, o)
	}
	for i := range all {
		b := &all[i]
		if len(known) == 0 || highs[i] != 0 || b.Kind == "roof" || b.Kind == "shed" || len(b.Parts) > 0 {
			continue
		}
		at := b.Outline[0]
		var next []tall
		for _, o := range known {
			// most of a town is nowhere near
			if slices.ContainsFunc(o.lines, func(l []Point) bool {
				return slices.ContainsFunc(l, func(p Point) bool { return math.Abs(p[0]-at[0]) < 400 && math.Abs(p[1]-at[1]) < 400 })
			}) {
				next = append(next, o)
			}
		}
		if len(next) == 0 {
			continue
		}
		spots := marksOn(append(slices.Clone(b.Outline), at), 6)
		touching, least := 0, math.Inf(1)
		for _, p := range spots {
			by := math.Inf(1)
			for _, o := range next {
				if slices.ContainsFunc(o.lines, func(l []Point) bool { _, far := nearestOn(l, p); return far < 2 }) {
					by = min(by, o.high)
				}
			}
			if !math.IsInf(by, 1) {
				touching++
				least = min(least, by)
			}
		}
		if float64(touching) > float64(len(spots))*0.6 {
			b.High = least
		}
	}
}
