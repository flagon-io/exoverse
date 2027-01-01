package maps

import (
	"math"
	"strings"
	"sync"
	"unicode"
	"unicode/utf8"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/web"
)

// The numbers of houses are on the spare map as well, on whole tiles that are here at once. It doesn't say of which street they are, so
// that is worked out: a house belongs to the street that is closest, or about as close as the closest.

const doorstep = 260 // feet from a street to the houses with a number on it

// sign is a number on a house, and how far it is from each street around it that has a name.
type sign struct {
	number string
	at     LatLon
	far    map[string]float64
}

// signsOf are all the numbers on a block of tiles.
func signsOf(all []land.Feature, earth func(point) LatLon) []sign {
	type street struct {
		name string
		line []point // in feet
	}
	c := earth(point{0.5, 0.5})
	mid := geo.Anchor{Lat: c.Lat, Lon: c.Lon}
	var streets []street
	for _, f := range all {
		if f.Layer != "transportation_name" || f.Text("name") == "" {
			continue
		}
		for _, r := range f.Rings {
			streets = append(streets, street{strings.ToLower(f.Text("name")), geo.Map(r, func(p point) point { return mid.ToPlan(earth(p)) })})
		}
	}
	var out []sign
	for _, f := range all {
		if f.Layer != "housenumber" || f.Text("housenumber") == "" {
			continue
		}
		for _, r := range f.Rings {
			if len(r) == 0 {
				continue
			}
			s := sign{f.Text("housenumber"), earth(r[0]), map[string]float64{}}
			p := mid.ToPlan(s.at)
			for _, w := range streets {
				for i := 1; i < len(w.line); i++ {
					on, _ := geo.OnLine(w.line[i-1], w.line[i], p)
					if d := geo.Dist(on, p); d < doorstep {
						if was, ok := s.far[w.name]; !ok || d < was {
							s.far[w.name] = d
						}
					}
				}
			}
			out = append(out, s)
		}
	}
	return out
}

// on says whether a number is likely to be one of a street.
func (s sign) on(street string) bool {
	mine, ok := s.far[strings.ToLower(street)]
	for _, d := range s.far {
		if d < mine*0.6 {
			return false
		}
	}
	return ok
}

// AddressIn is the number and the street of the house on a lot, as the map has it, or nothing. It asks for nothing that isn't here but the
// block of the spare map.
func (m *Maps) AddressIn(at LatLon, lot func(LatLon) bool) string {
	all, _, _ := m.Kept(geo.TileOf(at), false)
	for i := range all {
		number, street := all[i].Tags["addr:housenumber"], all[i].Tags["addr:street"]
		if number == "" || street == "" {
			continue
		}
		spot, ok := all[i].At()
		if q := outer(&all[i]); !ok && len(q) > 2 {
			frame := geo.TileOf(at).Frame(0)
			line := make([]point, len(q))
			for k, p := range q {
				line[k] = frame.ToPlan(p)
			}
			spot, ok = frame.ToEarth(geo.Middle(line)), true
		}
		if ok && lot(spot) {
			return number + " " + street
		}
	}
	if !m.Spare() {
		return ""
	}
	signs, err := m.signsOn(blockOf(geo.TileOf(at)))
	if err != nil {
		return ""
	}
	for _, s := range signs {
		if !lot(s.at) {
			continue
		}
		street, far := "", math.Inf(1)
		for name, d := range s.far {
			if d < far {
				street, far = name, d
			}
		}
		// its name was made small to be found by
		words := strings.Fields(street)
		for i, w := range words {
			first, long := utf8.DecodeRuneInString(w)
			words[i] = string(unicode.ToUpper(first)) + w[long:]
		}
		return strings.Join(append([]string{s.number}, words...), " ")
	}
	return ""
}

// signsOn are the numbers on a block of tiles.
func (m *Maps) signsOn(b Tile) ([]sign, error) {
	all, err := m.signs.get(b.String(), func() ([]sign, error) {
		f, err := m.featuresOn(b)
		if err != nil {
			return nil, err
		}
		return signsOf(f, earthOf(b)), nil
	})
	if err != nil {
		m.log.Warn("no house numbers on the spare map", "error", web.Kind(err))
	}
	return all, err
}

// numbersBeside are the houses of a street within about a mile of a spot, tagged as on the map itself.
func (m *Maps) numbersBeside(street string, around LatLon) []land.Element {
	var (
		mu   sync.Mutex
		wait sync.WaitGroup
		out  []land.Element
	)
	t := blockOf(geo.TileOf(around))
	for i := range 9 {
		b := Tile{t[0] + (i%3-1)*block, t[1] + (i/3-1)*block}
		wait.Go(func() {
			all, err := m.signsOn(b)
			if err != nil {
				return
			}
			mu.Lock()
			defer mu.Unlock()
			for _, s := range all {
				if s.on(street) {
					out = append(out, land.Dot("node", steady([]LatLon{s.at}), land.Tags{"addr:housenumber": s.number, "addr:street": street}, s.at))
				}
			}
		})
	}
	wait.Wait()
	return out
}
