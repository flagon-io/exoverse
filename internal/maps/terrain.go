package maps

import (
	"bytes"
	"context"
	"encoding/binary"
	"errors"
	"fmt"
	"image"
	"image/png"
	"math"
	"net/url"
	"os"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/telemetry"
	"github.com/flagon-io/exoverse/internal/web"
)

// How high the land is. The elevation is that of the Terrain Tiles on AWS Open Data, free for everybody and without a key.

const (
	wideZoom = 9  // of the mountains
	fineZoom = 14 // and of the hills one drives over
	// under the ice of Antarctica lies rock, far below the sea in places, and up to zoom 10 the service has that one
	iceZoom   = 11
	antarctic = -60 // degrees north
	pngSize   = 256
	earth     = 6_371_000 // meters
	mile      = 1609
	rad       = math.Pi / 180
	// Directions is how many ways one can look at the mountains.
	Directions = 480
)

// bands are from one ridge to the next behind it, in miles.
var bands = []float64{1.5, 5, 13, 42}

// Ridges is the angle over the level, in thousandths of a radian, of the highest land in each direction. Band by band, the closest
// first; clockwise from north.
func Ridges(height func(lat, lon float64) float64, lat, lon float64) [][]int {
	eyes := height(lat, lon) + 2
	ky, kx := 180/math.Pi/earth, 180/math.Pi/earth/math.Cos(lat*rad)
	out := make([][]int, len(bands)-1)
	for b := range out {
		out[b] = make([]int, Directions)
		for i := range out[b] {
			sin, cos := math.Sincos(float64(i) / Directions * math.Pi * 2)
			best := math.Inf(-1)
			for d := bands[b] * mile; d < bands[b+1]*mile; d *= 1.018 {
				h := height(lat+cos*d*ky, lon+sin*d*kx)
				// the earth falls away, and light bends after it a little
				best = max(best, (h-eyes-d*d/(2.33*earth))/d)
			}
			out[b][i] = int(geo.Round(math.Atan(best) * 1000))
		}
	}
	return out
}

// heightmap is one tile of elevation. Its heights are in the colors.
type heightmap struct {
	pix    []byte
	stride int
}

func (h *heightmap) at(x, y int) float64 {
	p := h.pix[y*h.stride+x*4:]
	return float64(p[0])*256 + float64(p[1]) + float64(p[2])/256 - 32768
}
func readHeights(raw []byte) (*heightmap, error) {
	if c, err := png.DecodeConfig(bytes.NewReader(raw)); err != nil || c.Width != pngSize || c.Height != pngSize {
		return nil, web.Broke("that is not what elevation comes in", nil)
	}
	i, err := png.Decode(bytes.NewReader(raw))
	if err != nil {
		return nil, err
	}
	switch i := i.(type) {
	case *image.RGBA:
		return &heightmap{i.Pix, i.Stride}, nil
	case *image.NRGBA:
		return &heightmap{i.Pix, i.Stride}, nil
	}
	return nil, web.Broke("not the kind of picture elevation comes in", nil)
}

// heightsOn keeps the last few in memory, since the pieces of land around a spot are all cut out of the same ones.
func (m *Maps) heightsOn(zoom, x, y int) (*heightmap, error) {
	name := fmt.Sprintf("%d-%d-%d", zoom, x, y)
	from := "memory"
	defer func() { telemetry.Tile("heights", from) }()
	return m.pngs.get(name, func() (*heightmap, error) {
		from = "outside"
		file := m.path("terrain", name+".png")
		if raw, err := m.read(file); err == nil {
			from = "disk"
			return readHeights(raw)
		}
		raw, err := m.get("the elevation service", fmt.Sprintf("%s/%d/%d/%d.png", m.cfg.Terrain, zoom, x, y), 20*time.Second, 4*mb)
		if err != nil {
			return nil, err
		}
		h, err := readHeights(raw)
		if err != nil {
			return nil, err
		}
		return h, m.save(file, raw)
	})
}

// spot is in pixels of the whole map at a zoom, from its northwest corner.
func spot(zoom int, lat, lon float64) (u, v float64) {
	all := float64(int(pngSize) << zoom)
	return (lon + 180) / 360 * all, (1 - math.Asinh(math.Tan(lat*rad))/math.Pi) / 2 * all
}
func over(a, b int) int { return int(math.Floor(float64(a) / float64(b))) }

