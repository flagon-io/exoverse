package story

import (
	"context"
	"fmt"
	"maps"
	"net/http"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/web"
)

// Whoever looks after a world can put a story anywhere, their own or that of another player: to try something out, to play an episode
// again, or to help somebody who is stuck. What an episode gives comes with it, and goes with it.

// Jump is where to: Start begins an episode, with all before it done and nothing after it. Done puts one behind somebody, with whatever it
// stands on. Undone opens one again, and leaves the others alone.
const (
	jumpStart  = "start"
	jumpDone   = "done"
	jumpUndone = "undone"
)

type questSet map[string]bool

func questsBy(is func(q content.Quest) bool) questSet {
	out := questSet{}
	for _, q := range content.Get().Quests {
		if !q.Soon && is(q) {
			out[q.ID] = true
		}
	}
	return out
}

// under is all that these stand on, themselves not included unless one of them stands on another.
func (all questSet) under() questSet {
	out := questSet{}
	var add func(id string)
	add = func(id string) {
		q, ok := questOf(id)
		if !ok {
			return
		}
		for _, on := range q.After {
			if before, ok := questOf(on); ok && !before.Soon && !out[on] {
				out[on] = true
				add(on)
			}
		}
	}
	for id := range all {
		add(id)
	}
	return out
}

// over is all that stands on these.
func (all questSet) over() questSet {
	out := questSet{}
	for more := true; more; {
		more = false
		for _, q := range content.Get().Quests {
			if !out[q.ID] && !all[q.ID] && slices.ContainsFunc(q.After, func(on string) bool { return all[on] || out[on] }) {
				out[q.ID], more = true, true
			}
		}
	}
	return out
}
func questOf(id string) (content.Quest, bool) {
	all := content.Get().Quests
	i := slices.IndexFunc(all, func(q content.Quest) bool { return q.ID == id })
	if i < 0 {
		return content.Quest{}, false
	}
	return all[i], true
}

// jump does that with some episodes, by their names.
func (s Story) jump(do string, episodes []string, now int64) Story {
	s.Begun = true
	these := questsBy(func(q content.Quest) bool { return slices.Contains(episodes, q.Chapter) })
	done, undone := questSet{}, questSet{}
	switch do {
	case jumpDone:
		maps.Copy(done, these)
		maps.Copy(done, these.under())
	case jumpUndone:
		undone = these
	default:
		// what lies beside the road only goes if it stands on something that does
		main, side, reached := []string{}, []string{}, false
		for _, a := range content.Get().Acts {
			for _, e := range a.Episodes {
				reached = reached || slices.Contains(episodes, e)
				switch {
				case a.Side:
					side = append(side, e)
				case !reached:
					main = append(main, e)
				}
			}
		}
		beside := slices.Contains(side, episodes[0])
		if !beside {
			done = questsBy(func(q content.Quest) bool { return slices.Contains(main, q.Chapter) })
			maps.Copy(done, done.under())
		}
		maps.Copy(done, these.under())
		next := these.over()
		maps.DeleteFunc(done, func(id string, _ bool) bool { return these[id] || next[id] })
		undone = these
		if !beside {
			undone = questsBy(func(q content.Quest) bool { return !done[q.ID] && !slices.Contains(side, q.Chapter) })
			maps.Copy(undone, undone.over())
		}
	}
	all := content.Get().Quests
	for _, q := range slices.Backward(all) {
		if undone[q.ID] {
			s = s.without(q)
		}
	}
	for _, q := range all {
		if _, begun := s.At[q.ID]; done[q.ID] && !s.Past(q.ID) && (!q.Hush || begun) {
			s = s.with(q, now)
		}
	}
	if do == jumpStart {
		s.Kit = orphaned(s.Kit)
	}
	return s
}

// orphaned leaves out the parts that stand on one which isn't there.
func orphaned(kit []string) []string {
	for {
		left := slices.DeleteFunc(slices.Clone(kit), func(id string) bool {
			p, ok := content.Get().Part(id)
			return ok && p.After != "" && !slices.Contains(kit, p.After)
		})
		if len(left) == len(kit) {
			return kit
		}
		kit = left
	}
}

// having is a part, and those it stands on.
func (s Story) having(id string) Story {
	p, ok := content.Get().Part(id)
	if slices.Contains(s.Kit, id) {
		return s
	}
	if ok && p.After != "" {
		s = s.having(p.After)
	}
	s.Kit = append(slices.Clone(s.Kit), id)
	return s
}

