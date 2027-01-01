package land

import (
	"cmp"
	"fmt"
	"math"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"sync"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/geo"
)

// sight is how far apart two shops of the same chain are at least, in feet.
const sight = 700

// LookAt is the look of a place, or nothing where it is the plain one: src/rules/earth/regions.ts.
func LookAt(lat, lon float64) string {
	for _, r := range content.Earth().Brands.Regions {
		for _, b := range r.Boxes {
			if lat >= b[0] && lat < b[1] && lon >= b[2] && lon < b[3] {
				return r.Look
			}
		}
	}
	return ""
}

type chain struct {
	trade Trade
	no    int
	is    *regexp.Regexp
}

func compiled(all []content.Known) (out []chain) {
	for _, c := range all {
		out = append(out, chain{Trade(c.Trade), c.No, regexp.MustCompile(c.Is)})
	}
	return out
}

var (
	chains   = sync.OnceValue(func() []chain { return compiled(content.Earth().Brands.Chains) })
	cuisines = sync.OnceValue(func() []chain { return compiled(content.Earth().Brands.Cuisine) })
)

// chainOf is which of ours a chain is, by its name. First: only if the name begins with it.
func chainOf(name string, first bool) (chain, bool) {
	name = strings.ReplaceAll(strings.ToLower(name), "’", "'")
	from := 0
	if strings.HasPrefix(name, "the ") {
		from = 4
	}
	for _, c := range chains() {
		if at := c.is.FindStringIndex(name); at != nil && (!first || at[0] == from || at[0] == 0) {
			return c, true
		}
	}
	return chain{}, false
}

// chainAt is the chain that something on the map belongs to.
func chainAt(t Tags) (chain, bool) {
	switch {
	case t["our:trade"] != "":
		no, err := strconv.Atoi(t["our:chain"])
		return chain{trade: Trade(t["our:trade"]), no: no}, err == nil
	case t["brand"] != "":
		return chainOf(t["brand"], false)
	case t["shop"] != "" || t["amenity"] != "":
		return chainOf(t["name"], true)
	case t["tourism"] != "":
		return chainOf(t["name"], false)
	}
	return chain{}, false
}

// spotOf is where it is: a point, or the middle of its corners' box.
func spotOf(e *Element) (LatLon, bool) {
	if at, ok := e.At(); ok {
		return at, true
	}
	if len(e.Geometry) == 0 {
		return LatLon{}, false
	}
	s, n, w, o := math.Inf(1), math.Inf(-1), math.Inf(1), math.Inf(-1)
	for _, p := range e.Geometry {
		s, n, w, o = min(s, p.Lat), max(n, p.Lat), min(w, p.Lon), max(o, p.Lon)
	}
	return LatLon{Lat: (s + n) / 2, Lon: (w + o) / 2}, true
}

// tradeAt is TradeOf, and for a restaurant that nobody knows the kitchen of what people eat around there.
func tradeAt(e *Element) Trade {
	trade := TradeOf(e.Tags)
	if trade != "food" || e.Tags["cuisine"] != "" {
		return trade
	}
	if _, known := chainAt(e.Tags); known {
		return trade
	}
	at, ok := spotOf(e)
	if !ok {
		return trade
	}
	if local := content.Earth().Brands.Local[LookAt(at.Lat, at.Lon)]; len(local) > 0 {
		return Trade(local[int(Dice(e.ID)()*float64(len(local)))])
	}
	return trade
}

// key is an element by its kind and number, as a point and a way may have the same one.
type key struct {
	kind string
	id   int64
}

func (e *Element) key() key { return key{e.Type, e.ID} }

func manyOf(o *content.Own) int { return len(o.Hand) + len(o.Nouns)*len(content.Earth().Brands.First) }

