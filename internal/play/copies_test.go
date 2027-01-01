package play

import (
	"context"
	"fmt"
	"log/slog"
	"maps"
	"slices"
	"sync"
	"testing"
	"testing/synctest"
	"time"

	"github.com/flagon-io/exoverse/internal/bus"
	"github.com/flagon-io/exoverse/internal/clients/live"
)

// town is one or more servers on one bus, and who belongs to whom.
type town struct {
	t       *testing.T
	servers []*Service
	mu      sync.Mutex
	ties    map[string]Ties
	all     map[string]*person
	ids     map[string]string
}
type person struct {
	on *Service
	*player
	mu   sync.Mutex
	sees map[string]bool
	// lost is whom they ever stopped seeing.
	lost map[string]int
}

func crowded(t *testing.T, crowd, servers int) *town {
	t.Helper()
	b, err := bus.Start(bus.Config{})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(b.Close)
	w := &town{t: t, ties: map[string]Ties{}, all: map[string]*person{}, ids: map[string]string{}}
	quiet := slog.New(slog.DiscardHandler)
	for range servers {
		s := NewService(b, nil, live.NewTeller(b, quiet), nil, quiet)
		s.Crowd, s.Meeting = crowd, anywhere
		s.Ties = func(_ context.Context, who string) (Ties, error) {
			w.mu.Lock()
			defer w.mu.Unlock()
			return w.ties[who], nil
		}
		ctx, stop := context.WithCancel(t.Context())
		t.Cleanup(stop)
		if err := s.Start(ctx); err != nil {
			t.Fatal(err)
		}
		w.servers = append(w.servers, s)
	}
	return w
}
func (w *town) comes(name string, e int) *person {
	s := w.servers[len(w.all)%len(w.servers)]
	p := &person{on: s, sees: map[string]bool{}, lost: map[string]int{}}
	w.mu.Lock()
	t := w.ties[name]
	w.mu.Unlock()
	p.player = s.join(name, name, "", Frame{}, nil, t, func(m told) {
		w.mu.Lock()
		defer w.mu.Unlock()
		p.mu.Lock()
		defer p.mu.Unlock()
		switch m.Kind {
		case "here":
			p.sees[*m.Who] = true
			w.ids[m.ID] = *m.Who
		case "gone":
			delete(p.sees, w.ids[m.ID])
			p.lost[w.ids[m.ID]]++
		}
	}, func() {})
	w.all[name] = p
	s.move(p.player, at(e))
	return p
}
func (w *town) come(n int, prefix string, e int) {
	for i := range n {
		w.comes(fmt.Sprint(prefix, i), e)
		time.Sleep(time.Millisecond)
		synctest.Wait()
	}
}
func (p *person) goes(e int) { p.on.move(p.player, at(e)) }
func (p *person) in() int {
	p.on.mu.Lock()
	defer p.on.mu.Unlock()
	return p.copy
}

// belong has these be a party, led by the first.
func (w *town) belong(party string, who ...string) {
	w.mu.Lock()
	for i, n := range who {
		t := w.ties[n]
		t.Party, t.Lead = party, i == 0 && party != ""
		w.ties[n] = t
	}
	w.mu.Unlock()
	w.servers[0].Anew(context.Background(), who...)
}
func (w *town) befriend(a, b string) {
	w.mu.Lock()
	for _, p := range [][2]string{{a, b}, {b, a}} {
		t := w.ties[p[0]]
		t.Close = append(slices.Clone(t.Close), p[1])
		w.ties[p[0]] = t
	}
	w.mu.Unlock()
	w.servers[0].Anew(context.Background(), a, b)
}

// full is how many are in each copy.
func (w *town) full() map[int]int {
	synctest.Wait()
	in := map[int]int{}
	for _, p := range w.all {
		in[p.in()]++
	}
	return in
}

// fair looks whether everybody sees exactly whom they should.
func (w *town) fair() {
	w.t.Helper()
	synctest.Wait()
	for name, p := range w.all {
		for other, o := range w.all {
			if name == other {
				continue
			}
			p.mu.Lock()
			sees := p.sees[other]
			p.mu.Unlock()
			want := close(p.at, o.at, false) && p.player.on.Public && o.player.on.Public && (p.copy == o.copy || p.party != "" && p.party == o.party) || p.at.With == o.id || o.at.With == p.id
			if sees != want {
				w.t.Fatalf("%s in copy %d sees %s in copy %d: %v, want %v", name, p.copy, other, o.copy, sees, want)
			}
		}
	}
}
func (w *town) everybodyLeaves() {
	for _, p := range w.all {
		p.on.leave(p.player)
	}
	time.Sleep(2 * time.Minute)
}

