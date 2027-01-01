package maps

import (
	"bytes"
	"cmp"
	"compress/zlib"
	"context"
	"encoding/binary"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"slices"
	"strconv"
	"time"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/web"
)

// Where trees really stand and how high they are: the global map of canopy height that Meta and the World Resources Institute made
// from satellite pictures, a meter to a pixel (CC BY 4.0, on AWS Open Data). Its files are huge, but each row can be read by itself, so
// only the rows of a tile are fetched.

// Grown is a tree by its share of the way across a tile, to the east and to the south, and its height in meters.
type Grown [3]float64

const (
	treeSide   = 512 // pixels of a tile
	treeFile   = 7   // zooms between those tiles and the files
	treeKeep   = 6   // tiles on either side that come along in the same rows
	treeLeast  = 3   // meters; anything lower is a shrub, or noise
	treeMost   = 700 // trees on a tile
	treePatien = 12 * time.Second
)

var errForm = web.Broke("the map of trees comes in another form now", nil)

func (m *Maps) treesFile(x, y int) string { return m.path("trees", fmt.Sprintf("%d-%d.json", x, y)) }

// treesIn picks the trees out of a map of heights: the highest spot is one, then the highest that isn't under it, and so on.
func treesIn(high []byte, side int) []Grown {
	// a tree is a lump of many pixels, so a single high one is evened out
	soft := make([]float32, len(high))
	around := func(x, y, r int, see func(k, i, j int)) {
		for j := max(0, y-r); j <= min(side-1, y+r); j++ {
			for i := max(0, x-r); i <= min(side-1, x+r); i++ {
				see(j*side+i, i, j)
			}
		}
	}
	for y := range side {
		for x := range side {
			sum, n := 0, 0
			around(x, y, 1, func(k, _, _ int) { sum += int(high[k]); n++ })
			soft[y*side+x] = float32(float64(sum) / float64(n))
		}
	}
	var order []int
	for k, h := range soft {
		if h < treeLeast {
			continue
		}
		top := true
		around(k%side, k/side, 1, func(o, _, _ int) { top = top && soft[o] <= h })
		if top {
			order = append(order, k)
		}
	}
	slices.SortStableFunc(order, func(a, b int) int { return cmp.Compare(soft[b], soft[a]) })
	under := make([]bool, len(high))
	out := []Grown{}
	for _, k := range order {
		if under[k] {
			continue
		}
		x, y, h := k%side, k/side, float64(soft[k])
		out = append(out, Grown{(float64(x) + 0.5) / float64(side), (float64(y) + 0.5) / float64(side), geo.Round(h*10) / 10})
		if len(out) >= treeMost {
			break
		}
		r := int(geo.Round(2.4 + h*0.28))
		around(x, y, r, func(o, i, j int) {
			if math.Hypot(float64(i-x), float64(j-y)) <= float64(r) {
				under[o] = true
			}
		})
	}
	return out
}

func quad(x, y, zoom int) string {
	out := make([]byte, zoom)
	for i := range out {
		at := zoom - 1 - i
		out[i] = '0' + byte(x>>at&1+2*(y>>at&1))
	}
	return string(out)
}

