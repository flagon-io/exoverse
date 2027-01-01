package maps

import (
	"cmp"
	"encoding/json/v2"
	"fmt"
	"math"
	"net/url"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/web"
)

// Finding an address without telling anybody whose it is: the search service hears of a street and a town, and never of a number. The
// numbers come from the map, whole tiles or a whole street at once, and which one it is gets worked out here. None of it is kept on
// disk.

// Found is a place that an address may mean. Exact: that very house. Near: the closest number that the map knows, if it doesn't.
type Found struct {
	Name  string `json:"name"`
	At    LatLon `json:"at"`
	Exact bool   `json:"exact,omitzero"`
	Near  string `json:"near,omitzero"`
}

type address struct {
	number string // with the letter, if there is one
	way    string // of a number on a grid, like the S in 120 S 400 E
	rest   string // the street and the town
}

var (
	unit      = regexp.MustCompile(`(?i)(^|[\s,])(#|apt\.?|apartment|unit|suite|ste\.?)\s*[\w-]+`)
	leading   = regexp.MustCompile(`^\s*(\d{1,6}(?:[-/]\d{1,4})?[A-Za-z]?)[\s,]+(.+)$`)
	trailing  = regexp.MustCompile(`^(\D[^,]*?)\s+(\d{1,5}(?:[-/]\d{1,4})?\s?[A-Za-z]?)\s*(,.*)?$`)
	ordinal   = regexp.MustCompile(`(?i)^\d+(st|nd|rd|th)$`)
	onGrid    = regexp.MustCompile(`(?i)^(n|s|e|w|north|south|east|west)\.?\s+(\d.*)$`)
	spelled   = map[string]string{"n": "north", "s": "south", "e": "east", "w": "west"}
	spaces    = regexp.MustCompile(`\s+`)
	commas    = regexp.MustCompile(`\s*,[\s,]*`)
	placeSpot = regexp.MustCompile(`^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$`)
)

// apart takes an address to pieces, so that the number can stay here.
func apart(text string) address {
	text = strings.Trim(commas.ReplaceAllString(spaces.ReplaceAllString(unit.ReplaceAllString(text, "$1"), " "), ", "), " ,")
	if m := leading.FindStringSubmatch(text); m != nil && !ordinal.MatchString(m[1]) {
		a := address{number: m[1], rest: m[2]}
		if g := onGrid.FindStringSubmatch(a.rest); g != nil {
			a.way, a.rest = strings.ToLower(g[1]), g[2]
			if long := spelled[a.way]; long != "" {
				a.way = long
			}
		}
		return a
	}
	if m := trailing.FindStringSubmatch(text); m != nil {
		return address{number: strings.ReplaceAll(m[2], " ", ""), rest: m[1] + m[3]}
	}
	return address{rest: text}
}

// hit is what the search service sends.
type hit struct {
	Lat      string            `json:"lat"`
	Lon      string            `json:"lon"`
	Category string            `json:"category"`
	Name     string            `json:"name"`
	Address  map[string]string `json:"address"`
	Display  string            `json:"display_name"`
}

func (h hit) at() (LatLon, bool) {
	lat, a := strconv.ParseFloat(h.Lat, 64)
	lon, b := strconv.ParseFloat(h.Lon, 64)
	return LatLon{Lat: lat, Lon: lon}, a == nil && b == nil
}
func (h hit) called() string {
	town := cmp.Or(h.Address["city"], h.Address["town"], h.Address["village"], h.Address["hamlet"], h.Address["municipality"], h.Address["county"])
	var all []string
	for _, s := range []string{h.Name, town, h.Address["state"], h.Address["country"]} {
		if s != "" && !slices.Contains(all, s) {
			all = append(all, s)
		}
	}
	if len(all) == 0 {
		return h.Display
	}
	return strings.Join(all, ", ")
}

// Politely is what lies between two questions to the search service.
const Politely = 1100 * time.Millisecond

// polite asks the search service one thing at a time, a second apart, as it wants it, and remembers the last answers for a while.
type polite struct {
	sync.Mutex
	last  time.Time
	known *shelf[[]hit]
}

func (m *Maps) search(what string) ([]hit, error) {
	p := &m.asks
	p.Lock()
	defer p.Unlock()
	if p.known == nil {
		p.known = newShelf[[]hit](200, time.Hour)
	}
	return p.known.get(strings.ToLower(what), func() ([]hit, error) {
		time.Sleep(time.Until(p.last.Add(Politely)))
		defer func() { p.last = time.Now() }()
		if m.cfg.Turn != nil {
			done, err := m.cfg.Turn()
			if err != nil {
				return nil, err
			}
			defer done()
		}
		ask := url.Values{"format": {"jsonv2"}, "addressdetails": {"1"}, "limit": {"12"}, "accept-language": {"en"}, "q": {what}}
		if m.cfg.Countries != "" {
			ask.Set("countrycodes", m.cfg.Countries)
		}
		raw, err := m.get("the search service", m.cfg.Search+"/search?"+ask.Encode(), 12*time.Second, 2*mb)
		if err != nil {
			return nil, err
		}
		var all []hit
		if err := json.Unmarshal(raw, &all); err != nil {
			return nil, web.Broke("the search service sent something else", err)
		}
		return all, nil
	})
}

// tell is how long somebody waits for the numbers. The map service is often slow, and with the street alone they find their house as well.
const tell = 8 * time.Second

const wide = 0.09 // degrees around a street in which its numbers are looked for

