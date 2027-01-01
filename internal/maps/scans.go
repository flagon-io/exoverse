package maps

import (
	"cmp"
	"context"
	"encoding/json/v2"
	"errors"
	"fmt"
	"math"
	"net/http"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/laz"
	shape "github.com/flagon-io/exoverse/internal/roofs"
	"github.com/flagon-io/exoverse/internal/web"
)

// How high buildings really are and where they step back, out of the laser scans of the USGS (3DEP, public domain). Each survey is cut
// into pieces, coarse ones for all of it and finer ones for each corner (Entwine geo.Point Tiles), so that a tile of ours takes a few of
// them. They are fetched the first time somebody comes by, read, and thrown away again: what is kept are some numbers for each building.

const (
	scanWho    = "the laser survey"
	scanIndex  = "https://raw.githubusercontent.com/hobuinc/usgs-lidar/master/boundaries/resources.geojson"
	scanRules  = 1                    // one more whenever they are read in another way
	scanFine   = 0.95                 // meters between two points: finer pieces than that are left where they are
	scanPieces = 160                  // for a tile
	scanBytes  = 24 * mb              // for a tile
	scanDay    = 4 << 30              // bytes from midnight to midnight, for all of them
	scanFresh  = 60 * 24 * time.Hour  // before the list of surveys is asked for again
	scanAgain  = 120 * 24 * time.Hour // before a tile looks for a newer flight
	scanMargin = 90                   // feet around a tile, for the ground at its houses
	webRadius  = 6378137.0            // the radius that web maps reckon with, in meters
	feet       = 1 / 0.3048
)

// flight is a survey: where it was flown, when, and where its pieces are. Over: outlines, each as lon and lat in turns.
type flight struct {
	Name string      `json:"name"`
	URL  string      `json:"url"`
	Year int         `json:"year"`
	Over [][]float64 `json:"over"`
}

// Scanned are the buildings of a tile as the laser saw them, by their number on the map. Year is when that was.
type Scanned struct {
	Rules int                   `json:"rules"`
	From  string                `json:"from,omitzero"`
	Year  int                   `json:"year,omitzero"`
	When  int64                 `json:"when"` // in days
	All   map[string][]ScanStep `json:"all,omitempty"`
}

// ScanStep is a part of a building that ends at one height, in feet on the plan of its tile, unturned.
type ScanStep struct {
	Outline []geo.Point `json:"outline,omitempty"` // nothing for all of the building
	From    float64     `json:"from,omitzero"`
	High    float64     `json:"high"`
	Roof    string      `json:"roof,omitzero"`
}

func (m *Maps) scanFile(t Tile) string { return m.path("roofs", t.String()+".json") }
func (m *Maps) flightsFile() string    { return m.path("flights.json") }

type scans struct {
	budget
	mu   sync.Mutex
	all  []flight
	when time.Time
}

var (
	aYear = regexp.MustCompile(`(?:19|20)\d\d`)
	order = regexp.MustCompile(`_[A-D](\d\d)$`) // the year the money was from, for newer ones
)

// flownIn is the year in the name of a survey. Some name the year it was handed in as well, which is never before it was flown.
func flownIn(name string) (year int) {
	for _, s := range aYear.FindAllString(name, -1) {
		if y, _ := strconv.Atoi(s); y >= 1998 && y <= time.Now().Year() && (year == 0 || y < year) {
			year = y
		}
	}
	if o := order.FindStringSubmatch(name); year == 0 && o != nil {
		y, _ := strconv.Atoi(o[1])
		year = 2000 + y
	}
	return
}

