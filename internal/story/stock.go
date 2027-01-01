package story

import (
	"cmp"
	"slices"

	"github.com/flagon-io/exoverse/internal/content"
)

// The shops on the earth. What one of them has out follows from its number and the day, and is the same for everybody. The same as in
// src/rules/things/stock.ts.

// stockAt is what a shop has out on a day.
func stockAt(trade string, shop int, day int64) []string {
	r := content.Get().Stock
	i := slices.IndexFunc(r.Trades, func(t content.Trading) bool { return t.Trade == trade })
	if i < 0 {
		return nil
	}
	t := r.Trades[i]
	roll := dice(int(day)*31 + shop*7 + i*101)
	roll()
	type one struct {
		id string
		by float64
	}
	var turns []one
	for _, id := range t.Some {
		turns = append(turns, one{id, roll()})
	}
	slices.SortStableFunc(turns, func(a, b one) int { return cmp.Compare(a.by, b.by) })
	out := slices.Clone(t.Always)
	for _, o := range turns {
		if len(out) >= r.Out {
			break
		}
		out = append(out, o.id)
	}
	return out
}

// roomFor is how many of something somebody could take, whatever it costs.
func (s Story) roomFor(id string) int {
	r := content.Get()
	a := r.Stock.Articles[id]
	carried := 0
	for _, n := range s.Bag {
		carried += n
	}
	switch a.Kind {
	case "now":
		return 1
	case "wear":
		if slices.Contains(s.Bought, a.Is) {
			return 0
		}
		return 1
	case content.Home:
		return max(0, min(r.Stock.AtOnce, r.Post.Owned-s.owns()))
	}
	if a.Keeps {
		if s.Bag[id] > 0 || carried >= r.Stock.Bag {
			return 0
		}
		return 1
	}
	return max(0, min(r.Stock.AtOnce, r.Stock.Bag-carried))
}

// shop buys something over the counter of a shop.
func (s Story) shop(trade string, at int, id string, many int, now int64) (Story, bool) {
	r := content.Get()
	a, ok := r.Stock.Articles[id]
	// whoever stood there when the day was over gets what they were looking at
	if !ok || many < 1 || many > s.roomFor(id) || s.Cash < a.Price*many || (!slices.Contains(stockAt(trade, at, now/86_400), id) && !slices.Contains(stockAt(trade, at, (now-r.Boutiques.Grace)/86_400), id)) {
		return s, false
	}
	s.Cash -= a.Price * many
	switch a.Kind {
	case "bag":
		s.Bag = some(s.Bag, id, many)
	case content.Home:
		s.Things = some(s.Things, a.Is, many)
	case "wear":
		s.Bought = append(slices.Clone(s.Bought), a.Is)
		return s.wear(a.Is, true)
	}
	return s, true
}