// sheet is the heights in meters over a piece of the map, by pixel, once the tiles it lies on are there.
func (m *Maps) sheet(zoom, x0, y0, x1, y1 int) (func(u, v int) float64, error) {
	n, wide := 1<<zoom, x1-x0+1
	near := make([]*heightmap, wide*(y1-y0+1))
	errs := make([]error, len(near))
	var all sync.WaitGroup
	for i := range near {
		x, y := x0+i%wide, y0+i/wide
		if y < 0 || y >= n {
			continue
		}
		all.Go(func() { near[i], errs[i] = m.heightsOn(zoom, (x%n+n)%n, y) })
	}
	all.Wait()
	if err := errors.Join(errs...); err != nil {
		return nil, err
	}
	return func(u, v int) float64 {
		x, y := over(u, pngSize), over(v, pngSize)
		if x < x0 || x > x1 || y < y0 || y > y1 || near[(y-y0)*wide+x-x0] == nil {
			return 0
		}
		// the bottom of the sea is no concern of anyone's, and water is level
		return max(-4, near[(y-y0)*wide+x-x0].at(u-x*pngSize, v-y*pngSize))
	}, nil
}
func between(pixel func(u, v int) float64, u, v float64) float64 {
	i, j := int(math.Floor(u)), int(math.Floor(v))
	p, q := u-float64(i), v-float64(j)
	return (pixel(i, j)*(1-p)+pixel(i+1, j)*p)*(1-q) + (pixel(i, j+1)*(1-p)+pixel(i+1, j+1)*p)*q
}

// Horizon is how high the land stands over it in every direction.
func (m *Maps) Horizon(lat, lon float64) ([][]int, error) {
	zoom, wide := wideZoom, 1
	if lat < antarctic {
		zoom, wide = iceZoom, 4 // some 13 miles, which has to do: beyond that the horizon is level
	}
	u, v := spot(zoom, lat, lon)
	x, y := int(u/pngSize), int(v/pngSize)
	pixel, err := m.sheet(zoom, x-wide, y-wide, x+wide, y+wide)
	if err != nil {
		return nil, err
	}
	return Ridges(func(a, o float64) float64 {
		u, v := spot(zoom, a, o)
		return between(pixel, u-0.5, v-0.5)
	}, lat, lon), nil
}

// ---------- the hills one drives over ----------

const (
	piece = 4  // tiles along the side of a piece of land
	steps = 64 // over each
	// PieceRow is how many heights there are along a side.
	PieceRow = piece*steps + 1
	around   = 2 * math.Pi * 6_378_137 // meters around the web map
)

func (m *Maps) surveyFile(t Tile) string {
	return m.path("terrain", fmt.Sprintf("lidar-%d-%d.f32", t[0], t[1]))
}

// survey fetches a piece as the U.S. Geological Survey measured it, mostly with lasers from the air and to a meter: its 3D Elevation
// Program is in the public domain. It takes a while to answer, so whoever comes first gets the coarser land and this once it is here.
func (m *Maps) survey(t Tile) error {
	wide := float64(around) / geo.N
	half := piece * wide / (PieceRow - 1) / 2 // its samples are in the middle of its pixels
	west, north := float64(t[0])*wide-around/2, around/2-float64(t[1])*wide
	q := url.Values{"bbox": {fmt.Sprintf("%f,%f,%f,%f", west-half, north-piece*wide-half, west+piece*wide+half, north+half)}, "bboxSR": {"3857"}, "imageSR": {"3857"}, "size": {fmt.Sprintf("%d,%d", PieceRow, PieceRow)}, "format": {"bsq"}, "pixelType": {"F32"}, "interpolation": {"RSP_BilinearInterpolation"}, "f": {"image"}}
	raw, err := m.get("the elevation survey", m.cfg.Lidar+"?"+q.Encode(), time.Minute, 8*mb)
	if err != nil {
		return err
	}
	if len(raw) < PieceRow*PieceRow*4 {
		return web.Broke("the elevation survey sent something else", nil)
	}
	raw = raw[:PieceRow*PieceRow*4]
	// beyond where it was measured there is nothing, which is also worth remembering
	all := floats(raw)
	good, level := true, true
	for _, h := range all {
		good, level = good && h > -500 && h < 9000, level && h == all[0]
	}
	if !good || level {
		raw = nil
	}
	return m.save(m.surveyFile(t), raw)
}
func floats(raw []byte) []float32 {
	out := make([]float32, len(raw)/4)
	for i := range out {
		out[i] = math.Float32frombits(binary.LittleEndian.Uint32(raw[i*4:]))
	}
	return out
}

