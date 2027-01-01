package maps

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"maps"
	"math"
	"net/http"
	"net/url"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/telemetry"
	"github.com/flagon-io/exoverse/internal/web"
)

// The map, for a block of tiles at once and one block at a time. First the great map is asked (overture.go), which is made of files and
// never busy. When it can't be had it is OpenStreetMap itself, by way of the Overpass API, and when that is slow, busy or has too much to
// tell, the spare map (vector.go). Whoever runs an Overpass of their own is only asked there.

const (
	block      = 4                      // tiles on a side, for one question
	ahead      = 3                      // tiles, for what is fetched before anyone gets there
	atlasRest  = 400 * time.Millisecond // between questions
	atlasWait  = 45 * time.Second       // before asking again after a failure
	atlasAgain = 24 * time.Hour         // before the real map is asked for what only the spare one had
	mb         = 1 << 20
)

type tooMuch struct{ say string }

func (t *tooMuch) Error() string { return t.say }
func (t *tooMuch) Kind() string  { return "the map service has only half an answer" }

// mirrors are the places that have the map service. Whoever didn't answer is passed over for a while.
type mirrors struct {
	mu   sync.Mutex
	all  []string
	down map[string]time.Time
}

const mirrorRest = 10 * time.Minute

// up lists them in the order to ask them: those that are down come last, as something may still come of it.
func (o *mirrors) up() []string {
	o.mu.Lock()
	defer o.mu.Unlock()
	var good, bad []string
	for _, url := range o.all {
		if when, down := o.down[url]; down && time.Since(when) < mirrorRest {
			bad = append(bad, url)
		} else {
			good = append(good, url)
		}
	}
	return append(good, bad...)
}
func (o *mirrors) mark(url string, ok bool) {
	o.mu.Lock()
	defer o.mu.Unlock()
	if ok {
		delete(o.down, url)
		return
	}
	if o.down == nil {
		o.down = map[string]time.Time{}
	}
	o.down[url] = time.Now()
}

// Overpass asks one question of the map service. The answer is whole, or there is none.
func (m *Maps) Overpass(question string, patience time.Duration) ([]Element, error) {
	ctx, stop := context.WithTimeout(context.Background(), patience)
	defer stop()
	var raw []byte
	var err error
	places := m.mirrors.up()
	for i, place := range places {
		// each gets its share of the time, so that one that never answers doesn't use up all of it
		until, _ := ctx.Deadline()
		turn, done := context.WithTimeout(ctx, time.Until(until)/time.Duration(min(2, len(places)-i)))
		raw, err = m.askAt(turn, place, question)
		done()
		m.mirrors.mark(place, err == nil)
		if err == nil || ctx.Err() != nil {
			break
		}
	}
	if err != nil {
		return nil, err
	}
	var got struct {
		Elements *[]Element `json:"elements"`
		Remark   string     `json:"remark"`
	}
	// some of what people wrote on the map has the same tag twice: the last one counts, and the rest of the answer is fine
	if err := json.Unmarshal(raw, &got, jsontext.AllowDuplicateNames(true)); err != nil {
		return nil, web.Broke("the map service sent something else", err)
	}
	if got.Remark != "" {
		return nil, &tooMuch{got.Remark} // half an answer must not be kept
	}
	if got.Elements == nil {
		return nil, web.Broke("the map service sent something else", nil)
	}
	return *got.Elements, nil
}

func (m *Maps) askAt(ctx context.Context, place, question string) ([]byte, error) {
	r, err := http.NewRequestWithContext(ctx, http.MethodPost, place, strings.NewReader(url.Values{"data": {"[out:json][timeout:25]" + question}}.Encode()))
	if err != nil {
		return nil, err
	}
	r.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	return m.send("the map service", r, 256*mb, http.StatusOK)
}