// numbersOn are all the houses along a street that the map has a number of.
func (m *Maps) numbersOn(street string, around LatLon, patience time.Duration) ([]land.Element, error) {
	lon := wide / max(0.2, math.Cos(around.Lat*math.Pi/180))
	// a name goes in as it is: whatever could mean something to the map service is taken for any letter
	name := regexp.MustCompile(`[^\p{L}\p{N} ]`).ReplaceAllString(street, ".")
	return m.Overpass(fmt.Sprintf("[bbox:%.3f,%.3f,%.3f,%.3f];nwr[\"addr:housenumber\"][\"addr:street\"~\"(^| )%s$\",i];out center tags 6000;", around.Lat-wide, around.Lon-lon, around.Lat+wide, around.Lon+lon, name), patience)
}

var digits = regexp.MustCompile(`^\d+`)

// match is the house with a number, or the one with the closest number on the same side of the street.
func match(all []land.Element, a address) (at LatLon, number string, exact, ok bool) {
	want, _ := strconv.Atoi(digits.FindString(a.number))
	best := math.MaxInt
	for _, e := range all {
		p, is := e.At()
		if !is {
			continue
		}
		off := 0
		// on a grid the same number is there once to the north and once to the south
		if s := strings.ToLower(e.Tags["addr:street"]); a.way != "" && slices.Contains([]string{"north", "south", "east", "west"}, strings.Fields(s + " .")[0]) && !strings.HasPrefix(s, a.way) {
			off = 100_000
		}
		for n := range strings.FieldsFuncSeq(e.Tags["addr:housenumber"], func(r rune) bool { return r == ';' || r == ',' }) {
			n = strings.ReplaceAll(strings.TrimSpace(n), " ", "")
			same := strings.EqualFold(n, a.number)
			by := off
			if !same {
				v, err := strconv.Atoi(digits.FindString(n))
				if err != nil {
					continue
				}
				by += 1 + 4*max(v-want, want-v)
				if (v-want)%2 != 0 {
					by += 40
				}
			}
			if by < best {
				best, at, number, exact, ok = by, p, n, same && off == 0, true
			}
		}
	}
	if ok && !exact {
		if p, is := amid(all, want); is {
			at = p
		}
	}
	return at, number, exact, ok && best < 100_000
}

// amid is about where a number has to be, by the next lower and the next higher one on the same side of the street, if they are close
// enough to say.
func amid(all []land.Element, want int) (LatLon, bool) {
	type known struct {
		n  int
		at LatLon
	}
	var under, over *known
	for _, e := range all {
		p, is := e.At()
		n, err := strconv.Atoi(digits.FindString(strings.TrimSpace(e.Tags["addr:housenumber"])))
		if !is || err != nil || (n-want)%2 != 0 {
			continue
		}
		if n < want && (under == nil || n > under.n) {
			under = &known{n, p}
		}
		if n > want && (over == nil || n < over.n) {
			over = &known{n, p}
		}
	}
	if under == nil || over == nil || over.n-under.n > 400 || math.Hypot(over.at.Lat-under.at.Lat, over.at.Lon-under.at.Lon) > 0.01 {
		return LatLon{}, false
	}
	k := float64(want-under.n) / float64(over.n-under.n)
	return LatLon{Lat: under.at.Lat + (over.at.Lat-under.at.Lat)*k, Lon: under.at.Lon + (over.at.Lon-under.at.Lon)*k}, true
}

// Find looks for the places that an address may mean, the likeliest first.
func (m *Maps) Find(text string) ([]Found, error) {
	if p := placeSpot.FindStringSubmatch(text); p != nil {
		lat, _ := strconv.ParseFloat(p[1], 64)
		lon, _ := strconv.ParseFloat(p[2], 64)
		if math.Abs(lat) <= 85 && math.Abs(lon) <= 180 {
			return []Found{{Name: "That spot", At: LatLon{Lat: lat, Lon: lon}, Exact: true}}, nil
		}
	}
	a := apart(text)
	if a.rest == "" {
		return []Found{}, nil
	}
	hits, err := m.search(a.rest)
	if err != nil {
		return nil, err
	}
	out := []Found{}
	type known struct {
		street string
		at     LatLon
		all    []land.Element
	}
	var asked []known
	until := time.Now().Add(tell)
	for _, h := range hits {
		at, ok := h.at()
		if !ok || slices.ContainsFunc(out, func(f Found) bool { return f.Name == h.called() }) {
			continue
		}
		f := Found{Name: h.called(), At: at}
		if a.number != "" && h.Category == "highway" && h.Name != "" {
			i := slices.IndexFunc(asked, func(k known) bool {
				return k.street == h.Name && math.Abs(k.at.Lat-at.Lat) < wide/2 && math.Abs(k.at.Lon-at.Lon) < wide/2
			})
			if left := time.Until(until); i < 0 && len(asked) < 3 && left > time.Second {
				all := m.numbersBeside(h.Name, at)
				if _, _, exact, _ := match(all, a); !exact {
					// without an answer it is still the right street
					more, err := m.numbersOn(h.Name, at, min(left, time.Until(until)))
					if err != nil {
						m.log.Warn("no house numbers", "error", web.Kind(err))
					}
					all = append(all, more...)
				}
				asked, i = append(asked, known{h.Name, at, all}), len(asked)
			}
			if i >= 0 {
				if p, n, exact, ok := match(asked[i].all, a); ok {
					f.At, f.Exact = p, exact
					if !exact {
						f.Near = n
					}
				}
			}
		}
		out = append(out, f)
	}
	slices.SortStableFunc(out, func(p, q Found) int {
		rank := func(f Found) int {
			switch {
			case f.Exact:
				return 0
			case f.Near != "":
				return 1
			}
			return 2
		}
		return cmp.Compare(rank(p), rank(q))
	})
	return out[:min(6, len(out))], nil
}