// readFlights reads the outlines of all surveys, to some 100 meters.
func readFlights(raw []byte) ([]flight, error) {
	var in struct {
		Features []struct {
			Properties struct {
				Name string `json:"name"`
				URL  string `json:"url"`
			} `json:"properties"`
			Geometry struct {
				Type        string          `json:"type"`
				Coordinates [][][][]float64 `json:"coordinates"`
			} `json:"geometry"`
		} `json:"features"`
	}
	if err := json.Unmarshal(raw, &in); err != nil {
		return nil, web.Broke("the list of laser surveys comes in another form now", nil)
	}
	var out []flight
	for _, f := range in.Features {
		if !strings.HasPrefix(f.Properties.URL, "https://") || !strings.HasSuffix(f.Properties.URL, "/ept.json") {
			continue
		}
		o := flight{Name: f.Properties.Name, URL: strings.TrimSuffix(f.Properties.URL, "ept.json"), Year: flownIn(f.Properties.Name)}
		for _, p := range f.Geometry.Coordinates {
			if len(p) == 0 {
				continue
			}
			var ring []float64
			for _, c := range p[0] {
				if len(c) < 2 {
					continue
				}
				x, y := geo.Round(c[0]*1000)/1000, geo.Round(c[1]*1000)/1000
				if n := len(ring); n == 0 || ring[n-2] != x || ring[n-1] != y {
					ring = append(ring, x, y)
				}
			}
			if len(ring) >= 6 {
				o.Over = append(o.Over, ring)
			}
		}
		if len(o.Over) > 0 {
			out = append(out, o)
		}
	}
	if len(out) == 0 {
		return nil, web.Broke("the list of laser surveys is empty", nil)
	}
	return out, nil
}
func (f *flight) covers(at LatLon) bool {
	for _, ring := range f.Over {
		in := false
		for i, j := 0, len(ring)-2; i < len(ring); i, j = i+2, i {
			if (ring[i+1] > at.Lat) != (ring[j+1] > at.Lat) && at.Lon < (ring[j]-ring[i])*(at.Lat-ring[i+1])/(ring[j+1]-ring[i+1])+ring[i] {
				in = !in
			}
		}
		if in {
			return true
		}
	}
	return false
}

// flights are all surveys, from the disk if somebody asked not long ago. An old list is better than none.
func (m *Maps) flights() ([]flight, error) {
	m.scans.mu.Lock()
	defer m.scans.mu.Unlock()
	if m.scans.all != nil && time.Since(m.scans.when) < scanFresh {
		return m.scans.all, nil
	}
	type list struct {
		When int64    `json:"when"`
		All  []flight `json:"all"`
	}
	old, err := loadJSON[list](m, m.flightsFile())
	if err != nil || time.Duration(today()-old.When)*24*time.Hour > scanFresh {
		raw, err := m.get("the list of laser surveys", m.cfg.Flights, time.Minute, 64*mb)
		if err == nil {
			var all []flight
			if all, err = readFlights(raw); err == nil {
				old = list{today(), all}
				err = m.saveJSON(m.flightsFile(), old)
			}
		}
		if err != nil && old.All == nil {
			return nil, err
		}
	}
	m.scans.all, m.scans.when = old.All, time.Now()
	return old.All, nil
}

// flightsOver are the surveys that saw all of a tile, the newest first.
func (m *Maps) flightsOver(t Tile) ([]flight, error) {
	all, err := m.flights()
	if err != nil {
		return nil, err
	}
	var out []flight
	for _, f := range all {
		sees := true
		for _, c := range []Tile{t, {t[0] + 1, t[1]}, {t[0], t[1] + 1}, {t[0] + 1, t[1] + 1}} {
			sees = sees && f.covers(c.Corner())
		}
		if sees {
			out = append(out, f)
		}
	}
	slices.SortStableFunc(out, func(a, b flight) int { return cmp.Compare(b.Year, a.Year) })
	return out, nil
}

var errNoScan = errors.New("no scan")

// cube is what a survey is cut out of, in the meters of a web map.
type cube struct {
	Bounds [6]float64 `json:"bounds"`
	Span   float64    `json:"span"`
	Type   string     `json:"dataType"`
	SRS    struct {
		Horizontal string `json:"horizontal"`
	} `json:"srs"`
}

func onWeb(at LatLon) (x, y float64) {
	return at.Lon * math.Pi / 180 * webRadius, math.Log(math.Tan(math.Pi/4+at.Lat*math.Pi/360)) * webRadius
}
func offWeb(x, y float64) LatLon {
	return LatLon{Lat: (2*math.Atan(math.Exp(y/webRadius)) - math.Pi/2) * 180 / math.Pi, Lon: x / webRadius * 180 / math.Pi}
}

type node [4]int // how deep, and which one to the east, north and up

func (n node) String() string { return fmt.Sprintf("%d-%d-%d-%d", n[0], n[1], n[2], n[3]) }