// Box is the outline of some tiles the way the map service wants it.
func Box(t Tile, size int) string {
	a, b := Tile{t[0], t[1] + size}.Corner(), Tile{t[0] + size, t[1]}.Corner()
	return fmt.Sprintf("[bbox:%.6f,%.6f,%.6f,%.6f]", a.Lat, a.Lon, b.Lat, b.Lon)
}
func (m *Maps) ask(t Tile, size int, patience time.Duration) ([]Element, error) {
	return m.Overpass(Box(t, size)+`;(way["building"];relation["building"];way["building:part"];relation["building:part"];way["barrier"~"^(wall|city_wall|retaining_wall|fence|hedge|guard_rail|jersey_barrier|handrail)$"];node["barrier"~"^(gate|entrance|lift_gate|swing_gate|kissing_gate|sally_port|stile|full-height_turnstile)$"];way["historic"];relation["historic"];way["man_made"~"^(pier|quay|breakwater|groyne|storage_tank|silo|water_tower|chimney|tower)$"];way["landuse"];relation["landuse"];way["railway"~"^(rail|tram|light_rail|narrow_gauge|funicular|monorail|platform)$"];way["place"="square"];node["amenity"~"^(bench|fountain)$"];node["tourism"="artwork"];node["highway"="street_lamp"];way["highway"];way["natural"="water"];relation["natural"="water"];way["waterway"~"^(river|canal|stream|ditch|drain)$"];way["leisure"~"^(swimming_pool|pitch|playground|track|park|garden|dog_park|stadium)$"];relation["leisure"="park"];way["natural"~"^(sand|beach|wood|scrub|tree_row|bare_rock|scree|shingle|wetland|grassland|heath|cliff)$"];way["amenity"="parking"];node["natural"="tree"];);out geom qt;`, patience)
}

// deal hands the elements out over the tiles they touch.
func deal(all []Element, t Tile, size int) [][]Element {
	tiles := make([][]Element, size*size)
	for i := range tiles {
		tiles[i] = []Element{}
	}
	for _, e := range all {
		x0, y0, x1, y1 := math.MaxInt, math.MaxInt, math.MinInt, math.MinInt
		see := func(p LatLon) {
			q := geo.TileOf(p)
			x0, y0, x1, y1 = min(x0, q[0]), min(y0, q[1]), max(x1, q[0]), max(y1, q[1])
		}
		for _, p := range e.Geometry {
			see(p)
		}
		if len(e.Geometry) == 0 {
			for _, m := range e.Members {
				for _, p := range m.Geometry {
					see(p)
				}
			}
			if at, ok := e.At(); ok {
				see(at)
			}
		}
		for i := max(0, x0-t[0]); i <= min(size-1, x1-t[0]); i++ {
			for j := max(0, y0-t[1]); j <= min(size-1, y1-t[1]); j++ {
				tiles[j*size+i] = append(tiles[j*size+i], e)
			}
		}
	}
	return tiles
}

type atlas struct {
	mu        sync.Mutex
	jobs      map[Tile]*job
	line      []*job
	failed    map[Tile]time.Time
	busy      bool
	busyUntil time.Time
}
type job struct {
	block, tile Tile
	wanted      bool
	done        chan struct{}
	err         error
}

func blockOf(t Tile) Tile              { return Tile{t[0] / block * block, t[1] / block * block} }
func (m *Maps) tileFile(t Tile) string { return m.path("tiles", t.String()+".json") }

// rules is the version of what we ask for and how we keep it: one more whenever that changes. A tile of an earlier one is still good to
// walk on, and is asked for again while somebody does: whoever comes back finds the new one.
const rules = 2

// page is a tile as it is kept. Rules: the version it was asked for by. From: the map that it was read off.
type page struct {
	Rules    int       `json:"rules"`
	From     string    `json:"from"`
	Elements []Element `json:"elements"`
}

// fromSpare is a page that the spare map had to step in for: that one knows less, and its numbers are made up.
const fromSpare = "spare"

func (m *Maps) loadPage(file string) (*page, error) {
	raw, err := m.read(file)
	if err != nil {
		return nil, err
	}
	p := &page{}
	return p, json.Unmarshal(raw, p)
}

// better asks for a tile once more if it was kept by earlier rules, or if only the spare map had it, after a while. Until then it will do.
func (m *Maps) better(t Tile, p *page) {
	if p.From != fromSpare {
		if p.Rules < rules {
			m.order(t, false)
		}
		return
	}
	if about, err := m.files.About(m.tileFile(t)); err == nil && time.Since(about.When) > atlasAgain {
		m.order(t, false)
	}
}

