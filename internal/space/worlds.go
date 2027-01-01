// Package space is everything off the earth: the worlds around the stars of the galaxy, who settled where, and who found what first.
//
// Every star one sees is a real place to go. Its worlds are made up from its number, the same ones for everybody and for good, so
// nothing but the number has to be kept. src/rules/space/systems.ts and species.ts make the very same worlds with all their colors; here is
// only what the server has to know of them. A test holds the two against each other. Those without a number are in deep.go.
package space

import (
	"math"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"sync"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

type roll func() float64

func pick[T any](all []T, by float64) T { return all[min(len(all)-1, int(by*float64(len(all))))] }

// speck is a star before anybody looks closer. kind 0: old, 1: young, 2: a cloud where stars are born.
type speck struct {
	kind int
	big  float64
}

const (
	starCount = 42_000 // in our galaxy
	andromeda = 30_000
	nest      = 3000 // in each of the famous nebulas, at most
	barTurn   = 27 * math.Pi / 180
)

// specks are the stars of a galaxy. Where each of them is matters only to those who draw it.
func specks(n int, seed int64) []speck {
	r := roll(land.Dice(seed))
	bell := func() float64 { return (r() + r() + r() + r() - 2) / 2 }
	out := make([]speck, 0, n)
	for len(out) < n {
		switch what := r(); {
		case what < 0.24:
			r()
			a := bell() * 1.3 * 2600
			if r() < 0.55 {
				a += (r()*2 - 1) * 13_000 * 0.8
			}
			b := bell() * 2600
			if math.Hypot(a, b) > 14_000 {
				continue
			}
			bell()
			out = append(out, speck{0, r()})
		case what < 0.82:
			r()
			far := 9500 + 41_000*math.Pow(r(), 1.25)
			off := bell() * (1500 + far*0.05)
			s := r()
			bell()
			kind := 0
			if math.Abs(off) < 900 && s < 0.1 {
				kind = 2
			} else if s < 0.66 {
				kind = 1
			}
			out = append(out, speck{kind, r()})
		default:
			r()
			r()
			bell()
			out = append(out, speck{0, r() * 0.6})
		}
	}
	return out
}

// nested are the stars in one of the famous nebulas and far galaxies.
func nested(id string) []speck {
	seed := int64(7)
	for _, c := range id {
		seed = (seed*31 + int64(c)) % 1e9
	}
	r := roll(land.Dice(seed))
	bell := func() { r(); r(); r() }
	var all []speck
	put := func(young bool, big float64) {
		if len(all) < nest {
			kind := 0
			if young {
				kind = 1
			}
			all = append(all, speck{kind, big})
		}
	}
	field := func(many int) {
		for range many {
			bell()
			bell()
			bell()
			young := r() < 0.6
			put(young, r())
		}
	}
	whirl := func(many int) {
		for i := range many {
			loose := i%3 == 0
			r()
			if loose {
				r()
			} else {
				bell()
			}
			bell()
			put(!loose, r())
		}
	}
	switch id {
	case "pillars":
		for range 3 * 60 {
			r()
			bell()
			bell()
			put(false, r())
		}
		field(900)
	case "cliffs":
		for range 160 {
			bell()
			bell()
			r()
			put(false, r())
		}
		for range 700 {
			bell()
			bell()
			r()
			young := r() < 0.6
			put(young, r())
		}
		field(300)
	case "ringnebula":
		put(true, 1)
		put(false, 0.95)
		field(420)
	case "cartwheel":
		for i := range 1700 {
			r()
			if i%6 > 0 {
				bell()
			} else {
				r()
			}
			bell()
			bell()
			bell()
			put(i%6 > 0, r())
		}
		whirl(350)
		whirl(350)
	case "phantom":
		whirl(nest)
	case "quintet":
		for range 4 {
			whirl(720)
		}
	}
	return all
}

// nests have rows of numbers after those of our own galaxy. New ones go at the end, or everybody's finds would move.
var nests = []string{"pillars", "cliffs", "ringnebula", "phantom", "cartwheel", "quintet", "andromeda"}

func rowOf(id string) int {
	if id == "andromeda" {
		return andromeda
	}
	return nest
}

var sky = func() map[string]func() []speck {
	all := map[string]func() []speck{"": sync.OnceValue(func() []speck { return specks(starCount, 9) })}
	for _, id := range nests {
		all[id] = sync.OnceValue(func() []speck {
			if id == "andromeda" {
				return specks(andromeda, 33)
			}
			return nested(id)
		})
	}
	return all
}()

func speckOf(n int) (speck, bool) {
	row, first, long := "", 0, starCount
	for _, id := range nests {
		if n < first+long {
			break
		}
		row, first, long = id, first+long, rowOf(id)
	}
	if n < first || n >= first+long {
		return speck{}, false
	}
	stars := sky[row]()
	if n-first >= len(stars) {
		return speck{}, false
	}
	return stars[n-first], true
}

// Body is a world, or the star it goes around.
type Body struct {
	ID      string
	Name    string
	Radius  float64
	Gravity float64 // none where there is nothing to stand on
	Star    bool
	kind    string  // what a world is like; none for a star
	green   float64 // how much grows there, from 0 to 1
}

var (
	heads   = []string{"Ka", "Ve", "Or", "Zu", "Mi", "Tho", "Ae", "Bel", "Qua", "Ny", "Sar", "Eri", "Lo", "Uv", "Pha", "Dro", "Is", "Gly", "Tam", "Hes", "Wo", "Cy", "Jor", "Ru"}
	middles = []string{"la", "ri", "do", "mu", "ne", "so", "va", "thi", "ko", "ze", "lu", "ga", "pi", "ra"}
	tails   = []string{"n", "ra", "th", "x", "lis", "mar", "dun", "ka", "von", "tis", "bo", "rei", "qua", "nox", "pel", "gu", "sk", "ria"}
	seconds = []string{"Major", "Minor", "Reach", "Deep", "Prime", "Rest", "Gate", "Lantern", "Hollow", "Drift"}
)

// called is a name that can be said out loud.
func called(r roll, t tongue) string {
	name := pick(t.heads, r())
	if r() < 0.6 {
		name += pick(t.middles, r())
	}
	return name + pick(t.tails, r())
}

// greenOf is how much grows on a world of a kind. It rolls as often as the client does, which finds out all the colors that way.
func greenOf(kind string, r roll) float64 {
	rolls := func(n int) {
		for range n {
			r()
		}
	}
	rolls(6)
	switch kind {
	case "lush":
		if r() < 0.5 {
			r()
		}
		rolls(2)
		return 0.75 + r()*0.25
	case "ocean":
		rolls(3)
		return 0.45 + r()*0.3
	case "desert":
		rolls(3)
		return 0.12 + r()*0.25
	case "ice":
		rolls(3)
		return r() * 0.25
	case "lava":
		rolls(3)
		return r() * 0.1
	case "toxic":
		rolls(2)
		return 0.4 + r()*0.4
	case "crystal":
		return 0.3 + r()*0.3
	case "barren":
		rolls(3)
	}
	return 0
}

const (
	au  = 149_597_870.7
	sun = 695_700.0
)

func cents(v float64) float64 { return geo.Round(v*100) / 100 }

// build makes a star with a number, and its worlds.
func build(n int) []Body {
	s, _ := speckOf(n)
	r := roll(land.Dice(int64(n)*7919 + 13))
	old := s.kind == 0
	var size [2]float64
	switch {
	case !old && s.big > 0.5:
		size = [2]float64{2.6, 6.5}
	case !old:
		size = [2]float64{1.4, 2.2}
	default:
		sizes := [][2]float64{{0.2, 0.5}, {0.6, 0.85}, {0.9, 1.3}, {14, 42}}
		if r() < 0.07 {
			size = sizes[3]
		} else {
			size = sizes[int(r()*3)]
		}
	}
	heat := 1.6
	if old {
		heat = 0.55
	}
	return family("x"+strconv.Itoa(n), r, size, heat, func() int { return 2 + int(r()*5) }, home.custom())
}

// family is a star and whatever goes around it, the star first and each moon behind its planet.
func family(id string, r roll, size [2]float64, heat float64, count func() int, own custom) []Body {
	name := called(r, own.tongue)
	if r() < 0.3 {
		name += " " + pick(seconds, r())
	}
	radius := (size[0] + (size[1]-size[0])*r()) * sun
	r()
	r()
	out := []Body{{ID: id, Name: name, Radius: radius, Star: true}}
	many := count()
	km := max(12e6, radius*(22+r()*16))
	mild := math.Sqrt(radius/sun) * heat * au
	ground := false
	for i := range many {
		warm := mild / km
		p := r()
		var kind string
		switch {
		case i == many-1 && !ground:
			kind = "lush"
		case warm > 3:
			kind = pick([]string{"lava", "lava", "barren", "desert", "crystal"}, p)
		case warm > 0.55:
			kind = pick([]string{"lush", "lush", "ocean", "desert", "toxic", "crystal"}, p)
		default:
			kind = pick([]string{"gas", "gas", "ice", "ice", "barren", "crystal"}, p)
		}
		if own.taste != "" && r() < own.much && !(i == many-1 && !ground) {
			kind = own.taste
		}
		gas := kind == "gas"
		ground = ground || !gas
		green := greenOf(kind, r)
		big, rings, moons := 0.0, 0.1, 0.3
		if gas {
			big, rings, moons = 24_000+r()*52_000, 0.5, 0.8
		} else {
			big = 1800 + math.Pow(r(), 1.4)*7400
		}
		ringed := r() < rings
		b := Body{ID: id + "bcdefgh"[i:i+1], Name: called(r, own.tongue), Radius: big, kind: kind, green: green}
		r()
		r()
		if pull := r(); !gas {
			b.Gravity = cents(0.3 + (big/9200)*0.9 + pull*0.2)
		}
		if ringed {
			r()
			r()
		}
		out = append(out, b)
		if r() < moons {
			k := pick([]string{"barren", "ice", "barren", "lush", "crystal", "ice", "desert"}, r())
			small := big
			if gas {
				small *= 0.05 + r()*0.05
			} else {
				small *= 0.18 + r()*0.14
			}
			m := Body{ID: b.ID + "1", Name: called(r, own.tongue), Radius: small, Gravity: cents(0.12 + (small/9200)*0.9), kind: k}
			r()
			r()
			m.green = greenOf(k, r)
			r()
			r()
			out = append(out, m)
		}
		km = max(km*(1.55+r()*0.75), km+60*big)
	}
	return out
}

var number = regexp.MustCompile(`^x(0|[1-9]\d{0,4})([b-h]1?)?$`)

// madeBody is a made up star or world by its id.
func madeBody(id string) (Body, bool) {
	for _, h := range content.Earth().Homes {
		if h.ID == id {
			return Body{ID: h.ID, Name: h.Name, Radius: h.Radius, Gravity: h.Gravity, Star: h.Star, kind: h.Kind, green: h.Green}, true
		}
	}
	var all []Body
	if m := number.FindStringSubmatch(id); m != nil {
		n, _ := strconv.Atoi(m[1])
		if _, ok := speckOf(n); !ok {
			return Body{}, false
		}
		all = build(n)
	} else if star, d, ok := deepOf(id); ok {
		all = buildDeep(star, d)
	} else {
		return Body{}, false
	}
	i := slices.IndexFunc(all, func(b Body) bool { return b.ID == id })
	if i < 0 {
		return Body{}, false
	}
	return all[i], true
}

// ---------- what grows and walks there ----------

// Find is something that somebody can be the first to see.
type Find struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	What  string `json:"what"` // world, plant or beast
	Worth int    `json:"worth"`
}

