package world

import (
	"cmp"
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

const lightsApart = 900.0 // feet, at least, from one light to the next where only one of the two streets is a big one

// likelySigns is where there have to be traffic lights and stop signs, going by the streets alone, for as long as the map can't be asked:
// lights where two big streets cross, and at some of the smaller ones along them, and a stop sign wherever else a small one meets a big one.
func likelySigns(roads []land.Road) []Sign {
	type arm struct {
		way  Point
		big  bool
		half bool // one of the two sides of a divided street
	}
	type corner struct {
		at    Point
		arms  []arm
		width float64
	}
	corners := map[[2]int]*corner{}
	var order []*corner
	node := func(p Point) *corner {
		key := [2]int{int(math.Round(p[0] / 2)), int(math.Round(p[1] / 2))}
		c := corners[key]
		if c == nil {
			c = &corner{at: p}
			corners[key] = c
			order = append(order, c)
		}
		return c
	}
	for _, r := range roads {
		if (r.Kind != "main" && r.Kind != "street") || r.Over != nil || r.Soft {
			continue
		}
		for i := 1; i < len(r.Line); i++ {
			a, b := node(r.Line[i-1]), node(r.Line[i])
			long := geo.Dist(a.at, b.at)
			if a == b || long == 0 {
				continue
			}
			way := Point{(b.at[0] - a.at[0]) / long, (b.at[1] - a.at[1]) / long}
			for _, end := range []struct {
				c   *corner
				way Point
			}{{a, way}, {b, Point{-way[0], -way[1]}}} {
				// the same stretch can come from two tiles
				if slices.ContainsFunc(end.c.arms, func(o arm) bool { return o.way[0]*end.way[0]+o.way[1]*end.way[1] > 0.98 }) {
					continue
				}
				end.c.arms = append(end.c.arms, arm{end.way, r.Kind == "main", r.One != 0})
				if r.Kind == "main" {
					end.c.width = max(end.c.width, r.Width)
				}
			}
		}
	}
	out := []Sign{}
	var maybe []*corner
	for _, c := range order {
		big, halves := 0, 0
		for _, a := range c.arms {
			if a.big {
				big++
			}
			if a.half {
				halves++
			}
		}
		// where a ramp joins a highway nobody stops
		square := slices.ContainsFunc(c.arms, func(a arm) bool {
			return slices.ContainsFunc(c.arms, func(b arm) bool { return a.big && math.Abs(a.way[0]*b.way[1]-a.way[1]*b.way[0]) > 0.5 })
		})
		switch {
		case len(c.arms) < 3 || big == 0 || !square:
		// where a street divides in two
		case len(c.arms) == 3 && big == 3 && halves == 2:
		case big > 2:
			out = append(out, Sign{At: geo.Tenths(c.at), Kind: "lights"})
		default:
			maybe = append(maybe, c)
		}
	}
	// the biggest first, and always in the same order, whichever tile it is seen from
	slices.SortFunc(maybe, func(a, b *corner) int {
		return cmp.Or(cmp.Compare(len(b.arms), len(a.arms)), cmp.Compare(b.width, a.width), cmp.Compare(a.at[0], b.at[0]), cmp.Compare(a.at[1], b.at[1]))
	})
	for _, c := range maybe {
		kind := "stop"
		if len(c.arms) > 3 && c.width >= 46 && !slices.ContainsFunc(out, func(s Sign) bool { return s.Kind == "lights" && geo.Dist(s.At, c.at) < lightsApart }) {
			kind = "lights"
		}
		out = append(out, Sign{At: geo.Tenths(c.at), Kind: kind})
	}
	return out
}
