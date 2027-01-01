package maps

import (
	"bytes"
	"context"
	"encoding/binary"
	"errors"
	"fmt"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"math"
	"net/http"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/land"
	shape "github.com/flagon-io/exoverse/internal/roofs"
	"github.com/flagon-io/exoverse/internal/web"
)

// What color roofs have, out of the pictures that the USGS takes from the air (public domain). They are fetched by whole tiles the first
// time somebody comes by, held against the outlines of the buildings, and thrown away again: what is kept is which of our own colors
// (content.Roofing) comes closest, for each building, and nothing of the picture. The houses close by and the squares of the far map both
// take their colors from here, so that a roof has the same one wherever it is seen from.

const (
	aerialWho   = "the pictures from the air"
	aerialTiles = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}"
	aerialRules = 1                    // one more whenever they are read in another way
	aerialZoom  = 16                   // the closest there are
	aerialSide  = 256                  // dots along a tile
	aerialDay   = 7000                 // squares from midnight to midnight: at some 400 KB each not quite three gigabytes
	aerialLine  = 18                   // squares that may wait before the far map asks for no more
	aerialAgain = 365 * 24 * time.Hour // before a square looks for newer ones
	topCells    = 512                  // along a square, as in src/rules/earth/roofing.ts
)

// Tops says which roof lies where on a square of the closest zoom: for each cell the place of its color in content.Roofing, from 1, or 0.
type Tops struct{ cells []byte }

// topped is how that is kept.
type topped struct {
	Rules int    `json:"rules"`
	When  int64  `json:"when"` // in days
	Runs  []byte `json:"runs,omitempty"`
}

func topsName(x, y int) string           { return fmt.Sprintf("%d-%d-%d", Deepest, x, y) }
func (m *Maps) topsFile(x, y int) string { return m.path("aerial", topsName(x, y)+".json") }
func (m *Maps) aerialOver(at LatLon) bool {
	return m.cfg.Aerial != "none" && inScans(at) && at.Lat < 50 // those of Alaska are too coarse
}
func squareCorner(x, y int) LatLon { return Tile{x * block, y * block}.Corner() }
func topsDesk(x, y int) string     { return [3]string{"aerial", "aerial 2", "aerial 3"}[(x+y)%3] }
func row(v float64) int            { return min(topCells, max(0, int(math.Ceil(v*topCells-0.5)))) }
func painted(no int) string        { return content.Earth().Roofing[no-1].Paint }
func toneOf(hex string) (t shape.Tone, ok bool) {
	n, err := strconv.ParseUint(strings.TrimPrefix(hex, "#"), 16, 24)
	return shape.ToneOf(byte(n>>16), byte(n>>8), byte(n)), err == nil && len(hex) == 7
}

// budget is what may be fetched from midnight to midnight.
type budget struct {
	mu   sync.Mutex
	day  int64
	used int64
}

// spend is whether there is something left of today.
func (b *budget) spend(n, most int64) bool {
	b.mu.Lock()
	defer b.mu.Unlock()
	if d := today(); d != b.day {
		b.day, b.used = d, 0
	}
	if b.used+n > most {
		return false
	}
	b.used += n
	return true
}

var (
	errEnough    = web.Broke("enough pictures for today", nil)
	errNoPicture = errors.New("no picture")
)

const (
	farthestRoof = 0.2 // from the nearest of our colors: then it is none
	// how long a square of the far map waits for its roofs: long enough to read what is there. What has to be fetched first comes later
	roofsWait   = 300 * time.Millisecond
	aerialPause = 500 * time.Millisecond // before a tile is asked for once more
)

// across goes over the cells whose middle is inside some rings, by even and odd. The rings are shares of the square.
func across(rings [][]point, see func(k int)) {
	low, high := math.Inf(1), math.Inf(-1)
	for _, q := range rings {
		for _, p := range q {
			low, high = min(low, p[1]), max(high, p[1])
		}
	}
	var cuts []float64
	for j := row(low); j < row(high); j++ {
		v := (float64(j) + 0.5) / topCells
		cuts = cuts[:0]
		for _, q := range rings {
			for i, a := range q {
				if b := q[(i+1)%len(q)]; (a[1] > v) != (b[1] > v) {
					cuts = append(cuts, a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]))
				}
			}
		}
		slices.Sort(cuts)
		for k := 0; k+1 < len(cuts); k += 2 {
			for i := row(cuts[k]); i < row(cuts[k+1]); i++ {
				see(j*topCells + i)
			}
		}
	}
}

