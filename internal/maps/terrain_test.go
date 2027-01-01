package maps

import (
	"bytes"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"log/slog"
	"math"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
)

// The service has rock under the ice of Antarctica up to zoom 10, far below the sea, and the top of the ice from zoom 11 on.
const (
	rock  = -500
	atSea = -113.8 // a longitude on that coast
)

// ice answers with a slope that rises by a meter every 16 pixels of zoom 11 to the south, and with rock from farther out.
func ice(t *testing.T) (*Maps, func() []string) {
	var mu sync.Mutex
	var asked []string
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var zoom, x, y int
		if _, err := fmt.Sscanf(strings.TrimPrefix(r.URL.Path, "/"), "%d/%d/%d.png", &zoom, &x, &y); err != nil {
			t.Errorf("asked for %s", r.URL.Path)
		}
		mu.Lock()
		asked = append(asked, fmt.Sprintf("%d", zoom))
		mu.Unlock()
		i := image.NewNRGBA(image.Rect(0, 0, pngSize, pngSize))
		for v := range pngSize {
			high := rock
			if zoom >= iceZoom {
				high = (y%8*pngSize + v) / 16
			}
			for u := range pngSize {
				all := high + 32768
				i.Set(u, v, color.NRGBA{R: uint8(all >> 8), G: uint8(all), A: 255})
			}
		}
		var raw bytes.Buffer
		if err := png.Encode(&raw, i); err != nil {
			t.Error(err)
		}
		_, _ = w.Write(raw.Bytes())
	}))
	t.Cleanup(server.Close)
	m := New(Config{Dir: t.TempDir(), Terrain: server.URL}, slog.New(slog.DiscardHandler))
	return m, func() []string { mu.Lock(); defer mu.Unlock(); return asked }
}

func tileAt(zoom int, lat, lon float64) (x, y int) {
	u, v := spot(zoom, lat, lon)
	return int(math.Floor(u / pngSize)), int(math.Floor(v / pngSize))
}

func TestOnIce(t *testing.T) {
	for _, zoom := range []int{iceZoom - 1, iceZoom} {
		t.Run(fmt.Sprintf("zoom %d has the ice, not the rock", zoom), func(t *testing.T) {
			m, asked := ice(t)
			x, y := tileAt(zoom, -74, atSea)
			all, err := m.heights(zoom, x, y)
			if err != nil {
				t.Fatal(err)
			}
			if len(all) != (squares+1)*(squares+1) {
				t.Fatalf("%d heights", len(all))
			}
			for _, z := range asked() {
				if z != fmt.Sprint(iceZoom) {
					t.Errorf("asked for zoom %s", z)
				}
			}
			// where every height comes from, in pixels of zoom 11: between two of them, and in the right row
			k := 1 << (iceZoom - zoom)
			slope := func(v int) float64 { return float64(((v/pngSize)%8*pngSize + v%pngSize) / 16) }
			for o, high := range all {
				v := y*k*pngSize + o/(squares+1)*k*pngSize/squares
				if want := (slope(v) + slope(v-1)) / 2; math.Abs(float64(high)-want) > 0.51 {
					t.Fatalf("height %d is %d, and should be %.1f", o, high, want)
				}
			}
		})
	}
	t.Run("neighbors have the same heights where they meet", func(t *testing.T) {
		m, _ := ice(t)
		x, y := tileAt(iceZoom-1, -74, atSea)
		upper, err := m.heights(iceZoom-1, x, y)
		if err != nil {
			t.Fatal(err)
		}
		lower, err := m.heights(iceZoom-1, x, y+1)
		if err != nil {
			t.Fatal(err)
		}
		for i := range squares + 1 {
			if a, b := upper[squares*(squares+1)+i], lower[i]; a != b {
				t.Fatalf("%d above, and %d below", a, b)
			}
		}
	})
	t.Run("the rest of the earth is as it was", func(t *testing.T) {
		m, asked := ice(t)
		x, y := tileAt(iceZoom, 0, -30)
		if _, err := m.heights(iceZoom, x, y); err != nil {
			t.Fatal(err)
		}
		if got := asked(); len(got) != 1 || got[0] != fmt.Sprint(iceZoom-1) {
			t.Errorf("asked for %v", got)
		}
	})
}

func TestHorizonOnIce(t *testing.T) {
	m, asked := ice(t)
	if _, err := m.Horizon(-74, atSea); err != nil {
		t.Fatal(err)
	}
	for _, z := range asked() {
		if z != fmt.Sprint(iceZoom) {
			t.Fatalf("the horizon is made of zoom %s", z)
		}
	}
}
