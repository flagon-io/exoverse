package server

import (
	"fmt"
	"maps"
	"net/http"
	"strings"
	"testing"
)

// The big things for a home cost money, once they are in the one that somebody lives in.

type goods struct {
	Owned, Came map[string]int
	Mine, Lived bool
}

func (s *somebody) goods(home string) (g goods) {
	s.t.Helper()
	s.ask(http.StatusOK, "GET", "/api/goods?home="+home, nil, &g)
	return
}

// with is a layout that adds some things.
func with(kinds ...string) map[string]any {
	added := []any{}
	for i, k := range kinds {
		added = append(added, map[string]any{"key": fmt.Sprintf("new.%d", i), "kind": k, "layer": "main", "x": 10 * i, "y": 0, "z": 60, "turn": 0, "w": 5, "d": 5, "h": 3})
	}
	out := maps.Clone(nothing)
	out["added"] = added
	return out
}

type layout struct {
	ID       string
	Revision int
	On       bool
}

// furnish saves a way to furnish a home. The home it is on in is changed for real.
func (s *somebody) furnish(home string, data any) (l layout) {
	s.t.Helper()
	s.ask(http.StatusCreated, "POST", "/api/layouts?home="+home, map[string]any{"name": "Idea", "data": data}, &l)
	return
}
func (s *somebody) turnOn(want int, home, id string) string {
	s.t.Helper()
	return s.ask(want, "PUT", "/api/house?home="+home, map[string]string{"layout": id}, nil)
}
func (s *somebody) buys(want, pay int, own map[string]int) string {
	s.t.Helper()
	return s.ask(want, "POST", "/api/goods", map[string]any{"own": own, "pay": pay}, nil)
}

func TestWhatStandsInAHomeHasToBePaidFor(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	p.enter("Host") // who never pays
	ada, ben := p.enter("Ada"), p.enter("Ben")
	ada.settle(0, 0)
	ada.takeIn(ben)
	home := ada.home()
	p.money(ada, 5000-p.money(ada, 0))

	// anything can be tried, and nothing of it is real
	l := ada.furnish("", with("hottub", "firepit", "bed"))
	if got := ada.turnOn(http.StatusPaymentRequired, "", l.ID); !strings.Contains(got, "Fire pit, Hot tub. That is $2,720") {
		t.Errorf("it says %s", got)
	}
	empty := ada.furnish("", with("bed"))
	ada.turnOn(http.StatusNoContent, "", empty.ID)
	put := func(who *somebody, want int, data any) string {
		t.Helper()
		var all []layout
		who.ask(http.StatusOK, "GET", "/api/layouts", nil, &all)
		for _, o := range all {
			if o.On {
				return who.ask(want, "PUT", "/api/layouts/"+o.ID, map[string]any{"revision": o.Revision, "data": data}, nil)
			}
		}
		t.Fatal("no layout is on")
		return ""
	}
	put(ada, http.StatusPaymentRequired, with("hottub"))
	put(ben, http.StatusPaymentRequired, with("hottub"))

	// what the page says it costs has to be right, and it is paid once
	ada.buys(http.StatusConflict, 1, map[string]int{"hottub": 1})
	ada.buys(http.StatusBadRequest, 0, map[string]int{"sofa": 1})
	ada.buys(http.StatusBadRequest, 0, map[string]int{"hottub": -1})
	ada.buys(http.StatusPaymentRequired, 250_000, map[string]int{"statue": 1})
	if got := p.money(ada, 0); got != 5000 {
		t.Fatalf("she has %d, and bought nothing", got)
	}
	ada.buys(http.StatusOK, 2400, map[string]int{"hottub": 1})
	ada.buys(http.StatusOK, 2400, map[string]int{"hottub": 1})
	if got := p.money(ada, 0); got != 2600 {
		t.Errorf("she has %d after a hot tub of $2,400", got)
	}
	put(ben, http.StatusOK, with("hottub"))
	put(ada, http.StatusPaymentRequired, with("hottub", "hottub"))
	if g := ben.goods(""); g.Owned["hottub"] != 1 || g.Mine || !g.Lived {
		t.Errorf("Ben hears %+v about the home he lives in", g)
	}

	// taken out it is still hers, and good for another home
	put(ada, http.StatusOK, with())
	other := ada.begin("starter", "Another")
	if g := ada.goods(other.ID); g.Owned["hottub"] != 1 || !g.Mine || g.Lived {
		t.Errorf("about a draft she hears %+v", g)
	}
	d := ada.furnish(other.ID, with("hottub", "sauna"))
	ada.turnOn(http.StatusNoContent, other.ID, d.ID) // a draft has whatever she likes
	if got := ada.ask(http.StatusPaymentRequired, "POST", "/api/drafts/"+other.ID+"/home", map[string]int{"revision": ada.draft(other.ID).Revision}, nil); !strings.Contains(got, "Sauna barrel. That is $3,200") {
		t.Errorf("it says %s", got)
	}
	if ada.home() != home {
		t.Error("she moved into something that she hasn't paid for")
	}
	p.money(ada, 1000)
	ada.buys(http.StatusOK, 3200, map[string]int{"hottub": 1, "sauna": 1})
	ada.makeHome(other.ID)
	if ada.home() != other.ID {
		t.Error("she paid, and still lives where she did")
	}

	// the lab is real once it is put there
	lab := with("jukebox")
	maps.Copy(lab["added"].([]any)[0].(map[string]any), map[string]any{"x": 22, "z": 4, "w": 1, "d": 1})
	ada.ask(http.StatusPaymentRequired, "PUT", "/api/lab", map[string]any{"data": lab}, nil)
	// and nobody sees what somebody else owns
	ben.ask(http.StatusNotFound, "GET", "/api/goods?home="+home, nil, nil)
	if raw := ada.ask(http.StatusOK, "GET", "/api/me/data", nil, nil); !strings.Contains(raw, "bought_for_the_home") {
		t.Error("what she bought isn't in what she can take along")
	}
}

