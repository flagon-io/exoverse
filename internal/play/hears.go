package play

import (
	"cmp"
	"context"
	"encoding/json/v2"
	"math"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/web"
)

// Who hears of whom. All of it is decided here, by what the server knows, and never by what a page says it may.
//
// A username that shows up in front of a house says who lives there. So on the earth strangers only hear of each other where there is
// something public: a landmark or a capitol. Friends and a party are no exception, since somebody who is seen everywhere
// but at home has told where that is by the gap. Whoever may know somebody's home hears of them wherever they go, and that goes one way: a key
// says nothing about the home of whoever got it. On the ground of a home that two both know they hear of each other if they belong
// together. Whoever sits in one ship does, and off the earth everybody, except in a Visitors' Bureau: which one somebody is in says what town they
// live in, so only whoever is in the same one hears of them.

const (
	gangway = 300.0           // feet between somebody and the ship they get into: it may have taken off by the time that is heard
	wheel   = 60.0            // and between a ship and whoever is at its wheel
	keeps   = time.Minute     // for how long it is known what is public on a tile,
	trusts  = 5 * time.Minute // and from when on nothing is, if nobody can say
	retries = 5 * time.Second
	asks    = 8 // tiles that are asked about at once

	bureau = "bureau" // where somebody is who is in any of them: see src/rules/places/bureau.ts
)

// lies is what kind of ground something is on, as the server of whoever it belongs to knows it.
type lies struct {
	// Public: strangers meet there. Off the earth is such a place.
	Public bool `json:"public,omitzero"`
	// Place is the name of the landmark that is there, if it is one.
	Place string `json:"place,omitzero"`
	// Home is whose home it is the ground of, if they may know it, and Lives whether they live there.
	Home  string `json:"home,omitzero"`
	Lives bool   `json:"lives,omitzero"`
}

// patch is what is known of a tile.
type patch struct {
	*homes.Meeting
	at, asked time.Time
	busy      bool
}

