package maps

import (
	"cmp"
	"encoding/json/v2"
	"errors"
	"math"
	"net/http"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/web"
)

// The map from Overture Maps: OpenStreetMap, checked and sorted, together with the buildings that machines found on pictures from the air
// where nobody has drawn any. It lies in a few very large files, of which only whole tiles are asked for. What comes out of here is
// tagged the way OpenStreetMap does it, with its numbers, so that everybody after this only has to know one language.

const (
	overtureMap  = "https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/{release}/{theme}.pmtiles"
	overtureName = "the great map"
	overtureRest = 5 * time.Minute // before asking again after a failure

	closest = 14              // the zoom its tiles are taken from, one to a block
	brim    = 64.0 / 4096     // how far a tile goes on past its edge
	atBrim  = brim - 1.5/4096 // and where something counts as cut off there
	hair    = 1e-4            // two feet and a half at the most, as a share of a tile
	ours    = int64(1) << 40  // numbers from here on are ours, and not from OpenStreetMap
)

type overture struct {
	mu      sync.Mutex
	release string
	until   time.Time // the release is looked up again
	resting time.Time
	gone    map[string]time.Time // releases that weren't there
	kept    string               // the one that is written down
	themes  map[string]*archive
	base    *shelf[[]land.Feature] // one of these is under four blocks
}

// Great says whether there is one to ask.
func (m *Maps) Great() bool { return m.cfg.Overture != "" }

// theme is one of its files, and the release it is from. Without {release} in the address there is only the one.
func (m *Maps) theme(name string) (*archive, string, error) {
	o := &m.overture
	o.mu.Lock()
	defer o.mu.Unlock()
	if time.Now().Before(o.resting) {
		return nil, "", ErrLater
	}
	if time.Now().After(o.until) {
		release := "own"
		if strings.Contains(m.cfg.Overture, "{release}") {
			all := m.releases(o.gone)
			if len(all) == 0 {
				o.resting = time.Now().Add(overtureRest)
				return nil, "", &status{overtureName, http.StatusNotFound}
			}
			release = all[0]
		}
		if release != o.release {
			o.release, o.themes = release, map[string]*archive{}
		}
		o.until = time.Now().Add(12 * time.Hour)
	}
	a := o.themes[name]
	if a == nil {
		a = m.archive(overtureName, strings.NewReplacer("{release}", o.release, "{theme}", name).Replace(m.cfg.Overture))
		o.themes[name] = a
	}
	return a, o.release, nil
}

// features are those on one tile of a theme. There may be none.
func (m *Maps) features(theme string, z, x, y int) ([]land.Feature, error) {
	raw, err := m.greatTile(theme, z, x, y)
	if err != nil || raw == nil {
		return nil, err
	}
	return land.Features(raw)
}

// greatTile is one tile of a theme as it comes, or nothing where it has none.
func (m *Maps) greatTile(theme string, z, x, y int) ([]byte, error) {
	for {
		a, release, err := m.theme(theme)
		if err != nil {
			return nil, err
		}
		raw, err := a.tile(z, x, y)
		if errors.Is(err, errNone) {
			return nil, nil
		}
		// without the places there is still a map
		if err == nil || theme == placesTheme {
			return raw, err
		}
		if !m.missing(release, err) {
			return nil, err
		}
	}
}

// missing is what to do when a tile couldn't be had: an old release is taken away some day, and a new one takes a while to arrive, so then
// it is the next one's turn, and it says yes. Anything else is left alone for a while.
func (m *Maps) missing(release string, err error) bool {
	o := &m.overture
	o.mu.Lock()
	defer o.mu.Unlock()
	if s, is := errors.AsType[*status](err); is && (s.code == http.StatusNotFound || s.code == http.StatusForbidden) && strings.Contains(m.cfg.Overture, "{release}") {
		if o.gone == nil {
			o.gone = map[string]time.Time{}
		}
		o.gone[release] = time.Now()
		if o.release == release {
			o.until = time.Time{}
		}
		return true
	}
	o.resting = time.Now().Add(overtureRest)
	return false
}

