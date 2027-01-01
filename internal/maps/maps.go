// Package maps asks others about the earth: its streets, lots, trees, hills, weather and names, and what goes around it. They are free
// services for everybody, so they are asked for whole tiles, one thing at a time, and never for the same one twice: what they said is
// kept in the data folder. None of them gets to know where a home is, or anything about a player.
package maps

import (
	"archive/zip"
	"context"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"path"
	"strings"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/store"
	"github.com/flagon-io/exoverse/internal/telemetry"
	"github.com/flagon-io/exoverse/internal/web"
)

type (
	Tile    = geo.Tile
	LatLon  = geo.LatLon
	Element = land.Element
)

// Config says where things are kept, and names others to ask than the usual ones.
type Config struct {
	// Far is where the files are if several servers share them, and Dir has the copies of this one. Without it they are in Dir. Tell lets
	// the others know that a file is another now: they call Written.
	Far  store.Store
	Tell func(file string)
	// Turn waits until no other server asks the search service, where there are several. done is called after the answer.
	Turn                                                                         func() (done func(), err error)
	Dir                                                                          string
	Overpass, Vector, Parcels, Canopy, Terrain, Lidar, Weather, Orbits, Pictures string
	// Flights is the list of the laser surveys that roofs are read from. "none" for none.
	Flights string
	// Aerial are the pictures that the colors of roofs are read from: an address with {z}, {x} and {y} in it. "none" for none.
	Aerial string
	// Overture is the great map: an address with {theme} in it, and {release} if there are several. "none" for none.
	Overture string
	// Search finds streets and towns: a Nominatim.
	Search string
	// Countries is where addresses are looked for, as codes with commas in between. Everywhere without any.
	Countries string
	// Content has the capitals and the real buildings in a folder, for whoever is adding some.
	Content string
}

type Maps struct {
	cfg      Config
	files    *store.Near
	packed   map[string]*zip.File // what came with the program
	log      *slog.Logger
	http     *http.Client
	mirrors  mirrors
	asks     polite
	desks    map[string]*desk
	atlas    atlas
	source   source
	overture overture
	tiles    *shelf[*page]
	water    *shelf[[]Element]
	grounds  *shelf[[]Element]
	sold     *shelf[[]Element]
	found    *shelf[*found]
	signals  *shelf[[]Element]
	names    *shelf[*Called]
	signs    *shelf[[]sign]
	pngs     *shelf[*heightmap]
	quilt    *shelf[squared]
	globe    *shelf[[]int16]
	bare     *shelf[[]float32] // the last pieces of land without their buildings
	weather  *shelf[*Outside]
	orbits   *shelf[*orbitList]
	photos   *shelf[[]byte]
	lists    *shelf[[]byte] // what a laser survey is cut into
	scraps   *shelf[[]byte] // the last pieces of one: the tile next door needs some of them as well
	scans    scans
	tops     *shelf[*topped] // which roof lies where, for the last squares
	aerials  budget
	tried    sync.Map // when an orbit list was last asked for
	kept     sync.Map // squares of the quilt that nobody tidies up
	visits   visits
	used     struct { // the files somebody watches being used
		sync.Mutex
		all map[string]bool
	}
	Capitals map[string]land.Capital
	// Modeled has the real buildings, by the number they have on a tile.
	Modeled map[int64]*Modeled
}

