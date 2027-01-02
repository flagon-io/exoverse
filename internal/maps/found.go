package maps

import (
	"cmp"
	"context"
	"hash/fnv"
	"math"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"unicode"

	"golang.org/x/text/unicode/norm"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

// The shops that OpenStreetMap doesn't have, out of Overture's list of places (spots.go), and what the places in a building say about it.
//
// That list is large and careless: every company with an address is in it, many places twice, and some that were never there. So it only
// adds to what OpenStreetMap has, which is right about where something is, and only with what it is very sure of. What each of these
// numbers was measured on is in docs/server.md.

const (
	placesTheme = "places"

	certain = 0.95 // from here on a place is taken for real,
	likely  = 0.9  // and from here on where OpenStreetMap has hardly any shops at all
	thin    = 6    // fewer than so many around it is hardly any

	nearby  = 330.0 // feet: how far apart two dots of the same name are one shop
	twiceIn = 200.0 // the same, for two of that list
	room    = 26.0  // two that are closer than this are one door
	shut    = 165.0 // how far off a shop that closed may be from its dot

	street   = 260.0  // how far around a house one looks to tell whether people live there
	homeSize = 5000.0 // square feet of ground that a house covers at most
	parade   = 3      // so many shops next to each other are a row of shops, whatever they are in

	// sorting is the number of these rules: what was sorted by older ones is sorted again.
	sorting = 4
)

// found is what is kept of the places on a block. No name of anybody, no phone and no address: a trade, a chain of ours, and a number.
type found struct {
	From  string `json:"from"`
	Rules int    `json:"rules"`
	// Add are shops as dots, and Drop the dots of OpenStreetMap whose shop has closed for good.
	Add  []Element `json:"add"`
	Drop []int64   `json:"drop,omitempty"`
	// Is says what a building is, by the places in it: by its kind and number, like way7.
	Is map[string]string `json:"is,omitempty"`
}

func (m *Maps) foundFile(b Tile) string { return m.path("found", b.String()+".json") }

// foundOn is what was found on a block, as far as it is here. If it isn't, somebody goes and looks if asked to, and nobody waits for that.
func (m *Maps) foundOn(b Tile, ask bool) *found {
	if !m.there(m.foundFile(b)) {
		if ask && m.Great() {
			m.look(b)
		}
		return nil
	}
	f, err := m.found.get(b.String(), func() (*found, error) { return loadJSON[*found](m, m.foundFile(b)) })
	if err != nil {
		return nil
	}
	// what is there is good enough until the better one is
	if f.Rules < sorting && ask && m.Great() {
		m.look(b)
	}
	return f
}

// look has the places on a block read, after the map of it is here. One block at a time: that of a large city is heavy.
func (m *Maps) look(b Tile) {
	go func() { _ = m.Queue(context.Background(), "found", b.String(), func() error { return m.find(b) }) }()
}
func (m *Maps) find(b Tile) error {
	// whose buildings they are in: without any there is nothing to say yet
	var built []Element
	had := map[string]bool{}
	for i := range block * block {
		t := Tile{b[0] + i%block, b[1] + i/block}
		if !m.there(m.tileFile(t)) {
			return nil
		}
		p, err := m.loadPage(m.tileFile(t))
		if err != nil {
			return err
		}
		for _, e := range p.Elements {
			if name := callOf(&e); e.Tags["building"] != "" && e.Type != "node" && !had[name] {
				had[name] = true
				built = append(built, e)
			}
		}
	}
	var sold []Element
	if m.Spare() {
		var err error
		ask := func() ([]Element, error) {
			return m.fromBlock(m.sold, m.soldFile(b), func() ([]Element, error) { return m.sellers(b) })
		}
		if sold, err = ask(); err != nil {
			return err
		}
	}
	_, release, err := m.theme(placesTheme)
	if err != nil {
		return err
	}
	from := "overture " + release
	if old, err := loadJSON[*found](m, m.foundFile(b)); err == nil && old != nil && old.From == from && old.Rules >= sorting {
		return nil
	}
	raw, err := m.greatTile(placesTheme, closest, b[0]/block, b[1]/block)
	if err != nil {
		return err
	}
	all, err := spotsOf(raw)
	if err != nil {
		return err
	}
	f := sorted(all, sold, built, earthly(closest, b[0]/block, b[1]/block))
	f.From, f.Rules = from, sorting
	if err := m.saveJSON(m.foundFile(b), f); err != nil {
		return err
	}
	m.found.forget(b.String())
	return nil
}

func callOf(e *Element) string { return e.Type + strconv.FormatInt(e.ID, 10) }

// sold are the shops of the map without those that have closed, and with those that were found.
func (f *found) sold(all []Element) []Element {
	if f == nil {
		return all
	}
	out := make([]Element, 0, len(all)+len(f.Add))
	for _, e := range all {
		if !slices.Contains(f.Drop, e.ID) {
			out = append(out, e)
		}
	}
	return append(out, f.Add...)
}

// with says of the buildings on a tile what was found out about them.
func (f *found) with(all []Element) []Element {
	if f == nil || len(f.Is) == 0 {
		return all
	}
	out := make([]Element, 0, len(all))
	for _, e := range all {
		if is := f.Is[callOf(&e)]; is != "" && e.Tags["building"] != "" {
			own := land.Tags{"our:is": is}
			for k, v := range e.Tags {
				own[k] = v
			}
			e.Tags = own
		}
		out = append(out, e)
	}
	return out
}

// ---------- sorting ----------

// house is a building while the places in it are counted.
type house struct {
	name   string
	made   string // what kind of building the map says it is
	middle point
	outer  [][]point
	box    [4]float64
	size   float64
	floors float64
	shops  []*known // that OpenStreetMap has in it
	sorts  map[string]int
	best   map[string]float64
	trades int
}

// known is a shop of OpenStreetMap, under all the names it has.
type known struct {
	id    int64
	at    point
	trade land.Trade
	names [][]string
}

// grid finds what is close by.
type grid[V any] struct {
	wide float64
	in   map[[2]int][]V
}

func newGrid[V any](wide float64) *grid[V] { return &grid[V]{wide, map[[2]int][]V{}} }
func (g *grid[V]) cell(p point) [2]int {
	return [2]int{int(math.Floor(p[0] / g.wide)), int(math.Floor(p[1] / g.wide))}
}
func (g *grid[V]) put(p point, v V) { c := g.cell(p); g.in[c] = append(g.in[c], v) }

// near goes through all in the cells within reach, until somebody has seen enough.
func (g *grid[V]) near(p point, reach float64, each func(V) bool) bool {
	lo, hi := g.cell(point{p[0] - reach, p[1] - reach}), g.cell(point{p[0] + reach, p[1] + reach})
	for x := lo[0]; x <= hi[0]; x++ {
		for z := lo[1]; z <= hi[1]; z++ {
			if slices.ContainsFunc(g.in[[2]int{x, z}], each) {
				return true
			}
		}
	}
	return false
}

// alone are those who have a building to themselves, however much else is sold in there: a counter for coffee doesn't cut a supermarket in two.
var alone = []string{"groceries", "hardware", "furniture", "cinema", "theater", "bowling", "garage", "oil", "tires", "parts", "dealer", "library", "fuel"}

// rare are those of which there are never two next to each other: it is one with two names.
var rare = []string{"bowling", "pool", "arcade", "lasertag", "rink", "escape"}

// sorted takes the places of a block that are worth having, puts them to the shops that OpenStreetMap has there, and says what the
// buildings are.
func sorted(all []spotted, sold, built []Element, earth func(point) LatLon) *found {
	from := earth(point{0.5, 0.5})
	wide := 364_000 * math.Cos(from.Lat*math.Pi/180)
	flat := func(p LatLon) point { return point{(p.Lon - from.Lon) * wide, (from.Lat - p.Lat) * 364_000} }

	houses := newGrid[*house](260)
	var every []*house
	for i := range built {
		e := &built[i]
		h := &house{name: callOf(e), made: e.Tags["building"], sorts: map[string]int{}, best: map[string]float64{}, box: [4]float64{math.Inf(1), math.Inf(1), math.Inf(-1), math.Inf(-1)}}
		for _, g := range e.Outlines() {
			q := make([]point, len(g))
			for k, p := range g {
				q[k] = flat(p)
				h.box = [4]float64{min(h.box[0], q[k][0]), min(h.box[1], q[k][1]), max(h.box[2], q[k][0]), max(h.box[3], q[k][1])}
			}
			h.outer, h.size = append(h.outer, q), h.size+math.Abs(geo.Area(q))
		}
		if len(h.outer) == 0 {
			continue
		}
		h.floors = land.Storeys(e.Tags)
		h.middle = point{(h.box[0] + h.box[2]) / 2, (h.box[1] + h.box[3]) / 2}
		every = append(every, h)
		for x := h.box[0]; x < h.box[2]+houses.wide; x += houses.wide {
			for z := h.box[1]; z < h.box[3]+houses.wide; z += houses.wide {
				houses.put(point{min(x, h.box[2]), min(z, h.box[3])}, h)
			}
		}
	}
	// the smallest one around a spot, as some stand in the yard of others
	inside := func(p point) (in *house) {
		houses.near(p, 0, func(h *house) bool {
			if p[0] >= h.box[0] && p[0] <= h.box[2] && p[1] >= h.box[1] && p[1] <= h.box[3] && (in == nil || h.size < in.size) &&
				slices.ContainsFunc(h.outer, func(q []point) bool { return geo.Inside(q, p) }) {
				in = h
			}
			return false
		})
		return
	}

	// lived says whether a spot is among people's houses. Every company with an address is on that list, and most of the small ones have the
	// address of whoever runs them.
	lived := func(p point, in *house) bool {
		if in != nil && !in.homely() {
			return false
		}
		homes, all := 0, 0
		seen := map[*house]bool{}
		houses.near(p, street, func(h *house) bool {
			if seen[h] || geo.Dist(h.middle, p) > street || h.size < 500 {
				return false
			}
			seen[h] = true
			all++
			if h.homely() {
				homes++
			}
			return false
		})
		return all >= 5 && homes*4 >= all*3
	}

	shops := newGrid[*known](nearby)
	var here []*known
	for i := range sold {
		e := &sold[i]
		at, ok := e.At()
		if !ok {
			continue
		}
		k := &known{id: e.ID, at: flat(at), trade: land.TradeOf(e.Tags)}
		if k.trade == "" || k.trade == "park" {
			continue
		}
		for tag, v := range e.Tags {
			if tag == "name" || strings.HasPrefix(tag, "name:") {
				if n := wordsOf(v); len(n) > 0 {
					k.names = append(k.names, n)
				}
			}
		}
		shops.put(k.at, k)
		here = append(here, k)
		if h := inside(k.at); h != nil {
			h.shops = append(h.shops, k)
		}
	}

	type one struct {
		*spotted
		p     point
		words []string
		in    *house
	}
	var good []*one
	closed, open := newGrid[*one](nearby), newGrid[*one](nearby)
	// the surest first, and always in the same order
	slices.SortFunc(all, func(a, b spotted) int { return cmp.Or(cmp.Compare(b.sure, a.sure), cmp.Compare(a.id, b.id)) })
	for i := range all {
		s := &all[i]
		o := &one{spotted: s, p: flat(earth(s.at)), words: wordsOf(s.name)}
		switch {
		case s.closed && s.trade != "":
			closed.put(o.p, o)
		case s.closed:
		default:
			o.in = inside(o.p)
			if o.in != nil && s.sort != "" && s.sure >= likely {
				o.in.sorts[s.sort]++
				o.in.best[s.sort] = max(o.in.best[s.sort], s.sure)
			}
			if s.trade == "" || s.listed {
				continue
			}
			if s.sure >= 0.7 {
				open.put(o.p, o)
			}
			if o.in != nil && s.sure >= likely && !s.upstairs {
				o.in.trades++
			}
			if s.sure >= likely && !s.upstairs {
				good = append(good, o)
			}
		}
	}

	row := newGrid[*one](nearby)
	for _, o := range good {
		row.put(o.p, o)
	}
	f := &found{Add: []Element{}}
	taken := newGrid[*one](nearby)
	homely := content.Earth().Brands.Homely
	for _, o := range good {
		if len(o.words) == 0 {
			continue
		}
		count := 0
		// OpenStreetMap has it already, or something else at that very door
		if shops.near(o.p, nearby, func(k *known) bool {
			far := geo.Dist(k.at, o.p)
			if far > nearby {
				return false
			}
			count++
			return far < room || (far < twiceIn && k.trade == o.trade && slices.Contains(rare, string(k.trade))) || slices.ContainsFunc(k.names, func(n []string) bool { return alike(n, o.words) >= 0.75 })
		}) {
			continue
		}
		if taken.near(o.p, twiceIn, func(b *one) bool {
			far := geo.Dist(b.p, o.p)
			return far < room || (far < twiceIn && ((b.trade == o.trade && slices.Contains(rare, string(b.trade))) || alike(b.words, o.words) >= 0.75 || (b.phone != "" && b.phone == o.phone && land.Akin(b.trade, o.trade))))
		}) {
			continue
		}
		if o.sure < certain && (count >= thin || (o.in != nil && len(o.in.shops) > 0)) {
			continue
		}
		if count == 0 && lived(o.p, o.in) {
			many := 0
			row.near(o.p, nearby, func(b *one) bool {
				if far := geo.Dist(b.p, o.p); far < nearby && far > room {
					many++
				}
				return false
			})
			if many+1 < parade {
				continue
			}
		}
		if h := o.in; h != nil {
			// what people have at home, or upstairs, isn't at the foot of a tower
			if h.floors >= land.Tall && o.chain == "" && slices.Contains(homely, string(o.trade)) {
				continue
			}
			if len(h.shops) == 1 && h.floors < 4 && slices.Contains(alone, string(h.shops[0].trade)) {
				continue
			}
		}
		taken.put(o.p, o)
		tags := land.Tags{"our:trade": string(o.trade)}
		if o.chain != "" {
			tags["our:chain"] = o.chain
		}
		f.Add = append(f.Add, land.Dot("node", numberFor(o.id), tags, earth(o.at)))
	}
	for _, k := range here {
		same := func(least, reach float64) func(*one) bool {
			return func(o *one) bool {
				return geo.Dist(o.p, k.at) < reach && slices.ContainsFunc(k.names, func(n []string) bool { return alike(n, o.words) >= least })
			}
		}
		if closed.near(k.at, shut, same(0.85, shut)) && !open.near(k.at, nearby, same(0.75, nearby)) {
			f.Drop = append(f.Drop, k.id)
		}
	}
	for _, h := range every {
		if is := h.sort(); is != "" {
			if f.Is == nil {
				f.Is = map[string]string{}
			}
			f.Is[h.name] = is
		}
	}
	return f
}

// homely says whether it could be somebody's house.
func (h *house) homely() bool {
	switch h.made {
	case "house", "detached", "semidetached_house", "terrace", "residential", "bungalow", "garage", "garages", "shed", "cabin", "farm":
		return h.floors < land.Tall
	case "yes":
		return h.size < homeSize && h.floors < land.Tall
	}
	return false
}

// sort is what a building is, by what is in it, how high it is and how much ground it covers. Nothing where that could be anything.
func (h *house) sort() string {
	sure := func(is string, least float64) bool { return h.best[is] >= least }
	low := h.floors < land.Tall
	offices := h.sorts["office"]
	switch {
	case sure("mall", certain) && h.size >= 60_000 && h.trades >= 5:
		return "mall"
	case sure("hotel", 0.97) && h.size >= 2500 && offices <= 3:
		return "hotel"
	case sure("hospital", 0.97) && h.size >= 12_000 && h.trades <= 3:
		return "hospital"
	case sure("school", 0.97) && h.size >= 6000 && low && offices <= 1 && h.trades <= 1:
		return "school"
	case offices >= 4 && offices > 2*h.trades && (h.floors >= 3 || h.size >= 8000):
		return "office"
	case offices >= 12 && offices > h.trades && h.floors >= 4:
		return "office"
	case sure("factory", certain) && h.size >= 15_000 && h.floors < 4 && h.trades == 0:
		return "factory"
	}
	return ""
}

// numberFor is the number of a place, of ours and not of OpenStreetMap, and the same in every release that has it.
func numberFor(id string) int64 {
	h := fnv.New64a()
	_, _ = h.Write([]byte(id))
	return ours + int64(h.Sum64()>>24)
}

// ---------- names ----------

var (
	notWord = regexp.MustCompile(`[^\p{L}\p{N}]+`)
	// common are words that say nothing about whose shop it is.
	common = strings.Fields("the and of a at in e il la le lo da di del della restaurant ristorante trattoria osteria pizzeria bar cafe caffe coffee shop store hotel gmbh inc llc co ltd srl company 店 渋谷店")
)

// wordsOf are the words of a name, without accents and without those that every other shop has as well, unless there is nothing else.
func wordsOf(name string) []string {
	plain := strings.Map(func(r rune) rune {
		if unicode.Is(unicode.Mn, r) && r < 0x3000 || strings.ContainsRune("'’`.", r) {
			return -1
		}
		return unicode.ToLower(r)
	}, norm.NFD.String(norm.NFKC.String(name)))
	all := strings.Fields(notWord.ReplaceAllString(norm.NFC.String(plain), " "))
	if own := slices.DeleteFunc(slices.Clone(all), func(w string) bool { return slices.Contains(common, w) }); len(own) > 0 {
		return own
	}
	return all
}

// alike says how much two names are the same, from 0 to 1.
func alike(a, b []string) float64 {
	if len(a) == 0 || len(b) == 0 {
		return 0
	}
	x, y := []rune(strings.Join(a, "")), []rune(strings.Join(b, ""))
	if slices.Equal(x, y) {
		return 1
	}
	if len(x) > len(y) {
		a, b, x, y = b, a, y, x
	}
	if len(x) >= 4 && !slices.ContainsFunc(a, func(w string) bool { return !slices.Contains(b, w) }) {
		return 0.9
	}
	least := 6
	if x[0] >= 0x3000 {
		least = 3 // a sign of these is a word
	}
	if len(x) >= least && strings.Contains(string(y), string(x)) {
		return 0.85
	}
	pairs := func(s []rune) map[[2]rune]bool {
		out := map[[2]rune]bool{}
		for i := 0; i <= len(s); i++ {
			p := [2]rune{' ', ' '}
			if i > 0 {
				p[0] = s[i-1]
			}
			if i < len(s) {
				p[1] = s[i]
			}
			out[p] = true
		}
		return out
	}
	p, q := pairs(x), pairs(y)
	both := 0
	for k := range p {
		if q[k] {
			both++
		}
	}
	return 2 * float64(both) / float64(len(p)+len(q))
}