// keepTile puts a tile in the place of what was there, unless that was better.
func (m *Maps) keepTile(t Tile, p *page) error {
	if m.there(m.tileFile(t)) {
		if old, err := m.readTile(t); err == nil && len(old.Elements) > 0 {
			if old.Rules > p.Rules || (p.From == fromSpare && old.From != fromSpare) {
				return nil
			}
			if p.Rules > old.Rules && old.From != fromSpare {
				p.Elements = exact(p.Elements, old.Elements)
			}
		}
	}
	if err := m.saveJSON(m.tileFile(t), p); err != nil {
		return err
	}
	m.tiles.forget(t.String())
	return nil
}

// exact gives what is still where it was the shape it had: Overpass tells it to the inch, and the tiles of the great map to two feet.
// So nothing moves under anybody's feet, and no wall of a house that is lived in. What it knew besides is kept as well.
func exact(all, old []Element) []Element {
	had := map[string]*Element{}
	for i := range old {
		had[old[i].Type+strconv.FormatInt(old[i].ID, 10)] = &old[i]
	}
	out := slices.Clone(all)
	for i := range out {
		e := &out[i]
		o := had[e.Type+strconv.FormatInt(e.ID, 10)]
		if o == nil {
			continue
		}
		tags := land.Tags{}
		maps.Copy(tags, o.Tags)
		maps.Copy(tags, e.Tags)
		// a sort of building that only the map itself has a word for
		if b := o.Tags["building"]; b != "" && b != "yes" {
			tags["building"] = b
		}
		if e.Tags["highway"] != "" {
			// streets are cut in other places there
			for _, k := range []string{"bridge", "tunnel", "cut", "surface", "footway", "service"} {
				if e.Tags[k] == "" {
					delete(tags, k)
				}
			}
			tags["highway"] = e.Tags["highway"]
		}
		e.Tags = tags
		if e.Tags["highway"] == "" && sameShape(e, o) {
			e.Geometry, e.Members, e.Lat, e.Lon = o.Geometry, o.Members, o.Lat, o.Lon
		}
	}
	return out
}

// sameShape says whether something has not moved: every corner of the one is on the other, but for what a tile rounds off.
func sameShape(a, b *Element) bool {
	const most = 5.0 // feet
	if p, ok := a.At(); ok {
		q, ok := b.At()
		return ok && math.Abs(p.Lat-q.Lat)*364_000 < most && math.Abs(p.Lon-q.Lon)*364_000 < most*2
	}
	if len(a.Geometry) < 2 || len(b.Geometry) < 2 || len(a.Members) != len(b.Members) {
		return false
	}
	from := a.Geometry[0]
	wide := 364_000 * math.Cos(from.Lat*math.Pi/180)
	flat := func(all []LatLon) []point {
		out := make([]point, len(all))
		for i, p := range all {
			out[i] = point{(p.Lon - from.Lon) * wide, (p.Lat - from.Lat) * 364_000}
		}
		return out
	}
	p, q := flat(a.Geometry), flat(b.Geometry)
	on := func(line, all []point) bool {
		return !slices.ContainsFunc(all, func(c point) bool {
			far := math.Inf(1)
			for i := 1; i < len(line); i++ {
				at, _ := geo.OnLine(line[i-1], line[i], c)
				far = min(far, geo.Dist(at, c))
			}
			return far > most
		})
	}
	return on(p, q) && on(q, p)
}

