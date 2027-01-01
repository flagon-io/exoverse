package play

import (
	"cmp"
	"context"
	"maps"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/web"
)

// A place that gets too full is there several times: each of its players is in one copy of it, and sees and hears those in the same one.
// Everything else is the same in all of them. Most players are in the first copy, number 0, all the time.
//
// Every server puts those who come to it into one by what it knows of everybody near, so nobody has to be asked. Two who do so at the same
// moment can be wrong by a few, and the next look at the crowds puts that right.

const (
	// lingers is for how long one still sees somebody who is in another copy now: long enough for those who go together to all get there.
	lingers = 3 * time.Second
	soon    = time.Second
)

// Ties are those whom somebody is not to lose in a crowd: their party, whether they lead it, and their friends and housemates. Sees are those
// whose home they may know, SeenBy those who may know theirs, and Yards the ground of those homes: see hears.go.
type Ties struct {
	Party string
	Lead  bool
	Close []string

	Sees, SeenBy []string
	Yards        []homes.Yard
}

func (p *player) tie(t Ties) {
	p.party, p.lead, p.close = t.Party, t.Lead, map[string]bool{p.who: true}
	for _, id := range t.Close {
		p.close[id] = true
	}
	p.stale, p.yards = false, t.Yards
	p.know(t.Sees)
}

// know writes down whose home they may know.
func (p *player) know(all []string) {
	p.sees, p.holds = map[string]bool{}, nil
	for _, id := range append([]string{p.who}, all...) {
		if !p.sees[id] {
			p.sees[id] = true
			p.holds = append(p.holds, link{sees: id})
		}
	}
}

// Anew has whoever these players hang on look up again whom they belong to.
func (s *Service) Anew(ctx context.Context, who ...string) {
	if len(who) > 0 {
		s.publish(ctx, between, matter{Anew: who})
	}
}

