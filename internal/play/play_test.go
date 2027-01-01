package play

import (
	"context"
	"log/slog"
	"testing"
	"testing/synctest"
	"time"

	"github.com/flagon-io/exoverse/internal/bus"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/geo"
)

// ears is somebody who writes down what they are told.
type ears struct{ mail *mail }

func (e ears) say(t told) { e.mail.put(t) }
func (e ears) heard(kind, id string) (n int) {
	synctest.Wait()
	for _, t := range e.mail.take() {
		if t.Kind == kind && t.ID == id {
			n++
		}
	}
	return n
}
func world(t *testing.T) *Service {
	t.Helper()
	b, err := bus.Start(bus.Config{})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(b.Close)
	s := NewService(b, nil, live.NewTeller(b, slog.New(slog.DiscardHandler)), nil, slog.New(slog.DiscardHandler))
	s.Meeting = anywhere
	return s
}

// anywhere is a world in which strangers can meet on every tile.
func anywhere(context.Context, geo.Tile) (*homes.Meeting, error) {
	return &homes.Meeting{Known: true, Rounds: [][3]float64{{0, 0, 1e6}}}, nil
}
func at(e int) *where { return &where{At: spot{E: e + 1000, S: 1000}} }

// flying is somebody at the wheel of a ship up there.
func flying(e int) *where {
	w := at(e)
	w.Ship = &ship{At: w.At, Y: 500, Up: true}
	return w
}

func TestALineThatBrokeIsTheSamePlayerAgain(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		s := world(t)
		one, two := ears{newMail()}, ears{newMail()}
		a := s.join("ada", "Ada", "a page of ada", Frame{}, nil, Ties{}, one.say, func() {})
		b := s.join("ben", "Ben", "a page of ben", Frame{}, nil, Ties{}, two.say, func() {})
		s.move(a, at(0))
		s.move(b, at(1))
		if two.heard("here", a.id) == 0 {
			t.Fatal("they are next to each other")
		}
		s.broke(a)
		time.Sleep(5 * time.Second)
		again := s.join("ada", "Ada", "a page of ada", Frame{}, nil, Ties{}, one.say, func() {})
		s.move(again, at(0))
		time.Sleep(time.Minute)
		if again.id != a.id {
			t.Error("the same page is somebody else now")
		}
		if n := two.heard("gone", a.id); n > 0 {
			t.Error("the other one was told that they left")
		}
		s.broke(again)
		time.Sleep(back + time.Second)
		if two.heard("gone", a.id) != 1 {
			t.Error("whoever doesn't come back has to go")
		}
		s.leave(b)
		synctest.Wait()
		for id, o := range s.all {
			if !o.left {
				t.Error("somebody is still there who left:", id)
			}
		}
	})
}

func TestOneOnlyRidesWithSomebodyWhoIsThere(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		s := world(t)
		one, two := ears{newMail()}, ears{newMail()}
		pilot, rider := s.join("ada", "Ada", "", Frame{}, nil, Ties{}, one.say, func() {}), s.join("ben", "Ben", "", Frame{}, nil, Ties{}, two.say, func() {})
		s.move(pilot, flying(0))
		s.move(rider, at(3000))
		synctest.Wait()
		far := at(3000)
		far.With = pilot.id
		s.move(rider, far)
		s.move(pilot, flying(0))
		if two.heard("here", pilot.id) > 0 {
			t.Error("whoever is far off can't listen in on them")
		}
		near := at(0)
		s.move(rider, near)
		near = at(0)
		near.With = pilot.id
		synctest.Wait()
		s.move(rider, near)
		away := at(2000)
		away.With = pilot.id
		s.move(rider, away) // the ship is faster than its own word
		two.heard("", "")
		s.move(pilot, flying(1900))
		if two.heard("here", pilot.id) == 0 {
			t.Error("whoever rides along hears of them wherever they go")
		}
		s.leave(pilot)
		s.leave(rider)
		time.Sleep(time.Minute)
	})
}

func TestTheNewestWordWins(t *testing.T) {
	m := newMail()
	for i := range 1000 {
		if !m.put(told{Kind: "here", ID: "a", Here: at(i)}) {
			t.Fatal("one player is one word, however slow the line is")
		}
	}
	m.put(told{Kind: "gone", ID: "a"})
	m.put(told{Kind: "here", ID: "a", Here: at(5)})
	all := m.take()
	if len(all) != 3 || all[0].Here.At.E != at(999).At.E || all[1].Kind != "gone" || all[2].Here.At.E != at(5).At.E {
		t.Error("in the wrong order:", all)
	}
}

func TestAGameOfBowlingIsHeardByWhoeverIsNear(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		s := world(t)
		one, two, three := ears{newMail()}, ears{newMail()}, ears{newMail()}
		a, b, c := s.join("ada", "Ada", "", Frame{}, nil, Ties{}, one.say, func() {}), s.join("ben", "Ben", "", Frame{}, nil, Ties{}, two.say, func() {}), s.join("cem", "Cem", "", Frame{}, nil, Ties{}, three.say, func() {})
		s.move(a, at(0))
		s.move(b, at(1))
		s.move(c, at(3000))
		synctest.Wait()
		two.mail.take()
		throws := at(0)
		throws.Bowls = &bowls{At: 7, Lane: 2, Rolls: []int{9}, Up: 1, Sent: &[4]float64{0.12345, -0.01, 0.7, 0.2}}
		s.move(a, throws)
		synctest.Wait()
		heard := false
		for _, w := range two.mail.take() {
			heard = heard || (w.ID == a.id && w.Here != nil && w.Here.Bowls != nil && *w.Here.Bowls.Sent == *throws.Bowls.Sent)
		}
		if !heard {
			t.Error("whoever stands next to it sees the ball, to the last digit")
		}
		if three.heard("here", a.id) > 0 {
			t.Error("and nobody far off")
		}
		for _, p := range []*player{a, b, c} {
			s.leave(p)
		}
		time.Sleep(time.Minute)
	})
}