// remember writes down a release that was there, for the next start.
func (m *Maps) remember(release string) {
	o := &m.overture
	o.mu.Lock()
	defer o.mu.Unlock()
	if o.kept == release || !releaseName.MatchString(release) {
		return
	}
	if err := m.save(m.releaseFile(), []byte(release+"\n")); err != nil {
		m.log.Warn("can't write down which map it is", "error", web.Kind(err))
		return
	}
	o.kept = release
}

// great is everything on a block, and which release it is from.
func (m *Maps) great(b Tile) ([]Element, string, error) {
	x, y := b[0]/block, b[1]/block
	var built, moved, ground []land.Feature
	var bad [3]error
	var wait sync.WaitGroup
	wait.Go(func() { built, bad[0] = m.features("buildings", closest, x, y) })
	wait.Go(func() { moved, bad[1] = m.features("transportation", closest, x, y) })
	wait.Go(func() { ground, bad[2] = m.under(x, y) })
	wait.Wait()
	if err := cmp.Or(bad[0], bad[1], bad[2]); err != nil {
		return nil, "", err
	}
	_, release, err := m.theme("buildings")
	if err != nil {
		return nil, "", err
	}
	m.remember(release)
	return greatOf(built, moved, ground, x, y), release, nil
}

// under is what lies on the ground there, from the tile that holds four blocks.
func (m *Maps) under(x, y int) ([]land.Feature, error) {
	return m.overture.base.get(strconv.Itoa(x/2)+"-"+strconv.Itoa(y/2), func() ([]land.Feature, error) {
		all, err := m.features("base", closest-1, x/2, y/2)
		// most of it is things nobody draws, and it is kept for the other three
		return slices.DeleteFunc(all, func(f land.Feature) bool { return groundTags(&f) == nil }), err
	})
}

// earthly goes from the shares of a tile to the earth.
func earthly(z, x, y int) func(point) LatLon {
	n := math.Exp2(float64(z))
	return func(p point) LatLon {
		return LatLon{Lat: geo.Round(math.Atan(math.Sinh(math.Pi*(1-2*(float64(y)+p[1])/n)))*180e7/math.Pi) / 1e7, Lon: geo.Round(((float64(x)+p[0])/n*360-180)*1e7) / 1e7}
	}
}

func greatOf(built, moved, ground []land.Feature, x, y int) []Element {
	out := []Element{}
	index := map[string]int{}
	add := func(e Element) {
		if len(e.Tags) == 0 {
			return
		}
		key := e.Type + strconv.FormatInt(e.ID, 10)
		if i, had := index[key]; had {
			// the same thing can be a building and a castle: what each of the files says of it goes together
			for k, v := range e.Tags {
				if out[i].Tags[k] == "" {
					out[i].Tags[k] = v
				}
			}
			return
		}
		index[key] = len(out)
		out = append(out, e)
	}
	earth := earthly(closest, x, y)
	for i := range built {
		f := &built[i]
		tags := builtTags(f)
		if tags == nil {
			continue
		}
		if rings, ok := ownPart(f); ok {
			if e, ok := shaped(f, rings, tags, earth); ok {
				add(e)
			}
		}
	}
	// the ground is one zoom further out: a quarter of it is this block
	earth = earthly(closest-1, x/2, y/2)
	fx, fy := float64(x%2)/2, float64(y%2)/2
	for i := range ground {
		f := &ground[i]
		x0, y0, x1, y1 := bounds(f.Rings)
		if x1 < fx-brim || x0 > fx+0.5+brim || y1 < fy-brim || y0 > fy+0.5+brim {
			continue
		}
		if e, ok := shaped(f, f.Rings, groundTags(f), earth); ok {
			add(e)
		}
	}
	return append(out, waysOf(moved, earthly(closest, x, y))...)
}
func bounds(rings [][]point) (x0, y0, x1, y1 float64) {
	x0, y0, x1, y1 = math.Inf(1), math.Inf(1), math.Inf(-1), math.Inf(-1)
	for _, r := range rings {
		for _, p := range r {
			x0, y0, x1, y1 = min(x0, p[0]), min(y0, p[1]), max(x1, p[0]), max(y1, p[1])
		}
	}
	return
}