// midCell is the one under the middle of a ring, for what is smaller than a cell.
func midCell(q []point) (int, bool) {
	var x, y float64
	for _, p := range q {
		x, y = x+p[0], y+p[1]
	}
	i, j := int(math.Floor(x/float64(len(q))*topCells)), int(math.Floor(y/float64(len(q))*topCells))
	return j*topCells + i, i >= 0 && j >= 0 && i < topCells && j < topCells
}

// Over is the color of the roof under an outline, or nothing where nobody knows: the one that most of its cells have. The browser asks the
// same way for the far map (roofOver in src/rules/earth/roofing.ts).
func (t *Tops) Over(ring []point) string {
	if t == nil || len(ring) < 3 {
		return ""
	}
	var many [256]int
	across([][]point{ring}, func(k int) { many[t.cells[k]]++ })
	best := 0
	for i := 1; i < len(many); i++ {
		if many[i] > 0 && (best == 0 || many[i] > many[best]) {
			best = i
		}
	}
	if best == 0 {
		if k, ok := midCell(ring); ok {
			best = int(t.cells[k])
		}
	}
	if best == 0 || best > len(content.Earth().Roofing) {
		return ""
	}
	return painted(best)
}

// Runs packs them: how many in a row, less one, and which.
func (t *Tops) runs() []byte {
	var out []byte
	for i := 0; i < len(t.cells); {
		n := 1
		for n < 256 && i+n < len(t.cells) && t.cells[i+n] == t.cells[i] {
			n++
		}
		out = append(out, byte(n-1), t.cells[i])
		i += n
	}
	return out
}
func unrolled(runs []byte) *Tops {
	t := &Tops{cells: make([]byte, topCells*topCells)}
	at := 0
	for i := 0; i+1 < len(runs) && at < len(t.cells); i += 2 {
		to := min(len(t.cells), at+int(runs[i])+1)
		for ; at < to; at++ {
			t.cells[at] = runs[i+1]
		}
	}
	return t
}

// footprints are the buildings on a square, by their outlines and what the map says the color of their roof is.
func (m *Maps) footprints(x, y int) ([]land.Feature, error) {
	if m.Great() {
		if all, err := m.features("buildings", closest, x, y); err == nil || !m.Spare() {
			return all, err
		}
	}
	raw, err := m.drawn(Deepest, x, y)
	if err != nil {
		return nil, err
	}
	return land.Features(raw)
}

// pictured is the square as it looks from the air, or nil where there is no picture.
func (m *Maps) pictured(x, y int) (*shape.Picture, error) {
	const many = 1 << (aerialZoom - Deepest)
	p := &shape.Picture{Side: many * aerialSide, Dots: make([]byte, many*aerialSide*many*aerialSide*3)}
	var bad [many * many]error
	var wait sync.WaitGroup
	seats := make(chan struct{}, 6)
	for n := range many * many {
		wait.Go(func() {
			seats <- struct{}{}
			defer func() { <-seats }()
			i, j := n%many, n/many
			from := strings.NewReplacer("{z}", strconv.Itoa(aerialZoom), "{x}", strconv.Itoa(x*many+i), "{y}", strconv.Itoa(y*many+j)).Replace(m.cfg.Aerial)
			raw, err := m.get(aerialWho, from, 20*time.Second, 2*mb)
			if no, is := errors.AsType[*status](err); is && no.code >= http.StatusInternalServerError {
				// it has a bad moment now and then, and the other fifteen would be for nothing
				time.Sleep(aerialPause)
				raw, err = m.get(aerialWho, from, 20*time.Second, 2*mb)
			}
			if err != nil {
				bad[n] = err
				return
			}
			img, _, err := image.Decode(bytes.NewReader(raw))
			if err != nil || img.Bounds().Dx() != aerialSide || img.Bounds().Dy() != aerialSide {
				bad[n] = errNoPicture
				return
			}
			at := img.Bounds().Min
			for v := range aerialSide {
				k := ((j*aerialSide+v)*p.Side + i*aerialSide) * 3
				for u := range aerialSide {
					r, g, b, _ := img.At(at.X+u, at.Y+v).RGBA()
					p.Dots[k], p.Dots[k+1], p.Dots[k+2] = byte(r>>8), byte(g>>8), byte(b>>8)
					k += 3
				}
			}
		})
	}
	wait.Wait()
	none := 0
	for _, err := range bad {
		if no, is := errors.AsType[*status](err); is && no.code == http.StatusNotFound {
			none++ // the sea, or another country
		} else if err != nil {
			return nil, err
		}
	}
	if none == len(bad) {
		return nil, nil
	}
	return p, nil
}

