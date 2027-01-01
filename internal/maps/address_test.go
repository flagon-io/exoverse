package maps

import (
	"math"
	"testing"

	"github.com/flagon-io/exoverse/internal/land"
)

func TestTheNumberOfAHouseStaysHere(t *testing.T) {
	for in, want := range map[string]address{
		"10 Downing Street, London":              {"10", "", "Downing Street, London"},
		"350 5th Ave, New York, NY 10118":        {"350", "", "5th Ave, New York, NY 10118"},
		"120 S 400 E, Salt Lake City":            {"120", "south", "400 E, Salt Lake City"},
		"12b High Street #4, Oxford":             {"12b", "", "High Street, Oxford"},
		"Karl-Johans gate 22, Oslo":              {"22", "", "Karl-Johans gate, Oslo"},
		"5th Avenue, New York":                   {"", "", "5th Avenue, New York"},
		"Oslo":                                   {"", "", "Oslo"},
		"221B Baker Street, Apartment 2, London": {"221B", "", "Baker Street, London"},
	} {
		if got := apart(in); got != want {
			t.Errorf("%q: %+v, want %+v", in, got, want)
		}
	}
}

func TestTheClosestNumberIsOnTheSameSide(t *testing.T) {
	house := func(n, street string, lat float64) land.Element {
		return land.Dot("node", 1, land.Tags{"addr:housenumber": n, "addr:street": street}, LatLon{Lat: lat})
	}
	all := []land.Element{house("10", "Sea Street", 1), house("13", "Sea Street", 2), house("14", "Sea Street", 3), house("20;22", "Sea Street", 4)}
	for number, want := range map[string]struct {
		lat   float64
		exact bool
	}{"14": {3, true}, "22": {4, true}, "12": {1, false}, "15": {2, false}} {
		if at, _, exact, ok := match(all, address{number: number}); !ok || at.Lat != want.lat || exact != want.exact {
			t.Errorf("%s: %v, %v, %v", number, at, exact, ok)
		}
	}
	row := []land.Element{house("10", "Sea Street", 1), house("20", "Sea Street", 1.001)}
	if at, _, exact, ok := match(row, address{number: "14"}); !ok || exact || math.Abs(at.Lat-1.0004) > 1e-9 {
		t.Errorf("between two others: %v, %v", at, exact)
	}
	grid := []land.Element{house("120", "North 400 East", 1), house("120", "South 400 East", 2)}
	if at, _, exact, ok := match(grid, address{number: "120", way: "south"}); !ok || !exact || at.Lat != 2 {
		t.Errorf("on a grid: %v, %v, %v", at, exact, ok)
	}
}

func TestANumberIsOneOfTheStreetBesideIt(t *testing.T) {
	line := func(name string, q ...point) land.Feature {
		return land.Feature{Layer: "transportation_name", Type: 2, Tags: map[string]any{"name": name}, Rings: [][]point{q}}
	}
	dot := func(n string, p point) land.Feature {
		return land.Feature{Layer: "housenumber", Type: 1, Tags: map[string]any{"housenumber": n}, Rings: [][]point{{p}}}
	}
	// a spot at sea; a share of 0.01 is about 80 feet
	all := signsOf([]land.Feature{line("Sea Street", point{0, 0.5}, point{1, 0.5}), line("Foam Lane", point{0.5, 0}, point{0.5, 1}), dot("12", point{0.2, 0.51}), dot("14", point{0.51, 0.3}), dot("16", point{0.8, 0.9})}, earthOf(Tile{8000 * block, 8192 * block}))
	if len(all) != 3 {
		t.Fatalf("%d numbers, want 3", len(all))
	}
	for i, want := range []struct{ sea, foam bool }{{true, false}, {false, true}, {false, false}} {
		if s := all[i]; s.on("sea street") != want.sea || s.on("Foam Lane") != want.foam {
			t.Errorf("%s: on Sea Street %v, on Foam Lane %v", s.number, s.on("Sea Street"), s.on("Foam Lane"))
		}
	}
}
