package space

import (
	"math"
	"regexp"
	"strconv"
	"sync"

	"github.com/flagon-io/exoverse/internal/content"
)

// The stars that are on no list. A galaxy is cut into cubes, and how many stars there are in one, and of what sort, comes out of its
// address; the galaxies past ours come the same way out of larger cubes. This is src/rules/space/deep.ts once more, number for number, with
// only what it takes to know whether a star is there and what its worlds are. A test holds the two against each other.

type vec [3]float64

func (a vec) far(b vec) float64 {
	return math.Sqrt((a[0]-b[0])*(a[0]-b[0]) + (a[1]-b[1])*(a[1]-b[1]) + (a[2]-b[2])*(a[2]-b[2]))
}

const turn = math.Pi * 2

func stir(h, k uint32) uint32 {
	k *= 0xcc9e2d51
	h ^= (k<<15 | k>>17) * 0x1b873593
	return (h<<13|h>>19)*5 + 0xe6546b64
}
func done(h uint32) uint32 {
	h = (h ^ h>>16) * 0x85ebca6b
	h = (h ^ h>>13) * 0xc2b2ae35
	return h ^ h>>16
}
func share(h uint32) float64 { return float64(h) / (1 << 32) }

// nth is the nth number from 0 to 1 that belongs to a seed.
func nth(seed, n uint32) float64 { return share(done(seed + n*0x9e3779b9)) }

// wide rolls like land.Dice, but out of four numbers.
func wide(a, b, c, d uint32) roll {
	next := func() float64 {
		t := a + b + d
		d++
		a = b ^ b>>9
		b = c + c<<3
		c = (c<<21 | c>>11) + t
		return share(t)
	}
	for range 12 {
		next()
	}
	return next
}

// ---------- where the stars of a galaxy are ----------

type form int

const (
	core form = iota
	arms
	disc
	ring
)

type arm struct{ phase, share float64 }

// part is a piece of a galaxy: a heap, some arms, a disc or a ring. See Part in deep.ts for what the numbers are.
type part struct {
	form                 form
	w, young             float64
	at                   vec
	turn, a, b, h        float64
	bar, long            float64
	from, to, pow, wind  float64
	arms                 []arm
	loose, spread, thick float64
	r, wide              float64
}

func cube3(v float64) float64 { return v * v * v }

// hill is how likely the sum of four dice is, from -1 to 1.
func hill(x float64) float64 {
	t := math.Abs(x) * 2
	switch {
	case t >= 2:
		return 0
	case t < 1:
		return 2 * (2.0/3 - t*t + (t*t*t)/2)
	}
	return 2 * (cube3(2-t) / 6)
}

// below is how much of it lies below.
func below(x float64) float64 {
	t := x * 2
	if t <= -2 {
		return 0
	}
	if t >= 2 {
		return 1
	}
	s := math.Abs(t)
	up := 1 - (2-s)*cube3(2-s)/24
	if s < 1 {
		up = 0.5 + (2*s)/3 - cube3(s)/3 + s*cube3(s)/8
	}
	if t < 0 {
		return 1 - up
	}
	return up
}

// thickness is what share of a galaxy's stars there is to a cubic light year at a spot, and how much of that is young.
func thickness(parts []part, x, y, z float64) (all, fresh float64) {
	r := max(1, math.Hypot(x, z))
	for _, p := range parts {
		d := 0.0
		if p.form == core {
			u, v := x-p.at[0], z-p.at[2]
			c, s := math.Cos(p.turn), math.Sin(p.turn)
			a, b := u*c+v*s, v*c-u*s
			d = (hill(b/p.b) / p.b) * (hill((y-p.at[1])/p.h) / p.h)
			if d > 0 {
				if p.long > 0 {
					d *= ((1-p.bar)*hill(a/p.a))/p.a + (p.bar*(below((a+p.long)/p.a)-below((a-p.long)/p.a)))/(2*p.long)
				} else {
					d *= hill(a/p.a) / p.a
				}
			}
		} else {
			up := hill(y/p.thick) / p.thick
			if up <= 0 {
				continue
			}
			switch p.form {
			case disc:
				if r < p.r {
					t := max(0.02, r/p.r)
					d = (up * math.Pow(t, 1/p.pow-1)) / p.pow / p.r / (turn * t * p.r)
				}
			case ring:
				d = (up * hill((r-p.r)/p.wide)) / p.wide / (turn * r)
			case arms:
				at := math.Atan2(z, x)
				for _, o := range p.arms {
					on := math.Mod(math.Mod(at-o.phase, turn)+turn, turn)
					for q := p.from * math.Exp(on*p.wind); q <= p.to; q *= math.Exp(turn * p.wind) {
						wide := p.loose + q*p.spread
						if off := hill((r - q) / wide); off > 0 {
							d += (((o.share * up * off) / wide) * (math.Pow(max(1e-3, (q-p.from)/(p.to-p.from)), 1/p.pow-1) / p.pow / (p.to - p.from)) * q * p.wind) / r
						}
					}
				}
			}
		}
		all += p.w * d
		fresh += p.w * d * p.young
	}
	return all, fresh
}

