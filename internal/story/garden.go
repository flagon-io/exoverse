package story

import (
	"maps"
	"math/bits"
	"slices"
	"strconv"

	"github.com/flagon-io/exoverse/internal/content"
)

// Square foot gardening. Like the mine, nothing in it runs: how far something has grown is worked out when somebody looks, from the time
// that has passed and how long the soil was wet. The same as in src/rules/things/garden.ts.

// Sown is what was put in a square, in which quarters of it, and how far it was at some time: in tenths of a second with water.
type Sown struct {
	Crop  string `json:"c"`
	Quart int    `json:"q"`
	Grown int64  `json:"g"`
	At    int64  `json:"at"`
	Wet   int64  `json:"wet"`        // until when
	Fast  int64  `json:"f,omitzero"` // how many times as fast it grows, where that is not once
}

// Grounds is everything somebody grows: by bed, then by square.
type Grounds map[string]map[string][]Sown

const whole = 15 // all four quarters

// least is how many quarters a crop needs.
func least(c content.Crop) int {
	switch c.Each {
	case 1:
		return 4
	case 2:
		return 2
	}
	return 1
}

// roomy is something tall on one stem, with room at its feet; and low is what can grow there.
func roomy(c content.Crop) bool { return c.Each == 1 && c.High >= 1.5 && c.Look != "head" }
func low(c content.Crop) bool   { return c.Each >= 4 && c.High <= 1.3 }

// side says whether some quarters are next to each other, two by two.
func side(q int) bool { return q == 3 || q == 5 || q == 10 || q == 12 }

// takes says whether a crop can stand in just those quarters.
func takes(c content.Crop, q int) bool {
	switch least(c) {
	case 4:
		return q == whole
	case 2:
		return q == whole || side(q)
	}
	return q > 0 && q <= whole
}

// tuck puts a crop in some quarters. Whatever is there makes room, unless one of the two is tall and the other fits at its feet.
func tuck(all []Sown, one Sown) []Sown {
	r := content.Get()
	crop, _ := r.Crop(one.Crop)
	out := []Sown{}
	for _, p := range all {
		c, ok := r.Crop(p.Crop)
		switch {
		case !ok:
		case p.Crop == one.Crop:
			if least(c) < 4 {
				one.Quart |= p.Quart
			}
		case (roomy(c) && low(crop) && one.Quart != whole) || (roomy(crop) && low(c) && p.Quart != whole):
			out = append(out, p)
		default:
			left := p.Quart &^ one.Quart
			if n := bits.OnesCount(uint(left)); n >= least(c) && (least(c) < 2 || side(left)) {
				p.Quart = left
				out = append(out, p)
			}
		}
	}
	return append(out, one)
}

// clear takes out whatever grows in some quarters: first what is low, and what is tall only with the whole square.
func clear(all []Sown, q int) []Sown {
	out := []Sown{}
	for _, p := range all {
		c, ok := content.Get().Crop(p.Crop)
		if q == whole || !ok {
			continue
		}
		if least(c) > 1 {
			if (len(all) > 1 && p.Quart == whole) || p.Quart&q == 0 {
				out = append(out, p)
			}
			continue
		}
		if p.Quart &^= q; p.Quart != 0 {
			out = append(out, p)
		}
	}
	return out
}

func (p Sown) crop() content.Crop { c, _ := content.Get().Crop(p.Crop); return c }

// far is how far it has grown by now, and ripe whether that is all the way.
func (p Sown) far(now int64) int64 {
	all := max(0, now-p.At)
	wet := min(all, max(0, p.Wet-p.At))
	return min(p.crop().Days*40, p.Grown+(wet*10+(all-wet)*content.Get().Garden.Thirsty)*max(1, p.Fast))
}
func (p Sown) ripe(now int64) bool { return p.crop().Days > 0 && p.far(now) >= p.crop().Days*40 }

// worth is what the neighbors pay for it.
func (p Sown) worth() int {
	c := p.crop()
	many := c.Each
	switch {
	case p.Quart == whole:
	case c.Each <= 2:
		many = 1
	default:
		many = c.Each / 4 * bits.OnesCount(uint(p.Quart))
	}
	return max(1, round(float64((4+round(float64(c.Days)/8))*many)/float64(c.Each)))
}

// in is what grows in a square.
func (g Grounds) in(bed string, square int) []Sown { return g[bed][strconv.Itoa(square)] }

// dig says what grows in a square, and leaves the old one as it is. Nothing is kept of what is empty.
func (g Grounds) dig(bed string, square int, what []Sown) Grounds {
	out := maps.Clone(g)
	squares := maps.Clone(g[bed])
	if squares == nil {
		squares = map[string][]Sown{}
	}
	if len(what) > 0 {
		squares[strconv.Itoa(square)] = what
	} else {
		delete(squares, strconv.Itoa(square))
	}
	if len(squares) > 0 {
		out[bed] = squares
	} else {
		delete(out, bed)
	}
	return out
}
func (g Grounds) count() (n int) {
	for _, squares := range g {
		for _, all := range squares {
			n += len(all)
		}
	}
	return n
}

