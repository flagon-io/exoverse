package maps

import (
	"bytes"
	"encoding/binary"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"slices"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/land"
	shape "github.com/flagon-io/exoverse/internal/roofs"
)

// a square of the closest zoom out at sea, where the USGS could have flown
const seaX, seaY = 5006, 6756

// box is an outline in shares of a square.
func boxOf(x, y, w, h float64) []point {
	return []point{{x, y}, {x + w, y}, {x + w, y + h}, {x, y + h}}
}
func footprintOf(tags map[string]any, rings ...[]point) land.Feature {
	return land.Feature{Layer: "building", Type: 3, Tags: tags, Rings: rings}
}
func paintOf(t *testing.T, name string) string {
	t.Helper()
	for _, r := range content.Earth().Roofing {
		if r.Name == name {
			return r.Paint
		}
	}
	t.Fatal("no", name)
	return ""
}

// photo is a picture of the sea with some roofs on it.
func photo(side int, roofs map[string][]point) *shape.Picture {
	p := &shape.Picture{Side: side, Dots: make([]byte, side*side*3)}
	for i := range p.Dots {
		p.Dots[i] = []byte{40, 60, 80}[i%3]
	}
	for paint, q := range roofs {
		var r, g, b byte
		_, _ = fmt.Sscanf(paint, "#%02x%02x%02x", &r, &g, &b)
		for y := int(q[0][1] * float64(side)); y < int(q[2][1]*float64(side)); y++ {
			for x := int(q[0][0] * float64(side)); x < int(q[2][0]*float64(side)); x++ {
				copy(p.Dots[(y*side+x)*3:], []byte{r, g, b})
			}
		}
	}
	return p
}

func TestRoofsGetTheNearestOfOurColors(t *testing.T) {
	white, red, tree, dim, court := boxOf(0.1, 0.1, 0.05, 0.05), boxOf(0.3, 0.1, 0.05, 0.05), boxOf(0.5, 0.1, 0.05, 0.05), boxOf(0.7, 0.1, 0.05, 0.05), boxOf(0.1, 0.5, 0.2, 0.2)
	hole := boxOf(0.15, 0.55, 0.1, 0.1)
	slices.Reverse(hole)
	p := photo(1024, map[string][]point{"#f0f0ee": white, "#96584f": red, "#4f7a35": tree, "#1a1a20": dim, "#7d858f": court})
	tops := topsFrom(p, []land.Feature{
		footprintOf(nil, white, red), // the spare map has many in one
		footprintOf(nil, tree), footprintOf(nil, dim), footprintOf(nil, court, hole),
		footprintOf(map[string]any{"roof_color": "#6688aa"}, boxOf(0.7, 0.5, 0.05, 0.05)),
	})
	for name, c := range map[string]struct {
		q    []point
		want string
	}{
		"white": {white, paintOf(t, "white")}, "red": {red, paintOf(t, "dark red")}, "under a tree": {tree, ""}, "in the shade": {dim, ""},
		"around a yard": {court, paintOf(t, "slate")}, "in the yard": {boxOf(0.16, 0.56, 0.05, 0.05), ""}, "as the map says": {boxOf(0.7, 0.5, 0.05, 0.05), paintOf(t, "blue")},
		"the sea": {boxOf(0.9, 0.9, 0.05, 0.05), ""}, "past the edge": {boxOf(1.1, -0.2, 0.05, 0.05), ""},
	} {
		if got := tops.Over(c.q); got != c.want {
			t.Errorf("%s: %q, not %q", name, got, c.want)
		}
	}
	if back := unrolled(tops.runs()); !bytes.Equal(back.cells, tops.cells) {
		t.Error("they come out different than they went in")
	}
	if (*Tops)(nil).Over(white) != "" {
		t.Error("nothing knows something")
	}
}

func TestWhereSomethingIsOnASquare(t *testing.T) {
	tile := Tile{seaX*block + 1, seaY*block + 2}
	if p := OnSquare(tile, tile.Corner()); max(p[0]-0.25, 0.25-p[0], p[1]-0.5, 0.5-p[1]) > 1e-6 {
		t.Error(p)
	}
}

// flown is a server with pictures, and a map that has one house on the square at sea and on two of those beside it.
func flown(t *testing.T, answer func(w http.ResponseWriter, r *http.Request)) (*Maps, []point) {
	t.Helper()
	s := httptest.NewServer(http.HandlerFunc(answer))
	t.Cleanup(s.Close)
	m := New(Config{Dir: t.TempDir(), Overture: "none", Aerial: s.URL + "/{z}/{y}/{x}"}, slog.New(slog.DiscardHandler))
	q := boxOf(0.25, 0.25, 0.25, 0.25)
	for i := range 4 {
		raw := drawnHouse(q)
		if i == 3 {
			raw = message{}.put(3, word("water"))
		}
		if err := m.save(m.path("quilt", fmt.Sprintf("%d-%d-%d.pbf", Deepest, seaX+i%2, seaY+i/2)), raw); err != nil {
			t.Fatal(err)
		}
	}
	return m, q
}

