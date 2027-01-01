package maps

import (
	"encoding/binary"
	"math"
	"slices"
	"testing"

	"github.com/flagon-io/exoverse/internal/land"
)

// message is what a tile is made of: numbers, and things with a length.
type message []byte

func (m message) number(field int, v uint64) message {
	return binary.AppendUvarint(binary.AppendUvarint(m, uint64(field)<<3), v)
}
func (m message) put(field int, in []byte) message {
	return append(binary.AppendUvarint(binary.AppendUvarint(m, uint64(field)<<3|2), uint64(len(in))), in...)
}
func word(s string) message { return message{}.put(1, []byte(s)) }

func TestReadsPlacesOffTheirTile(t *testing.T) {
	sure := binary.LittleEndian.AppendUint64(message{3<<3 | 1}, math.Float64bits(0.97))
	keys := []string{"id", "@name", "taxonomy", "confidence", "operating_status", "sources", "addresses"}
	values := [][]byte{word("a"), word("Pin & Gone"), word(`{"primary":"bowling_alley","hierarchy":["arts_and_entertainment","bowling_alley"]}`), sure, word("permanently_closed"),
		word(`[{"dataset":"BrightQuery"}]`), word(`[{"freeform":"1 Sea St, 14th Floor"}]`), word(`{"primary":"lake","hierarchy":["lake"]}`)}
	dot := func(x, y int64, tags ...uint64) []byte {
		var in, at message
		for _, v := range tags {
			in = binary.AppendUvarint(in, v)
		}
		for _, v := range []uint64{9, uint64(x<<1 ^ x>>63), uint64(y<<1 ^ y>>63)} {
			at = binary.AppendUvarint(at, v)
		}
		return message{}.put(2, in).number(3, 1).put(4, at)
	}
	layer := message{}.put(1, []byte("place")).number(5, 100)
	for _, d := range [][]byte{
		dot(25, 50, 0, 0, 1, 1, 2, 2, 3, 3),
		dot(-1, 50, 0, 0, 1, 1, 2, 2, 3, 3), // the next tile has it
		dot(25, 50, 0, 0, 2, 7, 3, 3),       // nothing one can go to
		dot(75, 50, 0, 0, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6),
	} {
		layer = layer.put(2, d)
	}
	for _, k := range keys {
		layer = layer.put(3, []byte(k))
	}
	for _, v := range values {
		layer = layer.put(4, v)
	}
	raw := message{}.put(3, layer)
	all, err := spotsOf(raw)
	if err != nil || len(all) != 2 {
		t.Fatal(len(all), err)
	}
	if a := all[0]; a.trade != "bowling" || a.name != "Pin & Gone" || a.sure != 0.97 || a.at != (point{0.25, 0.5}) || a.closed || a.listed || a.upstairs {
		t.Errorf("%+v", a)
	}
	if b := all[1]; !b.closed || !b.listed || !b.upstairs {
		t.Errorf("%+v", b)
	}
	for n := range raw {
		_, _ = spotsOf(raw[:n]) // half a tile is an error, and nothing worse
	}
	if none, err := spotsOf(nil); err != nil || len(none) != 0 {
		t.Error("there is something on a tile that isn't there")
	}
}

