package world

import (
	"cmp"
	"context"
	"fmt"
	"maps"
	"math"
	"slices"
	"strings"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

// Report says in words what the map has around a spot, how sure that is, and what isn't drawn as it says and why. For whoever wonders why
// something looks as it does. Only for public spots: it asks for the map there as if somebody stood on it.
func (s *Service) Report(ctx context.Context, at LatLon) (string, error) {
	t := geo.TileOf(at)
	all, err := s.maps.Elements(ctx, t)
	if err != nil {
		return "", err
	}
	frame := t.Frame(0)
	why := map[string][]int64{}
	m := land.Read(all, frame.ToPlan, on(t, frame), square(t.Sides(0)), func(id int64, w string) { why[w] = append(why[w], id) })
	here := frame.ToPlan(at)

	var out strings.Builder
	say := func(f string, a ...any) { fmt.Fprintf(&out, f+"\n", a...) }
	say("Tile %s, from %s: %d things on the map", t, s.maps.FromOf(t), len(all))

	sure := [4]string{"nobody knows", "a guess by its shape", "by what is around it", "the map says so"}
	kinds := map[string][4]int{}
	for _, b := range m.Buildings {
		n := kinds[cmp.Or(b.Is, "building")]
		n[b.Sure]++
		kinds[cmp.Or(b.Is, "building")] = n
	}
	say("\n%d buildings", len(m.Buildings))
	total := func(k string) (n int) {
		for _, c := range kinds[k] {
			n += c
		}
		return
	}
	for _, k := range slices.SortedFunc(maps.Keys(kinds), func(a, b string) int { return cmp.Or(total(b)-total(a), cmp.Compare(a, b)) }) {
		var how []string
		for i := 3; i >= 0; i-- {
			if n := kinds[k][i]; n > 0 {
				how = append(how, fmt.Sprintf("%d %s", n, sure[i]))
			}
		}
		say("  %5d  %-12s %s", total(k), k, strings.Join(how, ", "))
	}
	tally := func(title string, each func(add func(string, float64)), unit string) {
		sum := map[string]float64{}
		each(func(k string, by float64) { sum[k] += by })
		if len(sum) == 0 {
			return
		}
		say("\n%s", title)
		for _, k := range slices.Sorted(maps.Keys(sum)) {
			say("  %7.0f %s %s", sum[k], unit, k)
		}
	}
	long := func(line []Point) (n float64) {
		for i := 1; i < len(line); i++ {
			n += geo.Dist(line[i-1], line[i])
		}
		return
	}
	tally("Walls, fences and hedges", func(add func(string, float64)) {
		for _, b := range m.Barriers {
			add(b.Kind+" of "+b.Of, cmp.Or(long(b.Line), long(b.Outline)/2))
		}
	}, "ft")
	tally("Streets, paths and rails", func(add func(string, float64)) {
		for _, r := range m.Roads {
			add(r.Kind, long(r.Line))
		}
		for _, r := range m.Rails {
			add(r.Kind, long(r.Line))
		}
	}, "ft")
	tally("On the ground", func(add func(string, float64)) {
		for _, a := range m.Areas {
			add(a.Kind, math.Abs(geo.Area(a.Outline)))
		}
	}, "sq ft")
	tally("And besides", func(add func(string, float64)) {
		for _, x := range m.Things {
			add(x.Kind, 1)
		}
		add("tree", float64(len(m.Trees)))
		add("gate", float64(len(m.Gates)))
	}, "")
	if len(why) > 0 {
		say("\nNot drawn as the map has it")
		for _, w := range slices.Sorted(maps.Keys(why)) {
			say("  %5d  %s, such as %d", len(why[w]), w, why[w][0])
		}
	}
	near := slices.Clone(m.Buildings)
	far := func(b land.Building) float64 {
		if geo.Inside(b.Outline, here) {
			return 0
		}
		return geo.Dist(geo.Middle(b.Outline), here)
	}
	slices.SortFunc(near, func(a, b land.Building) int { return cmp.Compare(far(a), far(b)) })
	say("\nClosest to the spot")
	for _, b := range near[:min(8, len(near))] {
		say("  %5.0f ft  %-12s %6.0f sq ft, %s (%d)", far(b), cmp.Or(b.Is, "building"), math.Abs(geo.Area(b.Outline)), sure[b.Sure], b.ID)
	}
	return out.String(), nil
}