func New(cfg Config, log *slog.Logger) *Maps {
	or := func(s *string, usual string) {
		if *s == "" {
			*s = usual
		}
	}
	// with an Overpass of one's own and nothing said about the spare map, there is none
	if cfg.Overpass == "" {
		or(&cfg.Vector, "https://tiles.openfreemap.org/planet")
		or(&cfg.Overture, overtureMap)
	}
	if cfg.Overture == "none" {
		cfg.Overture = ""
	}
	// the same map in other places, for when the first one is down
	or(&cfg.Overpass, "https://overpass-api.de/api/interpreter,https://overpass.kumi.systems/api/interpreter,https://overpass.private.coffee/api/interpreter")
	or(&cfg.Canopy, "https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm")
	or(&cfg.Terrain, "https://s3.amazonaws.com/elevation-tiles-prod/terrarium")
	or(&cfg.Lidar, "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage")
	or(&cfg.Flights, scanIndex)
	or(&cfg.Aerial, aerialTiles)
	or(&cfg.Weather, "https://api.open-meteo.com/v1/forecast")
	or(&cfg.Orbits, "https://celestrak.org/NORAD/elements/gp.php")
	or(&cfg.Search, "https://nominatim.openstreetmap.org")
	or(&cfg.Pictures, "https://cdn.esawebb.org/archives/images/screen")
	m := &Maps{cfg: cfg, files: &store.Near{Copies: store.Folder(cfg.Dir), Far: cfg.Far, Tell: cfg.Tell, Log: log}, log: log, http: &http.Client{}, desks: map[string]*desk{},
		tiles: newShelf[*page](100, 0), water: newShelf[[]Element](120, 0), grounds: newShelf[[]Element](120, 0), sold: newShelf[[]Element](120, 0), found: newShelf[*found](120, 0), signals: newShelf[[]Element](120, 0), names: newShelf[*Called](500, 0), signs: newShelf[[]sign](60, time.Hour),
		pngs: newShelf[*heightmap](64, 0), quilt: newShelf[squared](0, 0), globe: newShelf[[]int16](1, 0), bare: newShelf[[]float32](160, 0), weather: newShelf[*Outside](200, 15*time.Minute), orbits: newShelf[*orbitList](0, 0), photos: newShelf[[]byte](0, 0), lists: newShelf[[]byte](24, 0), scraps: newShelf[[]byte](48, 0), tops: newShelf[*topped](200, 0)}
	m.files.Packed = m.carried
	m.overture.base = newShelf[[]land.Feature](6, 0)
	m.mirrors.all = strings.Split(cfg.Overpass, ",")
	m.atlas = atlas{jobs: map[Tile]*job{}, failed: map[Tile]time.Time{}}
	for _, name := range []string{"canopy", "parcels", "lidar", "bureaus", "thin", "regions", "signals", "shops", "found", "scans", "scans 2", "scans 3", "aerial", "aerial 2", "aerial 3"} {
		m.desks[name] = &desk{busy: map[string]*errand{}, failed: map[string]time.Time{}}
	}
	m.Capitals = m.readCapitals()
	m.Modeled = m.readModeled()
	return m
}

// Spare says whether there is a spare map.
func (m *Maps) Spare() bool { return m.cfg.Vector != "" }

// ---------- asking ----------

type status struct {
	who  string
	code int
}

func (s *status) Error() string { return fmt.Sprintf("%s answered %d", s.who, s.code) }
func (s *status) Kind() string  { return s.Error() }

// get asks somebody for something. who is what to call them when they don't have it.
func (m *Maps) get(who, url string, patience time.Duration, most int64) ([]byte, error) {
	ctx, stop := context.WithTimeout(context.Background(), patience)
	defer stop()
	r, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}
	return m.send(who, r, most, http.StatusOK)
}
func (m *Maps) send(who string, r *http.Request, most int64, want int) (all []byte, err error) {
	done := telemetry.Outside(who)
	defer func() { done(err) }()
	r.Header.Set("User-Agent", "walkable-house-model/0.1")
	a, err := m.http.Do(r)
	if err != nil {
		// the address stays out of it: some have a place in them
		if inner := errors.Unwrap(err); inner != nil {
			err = inner
		}
		return nil, web.Broke(who+" can't be reached", err)
	}
	defer func() { _ = a.Body.Close() }()
	if a.StatusCode != want {
		return nil, &status{who, a.StatusCode}
	}
	all, err = io.ReadAll(io.LimitReader(a.Body, most+1))
	if err != nil {
		return nil, web.Broke(who+" stopped halfway", err)
	}
	if int64(len(all)) > most {
		return nil, web.Broke(who+" sent too much", nil)
	}
	return all, nil
}

// ---------- what is kept ----------

func (m *Maps) path(name ...string) string {
	m.used.Lock()
	if m.used.all != nil {
		m.used.all[strings.Join(name, "/")] = true
	}
	m.used.Unlock()
	if len(name) == 2 {
		m.visited(name[0], name[1])
	}
	return path.Join(name...)
}

func (m *Maps) there(file string) bool { _, err := m.files.About(file); return err == nil }

// save writes a file whole or not at all.
func (m *Maps) save(file string, all []byte) error {
	if packs(file) {
		all = pack_.EncodeAll(all, nil)
	}
	return m.files.Write(file, all)
}
func (m *Maps) saveJSON(file string, v any) error {
	raw, err := json.Marshal(v)
	if err != nil {
		return err
	}
	return m.save(file, raw)
}

// read is what save has written, whether it was packed or not.
func (m *Maps) read(file string) ([]byte, error) {
	raw, err := m.files.Read(file)
	if err != nil {
		return nil, err
	}
	return unpack(file, raw)
}
func loadJSON[V any](m *Maps, file string) (out V, err error) {
	raw, err := m.read(file)
	if err == nil {
		err = json.Unmarshal(raw, &out)
	}
	return
}