// work goes through the questions, the ones that somebody waits for first.
func (m *Maps) work() {
	a := &m.atlas
	for {
		a.mu.Lock()
		if len(a.line) == 0 {
			a.busy = false
			a.mu.Unlock()
			return
		}
		next := 0
		for i, j := range a.line {
			if j.wanted {
				next = i
				break
			}
		}
		j := a.line[next]
		tile, wanted, spare := j.tile, j.wanted, time.Now().Before(a.busyUntil)
		a.mu.Unlock()

		err := m.fetchBlock(j.block, tile, wanted, spare)

		a.mu.Lock()
		delete(a.failed, j.block)
		if err != nil {
			a.failed[j.block] = time.Now()
			m.log.Warn("no map", "error", web.Kind(err))
		}
		delete(a.jobs, j.block)
		for i, o := range a.line {
			if o == j {
				a.line = append(a.line[:i:i], a.line[i+1:]...)
				break
			}
		}
		j.err = err
		close(j.done)
		spare = time.Now().Before(a.busyUntil)
		a.mu.Unlock()
		if !spare {
			time.Sleep(atlasRest)
		}
	}
}
func (m *Maps) fetchBlock(b, tile Tile, wanted, spare bool) error {
	if m.Great() {
		all, release, err := m.great(b)
		if err == nil {
			return m.keepBlock(b, &page{Rules: rules, From: "overture " + release, Elements: all})
		}
		// whoever has a map already doesn't need a worse one
		if !wanted && m.there(m.tileFile(tile)) {
			return err
		}
		m.log.Warn("the great map doesn't answer", "error", web.Kind(err))
	}
	var all []Element
	var err error
	from := &page{Rules: rules, From: "overpass"}
	if spare {
		all, err = m.vector(b)
		from = &page{Rules: rules, From: fromSpare}
	} else {
		patience := 40 * time.Second
		if m.Spare() {
			if patience = 14 * time.Second; wanted {
				patience = 6 * time.Second
			}
		}
		all, err = m.ask(b, block, patience)
		if _, is := err.(*tooMuch); err != nil && m.Spare() {
			if !is {
				m.atlas.mu.Lock()
				m.atlas.busyUntil = time.Now().Add(2 * time.Minute)
				m.atlas.mu.Unlock()
			}
			m.log.Warn("taking the spare map", "error", web.Kind(err))
			all, err = m.vector(b)
			from = &page{Rules: rules, From: fromSpare}
		} else if is {
			// a dense city, one tile at a time
			m.log.Info("too much at once")
			if all, err = m.ask(tile, 1, patience); err != nil {
				return err
			}
			from.Elements = deal(all, tile, 1)[0]
			return m.keepTile(tile, from)
		}
	}
	if err != nil {
		return err
	}
	from.Elements = all
	return m.keepBlock(b, from)
}

// keepBlock hands what is on a block to its tiles.
func (m *Maps) keepBlock(b Tile, p *page) error {
	telemetry.Tile("land", "outside")
	if file := m.signalsFile(b); p.From != fromSpare && p.From != "overpass" && !m.there(file) {
		lights := []Element{}
		for _, e := range p.Elements {
			if s, ok := signalOf(e); ok {
				lights = append(lights, s)
			}
		}
		if err := m.saveJSON(file, lights); err != nil {
			return err
		}
	}
	for i, own := range deal(p.Elements, b, block) {
		if err := m.keepTile(Tile{b[0] + i%block, b[1] + i/block}, &page{Rules: p.Rules, From: p.From, Elements: own}); err != nil {
			return err
		}
	}
	if strings.HasPrefix(p.From, "overture") {
		m.look(b)
	}
	return nil
}
func (m *Maps) order(t Tile, wanted bool) *job {
	a := &m.atlas
	b := blockOf(t)
	a.mu.Lock()
	defer a.mu.Unlock()
	if j := a.jobs[b]; j != nil {
		if wanted && !j.wanted {
			j.wanted, j.tile = true, t
		}
		return j
	}
	if when, bad := a.failed[b]; bad && time.Since(when) < atlasWait {
		return nil
	}
	j := &job{block: b, tile: t, wanted: wanted, done: make(chan struct{})}
	// it can have come since somebody looked, and is not asked for twice
	if wanted && m.there(m.tileFile(t)) {
		close(j.done)
		return j
	}
	a.jobs[b] = j
	a.line = append(a.line, j)
	if !a.busy {
		a.busy = true
		go m.work()
	}
	return j
}
func (m *Maps) readTile(t Tile) (*page, error) {
	from := "memory"
	defer func() { telemetry.Tile("land", from) }()
	return m.tiles.get(t.String(), func() (*page, error) {
		from = "disk"
		return m.loadPage(m.tileFile(t))
	})
}

