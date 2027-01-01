package world

import (
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/maps"
)

func TestHousesAreAsHighAsTheyWereMeasured(t *testing.T) {
	q := geo.Rect(0, 0, 100, 80)
	of := func(id int64, high float64) land.Building {
		return land.Building{ID: id, Kind: "hall", Outline: q, Looks: land.Looks{High: high}}
	}
	all := []land.Building{of(1, 0), of(2, 210), of(3, 400), of(4, 30), {ID: 1, Kind: "hall", Outline: q, Parts: []land.Part{{Outline: q}}}}
	tower := []maps.ScanStep{{High: 40, Roof: "flat"}, {Outline: geo.Rect(10, 10, 20, 20), From: 40, High: 200, Roof: "flat"}}
	measured(all, &maps.Scanned{All: map[string][]maps.ScanStep{"1": {{High: 24, Roof: "hipped"}}, "2": tower, "3": tower}}, 90)
	if b := all[0]; b.High != 24 || b.Roof != "hipped" || b.Parts != nil {
		t.Errorf("a house: %+v", b)
	}
	b := all[1]
	if b.High != 200 || len(b.Parts) != 2 || b.Parts[1].From != 40 || len(b.Parts[0].Outline) != 4 {
		t.Fatalf("a tower: %+v", b)
	}
	// it turns with the plan of whoever looks at it
	if p := b.Parts[1].Outline[0]; geo.Dist(p, Point{-10, 10}) > 0.2 {
		t.Error(p)
	}
	if all[2].High != 400 || all[2].Parts != nil {
		t.Error("what was built since the flight lost its height")
	}
	if all[3].High != 30 || len(all[4].Parts) != 1 {
		t.Error("what the map knows better was changed")
	}
}

func TestRoofsHaveTheColorOfTheFarMap(t *testing.T) {
	of := func(x float64, cover string, parts ...land.Part) land.Building {
		return land.Building{Kind: "house", Outline: geo.Rect(x, 0, 10, 10), Looks: land.Looks{Cover: cover}, Parts: parts}
	}
	part := land.Part{Outline: geo.Rect(0, 0, 10, 10)}
	all := []land.Building{of(0, ""), of(0, "#123456"), of(100, "#123456"), of(100, "#123456", part), of(0, "#123456", part)}
	covered(all, func(q []Point) string {
		if q[0][0] < 50 {
			return "#99493f"
		}
		return ""
	})
	for i, want := range []string{"#99493f", "#99493f", "", "#123456", "#99493f"} {
		if all[i].Cover != want {
			t.Errorf("%d: %q, not %q", i, all[i].Cover, want)
		}
	}
}