// with puts a quest behind somebody as if they had played it: what it pays, and what they would have made or found on the way.
func (s Story) with(q content.Quest, now int64) Story {
	r := content.Get()
	for _, t := range q.Steps {
		// of colors that would do, the first: one keeps some of it, and its tube is full from then on
		if on := t.On[0]; strings.HasPrefix(on, "mix:") && s.marks(on) {
			s.Seen = append(slices.Clone(s.Seen), on)
		}
		for _, on := range t.On {
			kind, what, _ := strings.Cut(on, ":")
			switch {
			case on == "gun:take":
				s = s.having("portalgun")
			case kind == "made" && what != "":
				s = s.having(what)
			case kind == "idea" && !slices.Contains(s.Ideas, what):
				s.Ideas = append(slices.Clone(s.Ideas), what)
			case kind == "ring":
				if i := slices.IndexFunc(r.Ring, func(g content.Segment) bool { return g.ID == what }); i >= s.Ring {
					s.Ring = i + 1
				}
			case kind == "mine":
				if i := slices.IndexFunc(r.Mine.Repairs, func(m content.Repair) bool { return m.ID == what }); i >= s.Mine.Built {
					s.Mine = Mine{Built: i + 1, At: now}
				}
			case on == "mother:shelf":
				s.Mother.Here = true
			case on == "mother:green" && !slices.Contains(s.Mother.Given, r.Mother.Wants[0]):
				s.Mother.Given = append(slices.Clone(s.Mother.Given), r.Mother.Wants[0])
			case on == "leave" && s.Left == "":
				s.Left = mug
			case on == "brew:green" && s.Green == 0:
				s.Green = now
			}
		}
	}
	return s.close(q)
}

// without opens a quest again, and takes back what it gave as far as it is still there.
func (s Story) without(q content.Quest) Story {
	r, was := content.Get(), s.Past(q.ID)
	if _, begun := s.At[q.ID]; !was && !begun {
		return s
	}
	s.At = maps.Clone(s.At)
	delete(s.At, q.ID)
	s.Done = slices.DeleteFunc(slices.Clone(s.Done), func(id string) bool { return id == q.ID })
	gone := []string{}
	if was {
		s.Cash = max(0, s.Cash-q.Pays.Cash)
		s.Goods = plus(s.Goods, q.Pays.Goods, -1)
		for f, n := range q.Pays.Tank {
			s.Tank = with(s.Tank, f, max(0, s.Tank[f]-n))
		}
		for _, t := range q.Pays.Things {
			if s.Things[t] > 0 {
				s.Things = some(s.Things, t, -1)
			} else if i := slices.IndexFunc(s.Decor, func(d Decor) bool { return d.What == t }); i >= 0 {
				s.Decor = slices.Delete(slices.Clone(s.Decor), i, i+1)
			}
		}
		s.Jetpack = s.Jetpack && !q.Pays.Pack
		gone = append(gone, q.Pays.Part)
	}
	for _, p := range r.Parts {
		if p.Quest == q.ID {
			gone = append(gone, p.ID)
		}
	}
	for _, t := range q.Steps {
		for _, on := range t.On {
			kind, what, _ := strings.Cut(on, ":")
			switch {
			case on == "gun:take":
				gone = append(gone, "portalgun")
			case kind == "made":
				gone = append(gone, what)
			case kind == "mix":
				s.Seen = slices.DeleteFunc(slices.Clone(s.Seen), func(mark string) bool { return mark == on })
			case kind == "idea":
				s.Ideas = slices.DeleteFunc(slices.Clone(s.Ideas), func(id string) bool { return id == what })
			case kind == "ring":
				if i := slices.IndexFunc(r.Ring, func(g content.Segment) bool { return g.ID == what }); i >= 0 {
					s.Ring = min(s.Ring, i)
				}
			case kind == "mine":
				if i := slices.IndexFunc(r.Mine.Repairs, func(m content.Repair) bool { return m.ID == what }); i >= 0 {
					s.Mine.Built = min(s.Mine.Built, i)
				}
			case on == "mother:shelf":
				s.Mother = Mother{Given: []string{}}
			case kind == "tap":
				s.Taps = maps.Clone(s.Taps)
				delete(s.Taps, what)
			case kind == "chair":
				s.Seat = ""
			case on == "leave":
				s.Left = ""
			case on == "brew:green":
				s.Green = 0
			case on == "hatch:place":
				s.Hatch = map[string]Placed{}
			}
		}
	}
	// a letter that came because of it comes again
	s.Read = slices.DeleteFunc(slices.Clone(s.Read), func(id string) bool {
		return slices.ContainsFunc(r.Letters, func(l content.Letter) bool { return l.ID == id && l.After == q.ID })
	})
	s.Kit = slices.DeleteFunc(slices.Clone(s.Kit), func(id string) bool { return slices.Contains(gone, id) })
	return s
}

