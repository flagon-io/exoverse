package maps

import (
	"cmp"
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

// knit gives streets a corner in common wherever they cross or end at one another. On the map itself they always have one; the spare map
// leaves out every corner that a line looks the same without, and then nobody could turn there and no light would know its crossing.
func knit(all []Element) {
	const near = 3.0 // feet; what the two maps differ by
	type way struct {
		e         *Element
		line      []point
		low, high point
		more      []stitch
	}
	var ways []*way
	var from LatLon
	for i := range all {
		e := &all[i]
		if kind := e.Tags["highway"]; kind == "" || kind == "footway" || kind == "cycleway" || kind == "pedestrian" || e.Tags["bridge"] != "" || len(e.Geometry) < 2 {
			continue
		}
		if len(ways) == 0 {
			from = e.Geometry[0]
		}
		ways = append(ways, &way{e: e})
	}
	// flat, in feet: that is near enough for a few blocks
	const feet = 364_000 // to a degree
	wide := feet * math.Cos(from.Lat*math.Pi/180)
	for _, w := range ways {
		w.low, w.high = point{math.Inf(1), math.Inf(1)}, point{math.Inf(-1), math.Inf(-1)}
		for _, p := range w.e.Geometry {
			q := point{(p.Lon - from.Lon) * wide, (p.Lat - from.Lat) * feet}
			w.line = append(w.line, q)
			for k := range 2 {
				w.low[k], w.high[k] = min(w.low[k], q[k]-near), max(w.high[k], q[k]+near)
			}
		}
	}
	// corner is the one of a line that is as good as a spot
	corner := func(w *way, p point) (point, bool) {
		for _, q := range w.line {
			if geo.Dist(p, q) < near {
				return q, true
			}
		}
		return p, false
	}
	for i, a := range ways {
		for _, b := range ways[i+1:] {
			if a.low[0] > b.high[0] || b.low[0] > a.high[0] || a.low[1] > b.high[1] || b.low[1] > a.high[1] {
				continue
			}
			join := func(m, n int, p point) {
				p, hasA := corner(a, p)
				if !hasA {
					p, _ = corner(b, p)
				}
				a.more, b.more = append(a.more, stitch{m, p}), append(b.more, stitch{n, p})
			}
			for m := 1; m < len(a.line); m++ {
				for n := 1; n < len(b.line); n++ {
					if p, ok := meet(a.line[m-1], a.line[m], b.line[n-1], b.line[n]); ok {
						join(m, n, p)
					}
				}
			}
			// and where one stops just short of the other
			for _, pair := range [][2]*way{{a, b}, {b, a}} {
				short, long := pair[0], pair[1]
				for _, end := range []point{short.line[0], short.line[len(short.line)-1]} {
					for n := 1; n < len(long.line); n++ {
						if on, _ := geo.OnLine(long.line[n-1], long.line[n], end); geo.Dist(on, end) < near {
							long.more = append(long.more, stitch{n, end})
							break
						}
					}
				}
			}
		}
	}
	for _, w := range ways {
		if len(w.more) == 0 {
			continue
		}
		slices.SortStableFunc(w.more, func(p, q stitch) int {
			return cmp.Or(cmp.Compare(p.before, q.before), cmp.Compare(geo.Dist(w.line[p.before-1], p.at), geo.Dist(w.line[q.before-1], q.at)))
		})
		out := make([]LatLon, 0, len(w.line)+len(w.more))
		for i, p := range w.e.Geometry {
			for _, s := range w.more {
				if s.before != i || s.at == w.line[i-1] || s.at == w.line[i] {
					continue
				}
				if at := (LatLon{Lat: from.Lat + s.at[1]/feet, Lon: from.Lon + s.at[0]/wide}); out[len(out)-1] != at {
					out = append(out, at)
				}
			}
			out = append(out, p)
		}
		w.e.Geometry = out
	}
}

// stitch is a corner to put into a line, and before which of its own.
type stitch struct {
	before int
	at     point
}

// meet is where two stretches cross.
func meet(a, b, c, d point) (point, bool) {
	u, v := point{b[0] - a[0], b[1] - a[1]}, point{d[0] - c[0], d[1] - c[1]}
	det := u[0]*v[1] - u[1]*v[0]
	if math.Abs(det) < 1e-9 {
		return point{}, false
	}
	w := point{c[0] - a[0], c[1] - a[1]}
	s, t := (w[0]*v[1]-w[1]*v[0])/det, (w[0]*u[1]-w[1]*u[0])/det
	return point{a[0] + u[0]*s, a[1] + u[1]*s}, s >= 0 && s <= 1 && t >= 0 && t <= 1
}