// ---------- the galaxies ----------

type galaxy struct {
	key         string
	seed        [2]uint32
	reach, high float64
	stars       float64
	parts       []part
	side        float64
	many        [3]int
}

const (
	cubes = 7e10
	most  = 10_000
)

func (g galaxy) laid(side float64) *galaxy {
	n, h := 2*int(math.Ceil(g.reach/side)), 2*int(math.Ceil(g.high/side))
	g.side, g.many = side, [3]int{n, h, n}
	return &g
}

var (
	likeOurs = func() (all []part) {
		for _, h := range []float64{3524, 3109, 2430, 1529} {
			all = append(all, part{form: core, w: 0.06, turn: barTurn, a: 3380, b: 2600, h: h, bar: 0.55, long: 10_400})
		}
		return append(all,
			part{form: arms, w: 0.58, young: 0.66, from: 9500, to: 50_500, pow: 1.25, wind: math.Tan(12.8 * (math.Pi / 180)), arms: []arm{{barTurn, 1.0 / 3}, {barTurn + math.Pi, 1.0 / 3}, {barTurn + math.Pi/2, 1.0 / 6}, {barTurn + math.Pi*1.5, 1.0 / 6}}, loose: 1500, spread: 0.05, thick: 420},
			part{form: disc, w: 0.18, r: 52_000, pow: 0.5, thick: 900})
	}()
	home = galaxy{seed: [2]uint32{9, 1877}, reach: 54_600, high: 3600, stars: 1.2e11, parts: likeOurs}.laid(16)
	next = galaxy{key: "andromeda", seed: [2]uint32{33, 224}, reach: 54_600, high: 3600, stars: 5e11, parts: likeOurs}.laid(11)
)

const (
	field   = 2.5e7 // light years along a side of the cubes that galaxies come in
	fields  = 3720  // and how many of them there are along each side of everything
	limit   = 4.65e10 * 0.99
	fullest = 36 * 36
)

// near is something real that nobody makes anything up next to.
type near struct {
	at vec
	r  float64
}

// Where the real ones are, in light years: galaxies from the sun, and stars as they lie in ours.
var real = sync.OnceValue(func() (all struct{ taken, quiet []near }) {
	read := func(rows [][4]float64) (out []near) {
		for _, v := range rows {
			out = append(out, near{vec{v[0], v[1], v[2]}, v[3]})
		}
		return out
	}
	all.taken, all.quiet = read(content.Earth().Taken), read(content.Earth().Quiet)
	return all
})

func lattice(i, j, k int, s uint32) float64 {
	return share(done(stir(stir(stir(s, uint32(int32(i))), uint32(int32(j))), uint32(int32(k)))))
}
func soft(t float64) float64 { return t * t * (3 - 2*t) }

// swell is hills and valleys from -1 to 1.
func swell(x, y, z float64, s uint32) float64 {
	i, j, k := math.Floor(x), math.Floor(y), math.Floor(z)
	at := [3]float64{soft(x - i), soft(y - j), soft(z - k)}
	n := 0.0
	for c := range 8 {
		v := lattice(int(i)+c&1, int(j)+c>>1&1, int(k)+c>>2, s)
		for a := range 3 {
			if c>>a&1 == 1 {
				v *= at[a]
			} else {
				v *= 1 - at[a]
			}
		}
		n += v
	}
	return n*2 - 1
}

