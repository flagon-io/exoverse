package story

import (
	"regexp"
	"slices"
	"strings"

	"github.com/flagon-io/exoverse/internal/content"
)

// The last evening of all, which nobody is told about before it is there. The browser goes by the same rule, in web/play/src/rules/story/evening.ts,
// and what it is about is in docs/progression.md, under "When they come home".

// there are the steps of the story that are done by getting somewhere.
var there = regexp.MustCompile(`^(?:visit|land|near):(.+)$`)

// Places is where somebody has been, and whom and what they have come across: each of it once, however often, and none of it ever less.
// It is not how far, how long or for how much. Doors take nothing off it.
func (s Story) Places() int {
	all := map[string]bool{}
	// the first morning
	if s.Past("up") {
		all["home"] = true
	}
	for _, id := range s.Stamps {
		all["stamp/"+id] = true
	}
	for kind := range s.Taps {
		all["spot/"+kind] = true
	}
	for _, q := range content.Get().Quests {
		behind, at := s.Past(q.ID), s.At[q.ID]
		for i, t := range q.Steps {
			if to := there.FindStringSubmatch(t.On[0]); to != nil && (behind || i < len(at) && at[i] >= max(1, t.Many)) {
				all["place/"+to[1]] = true
			}
		}
	}
	// what plays by itself is nowhere that one has been, and neither are soup and lamps: the inn they are at has counted already
	for id, n := range s.Lore {
		if n > 0 && !slices.ContainsFunc([]string{"moment/", "soup/", "lamp/", "token/"}, func(p string) bool { return strings.HasPrefix(id, p) }) {
			all[id] = true
		}
	}
	return len(all)
}

// Been says whether some part of that evening has happened.
func (s Story) Been(what string) bool { return slices.Contains(s.Evening, what) }

// due says whether it can happen now.
func (s Story) due(what string) bool {
	e := content.Get().Evening
	first, ok := e.Hours[what]
	// the song is remembered even while the rest is switched off, so that nobody has to sing twice
	if !ok || s.Been(what) || !e.On && first != nil {
		return false
	}
	if first == nil {
		return s.Past("layover")
	}
	return s.Been(*first) && (what != "bowl" || s.Past(e.After) && s.Places() >= e.Enough)
}