// meeting is what strangers can meet at on a tile, or nil as long as nobody has said. Then it is asked for, and whoever stands there is looked
// at again once the answer is there.
func (s *Service) meeting(t geo.Tile) *homes.Meeting {
	if s.Meeting == nil {
		return nil
	}
	g := s.ground[t]
	if g == nil {
		g = &patch{}
		s.ground[t] = g
	}
	wait := keeps
	if g.Meeting == nil || !g.Known {
		wait = retries
	}
	if !g.busy && (g.asked.IsZero() || time.Since(g.asked) > wait) {
		g.busy, g.asked = true, time.Now()
		go s.ask(t, g)
	}
	if time.Since(g.at) > trusts {
		return nil
	}
	return g.Meeting
}
func (s *Service) ask(t geo.Tile, g *patch) {
	s.asking <- struct{}{}
	ctx, stop := context.WithTimeout(context.Background(), time.Minute)
	m, err := s.Meeting(ctx, t)
	stop()
	<-s.asking
	if err != nil {
		s.log.Warn("nobody knows what is public on a tile", "error", web.Kind(err)) // and not which one
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	g.busy = false
	if err != nil {
		return
	}
	g.Meeting, g.at = m, time.Now()
	for _, p := range s.mine {
		if p.at != nil && p.at.Out == nil && (p.at.At.tile() == t || p.at.Ship != nil && p.at.Ship.At.tile() == t) {
			s.look(p)
		}
	}
}

// look sees what ground somebody is on who didn't move, and tells everybody if it is another one than before.
func (s *Service) look(p *player) {
	was := p.on
	if p.at == nil || !s.lay(p) {
		return
	}
	s.place(p, p.on.Public && !was.Public)
	s.tell(p)
}

// lay writes down what ground somebody is on, and their ship. It says whether that has changed.
func (s *Service) lay(p *player) bool {
	on, berth := lies{Public: true}, lies{}
	if p.at.Out == nil {
		on = s.liesAt(p, p.at.At)
		if p.at.Ship != nil {
			berth = s.liesAt(p, p.at.Ship.At)
		}
	}
	if on == p.on && berth == p.berth {
		return false
	}
	p.on, p.berth = on, berth
	return true
}
func (s *Service) liesAt(p *player, at spot) lies {
	t, q := at.tile(), geo.Point{at.X, at.Z}
	l := lies{}
	l.Place, l.Public = s.meeting(t).Public(q)
	for i := range p.yards {
		if y := &p.yards[i]; y.Holds(t, q) {
			// whatever is public around it: this is where somebody lives
			return lies{Home: y.Of, Lives: y.Mine}
		}
	}
	return l
}

// tidy forgets the tiles nobody has been on for a while.
func (s *Service) tidy() {
	for t, g := range s.ground {
		if !g.busy && time.Since(g.asked) > 2*trusts {
			delete(s.ground, t)
		}
	}
}

func (a spot) tile() geo.Tile { return geo.Tile{a.E, a.S} }

// feet is how far it is from one spot to another on the map. Whoever is tiles away is far off.
func (a spot) feet(b spot) float64 {
	t := a.tile()
	e, so := t.Steps(b.tile())
	if max(e, -e, so, -so) > earshot {
		return math.Inf(1)
	}
	east, south := t.Sides(0)
	return math.Hypot(b.X-a.X+float64(e)*east[0]+float64(so)*south[0], b.Z-a.Z+float64(e)*east[1]+float64(so)*south[1])
}

// close says whether two are so close that they can hear of each other at all. high: also from the air, which is for whoever may know of the
// other one anywhere.
func close(a, b *where, high bool) bool {
	if a.Out != nil || b.Out != nil {
		return a.Out != nil && b.Out != nil && (a.Out.On != bureau && b.Out.On != bureau || a.Out.Site != nil && b.Out.Site != nil && a.Out.Site.ID == b.Out.Site.ID)
	}
	e, so := a.At.tile().Steps(b.At.tile())
	far := max(e, -e, so, -so)
	if high && (a.up() || b.up()) {
		return far <= inTheAir
	}
	return far <= earshot
}
func (w *where) up() bool { return w.Ship != nil && w.Ship.Up }

// flies says whether somebody is under way at the wheel of a ship. One that comes by itself when it is called has nobody at it.
func (w *where) flies() bool { return w.Out != nil || w.up() && w.Ship.At.feet(w.At) < wheel }

// may says whether somebody may hear of what somebody else has on such ground.
func (p *player) may(o *word, on lies) bool {
	return p.sees[o.Who] || on.Public && p.on.Public || on.Home != "" && on.Home == p.on.Home && !on.Lives && (p.close[o.Who] || p.party != "" && p.party == o.Party)
}

// hears says whether somebody hears of somebody else, who may not hear of them.
func (s *Service) hears(p *player, o *word) bool {
	if p.apart[o.Who] {
		return false
	}
	return s.aboard(p, o) || close(p.at, o.Here, p.sees[o.Who]) && p.may(o, o.On)
}

// aboard says whether two are under way in one ship.
func (s *Service) aboard(p *player, o *word) bool {
	pilot := cmp.Or(p.at.With, p.id)
	return pilot == cmp.Or(o.Here.With, o.ID) && s.flying(pilot)
}
func (s *Service) flying(id string) bool {
	if p := s.mine[id]; p != nil {
		return p.at != nil && p.at.flies()
	}
	o := s.all[id]
	return o != nil && !o.left && o.Here.flies()
}

// rides says whether somebody sits in the ship they say they do. They got in next to it, where they heard of its pilot, and it hasn't come down
// since anywhere they don't hear of them: or whoever once shared a ship with somebody would hear of them for good.
func (s *Service) rides(p *player, was, at *where) bool {
	o := s.all[at.With]
	if o == nil || o.left || p.apart[o.Who] {
		return false
	}
	if was == nil {
		if before := s.all[p.id]; before != nil && !before.left { // they come back to another server
			was = before.Here
		}
	}
	if was != nil && was.With == at.With && s.flying(at.With) {
		return true
	}
	if !p.near[o.ID] {
		return false
	}
	if at.Out != nil || o.Here.Out != nil {
		return at.Out != nil && o.Here.Out != nil && at.Out.Site != nil && o.Here.Out.Site != nil && at.Out.Site.ID == o.Here.Out.Site.ID && o.Here.Out.Site.beside(at.Out.Site)
	}
	return o.Here.Ship != nil && o.Here.Ship.At.feet(at.At) < gangway && p.may(&o.word, o.Berth)
}

// beside says whether somebody is next to a ship off the earth, or next to its pilot.
func (a *site) beside(b *site) bool {
	return math.Hypot(a.At[0]-b.At[0], a.At[2]-b.At[2]) < gangway || a.Craft != nil && math.Hypot(a.Craft[0]-b.At[0], a.Craft[2]-b.At[2]) < gangway
}

// tells is where somebody is, for whoever hears of them. Off the earth nobody is told where they were on it, and a ship that stands
// somewhere they may not know of isn't there.
func (s *Service) tells(p *player, o *word) *where {
	if o.Here.Out != nil {
		return o.Here
	}
	here := o.Here
	if here.Ship != nil && !s.aboard(p, o) && !p.may(o, o.Berth) {
		w := *here
		w.Ship = nil
		here = &w
	}
	return p.frame.heard(here)
}

// changed hears that somebody has another home, another friend or another key, and looks up again who they belong to. Whoever has given a
// key back hears nothing any more from that moment on.
func (s *Service) changed(_ context.Context, raw []byte) {
	var l live.Letter
	var m live.Message
	if json.Unmarshal(raw, &l) != nil || l.Out || json.Unmarshal(l.Raw, &m) != nil || m.Kind != "changed" || m.What != live.People && m.What != live.Everything {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	s.turns++
	if l.To == nil {
		// everybody, one after the other
		if s.more = true; !s.round {
			s.round = true
			go s.everybody()
		}
		return
	}
	for _, p := range s.mine {
		if slices.Contains(l.To, p.who) {
			go s.again(p)
		}
	}
}
func (s *Service) everybody() {
	for {
		s.mu.Lock()
		if s.round = s.more; !s.round {
			s.mu.Unlock()
			return
		}
		s.more = false
		all := make([]*player, 0, len(s.mine))
		for _, p := range s.mine {
			all = append(all, p)
		}
		s.mu.Unlock()
		for _, p := range all {
			s.again(p)
		}
	}
}
