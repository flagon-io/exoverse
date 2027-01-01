package story

import (
	"slices"

	"github.com/flagon-io/exoverse/internal/content"
)

// mug is the one thing that everybody has, so that nobody ever has nothing to leave.
const mug = "mug"

// leave puts something of theirs on the shelf Downstairs, for good: out of its box first, or else from where it stands, or off their
// head. What was only given to them is not theirs to give. The same as in src/rules/story/leaving.ts.
func (s Story) leave(what string) (Story, bool) {
	r := content.Get()
	if s.Left != "" || r.Shelf[what].Given {
		return s, false
	}
	s.Left = what
	if what == mug {
		return s, true
	}
	if s.Things[what] > 0 {
		s.Things = some(s.Things, what, -1)
		return s, true
	}
	if n := slices.IndexFunc(s.Decor, func(d Decor) bool { return d.What == what }); n >= 0 {
		s.Decor = slices.Delete(slices.Clone(s.Decor), n, n+1)
		return s, true
	}
	if b, ok := r.Boutique(what); !ok || b.Slot == content.Home || !slices.Contains(s.Bought, what) {
		return s, false
	}
	it := func(id string) bool { return id == what }
	s.Bought = slices.DeleteFunc(slices.Clone(s.Bought), it)
	s.On = slices.DeleteFunc(slices.Clone(s.On), it)
	return s, true
}