// signsOf is the sign of everything on a piece of map that sells something: below 0 a chain of ours, from 1 on a name of its own.
// How the names are dealt out, so that no two in sight of each other have the same one, is told in src/rules/earth/whose.ts.
func signsOf(elements []Element, place func(LatLon) Point) map[key]int {
	b := &content.Earth().Brands
	type one struct {
		of    key
		trade Trade
		no    int
		dot   bool
		at    Point
		tile  geo.Tile
		hash  int
	}
	type group struct {
		trade Trade
		tile  geo.Tile
		dot   bool
	}
	var all []*one
	for i := range elements {
		e := &elements[i]
		if e.Tags == nil {
			continue
		}
		trade := tradeAt(e)
		at, ok := spotOf(e)
		if b.Names[string(trade)] == "" || !ok {
			continue
		}
		no := -1
		if c, ok := chainAt(e.Tags); ok && c.trade == trade {
			no = c.no
		}
		all = append(all, &one{e.key(), trade, no, e.Type == "node", place(at), geo.TileOf(at), int(math.Floor(Dice(e.ID)() * (1 << 31)))})
	}
	slices.SortStableFunc(all, func(p, q *one) int { return cmp.Or(cmp.Compare(p.hash, q.hash), cmp.Compare(p.of.id, q.of.id)) })
	out := map[key]int{}
	groups := map[group][]*one{}
	for _, o := range all {
		g := group{o.trade, o.tile, o.dot}
		groups[g] = append(groups[g], o)
	}
	for g, list := range groups {
		own := b.Own[string(g.trade)]
		if own == nil {
			continue
		}
		many := manyOf(own)
		var slots []int
		hand := 0
		for i := range many {
			if (i>>2)&3 == g.tile[0]&1+2*(g.tile[1]&1) && (i&3 == 3) != g.dot {
				slots = append(slots, i)
				if i < len(own.Hand) {
					hand++
				}
			}
		}
		rest := len(slots) - hand
		taken := map[int]bool{}
		for i, o := range list {
			switch {
			case i >= hand && rest > 0:
				if (i-hand)%rest == 0 {
					clear(taken)
				}
				k := o.hash % rest
				for taken[k] {
					k = (k + 1) % rest
				}
				taken[k] = true
				out[o.of] = 1 + slots[hand+k] + (i-hand)/rest*many
			case len(slots) > 0:
				out[o.of] = 1 + slots[i%len(slots)] + i/len(slots)*many
			default:
				out[o.of] = 1 + i*many
			}
		}
	}
	type which struct {
		trade Trade
		no    int
	}
	same := map[which][]*one{}
	for _, o := range all {
		if o.no < 0 {
			continue
		}
		w := which{o.trade, o.no}
		// the point and the building of one shop are one shop
		if !slices.ContainsFunc(same[w], func(p *one) bool {
			far := geo.Dist(p.at, o.at)
			return far < sight && (p.dot == o.dot || far > 60)
		}) {
			out[o.of] = -1 - o.no
		}
		same[w] = append(same[w], o)
	}
	return out
}

// named is the name with some number, from 0, as in src/rules/earth/names.ts. The ones by hand come first.
func named(trade Trade, n int) string {
	b := &content.Earth().Brands
	o := b.Own[string(trade)]
	if o == nil {
		return ""
	}
	all := manyOf(o)
	i, round := n%all, n/all
	again := ""
	if round > 0 {
		again = " No. " + strconv.Itoa(round+1)
	}
	if i < len(o.Hand) {
		return o.Hand[i] + again
	}
	k := i - len(o.Hand)
	w := k % len(o.Nouns)
	f := (k/len(o.Nouns) + w*11) % len(b.First)
	the := ""
	if o.The {
		the = "The "
	}
	return fmt.Sprintf("%s%s %s%s", the, b.First[f], o.Nouns[w], again)
}

// nameOf is what it says over the door of a shop with some sign, or nothing where none of ours is in that trade.
func nameOf(trade Trade, sign int) string {
	b := &content.Earth().Brands
	if ours := b.Ours[string(trade)]; sign < 0 && -1-sign < len(ours) {
		return ours[-1-sign]
	}
	if sign > 0 {
		return cmp.Or(named(trade, sign-1), b.Names[string(trade)])
	}
	return b.Names[string(trade)]
}
