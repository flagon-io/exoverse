package land

import (
	"math"
	"regexp"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/geo"
)

// Landmark is something famous that is drawn by hand. They are listed in src/rules/earth/landmarks.ts.
type Landmark = content.Landmark

// CapitolOf is what a capital has in the place of a landmark, if it has a building that nobody drew.
func CapitolOf(c Capital) (Landmark, bool) {
	b := c.Building
	if b == nil || b.Drawn != "" {
		return Landmark{}, false
	}
	return Landmark{ID: "capitol " + c.Region, Name: b.Name, Lat: c.At[0], Lon: c.At[1], Turn: b.Turn, Clear: RoomFor(b.Wide, b.Deep)}, true
}

// RoomFor is where buildings of the map make room for one that is so wide and so deep: circles along the longer way of it.
func RoomFor(wide, deep float64) [][3]float64 {
	r, long := min(wide, deep)/2, math.Abs(wide-deep)/2
	if long == 0 {
		return [][3]float64{{0, 0, r*1.15 + 12}}
	}
	var out [][3]float64
	n := max(1, math.Ceil(long/max(30, r)))
	for i := 0.0; i < n*2+1; i++ {
		at := -long + long*i/n
		if wide < deep {
			out = append(out, [3]float64{0, at, r*1.15 + 12})
		} else {
			out = append(out, [3]float64{at, 0, r*1.15 + 12})
		}
	}
	return out
}

// Without leaves out the parts of a line that lie in a strip along a bridge. at: a spot as the bridge's own plan has it.
func Without(line []Point, span [3]float64, at func(Point) Point) [][]Point {
	over := func(p Point) bool { q := at(p); return math.Abs(q[0]) < span[0] && q[1] > span[1] && q[1] < span[2] }
	var out [][]Point
	var run []Point
	if !over(line[0]) {
		run = []Point{line[0]}
	}
	end := func() {
		if len(run) > 1 {
			out = append(out, run)
		}
		run = nil
	}
	for i := 1; i < len(line); i++ {
		a, b := line[i-1], line[i]
		// looked at every few steps, so that one long piece over the whole bridge is noticed too
		n := max(1, int(math.Ceil(geo.Dist(a, b)/20)))
		last := a
		for k := 1; k <= n; k++ {
			q := b
			if k < n {
				f := float64(k) / float64(n)
				q = Point{a[0] + (b[0]-a[0])*f, a[1] + (b[1]-a[1])*f}
			}
			switch {
			case over(q):
				if len(run) > 0 && last != a {
					run = append(run, last)
				}
				end()
			case len(run) == 0:
				run = []Point{q}
			case k == n:
				run = append(run, q)
			}
			last = q
		}
	}
	end()
	return out
}

// Capital is that of a state or a country, from a file of its own under content/capitals.
type Capital struct {
	Region   string           `json:"region"`
	Name     string           `json:"name"`
	City     string           `json:"city"`
	At       [2]float64       `json:"at"`
	Building *CapitalBuilding `json:"building,omitzero"`
	Lines    []string         `json:"lines,omitempty"`
	By       string           `json:"by,omitzero"`
}
type CapitalBuilding struct {
	Name  string  `json:"name"`
	Wide  float64 `json:"wide"`
	Deep  float64 `json:"deep"`
	Turn  float64 `json:"turn"`
	Style string  `json:"style"`
	Stone string  `json:"stone,omitzero"`
	Dome  string  `json:"dome,omitzero"`
	High  float64 `json:"high,omitzero"`
	Drawn string  `json:"drawn,omitzero"`
}

// Region is a code of ISO 3166, like US-CO or FR.
var Region = regexp.MustCompile(`^[A-Z]{2}(-[A-Z0-9]{1,3})?$`)