// Survey is what is known about the better heights of a piece.
type Survey int

const (
	Coming Survey = iota // nobody has asked for them until now
	Never                // it was not measured there
	Here
)

// Surveyed is the piece as it was surveyed, if it was. Whoever asks first has it fetched.
func (m *Maps) Surveyed(t Tile) ([]float32, Survey, error) {
	if !surveyable(t.Corner()) {
		return nil, Never, nil
	}
	raw, err := m.read(m.surveyFile(t))
	switch {
	case errors.Is(err, os.ErrNotExist):
		if all, how := m.pieced(t); how != Coming {
			return all, how, nil
		}
		gone, stop := context.WithCancel(context.Background())
		stop() // nobody waits
		_ = m.Queue(gone, "lidar", t.String(), func() error { return m.survey(t) })
		return nil, Coming, nil
	case err != nil:
		return nil, Coming, err
	case len(raw) == 0:
		return nil, Never, nil
	}
	return floats(raw), Here, nil
}

// evenly is the piece a tile lies on when they are counted from the corner of the map. Those of a home are counted from the home.
func evenly(t Tile) Tile { return Tile{t[0] / piece * piece, t[1] / piece * piece} }

// Survey has one of the even pieces fetched, for good, and waits for it.
func (m *Maps) Survey(ctx context.Context, t Tile) error {
	t = evenly(t)
	if m.there(m.surveyFile(t)) {
		return nil
	}
	return m.Queue(ctx, "lidar", t.String(), func() error { return m.survey(t) })
}

// pieced is a piece put together from the even ones it lies on, once all of them are here. Never: that one of them wasn't measured.
func (m *Maps) pieced(t Tile) ([]float32, Survey) {
	from := map[Tile][]float32{}
	out := make([]float32, PieceRow*PieceRow)
	for i := range out {
		// a sample on an edge is the same on both sides of it, so the last row never needs one more piece
		u, v := i%PieceRow, i/PieceRow
		at := evenly(Tile{t[0] + min(u, PieceRow-2)/steps, t[1] + min(v, PieceRow-2)/steps})
		all, known := from[at]
		if !known {
			raw, err := m.read(m.surveyFile(at))
			if err != nil {
				return nil, Coming
			}
			if len(raw) != len(out)*4 {
				return nil, Never
			}
			all = floats(raw)
			from[at] = all
		}
		out[i] = all[(v+(t[1]-at[1])*steps)*PieceRow+u+(t[0]-at[0])*steps]
	}
	return out, Here
}

var blur = [][2]float64{{-2, 0.1}, {-1, 0.2}, {0, 0.25}, {1, 0.2}, {2, 0.1}, {-3, 0.075}, {3, 0.075}}

// Relief is the land from the northwest corner of a tile on, in meters, row by row; the last ones belong to the next piece too.
func (m *Maps) Relief(t Tile) ([]float32, error) {
	const each = pngSize >> (geo.Zoom - fineZoom) // pixels in a tile
	u0, v0 := t[0]*each, t[1]*each
	pixel, err := m.sheet(fineZoom, over(u0-3, pngSize), over(v0-3, pngSize), over(u0+piece*each+3, pngSize), over(v0+piece*each+3, pngSize))
	if err != nil {
		return nil, err
	}
	const k = each / steps
	out := make([]float32, PieceRow*PieceRow)
	for i := range out {
		u, v := u0+i%PieceRow*k, v0+i/PieceRow*k
		// the land is measured to a few feet, and roads aren't that bumpy
		sum := 0.0
		for _, a := range blur {
			for _, b := range blur {
				sum += pixel(u+int(a[0]), v+int(b[0])) * a[1] * b[1]
			}
		}
		out[i] = float32(sum)
	}
	return out, nil
}

// Ground is the piece as well as it is known without the survey. bare: that there will be no better one, and what is built on it was
// taken out.
func (m *Maps) Ground(t Tile) (all []float32, bare bool, err error) {
	if _, how, err := m.Surveyed(t); err == nil && how == Never && m.Great() {
		if all, err = m.Bare(t); err == nil {
			return all, true, nil
		}
		m.log.Warn("the ground as it was measured, with what is built on it", "error", web.Kind(err))
	}
	all, err = m.Relief(t)
	return all, false, err
}

