package land

import (
	"math"
	"slices"
	"strconv"
	"strings"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/geo"
)

// Trade is what is sold somewhere. The map is full of real chains; here every shop is one of ours. A real name is only ever read, to find
// out what is sold there: nothing that leaves the server has one in it. The list of them is in src/rules/earth/brands.ts, and who has which name
// is worked out in whose.go.
type Trade string

// eats is where one gets something to eat, as in src/rules/earth/brands.ts.
func eats(t Trade) bool {
	return slices.Contains(content.Earth().Brands.Eats, string(t))
}

// kitchen is which one it is, for whatever is one.
func kitchen(trade Trade, t Tags) Trade {
	if trade != "food" && trade != "coffee" {
		return trade
	}
	if c, ok := chainAt(t); ok && (oneOf(string(c.trade), "coffee", "tea", "bakery") || eats(c.trade)) {
		return c.trade
	}
	for _, said := range []string{"cuisine", "name"} {
		text := strings.ToLower(t[said])
		at := slices.IndexFunc(cuisines(), func(c chain) bool { return text != "" && c.is.MatchString(text) })
		if at < 0 {
			continue
		}
		// a cafe with a cake in its name is still one
		if own := cuisines()[at].trade; trade == "food" || t[said] == t["cuisine"] || oneOf(string(own), "ice", "donuts", "tea") {
			return own
		}
	}
	return trade
}

// workshop is what a garage or a car dealer really is, by its name.
func workshop(trade Trade, name string) Trade {
	if trade == "garage" || trade == "dealer" {
		for _, c := range workshops() {
			if c.is.MatchString(strings.ToLower(name)) {
				return c.trade
			}
		}
	}
	return trade
}

// TradeOf is what a thing on the map is to somebody with errands, or nothing for everything else.
func TradeOf(t Tags) Trade {
	b := &content.Earth().Brands
	// worked out already, where it was found: src/rules/earth/found.ts
	if own := t["our:trade"]; own != "" {
		return Trade(own)
	}
	if kind := b.Amenity[t["amenity"]]; kind != "" {
		return kitchen(Trade(kind), t)
	}
	// a church or a town hall sells nothing, whatever its name sounds like
	if t["amenity"] != "" && t["shop"] == "" {
		return ""
	}
	if t["brand"] != "" || t["shop"] != "" {
		// what sells milk beside its pumps is a corner shop as well
		if c, ok := chainAt(t); ok && (c.trade != "fuel" || t["shop"] != "convenience") {
			return c.trade
		}
	}
	if s := t["shop"]; s != "" {
		if kind := b.Shop[s]; kind != "" {
			return workshop(Trade(kind), t["name"])
		}
		if oneOf(s, "no", "vacant") {
			return ""
		}
		return "stuff"
	}
	if kind := b.Tourism[t["tourism"]]; kind != "" {
		return Trade(kind)
	}
	if kind := b.Leisure[t["leisure"]]; kind != "" {
		return Trade(kind)
	}
	if t["leisure"] == "park" {
		return "park"
	}
	return ""
}

// ours is what we call it, by its sign, and for what is nobody's shop by its number. The same building always has the same one.
func ours(id int64, trade Trade, sign int) string {
	b := &content.Earth().Brands
	if name := nameOf(trade, sign); name != "" {
		return name
	}
	return b.Front[int(Dice(id)()*float64(len(b.Front)))] + " " + b.Trades[string(trade)]
}

// Shop is one on the feet of its tile: the middle of it, and how far from there its walls are at most.
type Shop struct {
	ID    int64   `json:"id"`
	Name  string  `json:"name"`
	Trade Trade   `json:"trade"`
	At    Point   `json:"at"`
	Half  float64 `json:"half"`
}

// ShopsOn are the shops on a tile.
func ShopsOn(elements []Element, place func(LatLon) Point, here func(Point) bool) []Shop {
	var out []Shop
	signs := signsOf(elements, place)
	for i := range elements {
		e := &elements[i]
		trade := tradeAt(e)
		// the building of a gas station is the one to walk into, and not the roof over the pumps
		if trade == "" || (e.Tags["building"] == "roof" && trade != "fuel") {
			continue
		}
		points := geo2(e.Geometry, place)
		if at, ok := e.At(); e.Geometry == nil && ok {
			points = []Point{place(at)}
		}
		if len(points) == 0 {
			continue
		}
		at := points[0]
		if len(points) > 2 {
			at = geo.Middle(points)
		}
		if !here(at) || math.IsNaN(at[0]+at[1]) || math.IsInf(at[0]+at[1], 0) {
			continue
		}
		half := 6.0
		for _, p := range points {
			half = max(half, geo.Dist(p, at))
		}
		out = append(out, Shop{e.ID, ours(e.ID, trade, signs[e.key()]), trade, geo.Tenths(at), geo.Round(half)})
	}
	return out
}

// SoldAt is what a place really sells that somebody else sorted, and which chain of ours it is, as a number, or nothing. A chain is only
// one if it sells about what the place is said to: there are streets and uncles by the same name.
func SoldAt(trade Trade, name, brand string) (Trade, string) {
	c, ok := chainOf(brand, false)
	if !ok || !Akin(c.trade, trade) {
		c, ok = chainOf(name, true)
	}
	if ok && Akin(c.trade, trade) {
		return c.trade, strconv.Itoa(c.no)
	}
	return kitchen(workshop(trade, name), Tags{"amenity": "restaurant", "name": name}), ""
}

// families are trades that people mix up, or that one shop can be all of.
var families = [][]Trade{
	{"food", "noodles", "sushi", "trattoria", "pizza", "burgers", "steak", "tacos", "bistro", "seafood", "curry", "chicken", "kebab", "sandwiches", "bakery", "ice", "donuts", "sweets", "coffee", "tea", "bar", "pub", "club", "garden", "wine", "groceries"},
	{"clothes", "shoes", "jewelry", "sports", "antiques", "art", "souvenirs", "stuff", "furniture", "books", "toys", "florist", "kiosk", "corner", "groceries", "greens", "butcher", "pharmacy", "beauty", "salon", "phones", "hardware", "bikes"},
	{"garage", "oil", "tires", "parts", "dealer", "wash", "fuel", "corner"},
	{"gym", "beauty", "salon", "doctor", "pharmacy", "optician"},
	{"office", "bank", "post", "stuff", "books"},
	{"bowling", "pool", "arcade", "lasertag", "rink", "bar", "gym"},
	{"theater", "cinema", "club", "bar"},
	{"hotel", "bar", "food"},
}

// Akin says whether two trades could be the same shop, told by two people.
func Akin(a, b Trade) bool {
	return a == b || slices.ContainsFunc(families, func(f []Trade) bool { return slices.Contains(f, a) && slices.Contains(f, b) })
}
