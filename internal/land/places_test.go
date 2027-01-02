package land

import (
	"encoding/json/v2"
	"fmt"
	"maps"
	"math"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
)

// place is a small piece of the map as the source gives it, from somewhere everybody may go.
type place struct {
	What     string     `json:"what"`
	From     string     `json:"from"`
	At       geo.LatLon `json:"at"`
	Within   float64    `json:"within"`
	Elements []Element  `json:"elements"`
}

// flat puts it on a plan: feet from its middle.
func (p place) flat(at geo.LatLon) Point {
	return Point{(at.Lon - p.At.Lon) * 364000 * math.Cos(p.At.Lat*math.Pi/180), (p.At.Lat - at.Lat) * 364000}
}

// tally counts what came of it, in words.
func tally(m Tile) map[string]int {
	n := map[string]int{}
	for _, b := range m.Buildings {
		n["building"]++
		if b.Is == "" {
			n["unknown"]++
		} else {
			n[b.Is]++
		}
		if len(b.Holes) > 0 {
			n["courtyard"]++
		}
		if len(b.Parts) > 0 {
			n["in parts"]++
		}
	}
	for _, b := range m.Barriers {
		n["~"+b.Kind]++
	}
	for _, a := range m.Areas {
		n["ground "+a.Kind]++
	}
	for _, r := range m.Roads {
		n["way "+r.Kind]++
	}
	for _, t := range m.Things {
		n[t.Kind]++
	}
	n["gate"], n["tree"], n["rails"] = len(m.Gates), len(m.Trees), len(m.Rails)
	return n
}

func TestPlaces(t *testing.T) {
	files, _ := filepath.Glob("testdata/places/*.json")
	raw, err := os.ReadFile("testdata/places.want.json")
	if err != nil {
		t.Fatal(err)
	}
	var want map[string]struct {
		Says   string         `json:"says"`
		Counts map[string]int `json:"counts"`
	}
	if err := json.Unmarshal(raw, &want); err != nil {
		t.Fatal(err)
	}
	for _, f := range files {
		name := strings.TrimSuffix(filepath.Base(f), ".json")
		raw, _ := os.ReadFile(f)
		var p place
		if err := json.Unmarshal(raw, &p); err != nil {
			t.Fatal(err)
		}
		r := p.Within
		got := tally(ReadTile(p.Elements, p.flat, func(q Point) bool { return math.Abs(q[0]) < r && math.Abs(q[1]) < r }, []Point{{-r, -r}, {r, -r}, {r, r}, {-r, r}}))
		maps.DeleteFunc(got, func(_ string, n int) bool { return n == 0 })
		if os.Getenv("SHOW") != "" {
			var out []string
			for _, k := range slices.Sorted(maps.Keys(got)) {
				out = append(out, fmt.Sprintf("%q: %d", k, got[k]))
			}
			fmt.Printf("%q: {%s}\n", name, strings.Join(out, ", "))
		}
		if !maps.Equal(got, want[name].Counts) {
			t.Errorf("%s (%s): %s\n got %v\nwant %v", name, p.What, want[name].Says, got, want[name].Counts)
		}
	}
}

// A tower in the next tile that reaches over the edge is in the way as well.
func TestNothingIsPutIntoTheNeighborsTower(t *testing.T) {
	plan := func(p LatLon) Point { return Point{p.Lon, p.Lat} }
	box := func(x0, z0, x1, z1 float64) []LatLon {
		return []LatLon{{Lon: x0, Lat: z0}, {Lon: x1, Lat: z0}, {Lon: x1, Lat: z1}, {Lon: x0, Lat: z1}, {Lon: x0, Lat: z0}}
	}
	all := []Element{
		{Type: "way", ID: 1, Tags: Tags{"highway": "residential"}, Geometry: []LatLon{{Lon: 10, Lat: 300}, {Lon: 590, Lat: 300}}},
		{Type: "way", ID: 2, Tags: Tags{"building": "yes", "building:levels": "30"}, Geometry: box(300, 100, 1100, 280)},
		{Type: "way", ID: 3, Tags: Tags{"building": "yes", "building:levels": "30"}, Geometry: box(300, 320, 1100, 500)},
	}
	here := func(p Point) bool { return p[0] >= 0 && p[0] < 600 && p[1] >= 0 && p[1] < 600 }
	m := ReadTile(all, plan, here, nil)
	if len(m.Buildings) != 0 {
		t.Fatal("the towers are the next tile's")
	}
	towers := Standing(all, plan)
	size := Size{44, 30, 5, 11}
	s, ok := SiteOf(size, m, Point{450, 300}, towers, here)
	if !ok {
		t.Fatal("there is room to the west of them")
	}
	for _, q := range towers {
		if geo.Close(size.on(s, 0), q, 0) {
			t.Fatal("it stands in a tower", s)
		}
	}
}

