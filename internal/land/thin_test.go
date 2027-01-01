package land

import (
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
)

func TestWhereTheWorldIsThin(t *testing.T) {
	sea := geo.LatLon{Lat: 12.3456, Lon: -142.7891}
	at := func(id int64, feet float64, tags Tags) Element {
		return Dot("node", id, tags, geo.Anchor{Lat: sea.Lat, Lon: sea.Lon}.ToEarth(Point{feet, 0}))
	}
	all := []Element{
		at(1, 100, Tags{"power": "tower"}), at(2, 3000, Tags{"power": "substation"}), at(3, 10, Tags{"power": "substation", "location": "indoor"}),
		at(4, 10, Tags{"natural": "water"}), at(5, 1500, Tags{"man_made": "water_tower"}), at(6, 5, Tags{"waterway": "canal", "tunnel": "culvert"}), at(7, 10, Tags{"natural": "tree"}),
		at(8, 10, Tags{"power": "substation", "military": "yes"}),
	}
	// most of what is worth going to has an outline, and comes with its middle only
	pond := geo.Anchor{Lat: sea.Lat, Lon: sea.Lon}.ToEarth(Point{800, 0})
	all = append(all, Element{Type: "way", ID: 9, Tags: Tags{"natural": "water"}, Center: &pond})
	for kind, want := range map[string][]int64{"hot": {2, 1}, "wet": {5, 4, 9}, "loud": nil} {
		got := WornPlaces(all, kind, sea)
		if len(got) != len(want) {
			t.Fatalf("%s: %v, want %v", kind, got, want)
		}
		for i, w := range got {
			if w.ID != want[i] {
				t.Errorf("%s, %d: %v, want %d", kind, i, w, want[i])
			}
		}
	}
}