// drawnHouse is a vector tile with one building on it.
func drawnHouse(q []point) []byte {
	zig := func(v int) uint64 { return uint64(uint32(v<<1) ^ uint32(v>>31)) }
	var cmds []byte
	x, y := 0, 0
	for i, p := range append(slices.Clone(q), point{}) {
		if i == len(q) {
			cmds = binary.AppendUvarint(cmds, 7|1<<3)
			break
		}
		if i == 0 {
			cmds = binary.AppendUvarint(cmds, 1|1<<3)
		}
		if i == 1 {
			cmds = binary.AppendUvarint(cmds, 2|uint64(len(q)-1)<<3)
		}
		u, v := int(p[0]*4096), int(p[1]*4096)
		cmds = binary.AppendUvarint(binary.AppendUvarint(cmds, zig(u-x)), zig(v-y))
		x, y = u, v
	}
	return message{}.put(3, word("building").put(2, message{}.number(3, 3).put(4, cmds)).number(5, 4096).number(15, 2))
}
func redPicture() []byte {
	img := image.NewRGBA(image.Rect(0, 0, aerialSide, aerialSide))
	for i := range img.Bounds().Dx() * img.Bounds().Dy() {
		img.Set(i%aerialSide, i/aerialSide, color.RGBA{0x96, 0x58, 0x4f, 255})
	}
	var out bytes.Buffer
	_ = png.Encode(&out, img)
	return out.Bytes()
}

func TestNearAndFarHaveTheSameRoofs(t *testing.T) {
	var asked []string
	var mu sync.Mutex
	red := redPicture()
	failed := false
	m, q := flown(t, func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		hiccup := !failed
		failed = true
		if !hiccup {
			asked = append(asked, r.URL.Path)
		}
		mu.Unlock()
		if hiccup {
			w.WriteHeader(http.StatusBadGateway)
			return
		}
		_, _ = w.Write(red)
	})
	want := paintOf(t, "dark red")
	tops, known := m.Tops(t.Context(), Tile{seaX * block, seaY * block})
	if got := tops.Over(q); got != want || !known {
		t.Fatalf("near: %q %v", got, known)
	}
	if len(asked) != 16 || !strings.HasPrefix(asked[0], fmt.Sprintf("/%d/", aerialZoom)) {
		t.Errorf("asked for %v", asked)
	}
	// the same square again, from the disk
	if _, known = m.Tops(t.Context(), Tile{seaX*block + 3, seaY * block}); !known || len(asked) != 16 {
		t.Error("asked twice")
	}
	out, whole := m.roofed(nil, Deepest, seaX, seaY)
	if !whole || out[0] != roofsHere || int(binary.LittleEndian.Uint32(out[1:])) != len(out)-5 {
		t.Fatalf("far: %v %v", whole, out[:min(8, len(out))])
	}
	if got := unrolled(out[5:]).Over(q); got != want {
		t.Errorf("far: %q", got)
	}
	// the coarser zoom is made of four of them, and says nothing before it knows all
	if out, whole := m.roofed(nil, housesFrom, seaX/2, seaY/2); !whole && !bytes.Equal(out, []byte{roofsLater}) {
		t.Fatal("half of them")
	}
	for i := range 4 {
		m.Tops(t.Context(), Tile{(seaX + i%2) * block, (seaY + i/2) * block})
	}
	out, whole = m.roofed(nil, housesFrom, seaX/2, seaY/2)
	if !whole || out[0] != roofsHere || !m.Roofed(housesFrom, seaX/2, seaY/2) {
		t.Fatal("not there", out[:1])
	}
	at := 1
	for i := range 4 {
		long := int(binary.LittleEndian.Uint32(out[at:]))
		// nobody built anything on the last one
		if got := unrolled(out[at+4 : at+4+long]).Over(q); (got == want) != (i < 3) {
			t.Errorf("quarter %d: %q", i, got)
		}
		at += 4 + long
	}
}

func TestNoPicturesNoColors(t *testing.T) {
	never := func(w http.ResponseWriter, r *http.Request) { t.Error("asked for", r.URL.Path) }
	at := Tile{seaX * block, seaY * block}
	m, _ := flown(t, never)
	m.cfg.Aerial = "none"
	if tops, known := m.Tops(t.Context(), at); tops != nil || !known {
		t.Error("switched off, and still there")
	}
	m, _ = flown(t, never)
	if tops, known := m.Tops(t.Context(), Tile{geoSea * block, seaY * block}); tops != nil || !known {
		t.Error("nobody of the USGS has been there")
	}
	// enough for today
	m, _ = flown(t, never)
	m.aerials.spend(aerialDay, aerialDay)
	if _, known := m.Tops(t.Context(), at); known || m.there(m.topsFile(seaX, seaY)) {
		t.Error("what wasn't fetched isn't known")
	}
	// past the edge of all pictures there is nothing to know, and that is kept
	m, _ = flown(t, func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusNotFound) })
	if tops, known := m.Tops(t.Context(), at); tops != nil || !known || !m.there(m.topsFile(seaX, seaY)) {
		t.Error("the sea", tops, known)
	}
	// and what broke is asked for another time
	m, _ = flown(t, func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusInternalServerError) })
	if _, known := m.Tops(t.Context(), at); known || m.there(m.topsFile(seaX, seaY)) {
		t.Error("nobody answered, and it is known")
	}
}

// a square in the middle of the Atlantic
const geoSea = 7000

func TestTheFarMapLetsWhoeverIsThereGoFirst(t *testing.T) {
	hold := make(chan struct{})
	m, _ := flown(t, func(w http.ResponseWriter, _ *http.Request) { <-hold; w.WriteHeader(http.StatusNotFound) })
	d := m.desks["aerial"]
	d.mu.Lock()
	for i := range aerialLine {
		d.busy[fmt.Sprint(i)] = &errand{done: make(chan struct{})}
	}
	d.mu.Unlock()
	if m.Roofed(Deepest, seaX, seaY) || m.aerialsWaiting() != aerialLine {
		t.Error("the far map got in line")
	}
	done := make(chan struct{})
	go func() { defer close(done); m.Tops(t.Context(), Tile{seaX * block, seaY * block}) }()
	defer func() { close(hold); <-done }()
	for range 100 {
		if m.aerialsWaiting() > aerialLine {
			return
		}
		time.Sleep(10 * time.Millisecond)
	}
	t.Error("whoever is there didn't")
}
