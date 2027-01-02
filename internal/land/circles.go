package land

import (
	"math"
	"regexp"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

// circle is where a street ends in one to turn around in. The map only has a line that stops in the middle of it: how large it is, and
// that there is one at all, is told by the sidewalk that goes around it, by houses that stand around it or are turned to face it
// and keep their distance, or by what the street is called.
type circle struct {
	at    Point
	round float64 // from its middle to the gutter
}

// called is what a street with one at its end is named.
var called = regexp.MustCompile(`(?i)\b(circle|court|cove|cul-de-sac|cir|ct|cv)\.?$`)

const (
	eyeful  = 90.0 // feet; no sidewalk around a circle is further from the end of its street
	usually = 40.0 // from the middle to the gutter, where nothing else is known
	front   = 120.0
)

func apart(w [2]Point, p Point) float64 {
	on, _ := geo.OnLine(w[0], w[1], p)
	return geo.Dist(on, p)
}

// turning looks for one at the end of a street. way: where the street goes on to there, one foot long. half: of its width.
func turning(end, way Point, half float64, named, even bool, walks [][2]Point, others [][2]Point, houses [][]Point) (circle, bool) {
	c, ok := walkedAround(end, way, walks)
	if !ok {
		c, ok = builtAround(end, way, named, even, walks, houses)
	}
	if !ok || c.round < half+8 {
		return circle{}, false
	}
	for _, o := range others {
		if apart(o, c.at) < c.round+6 {
			return circle{}, false
		}
	}
	for _, q := range houses {
		if _, far := nearestOn(q, c.at); far < c.round+6 {
			return circle{}, false
		}
	}
	return circle{geo.Tenths(c.at), geo.Round(c.round)}, true
}

// walkedAround looks around from the end of a street, everywhere but back, and lays a circle through the sidewalk it sees.
func walkedAround(end, way Point, walks [][2]Point) (circle, bool) {
	from := math.Atan2(way[1], way[0])
	var seen []Point
	for k := -9; k <= 9; k++ {
		a := from + float64(k)*math.Pi/12
		d, far := Point{math.Cos(a), math.Sin(a)}, eyeful
		for _, w := range walks {
			if t, ok := ahead(end, d, w[0], w[1]); ok && t < far {
				far = t
			}
		}
		if far < eyeful {
			seen = append(seen, Point{end[0] + d[0]*far, end[1] + d[1]*far})
		}
	}
	if len(seen) < 6 {
		return circle{}, false
	}
	// the circle that fits them best, by least squares
	var mx, mz float64
	for _, p := range seen {
		mx, mz = mx+p[0]/float64(len(seen)), mz+p[1]/float64(len(seen))
	}
	var uu, uv, vv, ur, vr float64
	for _, p := range seen {
		u, v := p[0]-mx, p[1]-mz
		r := u*u + v*v
		uu, uv, vv, ur, vr = uu+u*u, uv+u*v, vv+v*v, ur+u*r, vr+v*r
	}
	by := 2 * (uu*vv - uv*uv)
	if math.Abs(by) < 1 {
		return circle{}, false
	}
	mid := Point{mx + (ur*vv-vr*uv)/by, mz + (vr*uu-ur*uv)/by}
	var wide, off float64
	for _, p := range seen {
		wide += geo.Dist(p, mid) / float64(len(seen))
	}
	for _, p := range seen {
		off += math.Abs(geo.Dist(p, mid)-wide) / float64(len(seen))
	}
	// where it is only drawn on one side it has to be round without a doubt
	most, aside := 0.12, 30.0
	if len(seen) < 12 {
		most, aside = 0.06, 15
	}
	if off > wide*most || geo.Dist(mid, end) > aside {
		return circle{}, false
	}
	return circle{mid, min(60, wide-edge-grass-halfWalk)}, true
}

// builtAround is for where nobody drew a sidewalk: no house is close, and they stand ahead and at both sides, or one is askew to the
// street because it looks at the circle, or the street is called one.
func builtAround(end, way Point, named, even bool, walks [][2]Point, houses [][]Point) (circle, bool) {
	least, sides, askew := math.Inf(1), [3]bool{}, false
	for _, q := range houses {
		at, far := nearestOn(q, end)
		least = min(least, far)
		if far > front {
			continue
		}
		on, by := (at[0]-end[0])*way[0]+(at[1]-end[1])*way[1], (at[1]-end[1])*way[0]-(at[0]-end[0])*way[1]
		askew = askew || even && on > -far*0.5 && far < 100 && turnedFrom(q, way)
		switch {
		case on > far*0.7:
			sides[1] = true
		case on > -far*0.5 && by < 0:
			sides[0] = true
		case on > -far*0.5:
			sides[2] = true
		}
	}
	round := min(usually, least-16)
	if !named && !askew && sides != [3]bool{true, true, true} || round < 30 {
		return circle{}, false
	}
	// a sidewalk that goes past there, and not around, says that there is none
	for _, w := range walks {
		if far := apart(w, end); far > 4 && far < round+4 {
			return circle{}, false
		}
	}
	return circle{end, round}, true
}

// turnedFrom is whether the longest wall of a house neither goes along with a direction nor straight across it.
func turnedFrom(q []Point, way Point) bool {
	long, askew := 0.0, 0.0
	for i := 1; i < len(q); i++ {
		if l := geo.Dist(q[i-1], q[i]); l > long+0.5 {
			x, z := (q[i][0]-q[i-1][0])/l, (q[i][1]-q[i-1][1])/l
			long, askew = l, min(math.Abs(x*way[0]+z*way[1]), math.Abs(x*way[1]-z*way[0]))
		}
	}
	return askew > 0.26 // 15 degrees
}

// ahead is how far one goes from p in a direction until one comes to the line from a to b.
func ahead(p, d, a, b Point) (float64, bool) {
	ex, ez := b[0]-a[0], b[1]-a[1]
	by := d[0]*ez - d[1]*ex
	if by == 0 {
		return 0, false
	}
	x, z := a[0]-p[0], a[1]-p[1]
	t, u := (x*ez-z*ex)/by, (x*d[1]-z*d[0])/by
	return t, t > 0 && u >= 0 && u <= 1
}

// ends are the streets of a map that stop somewhere, and everything one has to know to tell how.
type ends struct {
	streets, walks [][2]Point
	houses         [][]Point // closed
	// even: houses stand straight along their street there, unless they look at a circle. Old villages have no such order.
	even bool
}

func endsOf(elements []Element, round func(LatLon) Point) *ends {
	out, placed := &ends{}, false
	for i := range elements {
		e := &elements[i]
		if !placed && len(e.Geometry) > 0 {
			placed, out.even = true, LookAt(e.Geometry[0].Lat, e.Geometry[0].Lon) == "american"
		}
		if e.Tags["building"] != "" && len(e.Geometry) > 3 {
			if q := geo2(e.Geometry, round); math.Abs(geo.Area(q)) >= 420 {
				out.houses = append(out.houses, append(q, q[0]))
			}
			continue
		}
		w, ok := widths[e.Tags["highway"]]
		if !ok || e.Tags["service"] == "driveway" || oneOf(e.Tags["footway"], "crossing", "no") {
			continue
		}
		for k := 1; k < len(e.Geometry); k++ {
			pair := [2]Point{round(e.Geometry[k-1]), round(e.Geometry[k])}
			if w.kind == "walk" {
				out.walks = append(out.walks, pair)
			} else {
				out.streets = append(out.streets, pair)
			}
		}
	}
	return out
}

// at is the circle at the end of a street, if it stops there and has one.
func (s *ends) at(g []Point, wide float64, name string) (circle, bool) {
	end, last := g[len(g)-1], g[len(g)-2]
	l := geo.Dist(end, last)
	if l < 0.5 {
		return circle{}, false
	}
	near := func(all [][2]Point) (out [][2]Point) {
		const far = eyeful + 30
		for _, w := range all {
			if min(w[0][0], w[1][0]) < end[0]+far && max(w[0][0], w[1][0]) > end[0]-far && min(w[0][1], w[1][1]) < end[1]+far && max(w[0][1], w[1][1]) > end[1]-far {
				out = append(out, w)
			}
		}
		return out
	}
	// the map cuts a street into pieces: the one before this is the same street, and not another
	touches := func(w [2]Point) bool { return w[0] == g[0] || w[1] == g[0] }
	all, on := near(s.streets), 0
	for _, w := range all {
		if touches(w) {
			on++
		}
	}
	var others [][2]Point
	own := 0
	for _, w := range all {
		if apart(w, end) < 3 {
			own++
		}
		if on == 2 && touches(w) {
			continue
		}
		if !slices.ContainsFunc(g, func(p Point) bool { return p == w[0] }) || !slices.ContainsFunc(g, func(p Point) bool { return p == w[1] }) {
			others = append(others, w)
		}
	}
	if own != 1 {
		return circle{}, false // it goes on, or joins another one
	}
	var houses [][]Point
	for _, q := range s.houses {
		if geo.Dist(q[0], end) < front+150 {
			houses = append(houses, q)
		}
	}
	return turning(end, Point{(end[0] - last[0]) / l, (end[1] - last[1]) / l}, wide/2, called.MatchString(name), s.even, near(s.walks), others, houses)
}

// into leads a street to the edge of a ring around the middle of its circle, and gives that ring, from there and back to there: a street
// of its own, half as far out as the gutter and as wide as that, so that it covers all of the circle. Cars go around it on their right.
func (c circle) into(g []Point) (line, ring []Point) {
	r := c.round / 2
	door := Point{}
	for i := 1; i < len(g) && line == nil; i++ {
		a, b := g[i-1], g[i]
		if geo.Dist(a, c.at) <= r {
			return nil, nil
		}
		dx, dz, fx, fz := b[0]-a[0], b[1]-a[1], a[0]-c.at[0], a[1]-c.at[1]
		l, m := dx*dx+dz*dz, fx*dx+fz*dz
		if under := m*m - l*(fx*fx+fz*fz-r*r); l > 0 && under >= 0 {
			if k := (-m - math.Sqrt(under)) / l; k >= 0 && k <= 1 {
				door = geo.Tenths(Point{a[0] + dx*k, a[1] + dz*k})
				line = append(slices.Clone(g[:i]), door)
			}
		}
	}
	if line == nil {
		p := g[len(g)-1]
		l := geo.Dist(p, c.at)
		door = geo.Tenths(Point{c.at[0] + (p[0]-c.at[0])/l*r, c.at[1] + (p[1]-c.at[1])/l*r})
		line = append(slices.Clone(g), door)
	}
	const sides = 24
	from := math.Atan2(door[1]-c.at[1], door[0]-c.at[0])
	ring = []Point{door}
	for k := 1; k < sides; k++ {
		a := from - float64(k)*2*math.Pi/sides
		ring = append(ring, geo.Tenths(Point{c.at[0] + math.Cos(a)*r, c.at[1] + math.Sin(a)*r}))
	}
	return line, append(ring, door)
}
