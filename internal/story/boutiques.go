package story

import (
	"cmp"
	"slices"

	"github.com/flagon-io/exoverse/internal/content"
)

// The seven stores on Exo. What they have out changes from one day to the next, and is the same for everybody. The same as in
// src/rules/things/boutiques.ts.

// stockOn is what a store has out on a day. The first one is the thing of the day.
func stockOn(store string, day int64) []string {
	b := content.Get().Boutiques
	roll := dice(int(day)*31 + slices.Index(b.Stores, store)*7 + 11)
	roll()
	type one struct {
		id string
		by float64
	}
	var all []one
	for _, w := range b.Wares {
		if w.Store == store {
			all = append(all, one{w.ID, roll()})
		}
	}
	slices.SortStableFunc(all, func(a, b one) int { return cmp.Compare(a.by, b.by) })
	var out []string
	for _, o := range all[:min(b.Out, len(all))] {
		out = append(out, o.id)
	}
	return out
}

// get buys something over the counter. What was just bought is on at once, or in a box at home.
func (s Story) get(id string, now int64) (Story, bool) {
	r := content.Get()
	w, ok := r.Boutique(id)
	// some of them only come from the shops of the earth: see stock.go
	if !ok || !slices.Contains(r.Boutiques.Stores, w.Store) || s.Shut() || slices.Contains(s.Bought, id) {
		return s, false
	}
	// whoever stood there when the day was over gets what they were looking at, for what it said
	stock := stockOn(w.Store, now/86_400)
	if !slices.Contains(stock, id) {
		if stock = stockOn(w.Store, (now-r.Boutiques.Grace)/86_400); !slices.Contains(stock, id) {
			return s, false
		}
	}
	if len(w.Cost) > 0 {
		if !covers(s.Owned(), w.Cost) {
			return s, false
		}
		s = s.spend(w.Cost)
	} else {
		price := w.Price
		if stock[0] == id {
			price -= price / 5
		}
		if s.Cash < price {
			return s, false
		}
		s.Cash -= price
	}
	s.Bought = append(slices.Clone(s.Bought), id)
	if w.Slot == content.Home {
		s.Things = some(s.Things, id, 1)
		return s, true
	}
	return s.wear(id, true)
}

// gear buys one of the few of those things that an ordinary shop on the earth has too, on any day.
func (s Story) gear(id string) (Story, bool) {
	price, ok := content.Get().Boutiques.Here[id]
	if !ok || s.Shut() || slices.Contains(s.Bought, id) || s.Cash < price {
		return s, false
	}
	s.Cash -= price
	s.Bought = append(slices.Clone(s.Bought), id)
	return s.wear(id, true)
}

// wear puts something on, and takes off whatever was there; or it takes it off.
func (s Story) wear(id string, on bool) (Story, bool) {
	r := content.Get()
	w, ok := r.Boutique(id)
	if !ok || w.Slot == content.Home || !slices.Contains(s.Bought, id) || slices.Contains(s.On, id) == on {
		return s, false
	}
	rest := []string{}
	for _, o := range s.On {
		if other, _ := r.Boutique(o); o != id && (r.Boutiques.Slots[w.Slot] || other.Slot != w.Slot) {
			rest = append(rest, o)
		}
	}
	if on {
		rest = append(rest, id)
	}
	s.On = rest
	return s, true
}