// ---------- by its name ----------

// plainly is a name the way somebody types it.
func plainly(name string) string {
	return strings.ToLower(strings.Join(strings.Fields(strings.NewReplacer("’", "", "'", "", ",", "", ".", "", "-", " ").Replace(name)), " "))
}

// episodesOf are the episodes that are meant: one by its number or its name, or all of a chapter.
func episodesOf(kind, which string) (name string, episodes []string, err error) {
	n, isNumber := strconv.Atoi(strings.TrimSpace(which))
	is := func(i int, name string) bool {
		return isNumber == nil && n == i || isNumber != nil && plainly(name) == plainly(which)
	}
	i := 0
	for c, a := range content.Get().Acts {
		if kind == "chapter" {
			if is(c+1, a.Name) {
				return a.Name, a.Episodes, nil
			}
			continue
		}
		for _, e := range a.Episodes {
			if i++; is(i, e) {
				return e, []string{e}, nil
			}
		}
	}
	if kind == "chapter" {
		return "", nil, web.Refuse(http.StatusNotFound, "There is no chapter %q: a number from 1 to %d, or its name", which, len(content.Get().Acts))
	}
	return "", nil, web.Refuse(http.StatusNotFound, "There is no episode %q: a number from 1 to %d, or its name", which, i)
}

// Jump puts somebody's story somewhere else, and says where in words.
func (s *Service) Jump(ctx context.Context, who, do, kind, which string) (string, error) {
	if kind != "episode" && kind != "chapter" {
		return "", web.Refuse(http.StatusBadRequest, "An episode or a chapter")
	}
	if !slices.Contains([]string{jumpStart, jumpDone, jumpUndone}, do) {
		return "", web.Refuse(http.StatusBadRequest, "start, done or undone")
	}
	name, episodes, err := episodesOf(kind, which)
	if err != nil {
		return "", err
	}
	// one that is still being written has nothing to begin with
	episodes = slices.DeleteFunc(slices.Clone(episodes), func(e string) bool {
		return len(questsBy(func(q content.Quest) bool { return q.Chapter == e })) == 0
	})
	if len(episodes) == 0 {
		return "", web.Refuse(http.StatusConflict, "%s is still being written", name)
	}
	if do == jumpStart {
		episodes = episodes[:1]
	}
	err = s.db.Do(ctx, func(ctx context.Context) error {
		r, err := s.begin(ctx, who)
		if err != nil {
			return err
		}
		now := r.Story.jump(do, episodes, time.Now().Unix())
		if _, err = s.db.Q(ctx).Exec(ctx, "UPDATE story.stories SET story = $2, updated_at = now() WHERE account = $1", who, now); err != nil {
			return err
		}
		return s.rank(ctx, who, now)
	})
	return map[string]string{jumpStart: "at the beginning of ", jumpDone: "past ", jumpUndone: "back before "}[do] + "“" + name + "”", err
}

// Stands says in words where somebody is.
func (s *Service) Stands(ctx context.Context, who string) (string, error) {
	t, err := s.Of(ctx, who)
	if err != nil {
		return "", err
	}
	if !t.Begun {
		return "has not begun yet", nil
	}
	var at []string
	for _, q := range t.Open() {
		i := 0
		for _, a := range content.Get().Acts {
			for _, e := range a.Episodes {
				if i++; e == q.Chapter {
					at = append(at, fmt.Sprintf("%d. %s: %s", i, e, q.Name))
				}
			}
		}
	}
	if len(at) == 0 {
		return "has nothing left to do but errands", nil
	}
	return "is at " + strings.Join(at[:min(4, len(at))], "; "), nil
}