func eachWay(t *testing.T, crowd int, do func(t *testing.T, w *town)) {
	t.Helper()
	for _, servers := range []int{1, 3} {
		t.Run(fmt.Sprint(servers, " servers"), func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				w := crowded(t, crowd, servers)
				do(t, w)
				w.everybodyLeaves()
			})
		})
	}
}

func TestAFullPlaceIsThereSeveralTimes(t *testing.T) {
	eachWay(t, 10, func(t *testing.T, w *town) {
		w.come(14, "a", 0)
		if in := w.full(); in[0] != 14 {
			t.Errorf("it splits before it has to: %v", in)
		}
		w.come(1, "b", 0)
		time.Sleep(time.Minute)
		if in := w.full(); in[0] != 10 || in[1] != 5 || len(in) != 2 {
			t.Errorf("fifteen are %v: the last five go on together", in)
		}
		w.fair()
		for i := range 10 {
			if p := w.all[fmt.Sprint("a", i)]; p.in() != 0 {
				t.Error("whoever was there first stays where they are")
			}
		}
		w.come(60, "c", 1)
		time.Sleep(time.Minute)
		in := w.full()
		for c, n := range in {
			// a third of a crowd is enough for a copy of their own: see next
			if n >= 15 || n < 3 {
				t.Errorf("copy %d has %d in %v", c, n, in)
			}
		}
		if len(in) > 8 {
			t.Errorf("75 are in %d copies", len(in))
		}
		w.fair()
		// and nobody is moved about once it is done
		was := map[string]int{}
		for n, p := range w.all {
			was[n] = p.in()
		}
		time.Sleep(5 * time.Minute)
		for n, p := range w.all {
			if p.in() != was[n] {
				t.Errorf("%s went on from %d to %d, and nothing had happened", n, was[n], p.in())
			}
		}
	})
}

func TestAHundredAtOnce(t *testing.T) {
	eachWay(t, 10, func(t *testing.T, w *town) {
		for i := range 100 {
			w.comes(fmt.Sprint("a", i), 0) // and nobody waits for anybody
		}
		time.Sleep(2 * time.Minute)
		in := w.full()
		for c, n := range in {
			if n >= 15 || n < 3 {
				t.Errorf("copy %d has %d in %v", c, n, in)
			}
		}
		w.fair()
	})
}

func TestItGrowsTogetherAgain(t *testing.T) {
	eachWay(t, 10, func(t *testing.T, w *town) {
		w.come(40, "a", 0)
		time.Sleep(time.Minute)
		if in := w.full(); len(in) < 3 {
			t.Fatalf("%v", in)
		}
		// one after the other walks off, until ten are left
		for i, n := range slices.Sorted(maps.Keys(w.all)) {
			if i%4 > 0 {
				w.all[n].goes(200)
				time.Sleep(time.Second)
			}
		}
		for n, p := range w.all {
			if p.at.At.E != at(0).At.E {
				p.on.leave(p.player)
				delete(w.all, n)
			}
		}
		time.Sleep(2 * time.Minute)
		if in := w.full(); in[0] != 10 {
			t.Errorf("ten are %v", in)
		}
		w.fair()
	})
}

func TestAPartyIsAlwaysTogether(t *testing.T) {
	eachWay(t, 10, func(t *testing.T, w *town) {
		w.come(40, "a", 0)
		time.Sleep(time.Minute)
		// three from different copies
		var who []string
		for c := range 3 {
			for _, n := range slices.Sorted(maps.Keys(w.all)) {
				if w.all[n].in() == c {
					who = append(who, n)
					break
				}
			}
		}
		slices.Reverse(who)
		lead := w.all[who[0]].in()
		w.belong("them", who...)
		synctest.Wait()
		for _, n := range who {
			for _, o := range who {
				if n != o && !w.all[n].sees[o] {
					t.Errorf("%s doesn't see %s at once", n, o)
				}
			}
		}
		time.Sleep(time.Minute)
		for _, n := range who {
			if c := w.all[n].in(); c != lead {
				t.Errorf("%s is in %d, and whoever leads them in %d", n, c, lead)
			}
		}
		w.fair()
		// and one who comes later lands with them, full or not
		w.belong("them", append(who, "late")...)
		late := w.comes("late", 2)
		synctest.Wait()
		if p := late; p.in() != lead {
			t.Errorf("late is in %d and not in %d", p.in(), lead)
		}
		// however many more come
		w.come(40, "z", 0)
		time.Sleep(time.Minute)
		for _, n := range append(who, "late") {
			if w.all[n].in() != w.all[who[0]].in() {
				t.Errorf("%s was left behind", n)
			}
			for _, o := range append(who, "late") {
				if w.all[n].lost[o] > 0 {
					t.Errorf("%s lost sight of %s", n, o)
				}
			}
		}
		w.fair()
		// it is over: they stay where they are, and see whoever else is there
		w.belong("", append(who, "late")...)
		time.Sleep(time.Minute)
		w.fair()
	})
}