// FromOf says which map a tile was read off.
func (m *Maps) FromOf(t Tile) string {
	if p, err := m.readTile(t); err == nil && p.From != "" {
		return p.From
	}
	return "no map"
}

// waterOn is all the water on the block around a tile, from the spare map. Lakes: only there the sea is an area with a shore and
// islands, which on the map itself is nothing but a coastline. Runs: canals, rivers and ditches, which are lines, and missing on every
// tile that was kept before anyone asked for them.
func (m *Maps) waterOn(t Tile, runs bool) ([]Element, error) {
	b := blockOf(t)
	name := b.String()
	if runs {
		name += "-runs"
	}
	return m.fromBlock(m.water, m.path("water", name+".json"), func() ([]Element, error) {
		all, err := m.vector(b)
		out := []Element{}
		for _, e := range all {
			if (runs && e.Tags["waterway"] != "") || (!runs && e.Tags["natural"] == "water") {
				out = append(out, e)
			}
		}
		return out, err
	})
}
func (m *Maps) fromBlock(on *shelf[[]Element], file string, ask func() ([]Element, error)) ([]Element, error) {
	return on.get(file, func() ([]Element, error) {
		if m.there(file) {
			return loadJSON[[]Element](m, file)
		}
		all, err := ask()
		if err != nil {
			return nil, err
		}
		return all, m.saveJSON(file, all)
	})
}

// Grounds are the parks, schools and other ground that is everybody's, on the block around a tile. Only the spare map is asked.
func (m *Maps) Grounds(t Tile) ([]Element, error) {
	if !m.Spare() {
		return nil, nil
	}
	b := blockOf(t)
	return m.fromBlock(m.grounds, m.path("grounds", b.String()+".json"), func() ([]Element, error) { return m.commons(b) })
}

func (m *Maps) soldFile(t Tile) string { return m.path("sold", blockOf(t).String()+".json") }

// withShops puts the shops that are only a dot on the tile they are on, and what else is known about its buildings (found.go). Whole is
// false if they can't be had now. With ask, what was found is looked for if nobody has yet, and comes some time later.
func (m *Maps) withShops(t Tile, all []Element, ask bool) (out []Element, whole bool) {
	b := blockOf(t)
	f := m.foundOn(b, ask)
	var sold []Element
	if m.Spare() {
		var err error
		if sold, err = m.fromBlock(m.sold, m.soldFile(t), func() ([]Element, error) { return m.sellers(b) }); err != nil {
			m.log.Warn("no shops", "error", web.Kind(err))
			return f.with(all), false
		}
	}
	out = f.with(all)
	out = out[:len(out):len(out)]
	for _, e := range f.sold(sold) {
		// a little past the edge too: the building may be on this tile and the dot on the next
		if at, ok := e.At(); ok {
			if n := geo.TileOf(at); max(n[0]-t[0], t[0]-n[0], n[1]-t[1], t[1]-n[1]) < 2 {
				out = append(out, e)
			}
		}
	}
	return out, true
}

// Sold is what is sold on one block of the map.
type Sold struct {
	Block Tile
	All   []Element
}

// Sellers are the shops that are a dot, as many blocks around a tile as rings says, without waiting: those that aren't here yet come
// some time later.
func (m *Maps) Sellers(t Tile, rings int) []Sold {
	if !m.Spare() {
		return nil
	}
	var out []Sold
	for i := -rings; i <= rings; i++ {
		for j := -rings; j <= rings; j++ {
			n, ok := t.Step(i*block, j*block)
			if !ok {
				continue
			}
			b := blockOf(n)
			ask := func() ([]Element, error) {
				return m.fromBlock(m.sold, m.soldFile(b), func() ([]Element, error) { return m.sellers(b) })
			}
			if !m.there(m.soldFile(b)) {
				go func() {
					_ = m.Queue(context.Background(), "shops", b.String(), func() error { _, err := ask(); return err })
				}()
				continue
			}
			if all, err := ask(); err == nil {
				out = append(out, Sold{b, m.foundOn(b, false).sold(all)})
			}
		}
	}
	return out
}

