package story

import "github.com/flagon-io/exoverse/internal/content"

// The moon mine is one place for everybody, and nothing in it runs: what is in somebody's crate is worked out when they look, from
// how much of it they have repaired and when they last emptied it. The same as in src/rules/lab/mine.ts.

// crate is what is in it, and the repair that it comes from; nothing before the first one.
func (s Story) crate(now int64) (m content.Repair, many int, ok bool) {
	all := content.Get().Mine.Repairs
	if s.Mine.Built < 1 || s.Mine.Built > len(all) {
		return m, 0, false
	}
	m = all[s.Mine.Built-1]
	return m, int(min(int64(m.Holds), max(0, now-s.Mine.At)/m.Every)), true
}

// empty takes as much out of the crate as somebody can carry. The rest stays in it.
func (s Story) empty(now int64) (Story, bool) {
	m, in, ok := s.crate(now)
	if !ok {
		return s, false
	}
	l := content.Get().Limits
	room := l.Pockets - count(s.Goods)
	if m.Fills == "charge" {
		room = l.Tank - s.Tank["charge"]
	}
	many := min(in, max(0, room))
	if many == 0 {
		return s, false
	}
	// a full one has stood still for a while, any other goes on where it was
	if in == m.Holds {
		s.Mine.At = now - int64(in-many)*m.Every
	} else {
		s.Mine.At += int64(many) * m.Every
	}
	if m.Fills == "charge" {
		s.Tank = with(s.Tank, "charge", s.Tank["charge"]+many)
	} else {
		s.Goods = plus(s.Goods, Load{m.Fills: many}, 1)
	}
	return s, true
}

// mend repairs what comes next, with what is in somebody's pockets, while a quest asks for it. Whatever was in the crate is handed
// over first.
func (s Story) mend(what string, now int64) (Story, bool) {
	r := content.Get().Mine
	built := s.Mine.Built
	if built < 0 || built >= len(r.Repairs) || r.Repairs[built].ID != what || !s.Wants("mine:"+what) || !covers(s.Goods, r.Repairs[built].Cost) {
		return s, false
	}
	m := r.Repairs[built]
	s.Goods = plus(s.Goods, m.Cost, -1)
	s, _ = s.empty(now)
	s.Mine = Mine{Built: built + 1, At: now}
	if built == 0 {
		s.Mine.At -= int64(r.Left) * m.Every
	}
	return s, true
}

// burn uses up a charge, for a blue door or the ring in the lab. Once all of the mine runs, nobody counts them any more.
func (s Story) burn() (Story, bool) {
	if s.Mine.Built >= len(content.Get().Mine.Repairs) {
		return s, true
	}
	if s.Tank["charge"] < 1 {
		return s, false
	}
	s.Tank = with(s.Tank, "charge", s.Tank["charge"]-1)
	return s, true
}