// ownPart is what a building is on this tile. One that is so large that the next tile has a part of it that isn't here ends at the edge
// between the two, and both draw their own part. If the next one has all of it, it is theirs.
func ownPart(f *land.Feature) ([][]point, bool) {
	x0, y0, x1, y1 := bounds(f.Rings)
	rings := f.Rings
	near := func(v float64) float64 { return v }
	far := func(v float64) float64 { return 1 - v }
	for _, side := range []struct {
		cut    bool
		inside float64 // how far it goes into this tile, from that edge
		axis   int
		off    func(float64) float64 // more than nothing on this side of the edge
	}{
		{x0 <= -atBrim, x1, 0, near},
		{y0 <= -atBrim, y1, 1, near},
		{x1 >= 1+atBrim, 1 - x0, 0, far},
		{y1 >= 1+atBrim, 1 - y0, 1, far},
	} {
		if !side.cut {
			continue
		}
		if side.inside <= atBrim {
			return nil, false
		}
		var left [][]point
		for _, r := range rings {
			var q []point
			for i, p := range r {
				n := r[(i+1)%len(r)]
				s, t := side.off(p[side.axis]), side.off(n[side.axis])
				if s >= 0 {
					q = append(q, p)
				}
				if (s >= 0) != (t >= 0) {
					k := s / (s - t)
					q = append(q, point{p[0] + (n[0]-p[0])*k, p[1] + (n[1]-p[1])*k})
				}
			}
			if len(q) > 2 {
				left = append(left, q)
			}
		}
		rings = left
	}
	return rings, len(rings) > 0
}

// numberOf is the number a thing has on OpenStreetMap, and what kind of thing it is there. Whoever has none gets one of ours, which is
// larger than any of theirs, and steady.
func numberOf(f *land.Feature) (kind string, id int64, mapped bool) {
	var from []struct {
		Record  string `json:"record_id"`
		Dataset string `json:"dataset"`
	}
	_ = json.Unmarshal([]byte(f.Text("sources")), &from)
	for _, s := range from {
		if s.Dataset != "OpenStreetMap" || len(s.Record) < 2 {
			continue
		}
		name, _, _ := strings.Cut(s.Record[1:], "@")
		if n, err := strconv.ParseInt(name, 10, 64); err == nil {
			return map[byte]string{'n': "node", 'w': "way", 'r': "relation"}[s.Record[0]], n, true
		}
	}
	h := uint64(14695981039346656037)
	for _, c := range []byte(f.Text("id")) {
		h = (h ^ uint64(c)) * 1099511628211
	}
	return "way", ours + int64(h>>24), false
}

// shaped puts a feature into the form Overpass gives it.
func shaped(f *land.Feature, rings [][]point, tags land.Tags, earth func(point) LatLon) (Element, bool) {
	kind, id, mapped := numberOf(f)
	if !mapped && f.Layer == "building" {
		tags["seen"] = "air"
	}
	if len(rings) == 0 || len(rings[0]) == 0 || kind == "" || tags == nil {
		return Element{}, false
	}
	switch f.Type {
	case 1:
		return land.Dot("node", id, tags, earth(rings[0][0])), true
	case 2:
		if len(rings) == 1 && len(rings[0]) > 1 {
			return Element{Type: "way", ID: id, Tags: tags, Geometry: onEarth(rings[0], earth)}, true
		}
		e := Element{Type: "relation", ID: id, Tags: tags}
		for _, r := range rings {
			if len(r) > 1 {
				e.Members = append(e.Members, land.Member{Role: "line", Geometry: onEarth(r, earth)})
			}
		}
		return e, len(e.Members) > 0
	}
	if tags["highway"] != "" {
		tags["area"] = "yes" // a square, and no street around one
	}
	var outer, inner []land.Member
	for _, r := range rings {
		if len(r) < 3 {
			continue
		}
		g := onEarth(append(r[:len(r):len(r)], r[0]), earth)
		if twice(r) > 0 {
			outer = append(outer, land.Member{Role: "outer", Geometry: g})
		} else {
			inner = append(inner, land.Member{Role: "inner", Geometry: g})
		}
	}
	switch {
	case len(outer) == 0:
		return Element{}, false
	case len(outer) == 1 && kind != "relation":
		return Element{Type: "way", ID: id, Tags: tags, Geometry: outer[0].Geometry, Members: inner}, true
	}
	return Element{Type: "relation", ID: id, Tags: tags, Members: append(outer, inner...)}, true
}