// crowd is how many galaxies belong into a cube.
func crowd(ix, iy, iz int) float64 {
	x, y, z := float64(ix)/9, float64(iy)/9, float64(iz)/9
	p, q, r := x*0.8+y*0.36+z*0.48, y*0.8-x*0.6, z*0.8-x*0.64+y*0.18
	a, b := swell(p, q, r, 71), swell(p, q, r, 72)
	sheet := math.Exp((-a * a) / 0.008)
	thread := sheet * math.Exp((-b*b)/0.008)
	return 4 + 120*sheet + 1900*thread*(0.3+math.Pow(max(0, swell(p*2.3, q*2.3, r*2.3, 73)), 1.5))
}

type heap struct {
	a, b  uint32
	count int
}

func hashed(s uint32, ix, iy, iz int, n uint32) uint32 {
	return done(stir(stir(stir(stir(s, uint32(ix)), uint32(iy)), uint32(iz)), n))
}
func heapOf(ix, iy, iz int) heap {
	a, b := hashed(0x5eed, ix, iy, iz, 1), hashed(0xf00d, ix, iy, iz, 2)
	return heap{a, b, min(fullest, int(math.Floor(crowd(ix, iy, iz)+nth(a, 77))))}
}

// shaped is what a galaxy is made of, all of it 1 from its middle to its edge, and how high it is.
func shaped(shape string, r roll) ([]part, float64) {
	heap := func(w, a, b, h float64) part { return part{form: core, w: w, a: a, b: b, h: h} }
	thin := 0.007 + r()*0.013
	switch shape {
	case "egg":
		b := 0.6 + r()*0.4
		h := 0.45 + r()*0.5
		var all []part
		for _, k := range [][2]float64{{0.35, 1}, {0.35, 0.5}, {0.2, 0.24}, {0.1, 0.12}} {
			all = append(all, heap(k[0], k[1], k[1]*b, k[1]*h))
		}
		return all, h
	case "ragged":
		many := 4 + int(r()*5)
		flat := 0.25 + r()*0.6
		var all []part
		for range many {
			a := 0.2 + r()*0.3
			b := 0.15 + r()*0.3
			far := r() * 0.5
			way := r() * turn
			p := heap(1/float64(many), a, b, 0.4*flat)
			p.young = 0.2 + r()*0.6
			p.turn = r() * 3
			p.at = vec{math.Cos(way) * far, (r() - 0.5) * flat, math.Sin(way) * far}
			all = append(all, p)
		}
		return all, flat
	case "lens":
		fat := 0.2 + r()*0.25
		belt := r() < 0.5
		all := []part{heap(0.5, fat, fat*0.9, fat*0.7), {form: disc, w: 0.5, r: 1, pow: 0.8, thick: thin * 2}}
		if belt {
			all[1].w = 0.3
			all = append(all, part{form: ring, w: 0.2, young: 0.4, r: 0.7 + r()*0.2, wide: 0.08, thick: thin})
		}
		return all, fat * 0.7
	case "ring":
		at := 0.7 + r()*0.15
		w := 0.07 + r()*0.08
		fat := 0.08 + r()*0.12
		return []part{heap(0.22, fat, fat, fat*0.7), {form: ring, w: 0.63, young: 0.8, r: at, wide: w, thick: thin * 1.5}, {form: disc, w: 0.15, young: 0.1, r: at, pow: 0.7, thick: thin * 2}}, max(0.05, fat*0.7)
	}
	barred := shape == "barred"
	fat := 0.07 + r()*0.1
	share := 0.12 + r()*0.2
	long := 0.14 + r()*0.18
	from, many := long, 2
	if !barred {
		from = 0.08 + r()*0.12
		many = 2 + int(r()*5)
	} else if r() >= 0.7 {
		many = 4
	}
	sum := 0.0
	arms_ := make([]arm, many)
	for i := range arms_ {
		arms_[i] = arm{(float64(i) / float64(many)) * turn, 0.5 + r()}
		sum += arms_[i].share
	}
	for i := range arms_ {
		arms_[i].share /= sum
	}
	wind := 0.0
	if barred {
		wind = math.Tan((9 + r()*12) * (math.Pi / 180))
	} else {
		wind = math.Tan((7 + r()*20) * (math.Pi / 180))
	}
	spread := 0.03 + r()*0.07
	middle := heap(share, fat, fat*0.75, fat*0.6)
	if barred {
		middle.bar, middle.long = 0.6, long
	}
	young := 0.4 + r()*0.4
	pow := 1.1 + r()*0.4
	return []part{middle, {form: arms, w: 0.82 - share, young: young, from: from, to: 0.97 / (1 + spread), pow: pow, wind: wind, arms: arms_, loose: 0.03, spread: spread, thick: thin}, {form: disc, w: 0.18, r: 1, pow: 0.6, thick: thin * 2}}, max(thin*2, fat*0.6)
}