// piecesOver are those of a survey over a tile, from the coarse to the fine.
func (m *Maps) piecesOver(f flight, c cube, low, high geo.Point, deep int) ([]node, error) {
	wide := c.Bounds[3] - c.Bounds[0]
	lists := map[string]int{}
	load := func(root node) error {
		raw, err := m.lists.get(f.URL+root.String(), func() ([]byte, error) {
			return m.get(scanWho, f.URL+"ept-hierarchy/"+root.String()+".json", 30*time.Second, 32*mb)
		})
		if err != nil {
			return err
		}
		var more map[string]int
		if err := json.Unmarshal(raw, &more); err != nil {
			return web.Broke(scanWho+" sent something else", nil)
		}
		for k, n := range more {
			lists[k] = n
		}
		return nil
	}
	if err := load(node{}); err != nil {
		return nil, err
	}
	var out []node
	for line := []node{{}}; len(line) > 0; {
		n := line[0]
		line = line[1:]
		count, ok := lists[n.String()]
		if ok && count < 0 {
			if err := load(n); err != nil {
				return nil, err
			}
			count = lists[n.String()]
		}
		if !ok || count <= 0 {
			continue
		}
		out = append(out, n)
		if n[0] == deep {
			continue
		}
		side := wide / float64(int(2)<<n[0])
		for i := range 8 {
			k := node{n[0] + 1, n[1]*2 + i&1, n[2]*2 + i>>1&1, n[3]*2 + i>>2}
			x, y := c.Bounds[0]+float64(k[1])*side, c.Bounds[1]+float64(k[2])*side
			if x < high[0] && x+side > low[0] && y < high[1] && y+side > low[1] {
				line = append(line, k)
			}
		}
	}
	return out, nil
}

// scanOf reads what a survey has over a tile.
func (m *Maps) scanOf(f flight, t Tile, all []geo.Point) (*shape.Field, error) {
	raw, err := m.lists.get(f.URL, func() ([]byte, error) { return m.get(scanWho, f.URL+"ept.json", 30*time.Second, 4*mb) })
	if err != nil {
		return nil, err
	}
	var c cube
	if err := json.Unmarshal(raw, &c); err != nil || c.Type != "laszip" || c.SRS.Horizontal != "3857" || c.Span <= 0 || c.Bounds[3] <= c.Bounds[0] {
		return nil, errNoScan
	}
	frame := t.Frame(0)
	low, high := geo.Point{math.Inf(1), math.Inf(1)}, geo.Point{math.Inf(-1), math.Inf(-1)}
	for _, p := range all {
		for _, off := range []geo.Point{{-scanMargin, -scanMargin}, {scanMargin, scanMargin}, {-scanMargin, scanMargin}, {scanMargin, -scanMargin}} {
			x, y := onWeb(frame.ToEarth(geo.Point{p[0] + off[0], p[1] + off[1]}))
			low, high = geo.Point{min(low[0], x), min(low[1], y)}, geo.Point{max(high[0], x), max(high[1], y)}
		}
	}
	real := math.Cos(t.Corner().Lat * math.Pi / 180)
	deep := max(0, int(math.Ceil(math.Log2((c.Bounds[3]-c.Bounds[0])/c.Span*real/scanFine))))
	pieces, err := m.piecesOver(f, c, low, high, deep)
	if err != nil {
		return nil, err
	}
	if len(pieces) == 0 {
		return nil, errNoScan
	}
	if len(pieces) > scanPieces {
		pieces = pieces[:scanPieces]
	}
	// from the web map to the plan it is a straight line, over so short a way
	origin := frame.ToPlan(offWeb(low[0], low[1]))
	right, up := frame.ToPlan(offWeb(high[0], low[1])), frame.ToPlan(offWeb(low[0], high[1]))
	w, h := high[0]-low[0], high[1]-low[1]
	field := shape.NewField(all, scanMargin, 3)
	size := int64(0)
	for i := 0; i < len(pieces); i += 8 {
		some := pieces[i:min(len(pieces), i+8)]
		got, bad := make([][]byte, len(some)), make([]error, len(some))
		var wait sync.WaitGroup
		for j, n := range some {
			wait.Go(func() {
				got[j], bad[j] = m.scraps.get(f.URL+n.String(), func() ([]byte, error) {
					raw, err := m.get(scanWho, f.URL+"ept-data/"+n.String()+".laz", 45*time.Second, 12*mb)
					if err == nil && !m.scans.spend(int64(len(raw)), scanDay) {
						return nil, web.Broke("enough scans for today", nil)
					}
					return raw, err
				})
			})
		}
		wait.Wait()
		for j, raw := range got {
			if bad[j] != nil {
				return nil, bad[j]
			}
			size += int64(len(raw))
			err := laz.Read(raw, func(p laz.Point) bool {
				if p.Class == 7 || p.Class == 18 || p.X < low[0] || p.X > high[0] || p.Y < low[1] || p.Y > high[1] {
					return true
				}
				u, v := (p.X-low[0])/w, (p.Y-low[1])/h
				field.Hit(geo.Point{origin[0] + (right[0]-origin[0])*u + (up[0]-origin[0])*v, origin[1] + (right[1]-origin[1])*u + (up[1]-origin[1])*v}, p.Z, p.Class == 2)
				return true
			})
			if err != nil {
				return nil, fmt.Errorf("%w: %w", errNoScan, err)
			}
		}
		if size > scanBytes {
			break
		}
	}
	return field, nil
}