// builtOf is what a building is tagged with where only the sort of it is known.
var builtOf = map[string]string{"residential": "residential", "commercial": "commercial", "industrial": "industrial", "religious": "religious", "civic": "civic", "education": "school", "medical": "hospital", "entertainment": "entertainment", "transportation": "transportation", "agricultural": "farm_auxiliary", "outbuilding": "outbuilding", "service": "service", "military": "military"}

func builtTags(f *land.Feature) land.Tags {
	t := land.Tags{}
	switch f.Layer {
	case "building":
		t["building"] = cmp.Or(f.Text("class"), builtOf[f.Text("subtype")], "yes")
		if parts, _ := f.Tags["has_parts"].(bool); parts {
			t["parts"] = f.Text("id")
		}
	case "building_part":
		t["building:part"] = "yes"
		t["part_of"] = f.Text("building_id")
	default:
		return nil
	}
	if deep, _ := f.Tags["is_underground"].(bool); deep {
		return nil
	}
	for from, to := range map[string]string{"roof_shape": "roof:shape", "roof_color": "roof:colour", "roof_material": "roof:material", "facade_color": "building:colour", "facade_material": "building:material", "@name": "name"} {
		if v := f.Text(from); v != "" {
			t[to] = v
		}
	}
	for from, to := range map[string]string{"height": "height", "min_height": "min_height", "num_floors": "building:levels", "min_floor": "building:min_level", "level": "layer", "roof_height": "roof:height"} {
		if v, ok := f.Number(from); ok && v != 0 {
			t[to] = strconv.FormatFloat(geo.Round(v*100)/100, 'f', -1, 64)
		}
	}
	return t
}

// groundKeys are the tags that somebody here asks for.
var groundKeys = strings.Fields("building building:levels building:material barrier fence_type wall material height historic ruins site_type archaeological_site castle_type man_made tower:type content substance military landuse residential leisure natural tourism artwork_type memorial amenity shop sport surface waterway intermittent seasonal width tunnel bridge highway stop power place religion crop trees golf area direction location layer industrial")

// drawnOf are the small things that somebody draws, of all those that stand about in a city.
var drawnOf = strings.Fields("bench picnic_table artwork statue fountain drinking_water street_lamp traffic_signals stop parking platform waste_basket power_pole power_tower utility_pole post_box storage_tank silo communication_tower mobile_phone_tower")

// groundTags are those of a thing on the ground, or nil where nobody here has any use for it.
func groundTags(f *land.Feature) land.Tags {
	kind := f.Text("class")
	switch f.Layer {
	case "infrastructure":
		switch f.Text("subtype") {
		case "barrier":
			if oneOf(kind, "kerb", "bollard", "block", "height_restrictor", "cycle_barrier", "bump_gate", "cattle_grid", "ditch") {
				return nil
			}
		case "pier", "quay", "tower":
		case "bridge":
			if kind != "aqueduct" {
				return nil
			}
		default:
			if !slices.Contains(drawnOf, kind) {
				return nil
			}
		}
	case "land":
		if oneOf(kind, "land", "island", "islet", "peninsula", "hill", "peak") {
			return nil
		}
	case "land_use", "water":
	default:
		return nil
	}
	var own land.Tags
	if json.Unmarshal([]byte(f.Text("source_tags")), &own) != nil {
		own = nil
	}
	t := land.Tags{}
	for _, k := range groundKeys {
		if v := own[k]; v != "" {
			t[k] = v
		}
	}
	// a hollow that takes the rain of a street is grass on every day but a few
	if f.Layer == "water" && t["waterway"] == "" && (oneOf(own["basin"], "detention", "infiltration", "retention") || (own["water"] == "basin" && own["intermittent"] == "yes")) {
		return land.Tags{"landuse": "basin"}
	}
	// lakes and the sea come from elsewhere, with their shores and islands
	if f.Layer == "water" && t["waterway"] == "" && t["leisure"] != "swimming_pool" {
		return nil
	}
	if f.Layer == "infrastructure" && f.Text("subtype") == "barrier" && t["barrier"] == "" {
		t["barrier"] = kind
	}
	if name := f.Text("@name"); name != "" {
		t["name"] = name
	}
	return t
}
func oneOf(v string, all ...string) bool { return slices.Contains(all, v) }