// again looks up whom somebody belongs to, after that has changed.
func (s *Service) again(p *player) {
	if s.Ties == nil {
		return
	}
	s.mu.Lock()
	p.asked++
	turn := p.asked
	s.mu.Unlock()
	var t Ties
	var err error
	for range 3 {
		ctx, stop := context.WithTimeout(context.Background(), 5*time.Second)
		t, err = s.Ties(ctx, p.who)
		stop()
		if err == nil {
			break
		}
		time.Sleep(soon)
	}
	if err != nil {
		s.log.Warn("whom somebody belongs to isn't known", "error", web.Kind(err))
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.mine[p.id] != p || p.asked != turn {
		return // they left, or there is newer word already
	}
	if err == nil {
		p.tie(t)
	} else {
		// until somebody can say, they may know of nobody
		p.stale, p.yards = true, nil
		p.know(nil)
	}
	if p.at == nil {
		return
	}
	s.lay(p)
	s.place(p, false)
	s.tell(p)
	for id, o := range s.all {
		if id != p.id {
			s.meet(p, o, false)
		}
	}
}

// tell says to everybody where somebody is who didn't move, because something else about them has changed.
func (s *Service) tell(p *player) {
	s.put(p, p.at)
	p.n++
	s.publish(context.Background(), p.at.cell().subject(), p.word("here"))
	s.show(p)
}

// soul is anybody around, whichever server they hang on.
type soul struct {
	id, who, party string
	lead, bowls    bool
	copy           int
	since          int64
	on             ground
	mine           *player
}

// ground is where somebody is as far as crowds go: a tile, or anywhere off the earth.
type ground struct {
	out  bool
	e, s int
}

func (w *where) ground() ground {
	if w.Out != nil {
		return ground{out: true}
	}
	return ground{e: w.At.E, s: w.At.S}
}

// beside says whether those on two tiles are in the same crowd. Whoever is in the air sees further, and counts for no more.
func (a ground) beside(b ground) bool {
	if a.out || b.out {
		return a.out == b.out
	}
	e, so := geo.Tile{a.e, a.s}.Steps(geo.Tile{b.e, b.s})
	return max(e, -e, so, -so) <= earshot
}

func (g ground) cell() cell {
	if g.out {
		return cell{out: true}
	}
	return cell{x: g.e / square, z: g.s / square}
}

// souls are all whom this server knows of where strangers meet: nowhere else is there a crowd. Of its own it knows the newest, before the bus has brought it.
func (s *Service) souls() []soul {
	all := make([]soul, 0, len(s.all))
	for id, p := range s.mine {
		if p.at != nil && p.on.Public {
			all = append(all, soul{id, p.who, p.party, p.lead, p.at.Bowls != nil, p.copy, p.since, p.at.ground(), p})
		}
	}
	for id, o := range s.all {
		if s.mine[id] == nil && !o.left && o.On.Public {
			all = append(all, soul{id, o.Who, o.Party, o.Lead, o.Here.Bowls != nil, o.Copy, o.Since, o.Here.ground(), nil})
		}
	}
	return all
}

// brim is when a copy is split, and packed is how many there can be with friends who come after that.
func (s *Service) brim() int   { return s.Crowd + s.Crowd/2 }
func (s *Service) packed() int { return 2 * s.Crowd }

// room is the copy for whoever comes new, by how many are in each: the first that isn't full, then the emptiest before one is opened that
// nobody is in, so that whoever comes doesn't stand there alone.
func (s *Service) room(in map[int]int) int {
	best, least := -1, s.brim()
	for c := 0; ; c++ {
		n := in[c]
		if n == 0 && best >= 0 {
			return best
		}
		if n < s.Crowd {
			return c
		}
		if n < least {
			best, least = c, n
		}
	}
}

// place puts somebody into the copy they belong in, and says whether that is another one. came: they weren't near any of those around before.
func (s *Service) place(p *player, came bool) bool {
	if s.Crowd <= 0 {
		return false
	}
	was := p.copy
	defer func() {
		if came || p.copy != was {
			p.since = s.now()
		}
	}()
	if p.at.With != "" {
		if c, ok := s.copyOf(p.at.With); ok {
			p.copy = c
		}
		return p.copy != was
	}
	if !p.on.Public || p.at.Bowls != nil {
		return false // nobody is taken out of a game
	}
	on := p.at.ground()
	in, friends := map[int]int{}, map[int]int{}
	first := soul{id: p.id, lead: p.lead, copy: p.copy}
	for _, o := range s.souls() {
		if o.id == p.id || p.apart[o.who] || !on.beside(o.on) {
			continue
		}
		in[o.copy]++
		if p.close[o.who] {
			friends[o.copy]++
		}
		if p.party != "" && o.party == p.party && ahead(o, first) {
			first = o
		}
	}
	switch {
	case first.id != p.id:
		p.copy = first.copy
	case came || in[p.copy] == 0:
		best := 0
		p.copy = -1
		for c, n := range friends {
			if in[c] < s.packed() && (n > best || n == best && c < p.copy) {
				p.copy, best = c, n
			}
		}
		if p.copy < 0 {
			p.copy = s.room(in)
		}
	case friends[p.copy] == 0:
		// friends find each other: the one in the higher copy goes, or both would
		for c := range p.copy {
			if friends[c] > 0 && in[c] < s.packed() {
				p.copy = c
				break
			}
		}
	}
	if in[p.copy]+1 >= s.brim() {
		s.sortSoon()
	}
	return p.copy != was
}

// ahead says whom of two in a party the others go by: whoever leads it, and otherwise always the same one.
func ahead(a, b soul) bool {
	if a.lead != b.lead {
		return a.lead
	}
	return a.id < b.id
}
func (s *Service) copyOf(id string) (int, bool) {
	if p := s.mine[id]; p != nil {
		return p.copy, true
	}
	if o := s.all[id]; o != nil && !o.left {
		return o.Copy, true
	}
	return 0, false
}

// now is the time, and never the same one twice, so that it is clear who was there first.
func (s *Service) now() int64 {
	s.stamp = max(s.stamp+1, time.Now().UnixMicro())
	return s.stamp
}

// sortSoon looks at the crowds in a moment. When much happens at once, one look is enough.
func (s *Service) sortSoon() {
	if s.sorts || s.Crowd <= 0 {
		return
	}
	s.sorts = true
	time.AfterFunc(soon, func() {
		s.mu.Lock()
		defer s.mu.Unlock()
		s.sorts = false
		s.sort()
	})
}

// stand is the people of one copy on one tile.
type stand struct {
	on   ground
	copy int
}

// step is somebody who goes from one copy to another. Since is from when on they are there, or 0 if they count for as old as before.
type step struct {
	ID    string `json:"id"`
	From  int    `json:"from"`
	To    int    `json:"to"`
	Since int64  `json:"since,omitzero"`
}

// plan is everybody around, and how many are in the crowd around each tile while they are moved about.
type plan struct {
	at map[stand][]soul
	in map[ground]map[int]int
	// by has the tiles of each square, so that nobody is compared with the whole world
	by    map[cell][]ground
	steps []step
}

func (w *plan) goes(o soul, to int, since int64) {
	w.steps = append(w.steps, step{o.id, o.copy, to, since})
	for _, on := range w.beside(o.on) {
		w.in[on][o.copy]--
		w.in[on][to]++
	}
}

// beside are the tiles with somebody on them that are in the same crowd as this one, itself included.
func (w *plan) beside(on ground) (all []ground) {
	for _, c := range on.cell().around() {
		for _, g := range w.by[c] {
			if on.beside(g) {
				all = append(all, g)
			}
		}
	}
	return all
}

// sort splits what got too full, and puts together what has emptied. Whichever server looks first decides it for everybody, and tells the
// others. Two that look at the same moment come to the same.
func (s *Service) sort() {
	if s.Crowd <= 0 {
		return
	}
	all := s.souls()
	w := &plan{at: map[stand][]soul{}, in: map[ground]map[int]int{}, by: map[cell][]ground{}}
	on := map[ground]map[int]int{}
	more := false
	for _, o := range all {
		k := stand{o.on, o.copy}
		w.at[k] = append(w.at[k], o)
		if on[o.on] == nil {
			on[o.on] = map[int]int{}
			w.by[o.on.cell()] = append(w.by[o.on.cell()], o.on)
		}
		on[o.on][o.copy]++
		more = more || o.copy > 0
	}
	if !more && len(all) < s.brim() {
		return
	}
	for g := range on {
		in := map[int]int{}
		for _, near := range w.beside(g) {
			for c, n := range on[near] {
				in[c] += n
			}
		}
		w.in[g] = in
	}
	slices.SortFunc(all, func(a, b soul) int {
		return cmp.Or(cmp.Compare(a.copy, b.copy), cmp.Compare(a.since, b.since), cmp.Compare(a.id, b.id))
	})
	if s.split(w, all); len(w.steps) == 0 {
		s.gather(w)
	}
	if len(w.steps) > 0 {
		s.walk(w.steps)
		s.publish(context.Background(), between, matter{Steps: w.steps})
	}
}

// walk has those go who hang on this server.
func (s *Service) walk(steps []step) {
	var along map[string]bool
	for _, t := range steps {
		p := s.mine[t.ID]
		if p == nil || p.copy != t.From || p.at == nil || p.at.Bowls != nil {
			continue
		}
		if t.Since > 0 && len(p.close) > 1 {
			// nobody is taken from their friends as long as there is any room, and who those are is only known here
			if along == nil {
				along = map[string]bool{}
				for _, t := range steps {
					along[t.ID] = true
				}
			}
			n, friend := 0, false
			for _, o := range s.souls() {
				if o.copy == p.copy && o.on.beside(p.at.ground()) {
					n++
					friend = friend || o.id != p.id && p.close[o.who] && !along[o.id]
				}
			}
			if friend && n < s.packed() {
				continue
			}
		}
		p.copy = t.To
		if t.Since > 0 {
			p.since = t.Since
		}
		s.tell(p)
	}
}

// split has the last who came go on into another copy, those of one copy together.
func (s *Service) split(w *plan, all []soul) {
	was := map[ground]map[int]int{}
	for on, in := range w.in {
		was[on] = maps.Clone(in)
	}
	now := s.now()
	for len(all) > 0 {
		n := slices.IndexFunc(all, func(o soul) bool { return o.copy != all[0].copy })
		if n < 0 {
			n = len(all)
		}
		one := all[:n]
		all = all[n:]
		var last []soul
		for i, o := range one {
			if was[o.on][o.copy] < s.brim() || o.bowls {
				continue
			}
			before := 0
			for _, q := range one[:i] {
				if o.on.beside(q.on) {
					before++
				}
			}
			// a party goes where the first of it goes
			if before >= s.Crowd && (o.party == "" || !slices.ContainsFunc(one, func(q soul) bool { return q.party == o.party && o.on.beside(q.on) && ahead(q, o) })) {
				last = append(last, o)
			}
		}
		for i, o := range last {
			to := s.next(w.in[o.on], o.copy, len(last)-i)
			w.goes(o, to, now+int64(i))
			for _, q := range one {
				if o.party != "" && q.party == o.party && q.id != o.id && !q.bowls && o.on.beside(q.on) {
					w.goes(q, to, now+int64(i))
				}
			}
		}
	}
}

// next is the copy for one of several who have to go on, by how many still have to: the first with room, another one if they are enough
// for it, and otherwise the emptiest.
func (s *Service) next(in map[int]int, from, left int) int {
	best, least, free := -1, s.brim()-1, -1
	for c := 0; free < 0; c++ {
		n := in[c]
		switch {
		case c == from:
		case n == 0:
			free = c
		case n < s.Crowd:
			return c
		case n < least:
			best, least = c, n
		}
	}
	if best >= 0 && left < max(2, s.Crowd/3) {
		return best
	}
	return free
}

// gather has all who are together in a copy go over to a lower one near them, if there is room for everybody in it.
func (s *Service) gather(w *plan) {
	all := slices.SortedFunc(maps.Keys(w.at), func(a, b stand) int {
		return cmp.Or(cmp.Compare(a.copy, b.copy), cmp.Compare(a.on.e, b.on.e), cmp.Compare(a.on.s, b.on.s))
	})
	seen := map[stand]bool{}
	for _, k := range all {
		if k.copy == 0 || seen[k] {
			continue
		}
		group := []stand{k}
		seen[k] = true
		for i := 0; i < len(group); i++ {
			for _, g := range w.beside(group[i].on) {
				if l := (stand{g, k.copy}); len(w.at[l]) > 0 && !seen[l] {
					seen[l] = true
					group = append(group, l)
				}
			}
		}
		if slices.ContainsFunc(group, func(g stand) bool { return slices.ContainsFunc(w.at[g], func(o soul) bool { return o.bowls }) }) {
			continue
		}
		for c := range k.copy {
			met, fits := false, true
			for _, g := range group {
				in := w.in[g.on]
				met = met || in[c] > 0
				fits = fits && in[c]+in[k.copy] <= s.Crowd
			}
			if met && fits {
				for _, g := range group {
					for _, o := range w.at[g] {
						w.goes(o, c, 0)
					}
				}
				break
			}
		}
	}
}
