package maps

import (
	"bytes"
	"context"
	"encoding/binary"
	"errors"
	"maps"
	"testing"

	"github.com/flagon-io/exoverse/internal/land"
)

func TestTileNumbers(t *testing.T) {
	// from the specification
	for _, c := range []struct {
		z, x, y int
		want    uint64
	}{{0, 0, 0, 0}, {1, 0, 0, 1}, {1, 0, 1, 2}, {1, 1, 1, 3}, {1, 1, 0, 4}, {2, 0, 0, 5}} {
		if got := tileNumber(c.z, c.x, c.y); got != c.want {
			t.Errorf("tile %d/%d/%d is number %d, want %d", c.z, c.x, c.y, got, c.want)
		}
	}
}

// oneFile makes a map with a tile at 1/0/0 and one that also stands for the two after it, behind a list of its own.
func oneFile() []byte {
	list := func(ids, runs, lengths, offsets []uint64) []byte {
		b := binary.AppendUvarint(nil, uint64(len(ids)))
		last := uint64(0)
		for _, id := range ids {
			b = binary.AppendUvarint(b, id-last)
			last = id
		}
		for _, all := range [][]uint64{runs, lengths} {
			for _, v := range all {
				b = binary.AppendUvarint(b, v)
			}
		}
		for _, v := range offsets {
			b = binary.AppendUvarint(b, v+1)
		}
		return b
	}
	data := []byte("firstsecond")
	leaf := list([]uint64{1, 2}, []uint64{1, 2}, []uint64{5, 6}, []uint64{0, 5})
	root := list([]uint64{1}, []uint64{0}, []uint64{uint64(len(leaf))}, []uint64{0})
	h := make([]byte, 127)
	copy(h, "PMTiles")
	h[7] = 3
	put := func(at int, v uint64) { binary.LittleEndian.PutUint64(h[at:], v) }
	put(8, 127)
	put(16, uint64(len(root)))
	put(40, uint64(127+len(root)))
	put(48, uint64(len(leaf)))
	put(56, uint64(127+len(root)+len(leaf)))
	put(64, uint64(len(data)))
	h[97], h[98], h[99], h[101] = 1, 1, 1, 1
	return bytes.Join([][]byte{h, root, leaf, data}, nil)
}

func TestReadsATileOutOfOneFile(t *testing.T) {
	file := oneFile()
	a := &archive{head: newShelf[*pmHeader](1, 0), lists: newShelf[[]pmEntry](8, 0), ask: func(_ context.Context, from, length uint64) ([]byte, error) {
		return file[min(from, uint64(len(file))):min(from+length, uint64(len(file)))], nil
	}}
	for _, c := range []struct {
		z, x, y int
		want    string
	}{{1, 0, 0, "first"}, {1, 0, 1, "second"}, {1, 1, 1, "second"}} {
		if got, err := a.tile(c.z, c.x, c.y); err != nil || string(got) != c.want {
			t.Errorf("tile %d/%d/%d: %q, %v, want %q", c.z, c.x, c.y, got, err, c.want)
		}
	}
	if _, err := a.tile(1, 1, 0); !errors.Is(err, errNone) {
		t.Errorf("a tile that isn't there: %v", err)
	}
}

func TestNothingMovesUnderAnybody(t *testing.T) {
	at := func(x, z float64) LatLon { return LatLon{Lat: 1 + z/364_000, Lon: -30 + x/364_000} }
	house := func(id int64, by float64, tags land.Tags) Element {
		return Element{Type: "way", ID: id, Tags: tags, Geometry: []LatLon{at(by, 0), at(by+40, 0), at(by+40, 30), at(by, 30), at(by, 0)}}
	}
	old := []Element{house(1, 0, land.Tags{"building": "house", "addr:street": "Sea Street"}), house(2, 200, land.Tags{"building": "yes"})}
	now := exact([]Element{house(1, 1.5, land.Tags{"building": "yes", "height": "8"}), house(2, 230, land.Tags{"building": "yes"}), house(3, 400, land.Tags{"building": "yes"})}, old)
	if len(now) != 3 || now[0].Geometry[0] != at(0, 0) || now[0].Tags["building"] != "house" || now[0].Tags["addr:street"] == "" || now[0].Tags["height"] != "8" {
		t.Errorf("a house that is still there: %+v", now[0])
	}
	if now[1].Geometry[0] != at(230, 0) {
		t.Error("one that was drawn anew elsewhere stays where it was")
	}
}

func TestWallsOfTheGreatMap(t *testing.T) {
	kerb := land.Feature{Layer: "infrastructure", Tags: map[string]any{"subtype": "barrier", "class": "kerb"}}
	wall := land.Feature{Layer: "infrastructure", Tags: map[string]any{"subtype": "barrier", "class": "city_wall", "source_tags": `{"material":"stone","secret":"x"}`}}
	deep := land.Feature{Layer: "building", Tags: map[string]any{"is_underground": true}}
	if groundTags(&kerb) != nil || builtTags(&deep) != nil {
		t.Error("a curb is no wall, and nobody sees a cellar")
	}
	if got := groundTags(&wall); got["barrier"] != "city_wall" || got["material"] != "stone" || got["secret"] != "" {
		t.Errorf("a city wall: %v", got)
	}
}

func TestStreetsOfTheGreatMap(t *testing.T) {
	flat := func(p point) LatLon { return LatLon{Lat: p[1], Lon: p[0]} }
	street := func(more map[string]any) land.Feature {
		tags := map[string]any{"subtype": "road", "class": "residential", "@name": "Sea Street"}
		maps.Copy(tags, more)
		return land.Feature{Layer: "segment", Type: 2, Tags: tags, Rings: [][]point{{{0.2, 0.5}, {0.8, 0.5}}}}
	}
	if all := waysOf([]land.Feature{street(nil)}, flat); len(all) != 1 || len(all[0].Geometry) != 2 || all[0].Tags["highway"] != "residential" || all[0].Tags["name"] != "Sea Street" {
		t.Errorf("a plain street: %+v", all)
	}
	all := waysOf([]land.Feature{street(map[string]any{"road_flags": `[{"values":["is_bridge"],"between":[0.25,0.5]}]`})}, flat)
	if len(all) != 3 || all[0].Tags["bridge"] != "" || all[1].Tags["bridge"] != "yes" || all[2].Tags["bridge"] != "" {
		t.Errorf("a street with a bridge in it: %+v", all)
	}
}