// What people do at home is no shop in a block of flats in America, and one like any other in Rome. Both spots are at sea; the client has
// the same test.
func TestShopsUnderFlats(t *testing.T) {
	for _, c := range []struct {
		lat, lon   float64
		kind       string
		size       float64
		key, value string
		off        float64
		want       Trade
	}{
		{45, -53, "apartments", 100, "shop", "hairdresser", 0, ""},
		{45, -53, "apartments", 100, "shop", "bakery", 0, "bakery"},
		{41.5, 11, "apartments", 100, "shop", "hairdresser", 0, "salon"},
		{41.5, 11, "residential", 40, "shop", "bakery", 0, ""},
		{41.5, 11, "residential", 100, "shop", "bakery", 0, "bakery"},
		{41.5, 11, "school", 100, "shop", "bakery", 0, ""},
		{41.5, 11, "yes", 100, "shop", "bakery", 20, "bakery"},
		{41.5, 11, "yes", 100, "shop", "bakery", 45, ""},
	} {
		wide := 364_000 * math.Cos(c.lat*math.Pi/180)
		earth := func(x, z float64) LatLon { return LatLon{Lat: c.lat - z/364_000, Lon: c.lon + x/wide} }
		s := c.size
		m := ReadTile([]Element{
			{Type: "way", ID: 1, Tags: Tags{"building": c.kind}, Geometry: []LatLon{earth(0, 0), earth(s, 0), earth(s, s), earth(0, s), earth(0, 0)}},
			Dot("node", 2, Tags{c.key: c.value}, earth(s/2, s*0.9+c.off+s*0.1*min(1, c.off))),
		}, func(p LatLon) Point { return Point{(p.Lon - c.lon) * wide, (c.lat - p.Lat) * 364_000} }, func(Point) bool { return true }, nil)
		if len(m.Buildings) != 1 || m.Buildings[0].Trade != c.want {
			t.Errorf("%+v: %+v", c, m.Buildings)
		}
	}
}

// The building of a gas station is one, and the roof over its pumps isn't. Its road is the closest that has a name.
func TestAGasStationHasANameAndARoad(t *testing.T) {
	shop := Building{ID: 8, Kind: "hall", Trade: "fuel", Outline: []Point{{0, 0}, {50, 0}, {50, 30}, {0, 30}}}
	roof, bakery := shop, shop
	roof.Kind, bakery.Trade = "roof", "bakery"
	if !Station(shop) || Station(roof) || Station(bakery) {
		t.Error("only the first of them is one to walk into")
	}
	if Called(shop) == "" {
		t.Error("it has nothing over its door")
	}
	roads := []Road{
		{Kind: "street", Line: []Point{{-100, 60}, {100, 60}}},
		{Kind: "walk", Name: "The path", Line: []Point{{-100, 40}, {100, 40}}},
		{Kind: "street", Name: "Side Street", Line: []Point{{200, -100}, {200, 200}}},
		{Kind: "main", Name: "Main Street", Line: []Point{{-100, 90}, {100, 90}}},
	}
	if got := RoadBy(roads, Point{25, 15}); got != "Main Street" {
		t.Errorf("it stands at %q", got)
	}
	if got := RoadBy(roads, Point{25, 900}); got != "" {
		t.Errorf("out there it stands at %q", got)
	}
}