func (m *Maps) fetchTrees(t Tile) error {
	const who = "the map of trees"
	x, y := t[0], t[1]
	fx, fy := x>>treeFile, y>>treeFile
	url := m.cfg.Canopy + "/" + quad(fx, fy, geo.Zoom-treeFile) + ".tif"
	part := func(from, to uint64) ([]byte, error) {
		if to <= from || to-from > 60e6 {
			return nil, errForm
		}
		ctx, stop := context.WithTimeout(context.Background(), 30*time.Second)
		defer stop()
		r, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
		if err != nil {
			return nil, err
		}
		r.Header.Set("Range", "bytes="+strconv.FormatUint(from, 10)+"-"+strconv.FormatUint(to-1, 10))
		return m.send(who, r, int64(to-from), http.StatusPartialContent)
	}
	const wide = treeSide << treeFile
	row := uint64(y-fy<<treeFile) * treeSide
	var tiles []int
	for n := x - treeKeep; n <= x+treeKeep; n++ {
		if n>>treeFile == fx {
			tiles = append(tiles, n)
		}
	}
	head, err := part(0, 372)
	if no, ok := errors.AsType[*status](err); ok && (no.code == http.StatusNotFound || no.code == http.StatusForbidden) {
		// open sea has no file
		for _, n := range tiles {
			if err := m.saveJSON(m.treesFile(n, y), []Grown{}); err != nil {
				return err
			}
		}
		return nil
	}
	if err != nil {
		return err
	}
	// a BigTIFF with a strip for every row, packed with deflate after taking each pixel from the next
	type tag struct{ count, value uint64 }
	le, tags := binary.LittleEndian, map[uint16]tag{}
	if len(head) < 24 || string(head[:2]) != "II" || le.Uint16(head[2:]) != 43 {
		return errForm
	}
	p := le.Uint64(head[8:])
	if p > uint64(len(head)-8) {
		return errForm
	}
	n := le.Uint64(head[p:])
	for p += 8; uint64(len(tags)) < n && p+20 <= uint64(len(head)); p += 20 {
		v := le.Uint64(head[p+12:])
		if le.Uint16(head[p+2:]) == 3 {
			v = uint64(le.Uint16(head[p+12:]))
		}
		tags[le.Uint16(head[p:])] = tag{le.Uint64(head[p+4:]), v}
	}
	if tags[256].value != wide || tags[278].value != 1 || tags[259].value != 8 || tags[273].count != wide || tags[279].count != wide {
		return errForm
	}
	starts, err := part(tags[273].value+row*8, tags[273].value+(row+treeSide)*8)
	if err != nil {
		return err
	}
	sizes, err := part(tags[279].value+row*8, tags[279].value+(row+treeSide)*8)
	if err != nil {
		return err
	}
	if len(starts) < treeSide*8 || len(sizes) < treeSide*8 {
		return errForm
	}
	from, to := uint64(math.MaxUint64), uint64(0)
	for i := range treeSide {
		a, l := le.Uint64(starts[i*8:]), le.Uint64(sizes[i*8:])
		if a > 1<<50 || l > 1<<30 {
			return errForm
		}
		from, to = min(from, a), max(to, a+l)
	}
	all, err := part(from, to)
	if err != nil {
		return err
	}
	if uint64(len(all)) < to-from {
		return errForm
	}
	cut := make([][]byte, len(tiles))
	for i := range cut {
		cut[i] = make([]byte, treeSide*treeSide)
	}
	line := make([]byte, wide)
	for i := range treeSide {
		a, l := le.Uint64(starts[i*8:])-from, le.Uint64(sizes[i*8:])
		z, err := zlib.NewReader(bytes.NewReader(all[a : a+l]))
		if err != nil {
			return errForm
		}
		if _, err := io.ReadFull(z, line); err != nil {
			return errForm
		}
		if tags[317].value == 2 {
			for k := 1; k < wide; k++ {
				line[k] += line[k-1]
			}
		}
		for k, n := range tiles {
			at := (n - fx<<treeFile) * treeSide
			copy(cut[k][i*treeSide:], line[at:at+treeSide])
		}
	}
	for k, n := range tiles {
		if err := m.saveJSON(m.treesFile(n, y), treesIn(cut[k], treeSide)); err != nil {
			return err
		}
	}
	return nil
}

// Trees are those on a tile. Unknown: nobody can tell now.
func (m *Maps) Trees(ctx context.Context, t Tile) (all []Grown, known bool) {
	file := m.treesFile(t[0], t[1])
	if !m.there(file) {
		ctx, stop := context.WithTimeout(ctx, treePatien)
		defer stop()
		if m.Queue(ctx, "canopy", t.String(), func() error {
			if m.there(file) {
				return nil
			}
			return m.fetchTrees(t)
		}) != nil {
			return nil, false
		}
	}
	all, err := loadJSON[[]Grown](m, file)
	return all, err == nil
}