// Elements is everything the map has on a tile.
func (m *Maps) Elements(ctx context.Context, t Tile) ([]Element, error) {
	// a block can come back as one tile only, so another of its tiles may have to be asked for by itself
	for tries := 0; !m.there(m.tileFile(t)); tries++ {
		var j *job
		if tries < 4 {
			j = m.order(t, true)
		}
		if j == nil {
			return nil, web.Refuse(http.StatusServiceUnavailable, "The map service could not be reached a moment ago")
		}
		select {
		case <-j.done:
		case <-ctx.Done():
			return nil, ctx.Err()
		}
		if j.err != nil {
			return nil, web.Refuse(http.StatusServiceUnavailable, "The map can't be had now: %v", j.err)
		}
	}
	p, err := m.readTile(t)
	if err != nil {
		return nil, err
	}
	m.better(t, p)
	all, _ := m.withShops(t, p.Elements, true)
	if !m.Spare() {
		return all, nil
	}
	lakes, err := m.waterOn(t, false)
	var runs []Element
	has := false
	for _, e := range all {
		has = has || e.Tags["waterway"] != ""
	}
	if err == nil && !has {
		runs, err = m.waterOn(t, true)
	}
	if err != nil {
		m.log.Warn("no shores", "error", web.Kind(err))
		return all, nil
	}
	out := make([]Element, 0, len(all)+len(lakes)+len(runs))
	for _, e := range all {
		if e.Tags["natural"] != "water" {
			out = append(out, e)
		}
	}
	return append(append(out, filled(lakes, all)...), runs...), nil
}

// filled are the lakes with water in them. A hollow that only takes the rain of a street is a lake on the spare map as well, and ground on
// the great one, which knows better.
func filled(lakes, all []Element) []Element {
	var hollows [][]LatLon
	for i := range all {
		if all[i].Tags["landuse"] == "basin" {
			hollows = append(hollows, outer(&all[i]))
		}
	}
	if len(hollows) == 0 {
		return lakes
	}
	const most = 13.0 // feet: neither map is exact
	return slices.DeleteFunc(slices.Clone(lakes), func(e Element) bool {
		shore := outer(&e)
		return len(shore) > 2 && slices.ContainsFunc(hollows, func(rim []LatLon) bool {
			wide := 364_000 * math.Cos(shore[0].Lat*math.Pi/180)
			flat := func(p LatLon) point { return point{(p.Lon - shore[0].Lon) * wide, (p.Lat - shore[0].Lat) * 364_000} }
			on := 0
			for _, p := range shore {
				for i := 1; i < len(rim); i++ {
					if at, _ := geo.OnLine(flat(rim[i-1]), flat(rim[i]), flat(p)); geo.Dist(at, flat(p)) < most {
						on++
						break
					}
				}
			}
			return on*10 >= len(shore)*7
		})
	})
}

// outer is the outline of something, or the first one of several.
func outer(e *Element) []LatLon {
	for _, m := range e.Members {
		if m.Role != "inner" && len(m.Geometry) > 2 {
			return m.Geometry
		}
	}
	return e.Geometry
}

// Kept is what there is of a tile already, without asking anybody; with ask, whatever is missing comes some time later. Whole says
// that the shops that are only a dot are in it too.
func (m *Maps) Kept(t Tile, ask bool) (all []Element, whole, ok bool) {
	if !m.there(m.tileFile(t)) {
		if ask {
			m.order(t, false)
		}
		return nil, false, false
	}
	p, err := m.readTile(t)
	if err != nil {
		return nil, false, false
	}
	all = p.Elements
	if ask || !m.Spare() || m.there(m.soldFile(t)) {
		all, whole = m.withShops(t, all, ask)
	}
	return all, whole, true
}

// Prepare has the tiles around one fetched, for whoever is on their way there.
func (m *Maps) Prepare(t Tile) {
	for _, e := range []int{-ahead, 0, ahead} {
		for _, s := range []int{-ahead, 0, ahead} {
			if n, ok := t.Step(e, s); ok && !m.there(m.tileFile(n)) {
				m.order(n, false)
			}
		}
	}
}
