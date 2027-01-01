package maps

import (
	"encoding/json/v2"
	"maps"
	"math"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

// The same map from another place: the vector tiles of OpenFreeMap, which are OpenStreetMap too but come from a cache, so they are here
// at once and never refused. They know less: no single trees, no names of paths.

var highways = map[string]string{"motorway": "motorway", "trunk": "trunk", "primary": "primary", "secondary": "secondary", "tertiary": "tertiary", "minor": "residential", "service": "service", "track": "track", "path": "footway", "pedestrian": "pedestrian"}

// tagsOf is what a feature would be tagged with on the map itself, as far as anyone here asks for it.
func tagsOf(f *land.Feature) land.Tags {
	kind, brunnel := f.Text("class"), f.Text("brunnel")
	switch f.Layer {
	case "building":
		if hide, ok := f.Tags["hide_3d"]; ok && hide != false && hide != 0.0 && hide != "" {
			return nil
		}
		t := land.Tags{"building": "yes"}
		if h, ok := f.Number("render_height"); ok && h > 6 {
			t["building:levels"] = strconv.Itoa(int(max(1, geo.Round(h/3.4))))
		}
		return t
	case "transportation":
		way := highways[kind]
		if way == "" || brunnel == "tunnel" {
			return nil
		}
		if kind == "path" && f.Text("subclass") == "cycleway" {
			way = "cycleway"
		}
		t := land.Tags{"highway": way}
		if brunnel == "bridge" {
			t["bridge"] = "yes"
		}
		switch way, _ := f.Number("oneway"); way {
		case 1:
			t["oneway"] = "yes"
		case -1:
			t["oneway"] = "-1"
		}
		if f.Text("surface") == "unpaved" {
			t["surface"] = "unpaved"
		}
		return t
	case "water":
		if brunnel == "tunnel" {
			return nil
		}
		if kind == "swimming_pool" {
			return land.Tags{"leisure": kind}
		}
		// what is dry most of the year is ground
		if n, _ := f.Number("intermittent"); n == 1 {
			return nil
		}
		return land.Tags{"natural": "water"}
	case "waterway":
		t := land.Tags{"waterway": kind}
		if brunnel == "tunnel" {
			t["tunnel"] = "culvert"
		}
		if n, _ := f.Number("intermittent"); n == 1 {
			t["intermittent"] = "yes"
		}
		return t
	case "landcover":
		if kind == "sand" || kind == "wood" {
			return land.Tags{"natural": kind}
		}
	case "landuse":
		if kind == "pitch" || kind == "playground" {
			return land.Tags{"leisure": kind}
		}
	}
	return nil
}

type source struct {
	mu    sync.Mutex
	url   string
	until time.Time
}

const spareMap = "the spare map"

// rawTile is one tile of the vector map, as it comes.
func (m *Maps) rawTile(z, x, y int) ([]byte, error) {
	s := &m.source
	s.mu.Lock()
	if time.Now().After(s.until) {
		raw, err := m.get(spareMap, m.cfg.Vector, 12*time.Second, mb)
		var about struct {
			Tiles []string `json:"tiles"`
		}
		if err == nil {
			err = json.Unmarshal(raw, &about)
		}
		if err == nil && len(about.Tiles) == 0 {
			err = &status{spareMap, 0}
		}
		if err != nil {
			s.mu.Unlock()
			return nil, err
		}
		s.url, s.until = about.Tiles[0], time.Now().Add(6*time.Hour)
	}
	url := strings.NewReplacer("{z}", strconv.Itoa(z), "{x}", strconv.Itoa(x), "{y}", strconv.Itoa(y)).Replace(s.url)
	s.mu.Unlock()
	raw, err := m.get(spareMap, url, 12*time.Second, 32*mb)
	if err != nil {
		s.mu.Lock()
		s.until = time.Time{}
		s.mu.Unlock()
	}
	return raw, err
}

type point = geo.Point

// twice what is inside an outline; less than nothing for a hole, which runs the other way around.
func twice(ring []point) (sum float64) {
	for i, p := range ring {
		q := ring[(i+1)%len(ring)]
		sum += p[0]*q[1] - q[0]*p[1]
	}
	return
}

// steady is a number that is the same from one fetch to the next, unlike its place in the file.
func steady(all []LatLon) int64 {
	h := int64(17)
	for _, p := range all[:min(3, len(all))] {
		h = (h*31 + int64(math.Abs(geo.Round(p.Lat*1e6)*7+geo.Round(p.Lon*1e6)))) % (1 << 40)
	}
	return h
}

// earthOf goes from the shares of a vector tile to the earth.
func earthOf(b Tile) func(point) LatLon {
	const n = 1 << 14
	u, v := float64(b[0]/block), float64(b[1]/block)
	return func(p point) LatLon {
		return LatLon{Lat: geo.Round(math.Atan(math.Sinh(math.Pi*(1-2*(v+p[1])/n)))*180e7/math.Pi) / 1e7, Lon: geo.Round(((u+p[0])/n*360-180)*1e7) / 1e7}
	}
}
func (m *Maps) featuresOn(b Tile) ([]land.Feature, error) {
	raw, err := m.rawTile(14, b[0]/block, b[1]/block)
	if err != nil {
		return nil, err
	}
	return land.Features(raw)
}

// commons is the ground on a block that is everybody's: areas, and the dots of those that have none here.
func (m *Maps) commons(b Tile) ([]Element, error) {
	all, err := m.featuresOn(b)
	if err != nil {
		return nil, err
	}
	earth, out := earthOf(b), []Element{}
	for _, f := range all {
		kind := f.Text("class")
		if land.CommonOf[kind] == "" || !(f.Layer == "landuse" || f.Layer == "poi" || (f.Layer == "park" && kind == "public_park")) || (kind == "park" && f.Text("subclass") != "park") {
			continue
		}
		tags := land.Tags{"common": kind}
		for _, ring := range f.Rings {
			if f.Type == 1 && len(ring) > 0 {
				at := earth(ring[0])
				out = append(out, land.Dot("node", steady([]LatLon{at}), tags, at))
			}
			if f.Type == 3 && len(ring) > 2 && twice(ring) > 0 {
				g := onEarth(ring, earth)
				out = append(out, Element{Type: "way", ID: steady(g), Tags: tags, Geometry: g})
			}
		}
	}
	return out, nil
}
func onEarth(ring []point, earth func(point) LatLon) []LatLon {
	out := make([]LatLon, len(ring))
	for i, p := range ring {
		out[i] = earth(p)
	}
	return out
}

var marks = []struct {
	key string
	is  *regexp.Regexp
}{
	{"amenity", regexp.MustCompile(`^(townhall|courthouse|library|theatre|arts_centre)$`)},
	{"tourism", regexp.MustCompile(`^(museum|zoo|aquarium|theme_park)$`)},
	{"historic", regexp.MustCompile(`^(monument|castle|ruins|fort)$`)},
	{"man_made", regexp.MustCompile(`^(lighthouse|windmill|observatory)$`)},
	{"leisure", regexp.MustCompile(`^stadium$`)},
}

// Marked is what could be the mark of a district on a block, tagged as on the map itself. It knows no encyclopedia, only what a place is.
func (m *Maps) Marked(b Tile) ([]Element, error) {
	all, err := m.featuresOn(b)
	if err != nil {
		return nil, err
	}
	earth := earthOf(b)
	var out []Element
	for _, f := range all {
		kind, name := f.Text("subclass"), f.Text("name")
		if f.Layer != "poi" || f.Type != 1 || name == "" || len(f.Rings) == 0 || len(f.Rings[0]) == 0 {
			continue
		}
		for _, k := range marks {
			if k.is.MatchString(kind) {
				at := earth(f.Rings[0][0])
				out = append(out, land.Dot("node", steady([]LatLon{at}), land.Tags{k.key: kind, "name": name}, at))
				break
			}
		}
	}
	return out, nil
}

// sellers are the shops and the like that are only a dot on a block: most of those that share a building with others are.
func (m *Maps) sellers(b Tile) ([]Element, error) {
	all, err := m.featuresOn(b)
	if err != nil {
		return nil, err
	}
	earth, brands, out := earthOf(b), &content.Earth().Brands, []Element{}
	for _, f := range all {
		kind := f.Text("subclass")
		if f.Layer != "poi" || f.Type != 1 || kind == "" || len(f.Rings) == 0 || len(f.Rings[0]) == 0 {
			continue
		}
		tags := land.Tags{}
		switch {
		case brands.Amenity[kind] != "":
			tags["amenity"] = kind
		case brands.Shop[kind] != "" || f.Text("class") == "shop":
			tags["shop"] = kind
		case brands.Tourism[kind] != "":
			tags["tourism"] = kind
		case brands.Leisure[kind] != "":
			tags["leisure"] = kind
		default:
			continue
		}
		// in every script there is, as others only know it by one of them
		for _, k := range []string{"name", "name:latin", "name:nonlatin", "name:en"} {
			if name := f.Text(k); name != "" {
				tags[k] = name
			}
		}
		at := earth(f.Rings[0][0])
		out = append(out, land.Dot("node", steady([]LatLon{at}), tags, at))
	}
	return out, nil
}

// callers says what the street under a line is called. The names come with lines of their own that run along the same streets, in the
// same shares of a tile.
func callers(all []land.Feature) func(ring []point) string {
	type named struct {
		name string
		ring []point
	}
	var streets []named
	for _, f := range all {
		if name := f.Text("name"); f.Layer == "transportation_name" && f.Type == 2 && name != "" && f.Text("class") != "path" {
			for _, r := range f.Rings {
				streets = append(streets, named{name, r})
			}
		}
	}
	far := func(ring []point, p point) float64 {
		best := math.Inf(1)
		for i := 1; i < len(ring); i++ {
			on, _ := geo.OnLine(ring[i-1], ring[i], p)
			best = min(best, geo.Dist(on, p))
		}
		return best
	}
	return func(ring []point) string {
		// halfway between two corners, since at the corners other streets are just as close
		i := len(ring) / 2
		mid := point{(ring[i-1][0] + ring[i][0]) / 2, (ring[i-1][1] + ring[i][1]) / 2}
		// about two and a half meters at the equator, which is what lines that were simplified apart from each other differ by
		best, name := 1.0/1000, ""
		for _, s := range streets {
			if d := far(s.ring, mid); d < best {
				best, name = d, s.name
			}
		}
		return name
	}
}

// vector is everything on a block of four by four tiles, which is one tile of the vector map, in the form Overpass gives it.
func (m *Maps) vector(b Tile) ([]Element, error) {
	found, err := m.featuresOn(b)
	if err != nil {
		return nil, err
	}
	return elementsOf(found, earthOf(b)), nil
}
func elementsOf(found []land.Feature, earth func(point) LatLon) []Element {
	called := callers(found)
	out := []Element{}
	for i := range found {
		f := &found[i]
		tags := tagsOf(f)
		if tags == nil || f.Type < 2 {
			continue
		}
		closed := func(ring []point) []LatLon { return onEarth(append(ring[:len(ring):len(ring)], ring[0]), earth) }
		// a lake keeps its islands: each outline with the holes that follow it
		if tags["natural"] == "water" {
			if f.Type != 3 {
				continue
			}
			first := len(out)
			for _, ring := range f.Rings {
				if len(ring) < 3 {
					continue
				}
				g := closed(ring)
				if twice(ring) > 0 {
					out = append(out, Element{Type: "relation", ID: steady(g), Tags: tags, Members: []land.Member{{Role: "outer", Geometry: g}}})
				} else if len(out) > first {
					last := &out[len(out)-1]
					last.Members = append(last.Members, land.Member{Role: "inner", Geometry: g})
				}
			}
			continue
		}
		for _, ring := range f.Rings {
			// a hole runs the other way around
			if len(ring) < 2 || (f.Type == 3 && twice(ring) <= 0) {
				continue
			}
			g := onEarth(ring, earth)
			if f.Type == 3 {
				g = closed(ring)
			}
			own := land.Tags{}
			maps.Copy(own, tags)
			// a bridge that goes on over the edge doesn't end there
			edge := func(p point) bool { return min(p[0], p[1]) <= 0 || max(p[0], p[1]) >= 1 }
			if first, last := edge(ring[0]), edge(ring[len(ring)-1]); own["bridge"] != "" && (first || last) {
				own["cut"] = map[[2]bool]string{{true, true}: "both", {true, false}: "start", {false, true}: "end"}[[2]bool{first, last}]
			}
			if own["highway"] != "" {
				if name := called(ring); name != "" {
					own["name"] = name
				}
			}
			out = append(out, Element{Type: "way", ID: steady(g), Tags: own, Geometry: g})
		}
	}
	knit(out)
	return out
}