// GroundAt is the land at one spot in meters, as a piece of land has it. Not known: that the better survey isn't there.
func (m *Maps) GroundAt(at LatLon, fine bool) (high float64, known bool, err error) {
	u, v := spot(geo.Zoom, at.Lat, at.Lon)
	u, v = u/pngSize, v/pngSize
	t := Tile{int(math.Floor(u)), int(math.Floor(v))}
	var all []float32
	if fine {
		var how Survey
		if all, how, err = m.Surveyed(t); err != nil || how != Here {
			return 0, false, err
		}
	} else if all, _, err = m.Ground(t); err != nil {
		return 0, false, err
	}
	return between(func(i, j int) float64 { return float64(all[j*PieceRow+i]) }, (u-float64(t[0]))*steps, (v-float64(t[1]))*steps), true, nil
}

const squares = 128

// heights are those over one tile of the map at any zoom, in meters, the sea floor too: a row from west to east for each step south,
// edges included. They come out of the picture of the next zoom out, which has a pixel for each of them: the one of its own has four, and
// is as large, so that four squares would take four pictures instead of one.
func (m *Maps) heights(zoom, x, y int) ([]int16, error) {
	if zoom > iceZoom-2 && zoom <= iceZoom && math.Atan(math.Sinh(math.Pi*(1-2*float64(y)/float64(int(1)<<zoom))))/rad < antarctic {
		return m.onIce(zoom, x, y)
	}
	k, left, top := 1, x%2*squares, y%2*squares
	if zoom == 0 {
		k, left, top = pngSize/squares, 0, 0
	}
	t, err := m.heightsOn(max(0, zoom-1), x/2, y/2)
	if err != nil {
		return nil, err
	}
	at := func(i, j int) float64 { return t.at(max(0, min(pngSize-1, i)), max(0, min(pngSize-1, j))) }
	const n = squares + 1
	out := make([]int16, n*n)
	for o := range out {
		// an edge runs between two pixels
		i, j := left+o%n*k, top+o/n*k
		out[o] = int16(geo.Round((at(i, j) + at(i-1, j) + at(i, j-1) + at(i-1, j-1)) / 4))
	}
	return out, nil
}

// onIce is the same where the service only has the rock under the ice at that zoom: put together from closer by.
func (m *Maps) onIce(zoom, x, y int) ([]int16, error) {
	k := 1 << (iceZoom - zoom)
	pixel, err := m.sheet(iceZoom, x*k-1, y*k-1, x*k+k, y*k+k)
	if err != nil {
		return nil, err
	}
	const n = squares + 1
	each := k * pngSize / squares
	out := make([]int16, n*n)
	for o := range out {
		u, v := x*k*pngSize+o%n*each, y*k*pngSize+o/n*each
		out[o] = int16(geo.Round((pixel(u, v) + pixel(u-1, v) + pixel(u, v-1) + pixel(u-1, v-1)) / 4))
	}
	return out, nil
}

// Globe is the whole earth from pole to pole: heights in meters, a row for every direction north, from the date line eastwards. The
// seas are as deep as they are.
func (m *Maps) Globe() ([]int16, error) {
	return m.globe.get("", func() ([]int16, error) {
		const zoom, n, w, h = 2, 4, 1024, 512
		var all [n * n]*heightmap
		var errs [n * n]error
		var wait sync.WaitGroup
		for i := range all {
			wait.Go(func() { all[i], errs[i] = m.heightsOn(zoom, i%n, i/n) })
		}
		wait.Wait()
		if err := errors.Join(errs[:]...); err != nil {
			return nil, err
		}
		out := make([]int16, w*h)
		for i := range out {
			// web maps leave out the poles; what is there goes on from the last of what they have
			lat := max(-85, min(85, 90-(float64(i/w)+0.5)/h*180))
			a, b := spot(zoom, lat, (float64(i%w)+0.5)/w*360-180)
			u, v := max(0, min(n*pngSize-1, int(math.Floor(a)))), max(0, min(n*pngSize-1, int(math.Floor(b))))
			out[i] = int16(max(-32_000, all[v/pngSize*n+u/pngSize].at(u%pngSize, v%pngSize)))
		}
		return out, nil
	})
}
