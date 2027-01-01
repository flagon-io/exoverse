package maps

import (
	"cmp"
	"errors"
	"math"
	"regexp"
	"slices"
	"strconv"
	"sync"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

// Called is what a place is called: the park, the part of town or the village one is in, and the city around it.
type Called struct {
	Name string  `json:"name"`
	Of   *string `json:"of"`
}

// goesOn is how many miles around its middle a place goes on, near enough.
var goesOn = map[string]float64{"city": 7, "town": 3, "village": 1.6, "suburb": 1.4, "borough": 3, "quarter": 0.9, "neighbourhood": 0.7, "hamlet": 0.8, "island": 0.8, "isolated_dwelling": 0.4}

// islandOn is how far an island goes on where nothing else has a name. Where something has, the next one over the water isn't where one is.
const islandOn = 3.0

var (
	largeKind = regexp.MustCompile(`^(city|town|borough)$`)
	parkKind  = regexp.MustCompile(`national_park|national_monument|state_park|national_forest`)
)

func nameOf(f *land.Feature) string {
	return cmp.Or(f.Text("name:en"), f.Text("name:latin"), f.Text("name"))
}

// crosses says whether a line is in between the one who asks, in the middle, and a spot.
func crosses(line []point, to point) bool {
	side := func(p point) bool { return to[0]*p[1]-to[1]*p[0] > 0 }
	for i := 1; i < len(line); i++ {
		a, b := line[i-1], line[i]
		if side(a) == side(b) {
			continue
		}
		of := func(u, v float64) bool { return (b[0]-a[0])*(v-a[1])-(b[1]-a[1])*(u-a[0]) > 0 }
		if of(0, 0) != of(to[0], to[1]) {
			return true
		}
	}
	return false
}

// calledOf finds it out of the features of some map tiles, with everything in miles from the one who asks.
func calledOf(all []land.Feature) *Called {
	type place struct {
		name  string
		at    point
		large bool
		off   float64
	}
	var park, island string
	sea := islandOn
	var places []place
	var limits [][]point
	for i := range all {
		f := &all[i]
		switch f.Layer {
		case "park":
			if park == "" && f.Type == 3 && parkKind.MatchString(f.Text("class")) && slices.ContainsFunc(f.Rings, func(r []point) bool { return geo.Inside(r, point{}) }) {
				park = nameOf(f)
			}
		case "place":
			reach, name := goesOn[f.Text("class")], nameOf(f)
			if len(f.Rings) > 0 && len(f.Rings[0]) > 0 && reach > 0 && name != "" {
				at := f.Rings[0][0]
				if far := math.Hypot(at[0], at[1]); f.Text("class") == "island" && far < sea {
					island, sea = name, far
				}
				places = append(places, place{name, at, largeKind.MatchString(f.Text("class")), math.Hypot(at[0], at[1]) / reach})
			}
		case "boundary":
			limits = append(limits, f.Rings...)
		}
	}
	slices.SortStableFunc(places, func(a, b place) int { return cmp.Compare(a.off, b.off) })
	// a town is where its limits are, not where its dot is nearest: one that can be reached without crossing any
	find := func(large bool, here, or float64) string {
		if len(limits) > 0 {
			for _, p := range places {
				if p.large == large && p.off < here && !slices.ContainsFunc(limits, func(l []point) bool { return crosses(l, p.at) }) {
					return p.name
				}
			}
		}
		for _, p := range places {
			if p.large == large && p.off < or {
				return p.name
			}
		}
		return ""
	}
	near := 1.1
	if len(limits) > 0 {
		near = 0.5
	}
	small, large := find(false, 1.1, near), find(true, 3, 1.6)
	first, next := cmp.Or(small, large), large
	if park != "" {
		first, next = park, cmp.Or(small, large)
	}
	if first = cmp.Or(first, island); first == "" {
		return nil
	}
	out := &Called{Name: first}
	if next != "" && next != first {
		out.Of = &next
	}
	return out
}

// NamesAt is what the middle of a map tile is called, or nil where there is nothing but land.
func (m *Maps) NamesAt(lat, lon float64) (*Called, error) {
	if !m.Spare() {
		return nil, nil
	}
	at := func(z int) (float64, float64) {
		u, v := spot(z, lat, lon)
		return u / pngSize, v / pngSize
	}
	kx, ky := at(15)
	return m.names.get(strconv.Itoa(int(kx))+" "+strconv.Itoa(int(ky)), func() (*Called, error) {
		// parts of a town are only on the closer map, and the town itself may be on the next tile of that
		var tiles [][3]int
		for _, z := range []int{9, 12} {
			x, y := at(z)
			tiles = append(tiles, [3]int{z, int(x), int(y)})
		}
		// the limits of the towns and of whole states, which often run down the middle of a river, four tiles of them so that none is
		// missed close by
		nx, ny := at(11)
		for i := range 4 {
			tiles = append(tiles, [3]int{11, int(math.Floor(nx-0.5)) + i/2, int(math.Floor(ny-0.5)) + i%2})
		}
		each, errs := make([][]land.Feature, len(tiles)), make([]error, len(tiles))
		var wait sync.WaitGroup
		for i, t := range tiles {
			wait.Go(func() {
				raw, err := m.rawTile(t[0], t[1], t[2])
				if err == nil {
					each[i], err = land.Features(raw)
				}
				errs[i] = err
				x, y := at(t[0])
				miles := 24_901 * math.Cos(lat*rad) / float64(int(1)<<t[0])
				each[i] = slices.DeleteFunc(each[i], func(f land.Feature) bool {
					if t[0] != 11 {
						return f.Layer != "place" && f.Layer != "park"
					}
					level, _ := f.Number("admin_level")
					sea, _ := f.Number("maritime")
					return f.Layer != "boundary" || !((level == 8 && sea != 1) || level <= 4)
				})
				for _, f := range each[i] {
					for _, r := range f.Rings {
						for k, p := range r {
							r[k] = point{(float64(t[1]) + p[0] - x) * miles, (float64(t[2]) + p[1] - y) * miles}
						}
					}
				}
			})
		}
		wait.Wait()
		if err := errors.Join(errs...); err != nil {
			return nil, err
		}
		return calledOf(slices.Concat(each...)), nil
	})
}
