package maps

import (
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"strconv"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
)

// timeless leaves the time out, whose digits could be those of a tile.
func timeless(_ []string, a slog.Attr) slog.Attr {
	if a.Key == slog.TimeKey {
		return slog.Attr{}
	}
	return a
}

// Which pieces of land are asked for says where somebody lives, so what goes wrong with one is written down without it.
func TestTheLogNeverSaysWhichTile(t *testing.T) {
	down := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusBadGateway)
		_, _ = io.WriteString(w, r.URL.String())
	}))
	defer down.Close()
	tile := geo.TileOf(LatLon{Lat: 38.5, Lon: -68.25}) // at sea
	for _, c := range []struct {
		name, want string
		spoil      func(m *Maps)
	}{
		{"nobody answers", "answered 502", func(*Maps) {}},
		{"a file is no file", "", func(m *Maps) {
			// folders where the files of the tile belong, so that the system's own errors have its name in them
			for _, f := range []string{m.tileFile(tile), m.lotsFile(tile), m.soldFile(tile)} {
				if err := os.MkdirAll(f, 0o755); err != nil {
					t.Fatal(err)
				}
			}
		}},
	} {
		t.Run(c.name, func(t *testing.T) {
			var log strings.Builder
			m := New(Config{Dir: t.TempDir(), Overpass: down.URL, Vector: down.URL + "/{z}/{x}/{y}", Overture: down.URL + "/{theme}", Canopy: down.URL, Terrain: down.URL + "/{z}/{x}/{y}", Lidar: down.URL, Flights: "none", Aerial: "none"}, slog.New(slog.NewTextHandler(&log, &slog.HandlerOptions{ReplaceAttr: timeless})))
			c.spoil(m)
			// not measured there: then what is built on the land is taken out, which needs the map of it
			if err := m.save(m.surveyFile(tile), nil); err != nil {
				t.Fatal(err)
			}
			_, _, _ = m.Ground(tile)
			_ = m.fetchBlock(blockOf(tile), tile, true, false)
			_, _ = m.withShops(tile, nil, false)
			got := log.String()
			t.Log(got)
			if !strings.Contains(got, "the ground as it was measured") || !strings.Contains(got, c.want) {
				t.Fatalf("want a word about the ground, and %q:\n%s", c.want, got)
			}
			b := blockOf(tile)
			for _, no := range []string{tile.String(), b.String(), strconv.Itoa(tile[0]), strconv.Itoa(tile[1]), strconv.Itoa(b[0]), strconv.Itoa(b[1]), "38.", "68.", ".json", m.cfg.Dir} {
				if strings.Contains(got, no) {
					t.Errorf("the log has %q in it:\n%s", no, got)
				}
			}
		})
	}
}