// ---------- streets ----------

type rule struct {
	Between *[2]float64 `json:"between"`
	Value   any         `json:"value"`
	Values  []string    `json:"values"`
	Type    string      `json:"access_type"`
	When    *struct {
		Heading string   `json:"heading"`
		Mode    []string `json:"mode"`
	} `json:"when"`
}

func (r rule) word() string { s, _ := r.Value.(string); return s }

func rulesOf(f *land.Feature, key string) (all []rule) {
	if s := f.Text(key); s != "" {
		_ = json.Unmarshal([]byte(s), &all)
	}
	return
}

var railOf = map[string]string{"standard_gauge": "rail", "narrow_gauge": "narrow_gauge", "tram": "tram", "light_rail": "light_rail", "monorail": "monorail", "funicular": "funicular", "unknown": "rail"}

// waysOf are the streets, paths and rails, cut where a bridge or a tunnel begins.
func waysOf(all []land.Feature, earth func(point) LatLon) []Element {
	joints := map[string]point{}
	for _, f := range all {
		if f.Layer == "connector" && len(f.Rings) > 0 && len(f.Rings[0]) > 0 {
			joints[f.Text("id")] = f.Rings[0][0]
		}
	}
	out := []Element{}
	for i := range all {
		f := &all[i]
		if f.Layer != "segment" || f.Type != 2 {
			continue
		}
		t := segmentTags(f)
		if t == nil {
			continue
		}
		_, id, _ := numberOf(f)
		flags := append(rulesOf(f, "road_flags"), rulesOf(f, "rail_flags")...)
		surfaces, kinds := rulesOf(f, "road_surface"), rulesOf(f, "subclass_rules")
		for _, line := range f.Rings {
			if len(line) < 2 {
				continue
			}
			along, total := measured(line)
			at := shareOf(f, line, along, joints)
			// where anything about it changes
			cuts := []float64{0, total}
			for _, r := range slices.Concat(flags, surfaces, kinds) {
				if r.Between == nil {
					continue
				}
				for _, k := range r.Between {
					if d := at(k); d > hair && d < total-hair {
						cuts = append(cuts, d)
					}
				}
			}
			slices.Sort(cuts)
			cuts = slices.CompactFunc(cuts, func(a, b float64) bool { return math.Abs(a-b) < hair })
			for k := 1; k < len(cuts); k++ {
				lo, hi := cuts[k-1], cuts[k]
				holds := func(r rule) bool {
					return r.Between == nil || (at(r.Between[0]) <= (lo+hi)/2 && at(r.Between[1]) >= (lo+hi)/2)
				}
				own := land.Tags{}
				for key, v := range t {
					own[key] = v
				}
				for _, r := range flags {
					if !holds(r) {
						continue
					}
					if slices.Contains(r.Values, "is_bridge") {
						own["bridge"] = "yes"
					}
					if slices.Contains(r.Values, "is_tunnel") {
						own["tunnel"] = "yes"
					}
				}
				for _, r := range surfaces {
					if s := r.word(); s != "" && s != "paved" && s != "unknown" && holds(r) {
						own["surface"] = s
					}
				}
				for _, r := range kinds {
					if !holds(r) {
						continue
					}
					switch s := r.word(); s {
					case "sidewalk":
						own["footway"] = "sidewalk"
					case "crosswalk":
						own["footway"] = "crossing"
					case "parking_aisle", "driveway", "alley":
						own["service"] = s
					case "link":
						own["highway"] = t["highway"] + "_link"
					}
				}
				piece := stretch(line, along, lo, hi)
				if own["bridge"] != "" {
					// a bridge that goes on over the edge doesn't end there
					edge := func(p point) bool { return min(p[0], p[1]) <= 0 || max(p[0], p[1]) >= 1 }
					switch first, last := edge(piece[0]), edge(piece[len(piece)-1]); {
					case first && last:
						own["cut"] = "both"
					case first:
						own["cut"] = "start"
					case last:
						own["cut"] = "end"
					}
				}
				out = append(out, Element{Type: "way", ID: id, Tags: own, Geometry: onEarth(piece, earth)})
			}
		}
	}
	knit(out)
	return out
}