func TestFriendsAreTogetherAsFarAsThereIsRoom(t *testing.T) {
	eachWay(t, 10, func(t *testing.T, w *town) {
		w.come(40, "a", 0)
		time.Sleep(time.Minute)
		for c := range 3 {
			var host string
			for _, n := range slices.Sorted(maps.Keys(w.all)) {
				if w.all[n].in() == c {
					host = n
					break
				}
			}
			friend := fmt.Sprint("friend", c)
			w.befriend(host, friend)
			if p := w.comes(friend, 0); p.in() != c {
				t.Errorf("the friend of %s is in %d and not in %d", host, p.in(), c)
			}
			time.Sleep(time.Minute)
			if w.all[friend].in() != w.all[host].in() {
				t.Error("they were taken apart")
			}
		}
		// two who meet there and become friends find each other
		var one, two string
		for _, n := range slices.Sorted(maps.Keys(w.all)) {
			if len(w.ties[n].Close) > 0 {
				continue
			}
			switch w.all[n].in() {
			case 0:
				one = n
			case 2:
				two = n
			}
		}
		w.befriend(one, two)
		time.Sleep(time.Second)
		if w.all[one].in() != w.all[two].in() {
			t.Errorf("they are in %d and %d", w.all[one].in(), w.all[two].in())
		}
		time.Sleep(time.Minute)
		w.fair()
	})
}

func TestWhoeverGoesAlongIsNeverLostOnTheWay(t *testing.T) {
	eachWay(t, 10, func(t *testing.T, w *town) {
		// six are together elsewhere, and walk into a full place. They see each other all the way, and so does the crowd
		w.come(6, "six", 300)
		w.come(14, "a", 0)
		for e := 300; e >= 0; e -= 3 {
			for i := range 6 {
				w.all[fmt.Sprint("six", i)].goes(e)
			}
			time.Sleep(200 * time.Millisecond)
		}
		time.Sleep(time.Minute)
		in := w.full()
		for c, n := range in {
			if n >= 15 {
				t.Errorf("copy %d has %d in %v", c, n, in)
			}
		}
		w.fair()
	})
}

func TestNobodyIsTakenOutOfAGame(t *testing.T) {
	eachWay(t, 4, func(t *testing.T, w *town) {
		w.come(5, "a", 0)
		p := w.comes("bowls", 0)
		throws := at(0)
		throws.Bowls = &bowls{At: 7, Lane: 2, Up: 1}
		p.on.move(p.player, throws)
		c := p.in()
		w.come(12, "b", 0)
		time.Sleep(time.Minute)
		if p.in() != c {
			t.Error("they were moved in the middle of it")
		}
		w.fair()
	})
}

func TestWhoeverRidesAlongIsWhereThePilotIs(t *testing.T) {
	eachWay(t, 4, func(t *testing.T, w *town) {
		pilot, rider := w.comes("pilot", 300), w.comes("rider", 300)
		synctest.Wait()
		pilot.on.move(pilot.player, flying(300))
		synctest.Wait()
		in := at(300)
		in.With = pilot.id
		rider.on.move(rider.player, in)
		w.come(16, "a", 0)
		for e := 290; e >= 0; e -= 10 {
			pilot.on.move(pilot.player, flying(e))
			in := at(e)
			in.With = pilot.id
			rider.on.move(rider.player, in)
			time.Sleep(time.Second)
		}
		time.Sleep(time.Minute)
		if pilot.in() != rider.in() || rider.lost["pilot"] > 0 {
			t.Errorf("the pilot is in %d and the rider in %d", pilot.in(), rider.in())
		}
		w.fair()
	})
}

func TestOnlyThoseInTheSameCopyHearWhatIsSaid(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		w := crowded(t, 4, 1)
		w.come(6, "a", 0)
		time.Sleep(time.Minute)
		s := w.servers[0]
		for n, p := range w.all {
			var want []string
			for o, q := range w.all {
				if o != n && q.copy == p.copy {
					want = append(want, o)
				}
			}
			slices.Sort(want)
			if got, err := s.Near(context.Background(), n); err != nil || !slices.Equal(got, want) {
				t.Errorf("%s is heard by %v, want %v", n, got, want)
			}
			for o, at := range s.Present(&Frame{}, n, nil) {
				if at.Apart != (w.all[o].copy != p.copy) {
					t.Errorf("%s and %s: apart is %v", n, o, at.Apart)
				}
			}
		}
		w.everybodyLeaves()
	})
}