// roofing are our colors as they look from the air, and as they are painted.
var roofing = sync.OnceValues(func() (seen, paint [][]shape.Tone) {
	for _, r := range content.Earth().Roofing {
		var all []shape.Tone
		for _, s := range r.Seen {
			t, _ := toneOf(s)
			all = append(all, t)
		}
		t, _ := toneOf(r.Paint)
		seen, paint = append(seen, all), append(paint, []shape.Tone{t})
	}
	return
})

// topsFrom gives each building the color of ours that comes closest to what the map says, or else to what the picture shows.
func topsFrom(p *shape.Picture, all []land.Feature) *Tops {
	seen, paint := roofing()
	t := &Tops{cells: make([]byte, topCells*topCells)}
	for i := range all {
		f := &all[i]
		if f.Layer != "building" || f.Type != 3 || len(f.Rings) == 0 {
			continue
		}
		if deep, _ := f.Tags["is_underground"].(bool); deep {
			continue
		}
		// one after the other: the spare map has many houses in one, and what runs the other way around is a hole in the one before
		for from := 0; from < len(f.Rings); {
			to := from + 1
			for to < len(f.Rings) && twice(f.Rings[to]) < 0 {
				to++
			}
			rings := f.Rings[from:to]
			from = to
			if len(rings[0]) < 3 {
				continue
			}
			no := -1
			if said, ok := toneOf(land.ColorOf(f.Text("roof_color"))); ok {
				no = shape.Nearest(said, paint, math.Inf(1))
			} else if p != nil {
				dots := make([][]point, len(rings))
				for j, q := range rings {
					dots[j] = make([]point, len(q))
					for k, c := range q {
						dots[j][k] = point{c[0] * float64(p.Side), c[1] * float64(p.Side)}
					}
				}
				if tone, ok := p.Look(dots); ok {
					no = shape.Nearest(tone, seen, farthestRoof)
				}
			}
			if no < 0 {
				continue
			}
			some := false
			across(rings, func(k int) { t.cells[k], some = byte(no+1), true })
			if k, ok := midCell(rings[0]); ok && !some {
				t.cells[k] = byte(no + 1)
			}
		}
	}
	return t
}

func (m *Maps) fetchTops(x, y int) error {
	all, err := m.footprints(x, y)
	if err != nil {
		return err
	}
	out := topped{Rules: aerialRules, When: today()}
	if len(all) > 0 {
		if !m.aerials.spend(1, aerialDay) {
			return errEnough
		}
		p, err := m.pictured(x, y)
		if err != nil {
			return err
		}
		if t := topsFrom(p, all); bytes.ContainsFunc(t.cells, func(r rune) bool { return r != 0 }) {
			out.Runs = t.runs()
		}
	}
	if err := m.saveJSON(m.topsFile(x, y), out); err != nil {
		return err
	}
	m.tops.forget(topsName(x, y))
	return nil
}

// keptTops is what is known of a square already.
func (m *Maps) keptTops(x, y int) (*topped, bool) {
	t, err := m.tops.get(topsName(x, y), func() (*topped, error) {
		t, err := loadJSON[*topped](m, m.topsFile(x, y))
		if err == nil && (t == nil || t.Rules != aerialRules) {
			err = errNoPicture
		}
		return t, err
	})
	return t, err == nil
}

