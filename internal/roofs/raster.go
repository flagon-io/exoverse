package roofs

import (
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

// raster is one building in squares that lie along its walls, so that the edge of a roof is a straight line in it.
type raster struct {
	turn       float64 // degrees that the plan was turned by
	low        Point
	cell       float64
	wide, deep int
	high       []float32 // above the ground around it
	in, seen   []bool
	outline    []Point // turned as well
}

// wallTurn is the direction most of the walls run in, from 0 to 90.
func wallTurn(q []Point) float64 {
	best, most := 0.0, -1.0
	for i, a := range q {
		b := q[(i+1)%len(q)]
		if geo.Dist(a, b) < 2 {
			continue
		}
		way := math.Atan2(b[1]-a[1], b[0]-a[0]) * 180 / math.Pi
		sum := 0.0
		for j, c := range q {
			d := q[(j+1)%len(q)]
			off := math.Mod(math.Atan2(d[1]-c[1], d[0]-c[0])*180/math.Pi-way+720, 90)
			if min(off, 90-off) < 6 {
				sum += geo.Dist(c, d)
			}
		}
		if sum > most {
			most, best = sum, way
		}
	}
	return math.Mod(best+360, 90)
}

func (f *Field) raster(outline []Point, foot float64) *raster {
	g := &raster{turn: wallTurn(outline), cell: f.Cell}
	g.outline = geo.Map(outline, func(p Point) Point { return geo.Turned(0, 0, -g.turn, p) })
	low, high := box(g.outline)
	g.low = Point{low[0] - g.cell, low[1] - g.cell}
	g.wide, g.deep = int((high[0]-low[0])/g.cell)+3, int((high[1]-low[1])/g.cell)+3
	if g.wide*g.deep > 1_000_000 {
		return nil
	}
	n := g.wide * g.deep
	g.high, g.in, g.seen = make([]float32, n), make([]bool, n), make([]bool, n)
	inside, seen := 0, 0
	for j := range g.deep {
		for i := range g.wide {
			p, k := g.spot(i, j), j*g.wide+i
			if !geo.Inside(g.outline, p) {
				continue
			}
			g.in[k] = true
			inside++
			if h, ok := f.over(geo.Turned(0, 0, g.turn, p)); ok {
				g.high[k], g.seen[k] = h-float32(foot), true
				seen++
			}
		}
	}
	if inside == 0 || float64(seen) < 0.45*float64(inside) {
		return nil
	}
	g.fill()
	return g
}
func (g *raster) spot(i, j int) Point {
	return Point{g.low[0] + (float64(i)+0.5)*g.cell, g.low[1] + (float64(j)+0.5)*g.cell}
}
func (g *raster) at(i, j int) (float32, bool) {
	if i < 0 || j < 0 || i >= g.wide || j >= g.deep || !g.in[j*g.wide+i] {
		return 0, false
	}
	return g.high[j*g.wide+i], true
}

// fill gives each square the middle of what is around it: holes close, and an antenna goes.
func (g *raster) fill() {
	for range 3 {
		out, seen := slices.Clone(g.high), slices.Clone(g.seen)
		var near []float32
		for j := range g.deep {
			for i := range g.wide {
				k := j*g.wide + i
				if !g.in[k] {
					continue
				}
				near = near[:0]
				for y := max(0, j-1); y <= min(g.deep-1, j+1); y++ {
					for x := max(0, i-1); x <= min(g.wide-1, i+1); x++ {
						if o := y*g.wide + x; g.in[o] && g.seen[o] {
							near = append(near, g.high[o])
						}
					}
				}
				if len(near) > 0 {
					slices.Sort(near)
					out[k], seen[k] = near[len(near)/2], true
				}
			}
		}
		g.high, g.seen = out, seen
	}
}

// heights of all of it. inner: without its edge, where a square has some of the street in it as well.
func (g *raster) heights(inner bool) (out []float32) {
	for j := range g.deep {
		for i := range g.wide {
			h, ok := g.at(i, j)
			if ok && inner {
				for _, o := range [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}} {
					_, in := g.at(i+o[0], j+o[1])
					ok = ok && in
				}
			}
			if ok {
				out = append(out, h)
			}
		}
	}
	return
}

// above are the squares that are higher than something, without what is too thin to be a piece of the house.
func (g *raster) above(h float64) []bool {
	mask := make([]bool, len(g.high))
	for k := range mask {
		mask[k] = g.in[k] && float64(g.high[k]) > h
	}
	n := max(1, int(math.Round(thin/2/g.cell)))
	// first the thin things go, then the small gaps close
	mask = g.grown(g.grown(mask, n, false), n, true)
	return g.grown(g.grown(mask, n, true), n, false)
}

// grown is a mask that is some squares wider, or narrower.
func (g *raster) grown(mask []bool, by int, wider bool) []bool {
	for _, way := range [2][2]int{{1, 0}, {0, 1}} {
		out := make([]bool, len(mask))
		for j := range g.deep {
			for i := range g.wide {
				v := !wider
				for d := -by; d <= by; d++ {
					x, y := i+d*way[0], j+d*way[1]
					on := x >= 0 && y >= 0 && x < g.wide && y < g.deep && mask[y*g.wide+x]
					if on == wider {
						v = wider
						break
					}
				}
				out[j*g.wide+i] = v
			}
		}
		mask = out
	}
	return mask
}