func (p part) grown(k float64) part {
	for _, v := range []*float64{&p.at[0], &p.at[1], &p.at[2], &p.a, &p.b, &p.h, &p.long, &p.from, &p.to, &p.loose, &p.thick, &p.r, &p.wide} {
		*v *= k
	}
	return p
}

// galaxyOf is a galaxy by its key, or nothing where there is none.
func galaxyOf(key string) *galaxy {
	switch key {
	case "":
		return home
	case "andromeda":
		return next
	}
	at, err := strconv.ParseInt(key[:7], 36, 64)
	n_, err2 := strconv.ParseInt(key[7:], 36, 64)
	if err != nil || err2 != nil || at >= fields*fields*fields {
		return nil
	}
	n, ix, iz, iy := int(n_), int(at%fields), int(at/fields%fields), int(at/fields/fields)
	h := heapOf(ix, iy, iz)
	if n >= h.count {
		return nil
	}
	s := done(stir(h.a, uint32(n)))
	spot := vec{(float64(ix-fields/2) + nth(s, 1)) * field, (float64(iy-fields/2) + nth(s, 2)) * field, (float64(iz-fields/2) + nth(s, 3)) * field}
	if spot.far(vec{}) > limit {
		return nil
	}
	for _, o := range real().taken {
		if spot.far(o.at) < o.r {
			return nil
		}
	}
	rank := (float64(n) + nth(s, 4)) / float64(h.count)
	r := wide(h.a, h.b, uint32(n), 0x6a1a)
	p := r()
	packed := h.count > 120
	pickBy := func(or string, by ...any) string {
		for i := 0; i < len(by); i += 2 {
			if p < by[i].(float64) {
				return by[i+1].(string)
			}
		}
		return or
	}
	great, lens := 0.3, 0.76
	if packed {
		great, lens = 0.7, 0.86
	}
	var shape string
	var stars, reach float64
	size := r()
	switch {
	case rank < 0.06:
		shape = pickBy("barred", great, "egg", 0.8, "spiral")
		stars, reach = 2.5e11*math.Pow(10, size), 60_000+110_000*size
	case rank < 0.35:
		shape = pickBy("ring", 0.36, "spiral", 0.64, "barred", lens, "lens", 0.9, "egg")
		stars, reach = 1.5e10*math.Pow(20, size), 22_000+45_000*size
	default:
		shape = pickBy("spiral", 0.72, "ragged", 0.9, "egg")
		stars, reach = 1e8*math.Pow(60, size), 2500+8000*size
	}
	parts, high := shaped(shape, r)
	for i := range parts {
		parts[i] = parts[i].grown(reach)
	}
	least := math.Cbrt((8 * reach * reach * high * reach) / cubes)
	thick, _ := thickness(parts, 2, 0, 0)
	side := math.Ceil(max(least, min(16, math.Cbrt(7000/(stars*thick))))*2) / 2
	return galaxy{key: key, seed: [2]uint32{done(stir(h.a, uint32(n+5000))), done(stir(h.b, uint32(n+5000)))}, reach: reach, high: high * reach, stars: stars, parts: parts}.laid(side)
}

// ---------- the stars in them ----------

// deep is a star without a number: what it is rolled with, and what sort it is.
type deep struct {
	roll roll
	sort string
	from *galaxy
}