func segmentTags(f *land.Feature) land.Tags {
	kind := f.Text("class")
	t := land.Tags{}
	if name := f.Text("@name"); name != "" {
		t["name"] = name
	}
	switch f.Text("subtype") {
	case "rail":
		if railOf[kind] == "" {
			return nil // what runs under the ground
		}
		t["railway"] = railOf[kind]
		return t
	case "road":
	default:
		return nil
	}
	if kind == "unknown" || kind == "" {
		return nil
	}
	t["highway"] = kind
	for _, r := range rulesOf(f, "access_restrictions") {
		if r.When != nil && r.Between == nil && r.Type == "designated" && slices.Contains(r.When.Mode, "bicycle") {
			t["bicycle"] = "designated"
		}
		if r.Type != "denied" || r.When == nil || r.Between != nil {
			continue
		}
		cars := len(r.When.Mode) == 0 || slices.ContainsFunc(r.When.Mode, func(m string) bool { return oneOf(m, "motor_vehicle", "vehicle", "car") })
		switch {
		case !cars:
		case r.When.Heading == "backward":
			t["oneway"] = "yes"
		case r.When.Heading == "forward":
			t["oneway"] = "-1"
		case len(r.When.Mode) > 0:
			t["motor_vehicle"] = "no"
		}
	}
	return t
}

// measured is how far along a line each of its corners is, and how long it is.
func measured(line []point) ([]float64, float64) {
	out := make([]float64, len(line))
	for i := 1; i < len(line); i++ {
		out[i] = out[i-1] + geo.Dist(line[i-1], line[i])
	}
	return out, out[len(out)-1]
}

// alongAt is how far along a line the closest spot to a point is, and how far off the point is.
func alongAt(line []point, along []float64, p point) (float64, float64) {
	best, far := 0.0, math.Inf(1)
	for i := 1; i < len(line); i++ {
		on, _ := geo.OnLine(line[i-1], line[i], p)
		if d := geo.Dist(on, p); d < far {
			best, far = along[i-1]+geo.Dist(line[i-1], on), d
		}
	}
	return best, far
}

// shareOf goes from a share of a whole street, as its rules tell it, to how far along this line that is. A line that was cut off at the
// edge of its tile is only a part of the street: the crossings on it say which.
func shareOf(f *land.Feature, line []point, along []float64, joints map[string]point) func(float64) float64 {
	total := along[len(along)-1]
	edge := func(p point) bool { return min(p[0], p[1]) <= -atBrim || max(p[0], p[1]) >= 1+atBrim }
	if len(f.Rings) == 1 && !edge(line[0]) && !edge(line[len(line)-1]) {
		return func(k float64) float64 { return k * total }
	}
	var on []struct {
		ID string  `json:"connector_id"`
		At float64 `json:"at"`
	}
	_ = json.Unmarshal([]byte(f.Text("connectors")), &on)
	type mark struct{ at, far float64 }
	var marks []mark
	for _, c := range on {
		if p, ok := joints[c.ID]; ok {
			if d, off := alongAt(line, along, p); off < 10*hair {
				marks = append(marks, mark{c.At, d})
			}
		}
	}
	if len(marks) > 1 {
		a, b := marks[0], marks[len(marks)-1]
		if long := (b.far - a.far) / (b.at - a.at); long > total*0.5 && !math.IsInf(long, 0) {
			return func(k float64) float64 { return max(0, min(total, a.far+(k-a.at)*long)) }
		}
	}
	// nobody can tell: what holds for most of it holds for all of it
	return func(k float64) float64 { return geo.Round(k) * total }
}

// stretch is the part of a line between two distances along it.
func stretch(line []point, along []float64, lo, hi float64) []point {
	at := func(d float64) point {
		i := 1
		for i < len(line)-1 && d > along[i] {
			i++
		}
		k := 0.0
		if l := along[i] - along[i-1]; l > 0 {
			k = max(0, min(1, (d-along[i-1])/l))
		}
		if k == 1 {
			return line[i]
		}
		return point{line[i-1][0] + (line[i][0]-line[i-1][0])*k, line[i-1][1] + (line[i][1]-line[i-1][1])*k}
	}
	out := []point{at(lo)}
	for i, d := range along {
		if d > lo+1e-7 && d < hi-1e-7 {
			out = append(out, line[i])
		}
	}
	return append(out, at(hi))
}
