// Package roofs reads the shape of a building out of a laser scan: how high it is, where it steps back, and what its roof is like. All
// of it is worked out from heights, and no picture is needed. It knows nothing of where scans come from.
package roofs

import (
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

type Point = geo.Point

// Field is the ground from above, in squares: the highest thing the beam came to in each, and the ground where it saw some. All in feet,
// on the plan of a tile.
type Field struct {
	At          Point
	Cell        float64
	Wide, Deep  int
	top, ground []float32
}

var none = float32(math.Inf(-1))

// NewField is an empty one around a tile.
func NewField(q []Point, more, cell float64) *Field {
	low, high := box(q)
	f := &Field{At: Point{low[0] - more, low[1] - more}, Cell: cell}
	f.Wide = int(math.Ceil((high[0]-low[0]+2*more)/cell)) + 1
	f.Deep = int(math.Ceil((high[1]-low[1]+2*more)/cell)) + 1
	f.top, f.ground = make([]float32, f.Wide*f.Deep), make([]float32, f.Wide*f.Deep)
	for i := range f.top {
		f.top[i], f.ground[i] = none, none
	}
	return f
}
func (f *Field) index(p Point) (int, bool) {
	x, z := int(math.Floor((p[0]-f.At[0])/f.Cell)), int(math.Floor((p[1]-f.At[1])/f.Cell))
	return z*f.Wide + x, x >= 0 && z >= 0 && x < f.Wide && z < f.Deep
}

// Hit is one echo of the beam. What is noise is left out before.
func (f *Field) Hit(p Point, high float64, ground bool) {
	i, ok := f.index(p)
	if !ok {
		return
	}
	h := float32(high)
	f.top[i] = max(f.top[i], h)
	// the lowest of the ground: what is a step above it is a curb or a car
	if ground && (f.ground[i] == none || h < f.ground[i]) {
		f.ground[i] = h
	}
}

// Seen is the share of the squares that something was seen in.
func (f *Field) Seen() float64 {
	n := 0
	for _, h := range f.top {
		if h != none {
			n++
		}
	}
	return float64(n) / float64(len(f.top))
}

// over is how high the highest thing at a spot is, above the sea.
func (f *Field) over(p Point) (float32, bool) {
	i, ok := f.index(p)
	if !ok || f.top[i] == none {
		return 0, false
	}
	return f.top[i], true
}

// foot is how high the ground lies around an outline.
func (f *Field) foot(q []Point) (float64, bool) {
	low, high := box(q)
	for _, more := range []float64{12, 30, 80} {
		var all []float32
		for z := low[1] - more; z <= high[1]+more; z += f.Cell {
			for x := low[0] - more; x <= high[0]+more; x += f.Cell {
				if i, ok := f.index(Point{x, z}); ok && f.ground[i] != none {
					all = append(all, f.ground[i])
				}
			}
		}
		if len(all) >= 12 {
			slices.Sort(all)
			return float64(all[len(all)/2]), true
		}
	}
	return 0, false
}

func box(q []Point) (low, high Point) {
	low, high = Point{math.Inf(1), math.Inf(1)}, Point{math.Inf(-1), math.Inf(-1)}
	for _, p := range q {
		for i := range 2 {
			low[i], high[i] = min(low[i], p[i]), max(high[i], p[i])
		}
	}
	return
}

// Ground is how high the land lies, in the middle.
func (f *Field) Ground() (float64, bool) {
	var all []float32
	for _, h := range f.ground {
		if h != none {
			all = append(all, h)
		}
	}
	if len(all) == 0 {
		return 0, false
	}
	slices.Sort(all)
	return float64(all[len(all)/2]), true
}

// Scale turns all heights into another unit.
func (f *Field) Scale(by float64) {
	for _, all := range [][]float32{f.top, f.ground} {
		for i, h := range all {
			if h != none {
				all[i] = h * float32(by)
			}
		}
	}
}