// Written is a file that another server has just written: what is known of it here is out of date.
func (m *Maps) Written(file string) {
	m.files.Forget(file)
	kind, name, _ := strings.Cut(file, "/")
	name, _, _ = strings.Cut(name, ".")
	switch kind {
	case "tiles":
		m.tiles.forget(name)
	case "found":
		m.found.forget(name)
	case "aerial":
		m.tops.forget(name)
	case "water":
		m.water.forget(file)
	case "grounds":
		m.grounds.forget(file)
	case "sold":
		m.sold.forget(file)
	case "signals":
		m.signals.forget(file)
	}
}

// shelf keeps the last few of something in memory, and makes each only once however many want it. What went wrong is not kept.
type shelf[V any] struct {
	mu    sync.Mutex
	most  int           // 0: only as long as it is being made
	good  time.Duration // 0: for as long as there is room
	all   map[string]*jar[V]
	order []string
}
type jar[V any] struct {
	done chan struct{}
	when time.Time
	v    V
	err  error
}

func newShelf[V any](most int, good time.Duration) *shelf[V] {
	return &shelf[V]{most: most, good: good, all: map[string]*jar[V]{}}
}
func (s *shelf[V]) get(name string, work func() (V, error)) (V, error) {
	s.mu.Lock()
	j := s.all[name]
	if j != nil && (s.good == 0 || time.Since(j.when) < s.good) {
		s.mu.Unlock()
		<-j.done
		return j.v, j.err
	}
	if j == nil {
		s.order = append(s.order, name)
	}
	j = &jar[V]{done: make(chan struct{}), when: time.Now(), err: web.Broke("something broke", nil)}
	s.all[name] = j
	if s.most > 0 && len(s.order) > s.most {
		delete(s.all, s.order[0])
		s.order = s.order[1:]
	}
	s.mu.Unlock()
	defer func() {
		close(j.done)
		if j.err != nil || s.most == 0 {
			s.drop(name, j)
		}
	}()
	j.v, j.err = work()
	return j.v, j.err
}
func (s *shelf[V]) drop(name string, j *jar[V]) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.all[name] != j {
		return
	}
	delete(s.all, name)
	for i, n := range s.order {
		if n == name {
			s.order = append(s.order[:i:i], s.order[i+1:]...)
			break
		}
	}
}
func (s *shelf[V]) forget(name string) {
	s.mu.Lock()
	j := s.all[name]
	s.mu.Unlock()
	if j != nil {
		s.drop(name, j)
	}
}

// ---------- one thing at a time ----------

const (
	rest   = 250 * time.Millisecond
	later  = time.Minute
	latest = 30 * time.Minute
)

// desk is where one waits for a service: they are asked one thing at a time, and left alone for a while after they failed,
// for longer every time it happens again.
type desk struct {
	mu     sync.Mutex
	turn   sync.Mutex
	busy   map[string]*errand
	failed map[string]time.Time
	missed int // how often in a row
}
type errand struct {
	done chan struct{}
	err  error
}

// ErrLater is that something failed a moment ago, and isn't tried again yet.
var ErrLater = web.Broke("it failed a moment ago", nil)

// Queue does a job when it is its turn. The same job is never waiting twice. Whoever waits can leave; the job goes on.
func (m *Maps) Queue(ctx context.Context, at, name string, work func() error) error {
	d := m.desks[at]
	d.mu.Lock()
	e := d.busy[name]
	if e == nil {
		if when, bad := d.failed[name]; bad && time.Since(when) < min(latest, later<<min(max(d.missed-1, 0), 5)) {
			d.mu.Unlock()
			return ErrLater
		}
		e = &errand{done: make(chan struct{})}
		d.busy[name] = e
		go func() {
			d.turn.Lock()
			err := work()
			d.mu.Lock()
			e.err = err
			delete(d.busy, name)
			delete(d.failed, name)
			if err == nil {
				d.missed = 0
			} else {
				d.missed++
				d.failed[name] = time.Now()
				m.log.Warn("no "+at, "error", web.Kind(err))
			}
			d.mu.Unlock()
			close(e.done)
			time.Sleep(rest)
			d.turn.Unlock()
		}()
	}
	d.mu.Unlock()
	select {
	case <-e.done:
		return e.err
	case <-ctx.Done():
		return ctx.Err()
	}
}