var (
	plantKinds = []string{"Wobble", "Moon", "Sugar", "Thunder", "Velvet", "Lazy", "Midnight", "Copper", "Giggle", "Glass", "Old", "Humming", "Peppered", "Sleepy", "Royal", "Crooked"}
	plants     = []string{"cap", "frond", "bulb", "spike", "fan", "coil"}
	plantForms = map[string][]string{"cap": {"cap", "button", "parasol"}, "frond": {"palm", "plume", "broom"}, "bulb": {"bulb", "lantern", "berry"}, "spike": {"spike", "thorn", "needle"}, "fan": {"fan", "shell", "sail"}, "coil": {"coil", "curl", "spring"}}
	beasts     = []string{"hopper", "strider", "snuffler", "nibbler", "loper", "trundler", "gawker", "moocher"}
)

// findsOn is everything there is to find on a world, itself first.
func findsOn(b Body) []Find {
	if b.kind == "" {
		return nil
	}
	out := []Find{{b.ID, b.Name, "world", 150}}
	if b.green == 0 {
		return out
	}
	seed := func(by int64) int64 {
		n := int64(5)
		for _, c := range b.ID {
			n = (n*by + int64(c)) % 2_147_483_647
		}
		return n
	}
	r := roll(land.Dice(seed(131)))
	if strings.Contains(b.ID, "-") {
		r = wide(uint32(seed(131)), uint32(seed(137)), uint32(seed(139)), 5)
	}
	r()
	type rated struct {
		form string
		by   float64
	}
	var forms []rated
	for _, f := range plants {
		by := r()
		if b.kind == "crystal" && f == "spike" {
			by--
		}
		if b.kind == "desert" && f == "bulb" {
			by -= 0.5
		}
		forms = append(forms, rated{f, by})
	}
	slices.SortStableFunc(forms, func(p, q rated) int {
		if p.by < q.by {
			return -1
		}
		if p.by > q.by {
			return 1
		}
		return 0
	})
	many := 0
	switch {
	case b.green > 0.6:
		many = 4
	case b.green > 0.2:
		many = 3
	case b.green > 0.06:
		many = 1
	}
	for i, f := range forms[:many] {
		r()
		name := pick(plantKinds, r()) + pick(plantForms[f.form], r())
		r()
		r()
		r()
		if i > 0 {
			r()
		}
		out = append(out, Find{b.ID + "/p" + strconv.Itoa(i), name, "plant", 40})
	}
	many = 0
	if b.green > 0.6 {
		many = 2
		if r() < 0.4 {
			many = 3
		}
	} else if b.green > 0.25 {
		many = 1
	}
	for i := range many {
		r()
		name := pick(plantKinds, r()) + " " + pick(beasts, r())
		for range 9 { // its looks
			r()
		}
		out = append(out, Find{b.ID + "/b" + strconv.Itoa(i), name, "beast", 120})
	}
	return out
}

// FindOf is something to find by its id, if there is such a thing. Stars are no find by themselves: one has to go down somewhere.
func FindOf(id string) (Find, bool) {
	of, _, _ := strings.Cut(id, "/")
	b, ok := madeBody(of)
	if !ok {
		return Find{}, false
	}
	for _, f := range findsOn(b) {
		if f.ID == id {
			return f, true
		}
	}
	return Find{}, false
}
