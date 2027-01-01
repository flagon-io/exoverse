package play

import (
	"context"
	"encoding/json/v2"
	"slices"
	"time"
)

// What is between two players, wherever they hang: that they are to have nothing to do with each other, that one of them has to go, and how
// far it is from one to the other.

// voice is how far off somebody is still heard who talks to whoever is near, in feet: about a block.
const voice = 400

type matter struct {
	A string `json:"a"`
	// B is the other one, or nothing: then A has to go.
	B  string `json:"b,omitzero"`
	On bool   `json:"on,omitzero"`
	// Anew are those who belong to somebody else now.
	Anew []string `json:"anew,omitzero"`
	// Steps are those who go to another copy of a place.
	Steps []step `json:"steps,omitzero"`
}

// Split has two players hear nothing of each other from now on, or everything again.
func (s *Service) Split(ctx context.Context, a, b string, on bool) {
	s.publish(ctx, between, matter{A: a, B: b, On: on})
}

// Out closes the lines of somebody. Their pages can't come back to them unless they may.
func (s *Service) Out(ctx context.Context, who string) { s.publish(ctx, between, matter{A: who}) }

func (s *Service) between(_ context.Context, raw []byte) {
	var m matter
	if json.Unmarshal(raw, &m) != nil {
		return
	}
	if len(m.Anew) > 0 {
		s.mu.Lock()
		defer s.mu.Unlock()
		for _, p := range s.mine {
			if slices.Contains(m.Anew, p.who) {
				go s.again(p)
			}
		}
		return
	}
	if len(m.Steps) > 0 {
		s.mu.Lock()
		defer s.mu.Unlock()
		s.walk(m.Steps)
		return
	}
	if m.A == "" {
		return
	}
	if m.B == "" {
		s.mu.Lock()
		var out []*player
		for _, p := range s.mine {
			if p.who == m.A {
				out = append(out, p)
			}
		}
		s.mu.Unlock()
		for _, p := range out {
			s.leave(p)
			p.stop()
		}
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	for _, p := range s.mine {
		other := m.B
		if p.who == m.B {
			other = m.A
		} else if p.who != m.A {
			continue
		}
		if m.On {
			p.apart[other] = true
		} else {
			delete(p.apart, other)
		}
		for id, o := range s.all {
			if id != p.id && o.Who == other {
				s.meet(p, o, false)
			}
		}
	}
}

// Playing says whether somebody walks around right now, on any server.
func (s *Service) Playing(who string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.isHere(who)
}

// Anybody says whether there is one player at all.
func (s *Service) Anybody() bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	return len(s.mine)+len(s.here) > 0
}

// Here is how many players hang on this server.
func (s *Service) Here() int {
	s.mu.Lock()
	defer s.mu.Unlock()
	who := map[string]bool{}
	for _, p := range s.mine {
		who[p.who] = true
	}
	return len(who)
}

// around is everybody who plays right now, on whichever server.
func (s *Service) around() map[string]bool {
	who := map[string]bool{}
	for _, p := range s.mine {
		who[p.who] = true
	}
	for _, p := range s.here {
		if time.Since(p.heard) < gone {
			who[p.Who] = true
		}
	}
	return who
}

// Count is how many play right now, on all servers together.
func (s *Service) Count() int {
	s.mu.Lock()
	defer s.mu.Unlock()
	return len(s.around())
}

// full says whether there is no room for one more. Whoever is here already has theirs. Two who come at the very same moment can both
// get the last place, and nobody minds.
func (s *Service) full(who string) bool {
	if s.Most <= 0 {
		return false
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	all := s.around()
	return !all[who] && len(all) >= s.Most
}

// Near is who hears somebody that talks, without themselves: whoever is close, and hears of them in the world as they do of them. So nobody
// listens in whom they can't see. Off the earth those do who are by the same body, and in a place that is full those in the same copy of it.
func (s *Service) Near(ctx context.Context, who string) ([]string, error) {
	var t Ties
	if s.Ties != nil {
		var err error
		if t, err = s.Ties(ctx, who); err != nil {
			return nil, err
		}
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	last := s.last()
	me, ok := last[who]
	if !ok {
		return nil, nil
	}
	var out []string
	for id, p := range last {
		if id != who && same(me, p) && within(me.At, p.At, voice) && t.both(me, p) {
			out = append(out, id)
		}
	}
	slices.Sort(out)
	return out, nil
}

// both says whether two hear of each other, for the one whose ties these are.
func (t Ties) both(me, they presence) bool {
	if me.On.Public && they.On.Public || me.Ship != "" && me.Ship == they.Ship {
		return true
	}
	tied := slices.Contains(t.Close, they.Who) || t.Party != "" && t.Party == they.Party
	home := tied && me.On.Home != "" && me.On.Home == they.On.Home
	return (home && !they.On.Lives || slices.Contains(t.Sees, they.Who)) && (home && !me.On.Lives || slices.Contains(t.SeenBy, they.Who))
}
func within(a, b *At, feet float64) bool {
	if a.Out != "" || b.Out != "" {
		return a.Out == b.Out
	}
	return a.feet(b.spot) <= feet
}