// fetchScan reads the roofs of a tile out of the newest survey that can be read, and keeps them.
func (m *Maps) fetchScan(t Tile) error {
	all, err := m.flightsOver(t)
	if err != nil {
		return err
	}
	old, _ := loadJSON[*Scanned](m, m.scanFile(t))
	out := &Scanned{Rules: scanRules, When: today()}
	page, err := m.readTile(t)
	if err != nil {
		return err
	}
	frame := t.Frame(0)
	e, s := t.Sides(0)
	edge := []geo.Point{{0, 0}, e, {e[0] + s[0], e[1] + s[1]}, s}
	for _, f := range all[:min(len(all), 3)] {
		if old != nil && old.Rules == scanRules && old.From == f.Name {
			// still the newest there is
			old.When = today()
			return m.saveJSON(m.scanFile(t), old)
		}
		field, err := m.scanOf(f, t, edge)
		if no, ok := errors.AsType[*status](err); errors.Is(err, errNoScan) || ok && (no.code == http.StatusNotFound || no.code == http.StatusForbidden) {
			m.log.Info("a laser survey can't be read", "survey", f.Name)
			continue
		}
		if err != nil {
			return err
		}
		if field.Seen() < 0.3 {
			continue
		}
		inFeet := m.unit(t, field)
		field.Scale(inFeet)
		out.From, out.Year, out.All = f.Name, f.Year, map[string][]ScanStep{}
		here := func(p geo.Point) bool { return geo.Inside(edge, p) }
		for _, b := range land.ReadTile(page.Elements, frame.ToPlan, here, edge).Buildings {
			if b.Kind == "roof" || len(b.Parts) > 0 {
				continue
			}
			var steps []ScanStep
			for i, s := range field.Read(b.Outline) {
				q := geo.Map(s.Outline, geo.Tenths)
				if i == 0 {
					q = nil
				}
				steps = append(steps, ScanStep{q, s.From, s.High, s.Roof})
			}
			if steps != nil {
				out.All[strconv.FormatInt(b.ID, 10)] = steps
			}
		}
		break
	}
	return m.saveJSON(m.scanFile(t), out)
}

// unit is how many feet there are to what a survey calls one: most have meters, and some were handed in in feet. The ground says which,
// since how high that is above the sea is known.
func (m *Maps) unit(t Tile, f *shape.Field) float64 {
	at, ok := f.Ground()
	c := t.Corner()
	known, _, err := m.GroundAt(c, false)
	if !ok || err != nil || known < 12 {
		return feet
	}
	if math.Abs(at-known) > math.Abs(at/feet-known) {
		return 1
	}
	return feet
}

// Roofs are the buildings of a tile as they were measured. Known says whether there is an answer now; while there is none it is on its
// way, unless ctx is over, and then it comes the next time.
func (m *Maps) Roofs(ctx context.Context, t Tile) (all *Scanned, known bool) {
	if m.cfg.Flights == "none" || !inScans(t.Corner()) {
		return nil, true
	}
	file := m.scanFile(t)
	all, err := loadJSON[*Scanned](m, file)
	if err == nil && all != nil && all.Rules == scanRules {
		if time.Duration(today()-all.When)*24*time.Hour > scanAgain {
			go func() {
				_ = m.Queue(context.Background(), scanDesk(t), t.String(), func() error { return m.fetchScan(t) })
			}()
		}
		return all, true
	}
	if err := m.Queue(ctx, scanDesk(t), t.String(), func() error { return m.fetchScan(t) }); err != nil {
		return nil, errors.Is(err, ErrLater)
	}
	all, err = loadJSON[*Scanned](m, file)
	return all, err == nil
}

// scanDesk is which of three queues a tile stands in: neighbors stand in different ones, and none waits for all of a city.
func scanDesk(t Tile) string { return [3]string{"scans", "scans 2", "scans 3"}[(t[0]+t[1])%3] }

// inScans is whether the USGS could have flown there: the United States with their islands.
func inScans(at LatLon) bool {
	for _, b := range [][4]float64{{-125, 24, -66.5, 49.6}, {-180, 51, -129, 72}, {-161, 18.5, -154.5, 22.5}, {-68, 17.5, -64.4, 18.7}, {144, 13, 146.2, 20.7}, {-171.2, -14.8, -168, -10.8}} {
		if at.Lon > b[0] && at.Lat > b[1] && at.Lon < b[2] && at.Lat < b[3] {
			return true
		}
	}
	return false
}
