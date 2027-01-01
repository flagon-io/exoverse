package server

import (
	"net/http"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/clients/homes"
)

// Anybody reports a home, without hearing whose it is. An admin takes it off the street: a starter stands there, and nobody lives in the
// other one until an admin lets them.
func TestAHomeIsReportedAndTakenOffTheStreet(t *testing.T) {
	p, a, in := running(t)
	host, ada, ben := p.enter("Host"), p.enter("Ada"), p.enter("Ben")
	host.login("host@example.com", true)
	in.pass = a.pass("host@example.com", nil)
	host.settle(0, 0)
	ada.settle(1, 0)
	ben.settle(3, 0)
	rude := ada.brings(formed(t, "Family house")).ID
	ada.makeHome(rude)

	about := func(house int) map[string]any { return map[string]any{"at": along(house), "why": "It is rude"} }
	if said := ben.ask(http.StatusNoContent, "POST", "/api/reports", about(1), nil); said != "" {
		t.Errorf("whoever reports it hears %s", said)
	}
	if said := ben.ask(http.StatusNotFound, "POST", "/api/reports", about(4), nil); strings.Contains(said, "Ada") {
		t.Errorf("of an empty lot they hear %s", said)
	}
	ada.ask(http.StatusUnprocessableEntity, "POST", "/api/reports", about(1), nil)
	ben.ask(http.StatusBadRequest, "POST", "/api/reports", map[string]any{"at": along(1), "why": " "}, nil)

	var all []struct{ Who, Whom, Home, Why string }
	in.ask(http.StatusOK, "GET", "/api/reports", nil, &all)
	if len(all) != 1 || all[0].Who != "Ben" || all[0].Whom != "Ada" || all[0].Home != rude || all[0].Why != "It is rude" {
		t.Fatalf("reported is %+v", all)
	}
	lot := func() (l homes.Taken) {
		t.Helper()
		in.ask(http.StatusOK, "GET", "/api/lots/"+rude, nil, &l)
		return
	}
	if l := lot(); l.Who != ada.id || l.Home == nil || l.Home.ID != rude || len(l.Barred) != 0 {
		t.Fatalf("the home that was reported is on %+v", l)
	}

	in.ask(http.StatusConflict, "POST", "/api/homes/"+host.home()+"/bar", map[string]string{}, nil)
	in.ask(http.StatusNotFound, "POST", "/api/homes/"+ada.id+"/bar", map[string]string{}, nil)
	in.ask(http.StatusNotFound, "POST", "/api/homes/"+rude+"/unbar", nil, nil)
	in.ask(http.StatusNoContent, "POST", "/api/homes/"+rude+"/bar", map[string]string{"why": "Not on this street"}, nil)
	if now := ada.home(); now == rude {
		t.Fatal("she still lives in it")
	}
	var me struct{ Household struct{ Barred int } }
	if ada.ask(http.StatusOK, "GET", "/api/me", nil, &me); me.Household.Barred != 1 {
		t.Error("her game doesn’t hear of it")
	}
	if l := lot(); l.Home == nil || l.Home.ID != ada.home() || len(l.Barred) != 1 || l.Barred[0].ID != rude || l.Barred[0].Why != "Not on this street" {
		t.Errorf("after that her lot is %+v, %+v", l.Home, l.Barred)
	}
	why := func(id string) *string {
		t.Helper()
		var mine []struct {
			ID     string
			Barred *string
		}
		ada.ask(http.StatusOK, "GET", "/api/blueprints", nil, &mine)
		for _, b := range mine {
			if b.ID == id {
				return b.Barred
			}
		}
		t.Fatalf("%s isn’t in her Editor", id)
		return nil
	}
	if w := why(rude); w == nil || *w != "Not on this street" {
		t.Error("she isn’t told why")
	}
	if why(ada.home()) != nil {
		t.Error("the starter is off the street as well")
	}

	// neither it nor a copy of it can be lived in
	again := func(want int, id string) {
		t.Helper()
		ada.ask(want, "POST", "/api/drafts/"+id+"/home", map[string]int{"revision": ada.draft(id).Revision}, nil)
	}
	again(http.StatusConflict, rude)
	var copied struct{ ID string }
	ada.ask(http.StatusCreated, "POST", "/api/drafts", map[string]string{"from": rude}, &copied)
	if why(copied.ID) == nil {
		t.Error("a copy of it may stand there")
	}
	again(http.StatusConflict, copied.ID)
	in.ask(http.StatusNoContent, "POST", "/api/homes/"+rude+"/unbar", nil, nil)
	again(http.StatusNoContent, rude)
	if ada.home() != rude {
		t.Error("she may live in it again, and doesn’t")
	}
}
