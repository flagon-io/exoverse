package story

import "github.com/flagon-io/exoverse/internal/content"

// The ring in the lab is a door that is built once and stands still. Each part of it closes one gap, in order, and once it is whole it
// opens for nothing, and stays open. The same as in src/rules/lab/ring.ts.

// fit closes the next gap with what somebody owns, while a quest asks for it.
func (s Story) fit(what string) (Story, bool) {
	all := content.Get().Ring
	if s.Ring < 0 || s.Ring >= len(all) || all[s.Ring].ID != what || !s.Wants("ring:"+what) || !covers(s.Owned(), all[s.Ring].Cost) {
		return s, false
	}
	cost := all[s.Ring].Cost
	s.Ring++
	return s.spend(cost), true
}

// dial opens it.
func (s Story) dial() (Story, bool) { return s, s.Ring >= len(content.Get().Ring) }
