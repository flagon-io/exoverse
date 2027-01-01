package land

import (
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

// Over is the bridge a piece of road is on. A road over a bridge doesn't follow the land: it goes straight from bank to bank, a little
// higher in the middle.
type Over struct {
	// Ends are where the bridge begins and ends.
	Ends [2]Point `json:"ends"`
	// High is how high over the land it is there already, where one bridge goes on into another.
	High [2]float64 `json:"high"`
	// Part is, for each corner of the road, how much of the bridge lies behind it, from 0 to 1.
	Part []float64 `json:"part"`
	// Rise is how much higher the middle is, and Long how long all of it is.
	Rise float64 `json:"rise"`
	Long float64 `json:"long"`
}

// way is a road on a bridge as the map has it, before anybody knows which of them belong together.
type way struct {
	a, b LatLon
	line []Point
	cut  [2]bool // whether it was cut off at the edge of the map there
}

func length(line []Point) (sum float64) {
	for i := 1; i < len(line); i++ {
		sum += geo.Dist(line[i], line[i-1])
	}
	return sum
}

const inAir = 16 // feet over the ground where bridges meet in the air

type link struct {
	i    int
	back bool
}

// spans joins ways that go on into each other, and tells of each where on the whole bridge it lies.
func spans(ways []way) []Over {
	at := map[LatLon][]int{}
	for i, w := range ways {
		at[w.a] = append(at[w.a], i)
		at[w.b] = append(at[w.b], i)
	}
	out := make([]Over, len(ways))
	done := map[int]bool{}
	// follows a bridge from one of its ways out over an end of it
	follow := func(from int, spot LatLon) ([]link, LatLon) {
		var all []link
		for i := from; ; {
			var on []int
			for _, k := range at[spot] {
				if k != i {
					on = append(on, k)
				}
			}
			if len(on) != 1 || on[0] == from || done[on[0]] || slices.ContainsFunc(all, func(l link) bool { return l.i == on[0] }) {
				return all, spot
			}
			i = on[0]
			back := ways[i].b == spot
			all = append(all, link{i, back})
			if spot = ways[i].b; back {
				spot = ways[i].a
			}
		}
	}
	for i := range ways {
		if done[i] {
			continue
		}
		before, start := follow(i, ways[i].a)
		after, end := follow(i, ways[i].b)
		// as seen from its beginning, so what comes before is turned around
		var chain []link
		for _, l := range slices.Backward(before) {
			chain = append(chain, link{l.i, !l.back})
		}
		chain = append(append(chain, link{i, false}), after...)
		long := 0.0
		for _, l := range chain {
			long += length(ways[l.i].line)
		}
		if long == 0 {
			long = 1
		}
		tip := func(l link, last bool) (Point, bool) {
			w := ways[l.i]
			if last != l.back {
				return w.line[len(w.line)-1], w.cut[1]
			}
			return w.line[0], w.cut[0]
		}
		air := func(spot LatLon, cut bool) float64 {
			if cut || len(at[spot]) > 1 {
				return math.Min(inAir, long*0.07)
			}
			return 0
		}
		first, cutFirst := tip(chain[0], false)
		last, cutLast := tip(chain[len(chain)-1], true)
		high := [2]float64{air(start, cutFirst), air(end, cutLast)}
		gone := 0.0
		for _, l := range chain {
			line := ways[l.i].line
			own, u := length(line), 0.0
			part := make([]float64, len(line))
			for k, p := range line {
				if k > 0 {
					u += geo.Dist(p, line[k-1])
				}
				if part[k] = (gone + u) / long; l.back {
					part[k] = (gone + own - u) / long
				}
			}
			out[l.i] = Over{Ends: [2]Point{first, last}, High: high, Part: part, Rise: math.Min(14, long*0.03) * (1 - max(high[0], high[1])/24), Long: long}
			gone += own
			done[l.i] = true
		}
	}
	return out
}
