package story

import (
	"maps"
	"slices"

	"github.com/flagon-io/exoverse/internal/content"
)

// The Heap sells what nobody needs. What somebody orders comes to their front door a little later, and can then be put up at home. The
// same as in src/rules/things/shop.ts.

// Parcel is something on its way, or at the door already: what it is, and when it gets there.
type Parcel struct {
	What string `json:"what"`
	Due  int64  `json:"due"`
}

// Decor is something that stands at home, on the plan of the house.
type Decor struct {
	What string  `json:"what"`
	X    float64 `json:"x"`
	Y    float64 `json:"y"`
	Z    float64 `json:"z"`
	Turn float64 `json:"turn"`
}

func (s Story) owns() int {
	n := len(s.Decor) + len(s.Parcels)
	for _, m := range s.Things {
		n += m
	}
	return n
}

// mail orders something. What a quest needs is only there while it needs it, and once.
func (s Story) mail(what string, now int64) (Story, bool) {
	r := content.Get()
	price := r.Shelf[what].Price
	if item, ok := r.Items[what]; ok {
		if price = item.Price + item.Post; !s.Wants("bought:"+what) || slices.ContainsFunc(s.Parcels, func(p Parcel) bool { return p.What == what }) {
			return s, false
		}
	}
	if r.Shelf[what].Given || s.Cash < price || len(s.Parcels) >= r.Post.Parcels || s.owns() >= r.Post.Owned {
		return s, false
	}
	s.Cash -= price
	s.Parcels = append(slices.Clone(s.Parcels), Parcel{what, now + r.Post.Takes})
	return s, true
}

// unpack opens the first parcel at the door, and says what was in it.
func (s Story) unpack(now int64) (Story, string, bool) {
	n := slices.IndexFunc(s.Parcels, func(p Parcel) bool { return p.Due <= now })
	if n < 0 {
		return s, "", false
	}
	what := s.Parcels[n].What
	s.Parcels = slices.Delete(slices.Clone(s.Parcels), n, n+1)
	if _, ok := content.Get().Items[what]; !ok {
		s.Things = some(s.Things, what, 1)
	}
	return s, what, true
}

// putUp stands something in the house that was in a box.
func (s Story) putUp(d Decor) (Story, bool) {
	if s.Things[d.What] < 1 || len(s.Decor) >= content.Get().Post.Up {
		return s, false
	}
	s.Things = some(s.Things, d.What, -1)
	s.Decor = append(slices.Clone(s.Decor), d)
	return s, true
}

// takeDown packs it again.
func (s Story) takeDown(n int) (Story, bool) {
	if n < 0 || n >= len(s.Decor) {
		return s, false
	}
	s.Things = some(s.Things, s.Decor[n].What, 1)
	s.Decor = slices.Delete(slices.Clone(s.Decor), n, n+1)
	return s, true
}

// some is how many there are of each after some came or went. What is gone is not listed.
func some(all map[string]int, what string, by int) map[string]int {
	next := maps.Clone(all)
	if next == nil {
		next = map[string]int{}
	}
	if next[what] += by; next[what] < 1 {
		delete(next, what)
	}
	return next
}
