package land

import (
	"cmp"
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/geo"
)

// Spot is where the 0, 0 of a plan goes, and how the plan is turned.
type Spot struct {
	X    float64 `json:"x"`
	Z    float64 `json:"z"`
	Turn float64 `json:"turn"`
}

// Put goes from a plan that stands there to the ground.
func (s Spot) Put(p Point) Point { return geo.Turned(s.X, s.Z, s.Turn, p) }

// Lie is the direction of the streets right beside a spot, in degrees, up to quarter turns: the middle one, by how much of each is
// near. Nothing without any.
func Lie(roads []Road, at Point) *float64 {
	var bits []float64
	for _, r := range roads {
		if r.Kind == "lane" {
			continue
		}
		for i := 1; i < len(r.Line); i++ {
			a, b := r.Line[i-1], r.Line[i]
			n := math.Ceil(geo.Dist(a, b) / 4)
			turn := math.Mod(math.Atan2(b[1]-a[1], b[0]-a[0])*180/math.Pi+405, 90) - 45
			for k := 0.5; k < n; k++ {
				if geo.Dist(Point{a[0] + (b[0]-a[0])*k/n, a[1] + (b[1]-a[1])*k/n}, at) < 130 {
					bits = append(bits, turn)
				}
			}
		}
	}
	if len(bits) < 8 {
		return nil
	}
	slices.Sort(bits)
	return &bits[len(bits)/2]
}

func box(q []Point) (x0, x1, z0, z1 float64) {
	x0, x1, z0, z1 = math.Inf(1), math.Inf(-1), math.Inf(1), math.Inf(-1)
	for _, p := range q {
		x0, x1, z0, z1 = min(x0, p[0]), max(x1, p[0]), min(z0, p[1]), max(z1, p[1])
	}
	return
}

// Shared is how much of what two outlines cover together both of them cover, 1 for all, looked at every so many feet.
func Shared(q, outline []Point, step float64) float64 {
	x0, x1, z0, z1 := box(q)
	ox0, ox1, oz0, oz1 := box(outline)
	both, any := 0.0, 0.0
	for u := min(x0, ox0) + step/2; u < max(x1, ox1); u += step {
		for v := min(z0, oz0) + step/2; v < max(z1, oz1); v += step {
			i, o := geo.Inside(q, Point{u, v}), geo.Inside(outline, Point{u, v})
			if i || o {
				any++
			}
			if i && o {
				both++
			}
		}
	}
	return both / max(1, any)
}

// Fit lays a plan over an outline from the map, so that as much as possible of the two overlap. What comes back with it is how much of
// the two together they have in common, 1 for all. lies: the direction of the streets beside it, which is a better guide than one
// outline when the two almost agree. street: its closest spot, which the front of a plan faces if it fits about as well that way.
func Fit(plan, outline []Point, lies *float64, street *Point) (Spot, float64) {
	type lay struct {
		Spot
		share float64
	}
	own, goal := geo.Middle(plan), geo.Middle(outline)
	share := func(s Spot, step float64) float64 { return Shared(geo.Map(plan, s.Put), outline, step) }
	lain, off := grain(outline), 99.0
	if lies != nil {
		off = math.Mod(math.Mod(*lies-lain, 90)+135, 90) - 45
	}
	fixed := math.Abs(off) < 6
	start := lain - grain(plan)
	tries := []float64{-4, -2, 0, 2}
	if fixed {
		start += off
		tries = []float64{0}
	}
	worth := func(l lay) float64 {
		if street == nil {
			return l.share
		}
		front := geo.Turned(0, 0, l.Turn, Point{0, 1})
		dx, dz := street[0]-goal[0], street[1]-goal[1]
		far := math.Hypot(dx, dz)
		if far == 0 {
			far = 1
		}
		return l.share + 0.12*(front[0]*dx+front[1]*dz)/far
	}
	// downhill in ever smaller steps: how far it moves, how much it bends, and how closely it looks
	settle := func(here lay, steps ...[3]float64) lay {
		began := here.Turn
		for _, s := range steps {
			move, bend, step := s[0], s[1], s[2]
			ways := [][3]float64{{move, 0, 0}, {-move, 0, 0}, {0, move, 0}, {0, -move, 0}, {0, 0, bend}, {0, 0, -bend}}
			if fixed {
				ways = ways[:4]
			}
			for better := true; better; {
				better = false
				here.share = share(here.Spot, step)
				for _, w := range ways {
					c := here.Put(own)
					t := here.Turn + w[2]
					if math.Abs(t-began) > 6 {
						continue // that is another house, and no reason to stand askew
					}
					o := geo.Turned(0, 0, t, own) // turns around its middle
					next := lay{Spot: Spot{c[0] + w[0] - o[0], c[1] + w[1] - o[1], t}}
					if next.share = share(next.Spot, step); next.share > here.share+1e-6 {
						here, better = next, true
					}
				}
			}
		}
		return here
	}
	best := func(all []lay) []lay {
		slices.SortStableFunc(all, func(a, b lay) int { return cmp.Compare(worth(b), worth(a)) })
		return all
	}
	// outlines on the map are traced by hand and a little crooked, so it starts from a few turns on either side
	var all []lay
	for k := 0.0; k < 360; k += 90 {
		for _, o := range tries {
			turn := start + k + o
			d := geo.Turned(0, 0, turn, own)
			all = append(all, settle(lay{Spot{goal[0] - d[0], goal[1] - d[1], turn}, -1}, [3]float64{4, 2, 2}))
		}
	}
	all = best(all)[:3]
	for i := range all {
		all[i] = settle(all[i], [3]float64{2, 1, 1.5}, [3]float64{1, 0.5, 1}, [3]float64{0.5, 0.25, 0.75})
	}
	first := best(all)[0]
	return first.Spot, first.share
}
