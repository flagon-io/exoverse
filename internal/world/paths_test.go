package world

import (
	"encoding/json/v2"
	"fmt"
	"math"
	"slices"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

func TestPathsOfTheMapGiveWayToAHome(t *testing.T) {
	house := []Point{{0, 0}, {40, 0}, {40, 30}, {0, 30}}
	lot := []Point{{-20, -40}, {60, -40}, {60, 60}, {-20, 60}}
	walk := func(line ...Point) land.Road { return land.Road{Kind: "walk", Width: 5, Line: line} }
	for name, c := range map[string]struct {
		road land.Road
		lot  []Point
		want [][]Point
	}{
		"up to the door":             {walk(Point{20, 80}, Point{20, 34}), lot, [][]Point{{{20, 80}, {20, 60}}}},
		"through it":                 {walk(Point{-50, 10}, Point{-30, 10}, Point{90, 10}), lot, [][]Point{{{-50, 10}, {-30, 10}, {-20, 10}}, {{60, 10}, {90, 10}}}},
		"nothing of it left":         {walk(Point{20, 50}, Point{20, 20}), lot, nil},
		"the sidewalk":               {walk(Point{-90, 66}, Point{90, 66}), lot, [][]Point{{{-90, 66}, {90, 66}}}},
		"a sidewalk close by":        {walk(Point{-90, 34}, Point{90, 34}), lot, [][]Point{{{-90, 34}, {90, 34}}}},
		"a path elsewhere on it":     {walk(Point{-15, 80}, Point{-15, 45}), lot, [][]Point{{{-15, 80}, {-15, 45}}}},
		"a street":                   {land.Road{Kind: "street", Width: 30, Line: []Point{{20, 80}, {20, 10}}}, lot, [][]Point{{{20, 80}, {20, 10}}}},
		"a bridge":                   {land.Road{Kind: "walk", Width: 5, Over: &land.Over{}, Line: []Point{{20, 80}, {20, 10}}}, lot, [][]Point{{{20, 80}, {20, 10}}}},
		"where nobody knows the lot": {walk(Point{20, 80}, Point{20, 34}), nil, [][]Point{{{20, 80}, {20, 48}}}},
	} {
		t.Run(name, func(t *testing.T) {
			got := giveWay([]land.Road{c.road}, house, c.lot)
			if len(got) != len(c.want) {
				t.Fatalf("%v, want %v", got, c.want)
			}
			for i, r := range got {
				if len(r.Line) != len(c.want[i]) {
					t.Fatalf("%v, want %v", r.Line, c.want[i])
				}
				for k, p := range r.Line {
					if q := c.want[i][k]; math.Hypot(p[0]-q[0], p[1]-q[1]) > 0.01 {
						t.Errorf("%v, want %v", p, q)
					}
				}
			}
		})
	}
}

func TestWallsOfTheMapDontRunThroughAHome(t *testing.T) {
	house, garage := []Point{{0, 0}, {40, 0}, {40, 30}, {0, 30}}, []Point{{60, 0}, {80, 0}, {80, 20}, {60, 20}}
	wall := land.Barrier{Kind: "wall", Of: "brick", Line: []Point{{-20, 10}, {100, 10}}}
	got := wallsOutside([]land.Barrier{wall, {Kind: "hedge", Line: []Point{{-20, 40}, {100, 40}}}, {Kind: "wall", Outline: []Point{{10, 10}, {14, 10}, {14, 14}, {10, 14}}}}, 1, house, garage, nil)
	want := [][2]float64{{-20, -1}, {41, 59}, {81, 100}, {-20, 100}}
	if len(got) != len(want) {
		t.Fatalf("%d are left, want %d: %v", len(got), len(want), got)
	}
	for i, b := range got {
		if math.Abs(b.Line[0][0]-want[i][0]) > 0.05 || math.Abs(b.Line[len(b.Line)-1][0]-want[i][1]) > 0.05 {
			t.Errorf("%v, want from %v to %v", b.Line, want[i][0], want[i][1])
		}
	}
}

func TestAFenceOfTheMapMakesRoomForADrawnOne(t *testing.T) {
	// drawn along the front and one side; the map has one at every side
	drawn := [][]Point{{{0, 0}, {0, 90}, {60, 90}}}
	along := land.Barrier{Kind: "fence", Line: []Point{{-1.5, -40}, {-1.5, 140}}} // the one on the line, as inexact as maps are
	across := land.Barrier{Kind: "hedge", Line: []Point{{-20, 40}, {50, 40}}}
	around := land.Barrier{Kind: "fence", Line: []Point{{-20, 0}, {60, 0}, {60, 90}, {0, 91}}}
	thick := land.Barrier{Kind: "wall", Outline: []Point{{2, 20}, {3, 20}, {3, 60}, {2, 60}}}
	got := besideDrawn([]land.Barrier{along, across, around, thick}, drawn)
	if len(got) != 4 || got[0].Line[1][1] > -4 || got[1].Line[0][1] < 94 || !slices.Equal(got[2].Line, across.Line) {
		t.Fatalf("what is left is %v", got)
	}
	// its front goes, and the back and the side, which nobody drew, stay
	if l := got[3].Line; len(l) != 3 || l[0] != around.Line[0] || l[2] != around.Line[2] {
		t.Errorf("of the one all around, %v is left", l)
	}
	if got := besideDrawn([]land.Barrier{around, thick}, nil); len(got) != 2 {
		t.Errorf("nothing is drawn, and %v is left", got)
	}
}

func TestADrawnFenceBelongsToTheYard(t *testing.T) {
	plan, err := draw([]byte(`{"site": {"house": [[0, 0], [20, 0], [20, 20], [0, 20]], "fencing": [{"id": "fence 1", "kind": "picket", "path": [[-20, -40], [-20, 60], [40, 60], [40, -40]]}]}, "house": {"start": [10, 25, 0]}}`))
	if err != nil {
		t.Fatal(err)
	}
	left := func(lot []Point) []string {
		g := &ground{lot: lot, mapped: true}
		if why, _ := g.wrong(plan, Spot{}); why != "" {
			t.Errorf("a fence keeps somebody from moving in: %s", why)
		}
		return g.spares(plan, Spot{}).say(plan)
	}
	if out := left([]Point{{-20, -40}, {40, -40}, {40, 60}, {-20, 60}}); len(out) > 0 {
		t.Errorf("on the line, and %v is left out", out)
	}
	// open at one side: the lot may go in there, as nothing stands between its two ends
	if out := left([]Point{{-20, -40}, {-15, -40}, {10, 0}, {35, -40}, {40, -40}, {40, 60}, {-20, 60}}); len(out) > 0 {
		t.Errorf("open at the front, and %v is left out", out)
	}
	// a narrow lot: everything on the right goes, and a part of the back
	if out := left([]Point{{-20, -40}, {22, -40}, {22, 60}, {-20, 60}}); len(out) != 2 || !strings.HasSuffix(out[0], "fence at the front") || !strings.HasSuffix(out[1], "fence on the right") {
		t.Errorf("%v is left out", out)
	}
}

func TestABedWithoutRoomIsLeftOut(t *testing.T) {
	raw := []byte(`{"name": "Ours", "site": {"house": [[0, 0], [20, 0], [20, 20], [0, 20]]}, "house": {"start": [10, 25, 0]}, "floors": {"base": {"things": []}, "main": {"walls": [],
		"gone": [["garden", 1]], "things": [["sofa", 60, 5, 6, 3, 0, 0, 3, "today"], ["garden", 10, -8, 5, 3, 0, 0, 1, "today"], ["garden", 34, 5, 8, 3, 90, 0, 1, "today"], ["border", 5, 22, 10, 2, 0, 0, 2, "today"], ["garden", 60, 5, 5, 3, 0, 0, 1, "today"]]}}}`)
	plan, err := draw(raw)
	if err != nil {
		t.Fatal(err)
	}
	l := (&ground{lot: geo.Rect(-20, -40, 40, 100), mapped: true}).spares(plan, Spot{})
	if l == nil || !slices.Equal(l.Beds["garden"], []Point{{34, 5}, {60, 5}}) || len(l.Beds) != 1 {
		t.Fatalf("left out: %+v", l)
	}
	if words := l.say(plan); !slices.Equal(words, []string{"2 raised beds on the right"}) {
		t.Errorf("it says %q", words)
	}
	there, err := l.off(raw)
	if err != nil {
		t.Fatal(err)
	}
	// the one that stays is still the second, and the sofa is none of its business
	var now struct {
		Floors struct {
			Base, Main struct {
				Things [][]any `json:"things"`
				Gone   [][]any `json:"gone"`
			}
		} `json:"floors"`
	}
	if err := json.Unmarshal(there, &now, json.MatchCaseInsensitiveNames(true)); err != nil || len(now.Floors.Main.Things) != 3 || fmt.Sprint(now.Floors.Main.Gone) != "[[garden 1] [garden 3] [garden 4]]" {
		t.Errorf("%s, %v", there, err)
	}
}

func TestWhatHasNoRoomIsLeftOut(t *testing.T) {
	raw := []byte(`{"name": "Ours", "site": {"house": [[0, 0], [20, 0], [20, 20], [0, 20]], "trees": [[-10, 10, 5], [60, 10, 5]], "shrubs": [[60, -30, 2]],
		"fencing": [{"id": "fence 1", "kind": "picket", "high": 3, "path": [[-20, 40], [70, 40], [70, -20]], "gates": [{"id": "gate 1", "at": 20, "width": 4}, {"id": "gate 2", "at": 49, "width": 4}]},
			{"id": "fence 2", "kind": "hedge", "path": [[-20, -20], [20, -20]]}]}, "house": {"start": [10, 25, 0]}}`)
	plan, err := draw(raw)
	if err != nil {
		t.Fatal(err)
	}
	// the lot ends at 20, and somebody lives in the middle of the hedge
	g := &ground{lot: geo.Rect(-20, -40, 40, 100), mapped: true, others: []land.Building{{Outline: geo.Rect(-6, -30, 12, 20)}}}
	l := g.spares(plan, Spot{})
	if l == nil || len(l.Plants["trees"]) != 1 || len(l.Plants["shrubs"]) != 1 {
		t.Fatalf("left out: %+v", l)
	}
	fences := l.left(plan.Site.Fencing)
	// what runs into the line loses the gate that hangs over it with all of its width, and the hedge is in two pieces now
	if len(fences) != 3 || len(fences[0].Gates) != 1 || math.Abs(fences[0].Path[1][0]-27) > 0.1 || fences[1].ID == fences[2].ID || fences[2].Kind != "hedge" {
		t.Fatalf("what stands there is %+v", fences)
	}
	if words := l.say(plan); len(words) != 4 {
		t.Errorf("it says %q", words)
	}
	there, err := l.off(raw)
	if err != nil {
		t.Fatal(err)
	}
	if now, err := draw(there); err != nil || len(now.Site.Trees) != 1 || len(now.Site.Fencing) != 3 || len(plan.Site.Trees) != 2 {
		t.Errorf("%s, %v", there, err)
	}
	// where there is room nothing is said, and nothing changes
	if l := (&ground{}).spares(plan, Spot{}); l != nil {
		t.Errorf("with all the room there is, %+v is left out", l)
	}
	if same, err := (*spared)(nil).off(raw); err != nil || string(same) != string(raw) {
		t.Errorf("%s, %v", same, err)
	}
}
