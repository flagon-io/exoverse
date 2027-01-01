package maps

import (
	"bytes"
	"encoding/binary"
	"log/slog"
	"slices"
	"testing"
	"testing/fstest"
)

func TestPack(t *testing.T) {
	from := New(Config{Dir: t.TempDir()}, slog.New(slog.DiscardHandler))
	for name, all := range map[string]string{"tiles/1-2.json": "[]", "terrain/14-1-2.png": "high", "quilt/3-1-1.pbf": "wide", "accounts/me.json": "nobody's business"} {
		if err := from.save(name, []byte(all)); err != nil {
			t.Fatal(err)
		}
	}
	stop := from.Watch()
	from.path("tiles", "1-2.json")
	from.path("tiles", "9-9.json") // asked about, and not there
	from.path("quilt", "3-1-1.pbf")
	from.path("accounts", "me.json")
	used := stop()
	from.path("terrain", "14-1-2.png") // nobody watches any more
	if want := []string{"accounts/me.json", "quilt/3-1-1.pbf", "tiles/1-2.json", "tiles/9-9.json"}; !slices.Equal(used, want) {
		t.Fatalf("used %q, want %q", used, want)
	}
	raw, err := from.Pack(append(used, "terrain/14-1-2.png"))
	if err != nil {
		t.Fatal(err)
	}
	if again, _ := from.Pack(append(used, "terrain/14-1-2.png")); !bytes.Equal(raw, again) {
		t.Error("the same files should give the same pack")
	}

	to := New(Config{Dir: t.TempDir()}, slog.New(slog.DiscardHandler))
	if err := to.save(to.path("terrain", "14-1-2.png"), []byte("newer")); err != nil {
		t.Fatal(err)
	}
	in := fstest.MapFS{"places/here.zip": {Data: raw}}
	if n, err := to.Carry(in); err != nil || n != 2 {
		t.Fatalf("carried %d, %v; want 2", n, err)
	}
	if got, _ := to.read(to.path("terrain", "14-1-2.png")); string(got) != "newer" {
		t.Error("what was there already is gone")
	}
	if !to.there(to.path("tiles", "1-2.json")) || to.there(to.path("accounts", "me.json")) || to.there(to.path("quilt", "3-1-1.pbf")) {
		t.Error("a pack holds what the map says on the ground, and nothing else")
	}
}

// A piece of land that begins anywhere is cut out of those that are kept, and every height is where it belongs.
func TestPieced(t *testing.T) {
	m := New(Config{Dir: t.TempDir()}, slog.New(slog.DiscardHandler))
	high := func(u, v int) float32 { return float32(u)*3 + float32(v)*7 } // by sample from the corner of the map
	put := func(p Tile) {
		all := make([]float32, PieceRow*PieceRow)
		for i := range all {
			all[i] = high(p[0]*steps+i%PieceRow, p[1]*steps+i/PieceRow)
		}
		raw, _ := binary.Append(nil, binary.LittleEndian, all)
		if err := m.save(m.surveyFile(p), raw); err != nil {
			t.Fatal(err)
		}
	}
	at := Tile{18, 25}
	put(Tile{16, 24})
	put(Tile{20, 24})
	put(Tile{16, 28})
	if _, how := m.pieced(at); how != Coming {
		t.Fatal("one of them is still missing")
	}
	put(Tile{20, 28})
	all, how := m.pieced(at)
	if how != Here {
		t.Fatal("all of them are here")
	}
	for i, h := range all {
		if want := high(at[0]*steps+i%PieceRow, at[1]*steps+i/PieceRow); h != want {
			t.Fatalf("sample %d is %v, want %v", i, h, want)
		}
	}
	if err := m.save(m.surveyFile(Tile{20, 28}), nil); err != nil {
		t.Fatal(err)
	}
	if _, how := m.pieced(at); how != Never {
		t.Error("what was never measured doesn't come later")
	}
}