func (g *galaxy) star(ix, iy, iz, n int) (deep, bool) {
	if ix >= g.many[0] || iy >= g.many[1] || iz >= g.many[2] {
		return deep{}, false
	}
	middle := func(i, axis int) float64 { return (float64(i) + 0.5 - float64(g.many[axis])/2) * g.side }
	thick, fresh := thickness(g.parts, middle(ix, 0), middle(iy, 1), middle(iz, 2))
	there := g.stars * cube3(g.side) * thick
	if there <= 0 {
		return deep{}, false
	}
	a := hashed(g.seed[0], ix, iy, iz, 1)
	count := min(most, int(math.Floor(there+nth(a, 77))))
	if n >= count {
		return deep{}, false
	}
	s := done(stir(a, uint32(n)))
	if g == home {
		at := vec{(float64(ix-g.many[0]/2) + nth(s, 1)) * g.side, (float64(iy-g.many[1]/2) + nth(s, 2)) * g.side, (float64(iz-g.many[2]/2) + nth(s, 3)) * g.side}
		for _, o := range real().quiet {
			if at.far(o.at) < o.r {
				return deep{}, false
			}
		}
	}
	young := fresh / (there / g.stars / cube3(g.side))
	return deep{wide(a, hashed(g.seed[1], ix, iy, iz, 2), stir(g.seed[0], uint32(n)), g.seed[1]), sortOf((float64(n)+nth(s, 4))/float64(count), young), g}, true
}

func sortOf(rank, young float64) string {
	blue := 0.0002 + 0.004*young
	switch {
	case rank < blue:
		return "blue"
	case rank < blue+0.004:
		return "giant"
	case rank < blue+0.01+0.012*young:
		return "white"
	case rank < 0.08:
		return "yellow"
	case rank < 0.21:
		return "orange"
	case rank < 0.88:
		return "red"
	case rank < 0.94:
		return "dwarf"
	}
	return "ember"
}

var (
	sizes = map[string][2]float64{"blue": {2.6, 6.5}, "white": {1.4, 2.2}, "giant": {14, 42}, "yellow": {0.9, 1.3}, "orange": {0.6, 0.85}, "red": {0.12, 0.5}, "dwarf": {0.008, 0.014}, "ember": {0.09, 0.12}}
	heats = map[string]float64{"blue": 1.6, "white": 1.6, "dwarf": 3, "ember": 0.3}
	kinds = []string{"lush", "ocean", "desert", "ice", "lava", "toxic", "crystal", "barren", "gas"}
)

// tongue is what names are put together from.
type tongue struct{ heads, middles, tails []string }

// custom is what the worlds of a galaxy have in common.
type custom struct {
	tongue tongue
	taste  string
	much   float64
}

func (g *galaxy) custom() custom {
	if g == home {
		return custom{tongue: tongue{heads, middles, tails}}
	}
	r := wide(g.seed[0], g.seed[1], 7, 0xc057)
	some := func(all []string, many int) []string {
		from := int(r() * float64(len(all)))
		step := []int{1, 5, 7, 11, 13}[int(r()*5)]
		out := make([]string, many)
		for i := range out {
			out[i] = all[(from+i*step)%len(all)]
		}
		return out
	}
	var c custom
	c.tongue.heads = some(heads, 7)
	c.tongue.middles = some(middles, 4)
	c.tongue.tails = some(tails, 5)
	if r() < 0.75 {
		c.taste = pick(kinds, r())
	}
	c.much = 0.15 + r()*0.4
	return c
}

func buildDeep(id string, d deep) []Body {
	heat, ok := heats[d.sort]
	if !ok {
		heat = 0.55
	}
	return family(id, d.roll, sizes[d.sort], heat, func() int { return 1 + int(math.Pow(d.roll(), 1.3)*7) }, d.from.custom())
}

var address = regexp.MustCompile(`^(x([0-9a-z]{9})?([0-9a-z]{7})-(0|[1-9]\d{0,3}))(?:[b-h]1?)?$`)

// deepOf is the star that an id is about, or the world of one, and that star's own id. Only what is really there.
func deepOf(id string) (string, deep, bool) {
	m := address.FindStringSubmatch(id)
	if m == nil {
		return "", deep{}, false
	}
	g := galaxyOf(m[2])
	at, err := strconv.ParseInt(m[3], 36, 64)
	if g == nil || err != nil {
		return "", deep{}, false
	}
	n, _ := strconv.Atoi(m[4])
	nx, nz := int64(g.many[0]), int64(g.many[2])
	d, ok := g.star(int(at%nx), int(min(at/nx/nz, math.MaxInt32)), int(at/nx%nz), n)
	return m[1], d, ok
}
