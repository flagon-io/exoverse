package maps

import (
	"bytes"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestOnlyWhatSomebodyNeedsStays(t *testing.T) {
	dir := t.TempDir()
	m := New(Config{Dir: dir}, slog.New(slog.DiscardHandler))
	put := func(kind, name string, days int) {
		t.Helper()
		if err := m.save(kind+"/"+name, bytes.Repeat([]byte("sea "), 1000)); err != nil {
			t.Fatal(err)
		}
		then := time.Now().Add(-time.Duration(days) * 24 * time.Hour)
		if err := os.Chtimes(filepath.Join(dir, kind, name), then, then); err != nil {
			t.Fatal(err)
		}
	}
	// at sea, by squares of 32 tiles: home, next to home, a place of the story, one nobody has been to for long, and two trips
	home, place := Tile{320, 320}, Tile{3200, 320}
	put("tiles", "320-320.json", 400)
	put("terrain", "14-88-80.png", 400) // the square to the east of it
	put("lots", "3200-320.json", 400)
	put("tiles", "6400-320.json", 40)
	put("quilt", "14-1600-81.pbf", 40)
	put("water", "6400-320-runs.json", 40)
	put("tiles", "9600-320.json", 20)
	put("tiles", "12800-320.json", 10)
	put("quilt", "5-1-1.pbf", 400) // from far up
	is := func(want map[string]bool) {
		t.Helper()
		for name, there_ := range want {
			if got := m.there(name); got != there_ {
				t.Errorf("%s: %v", name, got)
			}
		}
	}
	k, err := m.Tidy(t.Context(), []Tile{home}, []Tile{place}, m.Visits(), 0)
	if err != nil || k.Squares != 2 || k.Went == 0 {
		t.Fatal(k, err)
	}
	is(map[string]bool{
		"tiles/320-320.json": true, "terrain/14-88-80.png": true, "lots/3200-320.json": true, "quilt/5-1-1.pbf": true, "tiles/9600-320.json": true, "tiles/12800-320.json": true,
		"tiles/6400-320.json": false, "quilt/14-1600-81.pbf": false, "water/6400-320-runs.json": false,
	})
	// somebody goes back to the older one, and whoever tidies up next knows
	m.path("tiles", "9600-320.json")
	when := m.Visits()
	if len(when) != 1 || len(m.Visits()) != 0 {
		t.Errorf("visits: %v", when)
	}
	m = New(Config{Dir: dir}, slog.New(slog.DiscardHandler))
	if _, err := m.Tidy(t.Context(), []Tile{home}, []Tile{place}, when, 1); err != nil {
		t.Fatal(err)
	}
	is(map[string]bool{"tiles/320-320.json": true, "lots/3200-320.json": true, "tiles/9600-320.json": true, "tiles/12800-320.json": false})
}

func TestWhatIsPackedComesBackWhole(t *testing.T) {
	dir := t.TempDir()
	m := New(Config{Dir: dir}, slog.New(slog.DiscardHandler))
	for _, name := range []string{"a.json", "a.pbf", "a.png"} {
		all := []byte(fmt.Sprintf(`{"name":%q,"sea":%q}`, name, bytes.Repeat([]byte("wave "), 500)))
		if err := m.save(name, all); err != nil {
			t.Fatal(err)
		}
		got, err := m.read(name)
		if err != nil || !bytes.Equal(got, all) {
			t.Errorf("%s: %v", name, err)
		}
		file := filepath.Join(dir, name)
		raw, _ := os.ReadFile(file)
		if small := len(raw) < len(all); small != packs(name) {
			t.Errorf("%s has %d bytes of %d", name, len(raw), len(all))
		}
		if err := os.WriteFile(file, append(raw[:4:4], "torn"...), 0o600); err != nil {
			t.Fatal(err)
		}
		if _, err := m.read(name); packs(name) && err == nil {
			t.Errorf("%s is torn, and nobody noticed", name)
		}
	}
}