// What a home comes with is part of it, and never costs anything.
func TestAHomeComesWithWhatIsInIt(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	p.enter("Host")
	ada := p.enter("Ada")
	ada.settle(0, 0)
	if came := ada.goods("").Came; len(came) == 0 {
		t.Error("what is in the starter home didn't come with it")
	}
	// one that is brought from a file
	form := formed(t, "Family house")
	form["things"] = append(form["things"].([]any), map[string]any{"level": "main", "kind": "hottub", "at": []int{0, 70}, "size": []int{6, 6, 3}, "turn": 0, "part": "today"})
	b := ada.brings(form)
	if g := ada.goods(b.ID); g.Came["hottub"] != 1 {
		t.Errorf("the hot tub of the file didn't come with it: %+v", g)
	}
	copied := ada.begin(b.ID, "A copy")
	if g := ada.goods(copied.ID); g.Came["hottub"] != 1 {
		t.Errorf("nor with its copy: %+v", g)
	}
	// and it is for no other home
	l := ada.furnish("", with("hottub"))
	ada.turnOn(http.StatusPaymentRequired, "", l.ID)
}

// Whoever goes for good leaves their home to those who live there, with what they bought for it.
func TestWhatWasBoughtStaysInAHomeThatIsHandedOn(t *testing.T) {
	aside(t)
	c := conf(t)
	c.Open = true
	p := start(t, c)
	p.enter("Host")
	ann, ben := p.signUp("Ann"), p.signUp("Ben")
	home := ann.bring(0)
	ann.takeIn(ben)
	p.money(ann, 5000)
	ann.buys(http.StatusOK, 2400, map[string]int{"hottub": 1})
	l := ann.furnish("", with("hottub"))
	ann.turnOn(http.StatusNoContent, "", l.ID)
	ann.ask(http.StatusOK, "POST", "/api/me/leave", map[string]string{"word": said + " A"}, nil)
	p.overdue(ann)
	soon(t, "nothing of hers is left", func() bool { return len(p.where(ann.id)) == 0 })
	if g := ben.goods(home); g.Came["hottub"] != 1 || g.Owned["hottub"] != 0 || !g.Mine {
		t.Errorf("the home he got has %+v", g)
	}
	ben.ask(http.StatusOK, "PUT", "/api/layouts/"+l.ID, map[string]any{"revision": l.Revision, "data": with("bed", "hottub")}, nil)
}
