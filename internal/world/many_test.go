package world

import (
	"encoding/json/v2"
	"slices"
	"strconv"
	"testing"

	share "github.com/flagon-io/exoverse/content"
	"github.com/flagon-io/exoverse/internal/database/testdb"
	"github.com/flagon-io/exoverse/internal/geo"
)

// crowded is a world with that many homes on each of 400 tiles, and the tile in the middle of it.
func crowded(t testing.TB, each int) (*Service, Tile) {
	t.Helper()
	s := &Service{db: testdb.Open(t)}
	mid := geo.TileOf(LatLon{Lat: 30.2, Lon: -40.1}) // at sea
	var plan any
	if err := json.Unmarshal(share.Starters[0].Plan, &plan); err != nil {
		t.Fatal(err)
	}
	var tiles []string
	for e := range 20 {
		for so := range 20 {
			if n, ok := mid.Step(e-10, so-10); ok {
				tiles = append(tiles, n.String())
			}
		}
	}
	if _, err := s.db.Q(t.Context()).Exec(t.Context(), `INSERT INTO world.blueprints (id, name, data, tile, x, z, turn, account, open)
		SELECT gen_random_uuid(), 'A home', $1::jsonb, t, 60 * (n % 5), 90 * (n / 5), 0, gen_random_uuid(), n % 2 = 0 FROM unnest($2::text[]) t, generate_series(1, $3::int) n`, plan, tiles, each); err != nil {
		t.Fatal(err)
	}
	if _, err := s.db.Q(t.Context()).Exec(t.Context(), "ANALYZE world.blueprints"); err != nil {
		t.Fatal(err)
	}
	return s, mid
}

func BenchmarkManyHomes(b *testing.B) {
	s, mid := crowded(b, 20)
	ctx := b.Context()
	b.Run("the homes on and around a tile", func(b *testing.B) {
		for b.Loop() {
			all, err := s.lotsOf(ctx, slices.Collect(tilesBy(mid)), func(Tile) float64 { return 0 })
			if over := overTheEdge(all, mid, Anchor{}); err != nil || len(all[mid]) != 20 || len(over) != 160 {
				b.Fatal(len(all[mid]), len(over), err)
			}
		}
	})
	var id string
	if err := s.db.Q(ctx).QueryRow(ctx, "SELECT id FROM world.blueprints WHERE tile = $1 LIMIT 1", mid.String()).Scan(&id); err != nil {
		b.Fatal(err)
	}
	b.Run("one home from outside", func(b *testing.B) {
		for b.Loop() {
			if _, err := s.fromOutside(ctx, id); err != nil {
				b.Fatal(err)
			}
		}
	})
	b.Run("many ask at once", func(b *testing.B) {
		b.RunParallel(func(pb *testing.PB) {
			for pb.Next() {
				if _, err := s.lotsOf(ctx, slices.Collect(tilesBy(mid)), func(Tile) float64 { return 0 }); err != nil {
					b.Error(err)
				}
			}
		})
	})
}

// What is kept of a home is never older than the home.
func TestAChangedHomeIsSeenAtOnce(t *testing.T) {
	s, mid := crowded(t, 1)
	ctx := t.Context()
	look := func() (Lot, string) {
		t.Helper()
		on, err := s.lotsOn(ctx, mid, 0)
		if err != nil || len(on) != 1 {
			t.Fatal(len(on), err)
		}
		out, err := s.fromOutside(ctx, on[0].ID)
		if err != nil {
			t.Fatal(err)
		}
		return on[0], string(out)
	}
	was, from := look()
	if _, again := look(); again != from {
		t.Error("it looks different the second time")
	}
	if _, err := s.db.Q(ctx).Exec(ctx, `UPDATE world.blueprints SET data = jsonb_set(data, '{site,house}', '[[0, 0], [33, 0], [33, 21], [0, 21]]') WHERE id = $1`, was.ID); err != nil {
		t.Fatal(err)
	}
	now, out := look()
	if got := extent(now.Outline); got != [2]float64{33, 21} {
		t.Error("the street has it", got)
	}
	if again, _ := look(); now.Mark == was.Mark || again.Mark != now.Mark {
		t.Errorf("its mark was %s, is %s and then %s", was.Mark, now.Mark, again.Mark)
	}
	if out == from {
		t.Error("from outside it is the old one")
	}
}

func TestAShelfForgetsWhatNobodyAsksFor(t *testing.T) {
	var s shelf[int]
	made := 0
	get := func(key string) { _, _ = s.of(key, func() (int, error) { made++; return 1, nil }) }
	get("kept")
	for i := range most + 10 {
		get(strconv.Itoa(i))
		get("kept")
	}
	if made != most+11 || len(s.all) != most || s.order.Len() != most {
		t.Error(made, len(s.all), s.order.Len())
	}
	get("0")
	if made != most+12 {
		t.Error("the oldest is still there")
	}
}
