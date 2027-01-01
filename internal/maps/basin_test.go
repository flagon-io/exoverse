package maps

import (
	"testing"

	"github.com/flagon-io/exoverse/internal/land"
)

func TestARainBasinIsGround(t *testing.T) {
	for tags, want := range map[string]string{
		`{"natural":"water","basin":"detention"}`:                  "basin",
		`{"natural":"water","basin":"retention"}`:                  "basin",
		`{"natural":"water","water":"basin","intermittent":"yes"}`: "basin",
		`{"natural":"water","water":"basin"}`:                      "",
		`{"natural":"water","water":"lake"}`:                       "",
		`{"leisure":"swimming_pool","natural":"water"}`:            "",
		`{"waterway":"stream","basin":"detention"}`:                "",
	} {
		got := groundTags(&land.Feature{Layer: "water", Tags: map[string]any{"class": "basin", "source_tags": tags}})
		if got["landuse"] != want {
			t.Errorf("%s became %v", tags, got)
		}
	}
}

func TestALakeOverARainBasinGoes(t *testing.T) {
	// squares at sea, about 360 feet wide; off is how far east, in degrees
	square := func(off float64) []LatLon {
		const wide = 0.001
		return []LatLon{{Lat: 0, Lon: off}, {Lat: 0, Lon: off + wide}, {Lat: wide, Lon: off + wide}, {Lat: wide, Lon: off}, {Lat: 0, Lon: off}}
	}
	lake := func(off float64) Element { return Element{Tags: land.Tags{"natural": "water"}, Geometry: square(off)} }
	lakes := []Element{lake(0.00002), lake(0.01)} // seven feet beside the hollow, and nowhere near it
	hollow := Element{Tags: land.Tags{"landuse": "basin"}, Geometry: square(0)}

	got := filled(lakes, []Element{hollow})
	if len(got) != 1 || got[0].Geometry[0].Lon != 0.01 {
		t.Errorf("%d lakes are left: %v", len(got), got)
	}
	if len(lakes) != 2 || lakes[0].Geometry == nil {
		t.Error("the list that was handed in has changed")
	}
	if n := len(filled(lakes, nil)); n != 2 {
		t.Errorf("without a hollow %d lakes are left", n)
	}
}