func herb(p Sown) bool { return p.crop().Herb }

// sow puts a crop into the ground. leaves: whether one can eat its leaves, which some are waiting for.
func (s Story) sow(d Deed, now int64) (next Story, leaves, ok bool) {
	r := content.Get()
	c, ok := r.Crop(d.Crop)
	if !ok || !takes(c, d.Quart) {
		return s, false, false
	}
	one := Sown{Crop: d.Crop, Quart: d.Quart, At: now}
	if d.Bed == r.Garden.Inside.Bed {
		one.Fast = r.Garden.Inside.Fast
	}
	s.Garden = s.Garden.dig(d.Bed, d.Square, tuck(s.Garden.in(d.Bed, d.Square), one))
	return s, c.Herb, s.Garden.count() <= r.Garden.Ground
}

// water is for a few squares at once, and only does something where the soil is dry, or almost.
func (s Story) water(d Deed, now int64) (next Story, leaves, ok bool) {
	for _, i := range d.Squares {
		all := s.Garden.in(d.Bed, i)
		if !slices.ContainsFunc(all, func(p Sown) bool { return p.Wet <= now+60 && !p.ripe(now) }) {
			continue
		}
		leaves, ok = leaves || slices.ContainsFunc(all, herb), true
		all = slices.Clone(all)
		for k, p := range all {
			all[k].Grown, all[k].At, all[k].Wet = p.far(now), now, now+content.Get().Garden.Wet
		}
		s.Garden = s.Garden.dig(d.Bed, i, all)
	}
	return s, leaves, ok
}

// pull takes something out before its time.
func (s Story) pull(d Deed) (Story, bool) {
	all := s.Garden.in(d.Bed, d.Square)
	left := clear(all, d.Quart)
	if slices.EqualFunc(all, left, func(a, b Sown) bool { return a.Quart == b.Quart }) {
		return s, false
	}
	s.Garden = s.Garden.dig(d.Bed, d.Square, left)
	return s, true
}

// pick takes what is ripe. A handful of it goes to the kitchen, and the neighbors buy the rest, until they have had enough for an hour.
func (s Story) pick(d Deed, now int64) (next Story, leaves, ok bool) {
	ripe, left := []Sown{}, []Sown{}
	for _, p := range s.Garden.in(d.Bed, d.Square) {
		if p.ripe(now) {
			ripe = append(ripe, p)
		} else {
			left = append(left, p)
		}
	}
	if len(ripe) == 0 {
		return s, false, false
	}
	r := content.Get()
	cash := 0
	s.Basket = maps.Clone(s.Basket)
	for _, p := range ripe {
		s.Basket[p.Crop] = min(r.Garden.Handfuls, s.Basket[p.Crop]+1)
		cash += p.worth()
	}
	hour := s.hour(now)
	cash = min(cash, r.Limits.Hourly-hour.Sum)
	hour.Sum += cash
	s.Garden, s.Cash, s.Hour = s.Garden.dig(d.Bed, d.Square, left), s.Cash+cash, hour
	s.Tally = with(s.Tally, "picked", s.Tally["picked"]+len(ripe))
	return s, slices.ContainsFunc(ripe, herb), true
}

// ---------- Mother ----------

// Mother lives in the jar in the lab: what she has been given of what she wants, and what she ate last. See src/rules/lab/mother.ts.
type Mother struct {
	Here  bool     `json:"here"` // whether her jar stands on its shelf
	Given []string `json:"given"`
	Ate   string   `json:"ate"`
	At    int64    `json:"at"`
}

// feed gives her a handful of what somebody picked. told: what the story hears of it.
func (s Story) feed(crop string, now int64) (next Story, told string, ok bool) {
	r := content.Get()
	c, known := r.Crop(crop)
	first := !slices.Contains(s.Mother.Given, r.Mother.Wants[0])
	if !known || s.Basket[crop] < 1 || !s.Mother.Here {
		return s, "", false
	}
	if (first && !c.Herb) || (!first && s.Mother.At != 0 && now-s.Mother.At < r.Mother.Meal) {
		return s, "", false
	}
	if s.Basket = maps.Clone(s.Basket); s.Basket[crop] > 1 {
		s.Basket[crop]--
	} else {
		delete(s.Basket, crop)
	}
	told = "mother:fed"
	if first {
		told, s.Mother.Given = "mother:green", append(slices.Clone(s.Mother.Given), r.Mother.Wants[0])
	}
	s.Mother.Ate, s.Mother.At = crop, now
	return s, told, true
}
