package land

import (
	"container/heap"
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

// Piece is a tile of streets, and where its corner is now. Streets come in pieces, one tile at a time; pieces meet where their corners
// lie on the same spot, also from one tile to the next.
type Piece struct {
	at    Point
	roads []Road
	ways  map[[2]int][][2]int // by cell: which road, and which corner of it
}

const (
	cell = 8
	same = 2 // feet; neighboring tiles never fit together exactly
)

func cellOf(v float64) int { return int(math.Floor(v / cell)) }

func NewPiece(roads []Road, at Point) Piece {
	p := Piece{at, roads, map[[2]int][][2]int{}}
	for r, road := range roads {
		for i, c := range road.Line {
			key := [2]int{cellOf(c[0]), cellOf(c[1])}
			p.ways[key] = append(p.ways[key], [2]int{r, i})
		}
	}
	return p
}
func drivable(kind string) bool { return kind == "street" || kind == "main" }

// onward is every way to drive on from a corner.
func onward(pieces []Piece, from Point) []Point {
	var out []Point
	for _, p := range pieces {
		u := Point{from[0] - p.at[0], from[1] - p.at[1]}
		for i := cellOf(u[0] - same); i <= cellOf(u[0]+same); i++ {
			for j := cellOf(u[1] - same); j <= cellOf(u[1]+same); j++ {
				for _, w := range p.ways[[2]int{i, j}] {
					road, c := p.roads[w[0]], w[1]
					if !drivable(road.Kind) || geo.Dist(road.Line[c], u) > same {
						continue
					}
					for _, n := range []int{c - 1, c + 1} {
						if n < 0 || n >= len(road.Line) {
							continue
						}
						to := Point{road.Line[n][0] + p.at[0], road.Line[n][1] + p.at[1]}
						if geo.Dist(to, from) > 1 && !slices.ContainsFunc(out, func(o Point) bool { return geo.Dist(o, to) < same }) {
							out = append(out, to)
						}
					}
				}
			}
		}
	}
	return out
}

// Measured lays the sidewalk of the map where it was measured. Along the true line it follows that; past its ends, over some feet, it
// leads back to where the map has it, so that it meets everybody else's without a step.
func Measured(line, truth []Point) []Point {
	const reach, ease = 14, 50
	total := length(truth)
	near := func(p Point) (at Point, far, along float64) {
		far = math.Inf(1)
		from := 0.0
		for i := 1; i < len(truth); i++ {
			long := geo.Dist(truth[i], truth[i-1])
			on, k := geo.OnLine(truth[i-1], truth[i], p)
			if d := geo.Dist(on, p); d < far {
				at, far, along = on, d, from+long*k
			}
			from += long
		}
		return at, far, along
	}
	var out []Point
	add := func(p Point) {
		at, far, along := near(p)
		if far <= reach {
			k := max(0, min(1, min(along, total-along)/ease))
			much := k * k * (3 - 2*k)
			p = Point{p[0] + (at[0]-p[0])*much, p[1] + (at[1]-p[1])*much}
		}
		out = append(out, p)
	}
	for i, p := range line {
		if i == 0 {
			add(p)
			continue
		}
		q := line[i-1]
		n := int(math.Ceil(geo.Dist(p, q) / 5))
		bits, any := make([]Point, n), false
		for k := range bits {
			f := float64(k+1) / float64(n)
			bits[k] = Point{q[0] + (p[0]-q[0])*f, q[1] + (p[1]-q[1])*f}
			_, far, _ := near(bits[k])
			any = any || far <= reach
		}
		// only as many points as it takes: where nothing is close it stays one straight piece
		if !any {
			bits = []Point{p}
		}
		for _, b := range bits {
			add(b)
		}
	}
	return out
}

type onStreet struct {
	at   Point
	ends [2]Point
}

// closest is the nearest spot in the middle of a drivable street, and the corners on both sides of it.
func closest(pieces []Piece, p Point) (best onStreet, found bool) {
	least := math.Inf(1)
	for _, piece := range pieces {
		u := Point{p[0] - piece.at[0], p[1] - piece.at[1]}
		for _, r := range piece.roads {
			if !drivable(r.Kind) {
				continue
			}
			for i := 1; i < len(r.Line); i++ {
				a, b := r.Line[i-1], r.Line[i]
				on, _ := geo.OnLine(a, b, u)
				if far := geo.Dist(on, u); far < least {
					put := func(q Point) Point { return Point{q[0] + piece.at[0], q[1] + piece.at[1]} }
					least, found, best = far, true, onStreet{put(on), [2]Point{put(a), put(b)}}
				}
			}
		}
	}
	return best, found
}

type node struct {
	at         Point
	far, guess float64
	by         *node
	end        bool
}
type nodes []*node

func (n nodes) Len() int           { return len(n) }
func (n nodes) Less(i, j int) bool { return n[i].guess < n[j].guess }
func (n nodes) Swap(i, j int)      { n[i], n[j] = n[j], n[i] }
func (n *nodes) Push(x any)        { *n = append(*n, x.(*node)) }
func (n *nodes) Pop() any {
	last := (*n)[len(*n)-1]
	*n = (*n)[:len(*n)-1]
	return last
}

// Route is the shortest way along the streets, as far as they are loaded. Empty when there is none.
func Route(pieces []Piece, from, to Point) []Point {
	a, ok := closest(pieces, from)
	b, ok2 := closest(pieces, to)
	if !ok || !ok2 {
		return []Point{}
	}
	if geo.Dist(a.ends[0], b.ends[0]) < same && geo.Dist(a.ends[1], b.ends[1]) < same {
		return []Point{from, a.at, b.at, to}
	}
	key := func(p Point) [2]float64 { return [2]float64{geo.Round(p[0] / 3), geo.Round(p[1] / 3)} }
	open, best := &nodes{}, map[[2]float64]float64{}
	reach := func(at Point, by *node, far float64) {
		if old, ok := best[key(at)]; ok && far >= old {
			return
		}
		best[key(at)] = far
		heap.Push(open, &node{at: at, far: far, guess: far + geo.Dist(at, b.at), by: by})
	}
	for _, end := range a.ends {
		reach(end, nil, geo.Dist(a.at, end))
	}
	for n := 0; open.Len() > 0 && n < 4000; n++ {
		now := heap.Pop(open).(*node)
		if now.end {
			line := []Point{to}
			for o := now; o != nil; o = o.by {
				line = append(line, o.at)
			}
			slices.Reverse(line)
			return append([]Point{from, a.at}, line...)
		}
		if now.far > best[key(now.at)] {
			continue
		}
		if geo.Dist(b.ends[0], now.at) < same || geo.Dist(b.ends[1], now.at) < same {
			far := now.far + geo.Dist(now.at, b.at)
			heap.Push(open, &node{at: b.at, far: far, guess: far, by: now, end: true})
		}
		for _, at := range onward(pieces, now.at) {
			reach(at, now, now.far+geo.Dist(at, now.at))
		}
	}
	return []Point{}
}