// outlines are the edges of a mask on the plan, clockwise, each with few corners. Holes are left out: a roof garden down in the middle of
// a tower is nothing one sees.
func (g *raster) outlines(mask []bool) (out [][]Point) {
	on := func(i, j int) bool { return i >= 0 && j >= 0 && i < g.wide && j < g.deep && mask[j*g.wide+i] }
	done := map[[2]int]bool{}
	for j := range g.deep {
		for i := range g.wide {
			// the upper edge of a square with nothing above it, going right with the square on the right hand
			if !on(i, j) || on(i, j-1) || done[[2]int{i, j}] {
				continue
			}
			var ring []Point
			x, y, dx, dy := i, j, 1, 0
			for range 4 * len(mask) {
				if dx == 1 {
					done[[2]int{x, y}] = true
				}
				ring = append(ring, Point{float64(x), float64(y)})
				x, y = x+dx, y+dy
				// which squares lie ahead, to the left and to the right of the way
				left, right := false, false
				switch {
				case dx == 1:
					left, right = on(x, y-1), on(x, y)
				case dy == 1:
					left, right = on(x, y), on(x-1, y)
				case dx == -1:
					left, right = on(x-1, y), on(x-1, y-1)
				default:
					left, right = on(x-1, y-1), on(x, y-1)
				}
				if left && right {
					dx, dy = dy, -dx
				} else if !right {
					dx, dy = -dy, dx
				}
				if x == i && y == j && dx == 1 {
					break
				}
			}
			if geo.Area(ring) <= 0 {
				continue // around a hole
			}
			q := g.straight(ring)
			if len(q) < 3 {
				continue
			}
			for k, p := range q {
				q[k] = geo.Tenths(geo.Turned(0, 0, g.turn, p))
			}
			out = append(out, q)
		}
	}
	return
}

// straight draws a ring of squares with as few lines as it takes, and puts it onto the walls where it runs along them.
func (g *raster) straight(ring []Point) []Point {
	q := geo.Map(ring, func(p Point) Point { return Point{g.low[0] + p[0]*g.cell, g.low[1] + p[1]*g.cell} })
	q = thinned(q, g.cell*1.5)
	// close to straight is straight
	for range 2 {
		for i := range q {
			j := (i + 1) % len(q)
			dx, dz := math.Abs(q[i][0]-q[j][0]), math.Abs(q[i][1]-q[j][1])
			for a, off := range [2]float64{dx, dz} {
				if other := [2]float64{dz, dx}[a]; off > 0 && off < g.cell*2.1 && other > off*2.5 {
					m := (q[i][a] + q[j][a]) / 2
					q[i][a], q[j][a] = m, m
				}
			}
		}
	}
	for i, p := range q {
		best, much := p, g.cell*1.6
		for k, a := range g.outline {
			if on, _ := geo.OnLine(a, g.outline[(k+1)%len(g.outline)], p); geo.Dist(on, p) < much {
				best, much = on, geo.Dist(on, p)
			}
		}
		for _, a := range g.outline {
			if geo.Dist(a, p) < g.cell*2 {
				best = a
			}
		}
		q[i] = best
	}
	// and no corner that isn't one
	for i := 0; i < len(q) && len(q) > 3; {
		a, b, c := q[(i+len(q)-1)%len(q)], q[i], q[(i+1)%len(q)]
		if on, _ := geo.OnLine(a, c, b); geo.Dist(on, b) < 0.8 || geo.Dist(a, b) < 0.8 {
			q = slices.Delete(q, i, i+1)
			continue
		}
		i++
	}
	return q
}

// thinned leaves out the corners that are less than so far from the line without them.
func thinned(q []Point, off float64) []Point {
	if len(q) < 5 {
		return q
	}
	// it starts at the two corners that are the furthest apart, more or less
	far := func(from int) int {
		best := from
		for i := range q {
			if geo.Dist(q[i], q[from]) > geo.Dist(q[best], q[from]) {
				best = i
			}
		}
		return best
	}
	a := far(0)
	b := far(a)
	var cut func(line []Point) []Point
	cut = func(line []Point) []Point {
		at, most := 0, off
		for i := 1; i < len(line)-1; i++ {
			on, _ := geo.OnLine(line[0], line[len(line)-1], line[i])
			if d := geo.Dist(on, line[i]); d > most {
				at, most = i, d
			}
		}
		if at == 0 {
			return line[:1]
		}
		return append(slices.Clone(cut(line[:at+1])), cut(line[at:])...)
	}
	part := func(from, to int) (line []Point) {
		for i := from; ; i = (i + 1) % len(q) {
			line = append(line, q[i])
			if i == to {
				return
			}
		}
	}
	return append(slices.Clone(cut(part(a, b))), cut(part(b, a))...)
}
