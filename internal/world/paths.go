package world

import (
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

// atTheDoor is how close to a house a path has to end to be the one that led to its door.
const atTheDoor = 9.0

// giveWay takes the footpaths of the map away that led to what stood on the lot of a home before: those that run into the
// house or end at it lose what lies on the lot. A sidewalk that only passes by stays, however close it is.
func giveWay(roads []land.Road, house, lot []Point) []land.Road {
	if len(house) < 3 {
		return roads
	}
	out := make([]land.Road, 0, len(roads))
	for _, r := range roads {
		if r.Kind != "walk" || r.Over != nil || len(r.Line) < 2 || !leadsTo(r.Line, house) {
			out = append(out, r)
			continue
		}
		gone := func(p Point) bool {
			return geo.Inside(house, p) || lot != nil && geo.Inside(lot, p) || lot == nil && beyond(house, p) < 2*atTheDoor
		}
		for _, line := range outsideOf(r.Line, gone) {
			part := r
			part.Line = line
			out = append(out, part)
		}
	}
	return out
}

// wallsOutside takes the walls, fences and hedges of the map out of the buildings of a home. The rest of them stays: what is around a garden
// on the map most likely is around it today. by: feet around each.
func wallsOutside(all []land.Barrier, by float64, houses ...[]Point) []land.Barrier {
	gone := func(p Point) bool {
		return slices.ContainsFunc(houses, func(q []Point) bool { return len(q) > 2 && (geo.Inside(q, p) || beyond(q, p) < by) })
	}
	out := make([]land.Barrier, 0, len(all))
	for _, b := range all {
		if len(b.Line) < 2 {
			if len(b.Outline) == 0 || !gone(geo.Middle(b.Outline)) {
				out = append(out, b)
			}
			continue
		}
		if !slices.ContainsFunc(along(b.Line, 1), gone) {
			out = append(out, b)
			continue
		}
		for _, line := range outsideOf(b.Line, gone) {
			part := b
			part.Line = line
			out = append(out, part)
		}
	}
	return out
}

// besideDrawn takes out those stretches of the walls, fences and hedges of the map that run along a fence somebody drew, gates and all.
// What the map knows about the other sides of the lot stays.
func besideDrawn(all []land.Barrier, drawn [][]Point) []land.Barrier {
	const (
		off  = 5.0  // feet between the two; neither the map nor the lot is more exact
		same = 0.86 // about 30 degrees
	)
	goes := func(a, b Point) func(Point) bool { // whether a drawn one goes the way from a to b goes, close to a spot
		l := geo.Dist(a, b)
		return func(p Point) bool {
			for _, path := range drawn {
				for i, d := range path[1:] {
					c := path[i]
					k := geo.Dist(c, d)
					if l == 0 || k == 0 || math.Abs((b[0]-a[0])*(d[0]-c[0])+(b[1]-a[1])*(d[1]-c[1])) < same*l*k {
						continue
					}
					if on, _ := geo.OnLine(c, d, p); geo.Dist(on, p) < off {
						return true
					}
				}
			}
			return false
		}
	}
	out := make([]land.Barrier, 0, len(all))
	for _, b := range all {
		if len(b.Line) < 2 {
			// a thick one goes by its longest side
			var from, to Point
			for i, p := range b.Outline {
				if q := b.Outline[(i+1)%len(b.Outline)]; geo.Dist(p, q) > geo.Dist(from, to) {
					from, to = p, q
				}
			}
			if len(b.Outline) == 0 || !goes(from, to)(geo.Middle(b.Outline)) {
				out = append(out, b)
			}
			continue
		}
		var parts [][]Point
		for i, q := range b.Line[1:] {
			seg := []Point{b.Line[i], q}
			for _, part := range outsideOf(seg, goes(seg[0], q)) {
				if n := len(parts); n > 0 && parts[n-1][len(parts[n-1])-1] == part[0] {
					parts[n-1] = append(parts[n-1], part[1:]...)
				} else {
					parts = append(parts, part)
				}
			}
		}
		if len(parts) == 1 && long(b.Line)-long(parts[0]) < 0.01 {
			out = append(out, b)
			continue
		}
		for _, line := range parts {
			if long(line) < stub {
				continue
			}
			part := b
			part.Line = line
			out = append(out, part)
		}
	}
	return out
}

// leadsTo is whether a path goes into a house, or ends at it.
func leadsTo(line, house []Point) bool {
	for _, p := range []Point{line[0], line[len(line)-1]} {
		if geo.Inside(house, p) || beyond(house, p) < atTheDoor {
			return true
		}
	}
	return slices.ContainsFunc(along(line, 1), func(p Point) bool { return geo.Inside(house, p) })
}

// along is a line with a corner at least every so many feet.
func along(line []Point, feet float64) []Point {
	out := []Point{line[0]}
	for i, b := range line[1:] {
		a := line[i]
		n := max(1, math.Ceil(geo.Dist(a, b)/feet))
		for k := 1.0; k < n; k++ {
			out = append(out, between(a, b, k/n))
		}
		out = append(out, b)
	}
	return out
}

func between(a, b Point, k float64) Point {
	return Point{a[0] + (b[0]-a[0])*k, a[1] + (b[1]-a[1])*k}
}

// outsideOf is what is left of a line without the parts that are gone, with the corners it had.
func outsideOf(line []Point, gone func(Point) bool) (parts [][]Point) {
	var part []Point
	end := func() {
		if len(part) > 1 {
			parts = append(parts, part)
		}
		part = nil
	}
	if !gone(line[0]) {
		part = []Point{line[0]}
	}
	for i, b := range line[1:] {
		fine := along([]Point{line[i], b}, 1)
		for j, q := range fine[1:] {
			p := fine[j]
			if was, is := gone(p), gone(q); was != is {
				// exactly where it starts or stops
				low, high := 0.0, 1.0
				for range 12 {
					if m := (low + high) / 2; gone(between(p, q, m)) == was {
						low = m
					} else {
						high = m
					}
				}
				part = append(part, between(p, q, (low+high)/2))
				if is {
					end()
				}
			}
		}
		if !gone(b) {
			part = append(part, b)
		}
	}
	end()
	return parts
}