// roofsOn is what there is to know about the roofs of a square, packed. Known says whether there is an answer now; while there is none it is
// on its way, unless it failed, and then it comes some other time. far: it is for the far map, which looks at hundreds of them at once. That
// one takes its turn, or whoever stands in a street would wait for the other end of the state.
func (m *Maps) roofsOn(ctx context.Context, x, y int, far bool) (runs []byte, known bool) {
	if !m.aerialOver(squareCorner(x, y)) {
		return nil, true
	}
	t, ok := m.keptTops(x, y)
	fetch := func() error { return m.fetchTops(x, y) }
	if !ok {
		if far && m.aerialsWaiting() >= aerialLine {
			return nil, false
		}
		if err := m.Queue(ctx, topsDesk(x, y), topsName(x, y), fetch); err != nil {
			return nil, false
		}
		if t, ok = m.keptTops(x, y); !ok {
			return nil, false
		}
	} else if time.Duration(today()-t.When)*24*time.Hour > aerialAgain {
		go func() { _ = m.Queue(context.Background(), topsDesk(x, y), topsName(x, y), fetch) }()
	}
	return t.Runs, true
}

func (m *Maps) aerialsWaiting() (n int) {
	for _, name := range []string{"aerial", "aerial 2", "aerial 3"} {
		d := m.desks[name]
		d.mu.Lock()
		n += len(d.busy)
		d.mu.Unlock()
	}
	return
}

// Tops are the roofs of the square that a tile is on. Nil if nothing is known about any of them; known is whether that is the last word.
func (m *Maps) Tops(ctx context.Context, t Tile) (tops *Tops, known bool) {
	runs, known := m.roofsOn(ctx, t[0]/block, t[1]/block, false)
	if len(runs) == 0 {
		return nil, known
	}
	return unrolled(runs), known
}

// OnSquare is where something is on the square of a tile, in shares of it.
func OnSquare(t Tile, at LatLon) point {
	u, v := spot(Deepest, at.Lat, at.Lon)
	return point{u/pngSize - float64(t[0]/block), v/pngSize - float64(t[1]/block)}
}

// How much a square of the far map says about its roofs.
const (
	roofsNone  = 0 // there are none, or nobody knows about any
	roofsHere  = 1
	roofsLater = 2 // some are on their way: ask again
)

// roofsUnder are the roofs of the squares of the closest zoom that a square consists of, and whether there is an answer for all of them.
func (m *Maps) roofsUnder(z, x, y int, patience time.Duration) (each [][]byte, whole bool) {
	n := 1 << (Deepest - z)
	each = make([][]byte, n*n)
	known := make([]bool, n*n)
	ctx, stop := context.WithTimeout(context.Background(), patience)
	defer stop()
	var wait sync.WaitGroup
	for i := range each {
		wait.Go(func() { each[i], known[i] = m.roofsOn(ctx, x*n+i%n, y*n+i/n, true) })
	}
	wait.Wait()
	return each, !slices.Contains(known, false)
}

// Roofed is whether a square that had to wait for its roofs has them by now, for whoever would only like to have it again then.
func (m *Maps) Roofed(z, x, y int) bool {
	if z < housesFrom || z > Deepest {
		return true
	}
	_, whole := m.roofsUnder(z, x, y, 20*time.Millisecond)
	return whole
}

// roofed adds the roofs to a square: how much it says, and for each of the squares of the closest zoom under it how many bytes there are, and
// those. whole is whether that is all there will be.
func (m *Maps) roofed(out []byte, z, x, y int) (all []byte, whole bool) {
	each, whole := m.roofsUnder(z, x, y, roofsWait)
	if !whole {
		// all at once or not at all: a square changes its color no more than once
		return append(out, roofsLater), false
	}
	mark := byte(roofsNone)
	for i := range each {
		if len(each[i]) > 0 {
			mark = roofsHere
		}
	}
	out = append(out, mark)
	if mark == roofsHere {
		for _, runs := range each {
			out = append(binary.LittleEndian.AppendUint32(out, uint32(len(runs))), runs...)
		}
	}
	return out, true
}