// At sea, in feet from the middle of a tile.
func TestWhatIsFoundIsPutToWhatIsThere(t *testing.T) {
	from := LatLon{Lat: 45, Lon: -53}
	wide := 364_000 * math.Cos(from.Lat*math.Pi/180)
	earth := func(p point) LatLon {
		return LatLon{Lat: from.Lat - (p[1]-0.5)*10_000/364_000, Lon: from.Lon + (p[0]-0.5)*10_000/wide}
	}
	at := func(x, z float64) point { return point{0.5 + x/10_000, 0.5 + z/10_000} }
	hall := func(id int64, x, z, w, d float64, floors string) Element {
		var g []LatLon
		for _, c := range []point{{x, z}, {x + w, z}, {x + w, z + d}, {x, z + d}, {x, z}} {
			g = append(g, earth(at(c[0], c[1])))
		}
		return Element{Type: "way", ID: id, Tags: land.Tags{"building": "yes", "building:levels": floors}, Geometry: g}
	}
	shop := func(id int64, x, z float64, name, key, value string) Element {
		return land.Dot("node", id, land.Tags{"name": name, key: value}, earth(at(x, z)))
	}
	built := []Element{
		hall(1, 0, 0, 100, 100, "2"), hall(2, 1000, 0, 200, 200, "20"), hall(3, 2000, 0, 200, 200, "1"), hall(4, 3000, 0, 100, 100, "5"),
	}
	sold := []Element{
		shop(1, 50, 50, "Café Ünsinn", "amenity", "cafe"),
		shop(2, 2100, 100, "Barge Foods", "shop", "supermarket"),
		shop(3, -2000, 0, "The Last Crumb", "shop", "bakery"),
		shop(4, -3000, 0, "Moved Next Door", "shop", "bakery"),
	}
	spot := func(id string, x, z float64, name string, trade land.Trade, sure float64, more ...func(*spotted)) spotted {
		s := spotted{id: id, at: at(x, z), name: name, trade: trade, sure: sure}
		for _, f := range more {
			f(&s)
		}
		return s
	}
	closed := func(s *spotted) { s.closed = true }
	offices := func(s *spotted) { s.trade, s.sort = "", "office" }
	all := []spotted{
		spot("new", 0, 2000, "Gutter Ball", "bowling", 0.96),
		spot("again", 100, 2000, "GUTTER BALL!", "bowling", 0.95),
		spot("same", 250, 50, "Cafe Unsinn", "coffee", 0.99),
		spot("door", 60, 55, "Another Name", "bar", 0.99),
		spot("counter", 2020, 20, "Beans", "coffee", 0.99),
		spot("twin", 150, 2000, "Lanes by the Sea", "bowling", 0.95),
		spot("doubt", 0, 3000, "Perhaps Pizza", "pizza", 0.92),
		spot("rumor", 0, 4000, "Rumor", "pizza", 0.8),
		spot("letters", 0, 4500, "Letters Ltd", "pizza", 0.99, func(s *spotted) { s.listed = true }),
		spot("up", 0, 5000, "Up There", "pizza", 0.99, func(s *spotted) { s.upstairs = true }),
		spot("home", 1100, 100, "Dr. Home", "doctor", 0.99),
		spot("gone", -2010, 0, "Last Crumb", "bakery", 0.9, closed),
		spot("moved", -3010, 0, "Moved Next Door", "bakery", 0.9, closed), spot("moved2", -2850, 0, "Moved Next Door", "bakery", 0.99),
		spot("o1", 3010, 10, "A", "", 0.95, offices), spot("o2", 3020, 10, "B", "", 0.95, offices), spot("o3", 3030, 10, "C", "", 0.95, offices), spot("o4", 3040, 10, "D", "", 0.95, offices),
	}
	f := sorted(all, sold, built, earth)
	var got []string
	for _, s := range []string{"new", "again", "twin", "same", "door", "counter", "doubt", "rumor", "letters", "up", "home", "gone", "moved", "moved2"} {
		if slices.ContainsFunc(f.Add, func(e Element) bool { return e.ID == numberFor(s) }) {
			got = append(got, s)
		}
	}
	if want := []string{"new", "doubt"}; !slices.Equal(got, want) {
		t.Errorf("found %v, want %v", got, want)
	}
	if !slices.Equal(f.Drop, []int64{3}) {
		t.Errorf("closed: %v", f.Drop)
	}
	if len(f.Is) != 1 || f.Is["way4"] != "office" {
		t.Errorf("kinds: %v", f.Is)
	}
	for _, e := range f.Add {
		for k := range e.Tags {
			if k != "our:trade" && k != "our:chain" {
				t.Errorf("%q is written down", k)
			}
		}
	}
	if left := f.sold(sold); len(left) != len(sold)-1+len(f.Add) {
		t.Errorf("%d shops", len(left))
	}
	if f.with(built)[3].Tags["our:is"] != "office" || built[3].Tags["our:is"] != "" {
		t.Error("the kind of a building got lost, or into what is shared")
	}
	var none *found
	if len(none.sold(sold)) != len(sold) || len(none.with(built)) != len(built) {
		t.Error("nobody looked yet, and something is gone")
	}
}

// Half of the companies on that list have the address of whoever runs them.
func TestNobodyKeepsAShopAtHome(t *testing.T) {
	from := LatLon{Lat: 45, Lon: -53}
	wide := 364_000 * math.Cos(from.Lat*math.Pi/180)
	earth := func(p point) LatLon {
		return LatLon{Lat: from.Lat - (p[1]-0.5)*10_000/364_000, Lon: from.Lon + (p[0]-0.5)*10_000/wide}
	}
	at := func(x, z float64) point { return point{0.5 + x/10_000, 0.5 + z/10_000} }
	var built []Element
	put := func(x, z, size float64, made string) {
		var g []LatLon
		for _, c := range []point{{x, z}, {x + size, z}, {x + size, z + size}, {x, z + size}, {x, z}} {
			g = append(g, earth(at(c[0], c[1])))
		}
		built = append(built, Element{Type: "way", ID: int64(len(built) + 1), Tags: land.Tags{"building": made}, Geometry: g})
	}
	// a street of houses, the same again with three shops side by side, and one with a store on the corner
	for k := range 3 {
		for i := range 8 {
			made := "yes"
			if k == 2 && i == 3 {
				made = "retail"
			}
			put(float64(i%4)*100, float64(k)*1500+float64(i/4)*120, 45, made)
		}
	}
	spot := func(id string, x, z float64, name string, trade land.Trade) spotted {
		return spotted{id: id, at: at(x, z), name: name, trade: trade, sure: 0.99}
	}
	f := sorted([]spotted{
		spot("home", 120, 20, "Wax On", "salon"), spot("yard", 180, 80, "Shoes by Mail", "shoes"),
		spot("row1", 20, 1520, "Gull Books", "books"), spot("row2", 120, 1520, "Tide Records", "stuff"), spot("row3", 220, 1520, "Pier Bakery", "bakery"),
		spot("corner", 320, 3020, "Buoy Corner", "corner"),
	}, nil, built, earth)
	for id, want := range map[string]bool{"home": false, "yard": false, "row1": true, "row2": true, "row3": true, "corner": true} {
		if got := slices.ContainsFunc(f.Add, func(e Element) bool { return e.ID == numberFor(id) }); got != want {
			t.Errorf("%s: %v", id, got)
		}
	}
}

func TestNamesThatAreTheSame(t *testing.T) {
	for _, c := range []struct {
		a, b string
		same bool
	}{
		{"Café Ünsinn", "CAFE UNSINN", true}, {"Joe's Pier", "Joes Pier Restaurant", true}, {"The Gull", "Gull & Sons Fish", true},
		{"ラーメン海", "ラーメン海 本店", true}, {"Sea Books", "Pier Bikes", false}, {"Bar", "Hotel", false}, {"", "Gull", false}, {"Harbor Bikes", "Harbor Bank", false},
	} {
		if got := alike(wordsOf(c.a), wordsOf(c.b)); (got >= 0.75) != c.same {
			t.Errorf("%q and %q: %.2f", c.a, c.b, got)
		}
	}
}
