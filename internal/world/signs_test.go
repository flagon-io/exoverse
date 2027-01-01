package world

import (
	"testing"

	"github.com/flagon-io/exoverse/internal/land"
)

func TestLightsStandWhereBigStreetsCross(t *testing.T) {
	road := func(kind string, width float64, line ...Point) land.Road {
		return land.Road{Kind: kind, Width: width, Line: line}
	}
	got := likelySigns([]land.Road{
		road("main", 52, Point{0, 0}, Point{500, 0}, Point{1000, 0}, Point{1300, 0}, Point{3000, 0}),
		road("main", 46, Point{500, -800}, Point{500, 0}, Point{500, 800}),
		// too close to the lights for some of its own
		road("street", 30, Point{1000, -300}, Point{1000, 0}, Point{1000, 300}),
		// ends on the big one
		road("street", 30, Point{1300, 0}, Point{1300, 300}),
		// two small ones, which look out for each other
		road("street", 30, Point{900, 300}, Point{1000, 300}, Point{1300, 300}),
		// the way into a parking lot
		road("lane", 14, Point{3000, 0}, Point{3000, 200}),
	})
	want := map[Point]string{{500, 0}: "lights", {1000, 0}: "stop", {1300, 0}: "stop"}
	if len(got) != len(want) {
		t.Fatalf("%v", got)
	}
	for _, s := range got {
		if want[s.At] != s.Kind {
			t.Errorf("%v at %v", s.Kind, s.At)
		}
	}
}

func TestARampHasNoLights(t *testing.T) {
	if got := likelySigns([]land.Road{
		{Kind: "main", Width: 60, One: 1, Line: []Point{{0, 0}, {500, 0}, {1000, 0}}},
		{Kind: "main", Width: 20, One: 1, Line: []Point{{0, 150}, {500, 0}}},
	}); len(got) > 0 {
		t.Errorf("%v", got)
	}
}

func TestADividedStreetHasNoLightsWhereItBegins(t *testing.T) {
	if got := likelySigns([]land.Road{
		{Kind: "main", Width: 52, Line: []Point{{0, 0}, {500, 0}}},
		{Kind: "main", Width: 30, One: 1, Line: []Point{{500, 0}, {505, 20}, {1000, 20}}},
		{Kind: "main", Width: 30, One: 1, Line: []Point{{1000, -20}, {505, -20}, {500, 0}}},
	}); len(got) > 0 {
		t.Errorf("%v", got)
	}
}
