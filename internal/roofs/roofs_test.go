package roofs

import (
	"math"
	"math/rand/v2"
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
)

const sea = 4200.0 // feet that the ground lies above it

// scan lets a beam rain onto some shape: high says how high something stands at a spot, 0 for the ground.
func scan(high func(Point) float64) *Field {
	all := geo.Rect(0, 0, 400, 400)
	f := NewField(all, 40, 3)
	dice := rand.New(rand.NewPCG(1, 2))
	for range 60_000 {
		p := Point{dice.Float64()*480 - 40, dice.Float64()*480 - 40}
		h := high(p)
		f.Hit(p, sea+h+dice.Float64()*0.3, h == 0)
	}
	return f
}
func within(q []Point, h float64) func(Point) float64 {
	return func(p Point) float64 {
		if geo.Inside(q, p) {
			return h
		}
		return 0
	}
}

func TestATowerStepsBackWhereItDoes(t *testing.T) {
	for _, turn := range []float64{0, 17, 45, 80} {
		on := func(q []Point) []Point {
			return geo.Map(q, func(p Point) Point { return geo.Turned(200, 200, turn, p) })
		}
		foot, waist, top := on(geo.Rect(-80, -60, 160, 120)), on(geo.Rect(-50, -40, 90, 80)), on(geo.Rect(-20, -20, 40, 40))
		f := scan(func(p Point) float64 { return max(within(foot, 40)(p), within(waist, 150)(p), within(top, 220)(p)) })
		all := f.Read(foot)
		if len(all) != 3 {
			t.Fatalf("turned by %v it has %d steps: %+v", turn, len(all), all)
		}
		below := 0.0
		for i, want := range []struct {
			q []Point
			h float64
		}{{foot, 40}, {waist, 150}, {top, 220}} {
			s := all[i]
			if math.Abs(s.High-want.h) > 1.5 || math.Abs(s.From-below) > 1.5 {
				t.Errorf("turned by %v step %d goes from %v to %v", turn, i, s.From, s.High)
			}
			below = want.h
			if a, b := geo.Area(s.Outline), geo.Area(geo.Clockwise(want.q)); math.Abs(a-b) > b*0.14 || len(s.Outline) > 8 {
				t.Errorf("turned by %v step %d has %.0f of %.0f square feet, and %d corners", turn, i, a, b, len(s.Outline))
			}
		}
	}
}

func TestKnowsARoofFromAnother(t *testing.T) {
	q := geo.Rect(100, 100, 50, 30)
	slope := func(p Point, hip bool) float64 {
		if !geo.Inside(q, p) {
			return 0
		}
		off := math.Abs(p[1] - 115)
		if hip {
			off = max(off, math.Abs(p[0]-125)-10)
		}
		return 10 + (15-off)*0.6
	}
	for want, high := range map[string]func(Point) float64{
		"flat":   within(q, 12),
		"gabled": func(p Point) float64 { return slope(p, false) },
		"hipped": func(p Point) float64 { return slope(p, true) },
	} {
		all := scan(high).Read(q)
		if len(all) != 1 || all[0].Roof != want {
			t.Errorf("a %s roof was read as %+v", want, all)
		}
	}
}

func TestSaysNothingWhereNothingStands(t *testing.T) {
	q := geo.Rect(100, 100, 60, 40)
	if all := scan(within(q, 0)).Read(q); all != nil {
		t.Errorf("a house built after the flight: %+v", all)
	}
	if all := NewField(geo.Rect(0, 0, 400, 400), 0, 3).Read(q); all != nil {
		t.Errorf("nobody flew there: %+v", all)
	}
	// a mast and a car are no steps of a house
	f := scan(func(p Point) float64 {
		if geo.Dist(p, Point{200, 200}) < 2.5 {
			return 300
		}
		return within(geo.Rect(140, 140, 120, 120), 60)(p)
	})
	if all := f.Read(geo.Rect(140, 140, 120, 120)); len(all) != 1 || math.Abs(all[0].High-60) > 1.5 {
		t.Errorf("a house with a mast: %+v", all)
	}
}
