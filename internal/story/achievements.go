package story

import (
	"fmt"
	"maps"
	"regexp"
	"slices"
	"strings"
	"sync"

	"github.com/flagon-io/exoverse/internal/content"
)

// Achievements are worked out here from what the server has kept, never from what somebody says they have reached. The browser goes by the same
// list and the same rule, in web/play/src/rules/story/achievements.ts, and what is behind them is in docs/progression.md, under "The long tail".

var (
	arrived = regexp.MustCompile(`^(visit|land):(.+)$`)
	region  = sync.OnceValue(func() *regexp.Regexp { return regexp.MustCompile(content.Get().Achievements.Capital) })
)

// marks says whether something is a place to be written down, and one that isn't yet.
func (s Story) marks(what string) bool {
	a := content.Get().Achievements
	return (slices.Contains(a.Marks, what) || region().MatchString(what)) && !slices.Contains(s.Seen, what) && len(s.Seen) < a.Been
}

// count is one more of something, for whatever only counts how often.
func (o *Outcome) count(what string, by int) {
	o.Story.Tally = with(o.Story.Tally, what, o.Story.Tally[what]+by)
}

// beenTo is where somebody has been. Whoever has done a quest that leads somewhere has been there.
func (s Story) beenTo() map[string]bool {
	all, marks := map[string]bool{}, content.Get().Achievements.Marks
	for _, b := range s.Seen {
		all[b] = true
	}
	for _, q := range content.Get().Quests {
		behind, at := s.Past(q.ID), s.At[q.ID]
		for i, t := range q.Steps {
			to := arrived.FindStringSubmatch(t.On[0])
			if to == nil {
				continue
			}
			mark := "land:" + to[2]
			if to[1] == "visit" {
				mark = "seen:" + to[2]
			}
			if slices.Contains(marks, mark) && (behind || i < len(at) && at[i] >= t.Times()) {
				all[mark] = true
			}
		}
	}
	return all
}

// like says whether an id is what was asked for, or begins like it where that ends with a star.
func like(what, id string) bool {
	if begins, any := strings.CutSuffix(what, "*"); any {
		return strings.HasPrefix(id, begins)
	}
	return id == what
}

func one(is bool) int {
	if is {
		return 1
	}
	return 0
}

func (s Story) fact(been map[string]bool, what string) int {
	if strings.Contains(what, "|") {
		return one(slices.ContainsFunc(strings.Split(what, "|"), func(w string) bool { return s.fact(been, w) > 0 }))
	}
	kind, id, _ := strings.Cut(what, ":")
	n := 0
	switch kind {
	case "quest":
		return one(s.Past(id))
	case "quests":
		for _, q := range content.Get().Quests {
			n += one(!q.Soon && s.Past(q.ID))
		}
		return n
	case "been":
		for b := range been {
			n += one(like(id, b))
		}
		return n
	case "lore", "well":
		least := 1
		if kind == "well" {
			least = 3
		}
		for k, many := range s.Lore {
			n += one(like(id, k) && many >= least)
		}
		return n
	case "tally":
		return s.Tally[id]
	case "taps":
		for _, t := range s.Taps {
			n += one(id != "top" || t.Level >= 3)
		}
		return n
	case "parts":
		for _, k := range s.Kit {
			n += one(!slices.Contains(content.Get().Achievements.Given, k))
		}
		return n
	case "stamps":
		return len(s.Stamps)
	case "errands":
		return s.Errands
	case "read":
		return len(s.Read)
	case "ideas":
		return len(s.Ideas)
	case "pets":
		return len(s.Pets)
	case "rides":
		return len(s.Rides)
	case "bought":
		return len(s.Bought)
	case "decor":
		return len(s.Decor)
	case "drawers":
		return s.Drawers
	case "mine":
		return s.Mine.Built
	case "crops":
		return len(s.Basket)
	case "cash":
		return s.Cash
	case "jetpack":
		return one(s.Jetpack)
	case "steps":
		for _, a := range content.Get().Achievements.List {
			n += min(len(a.Steps), len(s.Won[a.ID]))
		}
		return n
	case "share":
		all := 0
		for _, a := range content.Get().Achievements.List {
			if a.ID != "whole" {
				n, all = n+min(len(a.Steps), len(s.Won[a.ID])), all+len(a.Steps)
			}
		}
		return n * 100 / all
	}
	panic(fmt.Sprintf("story: nobody keeps %q", what)) // a test goes through the whole list
}

// award writes down what has been reached and isn't written down yet, with its time, and hands over what there is for it. What was reached once
// stays, whatever becomes of the rest.
func (s Story) award(now int64) (Story, bool) {
	been, next, anew := s.beenTo(), s, false
	next.Won, next.Things = maps.Clone(s.Won), maps.Clone(s.Things)
	for _, a := range content.Get().Achievements.List {
		sum := 0
		for _, f := range a.Of {
			sum += s.fact(been, f)
		}
		for step := len(s.Won[a.ID]); step < len(a.Steps) && sum >= a.Steps[step]; step++ {
			anew = true
			next.Won[a.ID] = append(slices.Clone(next.Won[a.ID]), now)
			if step >= len(a.Pays) || a.Pays[step] == nil {
				continue
			}
			next.Cash += a.Pays[step].Cash
			for _, t := range a.Pays[step].Things {
				next.Things[t]++
			}
		}
	}
	return next, anew
}

// titles is what somebody may call themselves.
func (s Story) titles() []string {
	var all []string
	for _, a := range content.Get().Achievements.List {
		for i := range min(len(s.Won[a.ID]), len(a.Pays)) {
			if p := a.Pays[i]; p != nil && p.Title != "" {
				all = append(all, p.Title)
			}
		}
	}
	return all
}
