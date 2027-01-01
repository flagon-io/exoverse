package story

import (
	"maps"
	"slices"

	"github.com/flagon-io/exoverse/internal/content"
)

// The notebook, and the lines to the thin spots that it leads to. The spots are the same for everybody around; what somebody has built
// on one is theirs alone, and what it brought is worked out when they look. The same as in src/rules/story/notebook.ts and src/rules/story/taps.ts.

// Tap is one of somebody's lines: to which spot, how good it is, and when what it brought was last taken.
type Tap struct {
	Spot  string `json:"spot"`
	Level int    `json:"level"`
	At    int64  `json:"at"`
}

// idea is what two pages make together, if somebody has both and never had that idea before.
func (s Story) idea(of [2]string) (string, bool) {
	r := content.Get()
	for _, i := range r.Notebook.Ideas {
		if (i.Of != of && i.Of != [2]string{of[1], of[0]}) || slices.Contains(s.Ideas, i.ID) || !s.Begun {
			continue
		}
		for _, id := range i.Of {
			if p, ok := r.Page(id); !ok || !s.Past(p.After) || p.Read != "" && s.Lore[p.Read] == 0 {
				return "", false
			}
		}
		return i.ID, true
	}
	return "", false
}

// think has the story hear of all ideas again: whoever had one before anybody asked for it has it at once when they do.
func (o *Outcome) think() {
	ideas := o.Story.Ideas
	for range ideas {
		for _, i := range ideas {
			o.say("idea:"+i, 1)
		}
	}
}

// brought is how much of a line has come home by now, and the level that it comes from.
func (s Story) brought(kind string, now int64) (l content.Level, many int, ok bool) {
	t, has := s.Taps[kind]
	k, known := content.Get().Tap(kind)
	if !has || !known || t.Level < 1 || t.Level > len(k.Levels) {
		return l, 0, false
	}
	l = k.Levels[t.Level-1]
	return l, int(min(int64(l.Holds), max(0, now-t.At)/l.Every)), true
}

// tap puts one on a spot while the story asks for it, or makes the one that is there better. Whoever has moved takes theirs along as
// it is.
func (s Story) tap(kind, spot string, now int64) (Story, bool) {
	k, ok := content.Get().Tap(kind)
	old, has := s.Taps[kind]
	if !ok || (!has && !s.Wants("tap:"+kind) && !s.Past(kind)) {
		return s, false
	}
	if has && old.Spot != spot {
		s.Taps = maps.Clone(s.Taps)
		s.Taps[kind] = Tap{spot, old.Level, old.At}
		return s, true
	}
	if old.Level >= len(k.Levels) || !covers(s.Goods, k.Levels[old.Level].Cost) {
		return s, false
	}
	l := k.Levels[old.Level]
	// what is on its way is not lost over it. A first one has had a little time to fill already
	had := (l.Holds + 1) / 2
	if has {
		_, had, _ = s.brought(kind, now)
	}
	s.Goods, s.Taps = plus(s.Goods, l.Cost, -1), maps.Clone(s.Taps)
	s.Taps[kind] = Tap{spot, old.Level + 1, now - int64(min(had, l.Holds))*l.Every}
	return s, true
}

// drain takes all that the lines have brought, as far as there is room in the bins at home.
func (s Story) drain(now int64) (Story, Load, bool) {
	taps, got := maps.Clone(s.Taps), Load{}
	room := s.Room() - count(s.Stash)
	for _, k := range content.Get().Taps {
		l, has, ok := s.brought(k.ID, now)
		many := min(has, max(0, room))
		if !ok || many == 0 {
			continue
		}
		room -= many
		got = plus(got, Load{k.Gives: many}, 1)
		// a full one has stood still for a while, any other goes on where it was
		t := taps[k.ID]
		if t.At += int64(many) * l.Every; has == l.Holds {
			t.At = now - int64(has-many)*l.Every
		}
		taps[k.ID] = t
	}
	if count(got) == 0 {
		return s, got, false
	}
	s.Taps, s.Stash = taps, plus(s.Stash, got, 1)
	return s, got, true
}
