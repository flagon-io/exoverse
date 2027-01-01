package story

import (
	"slices"

	"github.com/flagon-io/exoverse/internal/content"
)

// Owns says whether somebody has bought something already.
func (s Story) Owns(ware string) bool {
	return slices.Contains(s.Rides, ware) || slices.Contains(s.Kit, ware)
}

// forSale says whether somebody can buy it at all: a part of the jetpack, ready made, needs the jetpack and the step before it.
func (s Story) forSale(ware string) bool {
	p, part := content.Get().Part(ware)
	return !s.Owns(ware) && (!part || s.Jetpack && (p.After == "" || slices.Contains(s.Kit, p.After)))
}

// tired is how many of a good the clerks still have on their minds. A day later that is none.
func (s Story) tired(good string, now int64) int {
	w, ok := s.Worn[good]
	if !ok {
		return 0
	}
	return max(0, int(w[0]-max(0, now-w[1])*int64(content.Get().Limits.Tired)/86_400))
}

// Offer is what a clerk pays for so many of a good: a little less for each, down to a third.
func (s Story) Offer(g content.Good, many int, now int64) int {
	if many <= 0 {
		return 0
	}
	full, was, sum := content.Get().Limits.Tired, s.tired(g.ID, now), 0
	for i := range many {
		sum += max(full/2, full*3/2-was-i)
	}
	return max(1, g.Worth*sum/(full*3/2))
}

// Order is one of those that hang on the board of every Bureau today.
type Order struct {
	N    int    `json:"n"`
	Good string `json:"good"`
	Many int    `json:"many"`
	Pays int    `json:"pays"`
	Done bool   `json:"done"`
}

// Board is what people order today, from somebody who got this far.
func (s Story) Board(now int64) []Order {
	r, day := content.Get(), now/86_400
	var left []content.Order
	for _, o := range r.Orders {
		if o.After == "" || s.Past(o.After) {
			left = append(left, o)
		}
	}
	var all []Order
	for n := 0; n < 3 && len(left) > 0; n++ {
		roll := dice(int(day)*31 + n*7 + 3)
		roll()
		i := int(roll() * float64(len(left)))
		o := left[i]
		left = slices.Delete(left, i, i+1)
		g, _ := r.Good(o.Good)
		// each product by itself, or some processors would round it differently
		many := max(1, round(float64(float64(o.Many)*(0.6+roll()))))
		pays := round(float64(float64(many*g.Worth) * (2 + roll())))
		all = append(all, Order{n, o.Good, many, pays, s.Orders.Day == day && slices.Contains(s.Orders.Done, n)})
	}
	return all
}
