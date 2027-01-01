package maps

import (
	"log/slog"
	"slices"
	"testing"

	"github.com/flagon-io/exoverse/internal/land"
)

func TestStreetsThatCrossHaveACornerInCommon(t *testing.T) {
	// at sea
	at := func(x, z float64) LatLon { return LatLon{Lat: 1 + z/364_000, Lon: -30 + x/364_000} }
	street := func(more land.Tags, line ...LatLon) Element {
		tags := land.Tags{"highway": "residential"}
		for k, v := range more {
			tags[k] = v
		}
		return Element{Type: "way", Tags: tags, Geometry: line}
	}
	all := []Element{
		street(nil, at(-500, 0), at(500, 0)),
		street(nil, at(0, -500), at(0, 500)),
		street(nil, at(200, 1), at(200, 300)),                             // ends a foot short
		street(land.Tags{"bridge": "yes"}, at(-200, -300), at(-200, 300)), // goes over it
		street(nil, at(300, -300), at(300, 0), at(300, 300)),              // has a corner there already
	}
	knit(all)
	if got := len(all[0].Geometry); got != 5 {
		t.Errorf("the long street has %d corners", got)
	}
	for _, i := range []int{1, 2, 4} {
		if !slices.ContainsFunc(all[i].Geometry, func(p LatLon) bool { return slices.Contains(all[0].Geometry, p) }) {
			t.Errorf("nobody can turn into street %d", i)
		}
	}
	if len(all[1].Geometry) != 3 || len(all[2].Geometry) != 2 || len(all[3].Geometry) != 2 || len(all[4].Geometry) != 3 {
		t.Error("corners where nothing meets")
	}
	for i := 1; i < len(all[0].Geometry); i++ {
		if all[0].Geometry[i].Lon <= all[0].Geometry[i-1].Lon {
			t.Error("the long street goes back and forth")
		}
	}
}

func TestTheSpareMapNeverTakesThePlaceOfTheRealOne(t *testing.T) {
	m := New(Config{Dir: t.TempDir()}, slog.New(slog.DiscardHandler))
	real, spare := []Element{{Type: "way", ID: 7, Tags: land.Tags{"highway": "primary"}}}, []Element{{Type: "way", ID: 172_244_672_681, Tags: land.Tags{"highway": "primary"}}}
	kept := func() int64 {
		p, err := m.readTile(Tile{1, 2})
		if err != nil {
			t.Fatal(err)
		}
		return p.Elements[0].ID
	}
	for _, step := range []struct {
		put  []Element
		from string
		want int64
	}{{spare, fromSpare, spare[0].ID}, {real, "overpass", 7}, {spare, fromSpare, 7}} {
		if err := m.keepTile(Tile{1, 2}, &page{From: step.from, Elements: step.put}); err != nil {
			t.Fatal(err)
		}
		if got := kept(); got != step.want {
			t.Errorf("kept %d, not %d", got, step.want)
		}
	}
}
