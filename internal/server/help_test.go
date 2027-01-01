package server

import (
	"net/http"
	"strconv"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/clients/homes"
)

// An admin takes a copy of what somebody works on, and puts it on their land when it is right. Nobody else can, and nothing gets lost.
func TestAnAdminHelpsWithAHome(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ada, ben := p.enter("Host"), p.enter("Ada"), p.enter("Ben")
	host.settle(0, 0)
	ada.settle(1, 0)
	ben.settle(3, 0)
	theirs := ada.brings(formed(t, "Family house"))
	tried := ada.brings(formed(t, "Bungalow"))
	ada.makeHome(theirs.ID)
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+theirs.ID, map[string]any{"revision": ada.draft(theirs.ID).Revision, "name": "Ours"}, nil)

	type look struct {
		Home  string
		Homes []struct {
			ID, Name     string
			Lives, Waits bool
		}
	}
	at := func(house int) map[string]any { return map[string]any{"at": along(house)} }
	copied := func(from string) string {
		t.Helper()
		var d struct{ ID string }
		host.ask(http.StatusCreated, "POST", "/api/help/"+ada.home()+"/copy", map[string]string{"from": from}, &d)
		return d.ID
	}

	// only admins, whatever it is
	ben.ask(http.StatusForbidden, "POST", "/api/help/look", at(1), nil)
	ben.ask(http.StatusForbidden, "POST", "/api/help/"+theirs.ID+"/copy", map[string]string{"from": theirs.ID}, nil)
	ben.ask(http.StatusForbidden, "PUT", "/api/help/"+theirs.ID, map[string]string{"draft": ben.home()}, nil)
	ada.ask(http.StatusForbidden, "PUT", "/api/help/"+theirs.ID, map[string]string{"draft": tried.ID}, nil)

	var l look
	if said := host.ask(http.StatusOK, "POST", "/api/help/look", at(1), &l); l.Home != theirs.ID || len(l.Homes) < 2 || !l.Homes[0].Lives || l.Homes[0].Name != "Ours" || strings.Contains(said, "Ada") {
		t.Fatalf("on her lot is %s", said)
	}
	host.ask(http.StatusNotFound, "POST", "/api/help/look", at(4), nil)
	host.ask(http.StatusNotFound, "GET", "/api/drafts/"+tried.ID, nil, nil) // not without the log
	host.ask(http.StatusNotFound, "POST", "/api/help/"+theirs.ID+"/copy", map[string]string{"from": ben.home()}, nil)

	// the one she lives in, with what she changed and hasn't put there yet
	form := formed(t, "Family house")
	form["name"], form["colors"].(map[string]any)["wall"] = "Ours", "#112233"
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+theirs.ID, map[string]any{"revision": ada.draft(theirs.ID).Revision, "form": form}, nil)
	mine := copied(theirs.ID)
	d := host.draft(mine)
	if d.Name != "Ours (Ada)" || d.Home || !strings.Contains(string(d.Plan), "#112233") || ada.draft(theirs.ID).By != "Ada" || d.By != "Ada" {
		t.Errorf("the copy is %s by %s", d.Name, d.By)
	}
	host.ask(http.StatusConflict, "POST", "/api/unclaimed", map[string]any{"at": along(4), "draft": mine, "quarters": 0}, nil)

	// back on her land as the same home, called what she calls it, and she can go back
	form["name"], form["colors"].(map[string]any)["wall"] = "Better", "#445566"
	host.ask(http.StatusOK, "PUT", "/api/drafts/"+mine, map[string]any{"revision": d.Revision, "form": form}, nil)
	before, _ := p.app.world.StandsAt(t.Context(), ada.id)
	host.ask(http.StatusNoContent, "PUT", "/api/help/"+theirs.ID, map[string]string{"draft": mine}, nil)
	after, _ := p.app.world.StandsAt(t.Context(), ada.id)
	if raw := ben.ask(http.StatusOK, "GET", "/api/world/0/0", nil, nil); !strings.Contains(raw, `"built":`) {
		t.Error("nobody’s browser hears that it was changed")
	}
	now := ada.draft(theirs.ID)
	if ada.home() != theirs.ID || now.Name != "Ours" || now.Ahead || now.By != "Ada" || !strings.Contains(string(now.Plan), "#445566") || before.Anchor != after.Anchor {
		t.Errorf("she lives in %+v", now)
	}
	var old []version
	ada.ask(http.StatusOK, "GET", "/api/drafts/"+theirs.ID+"/versions", nil, &old)
	kept := 0
	for _, v := range old {
		if v.Note == "Before an admin changed it" {
			kept = v.N
		}
	}
	if kept == 0 {
		t.Fatalf("what she had is gone: %+v", old)
	}
	ada.ask(http.StatusOK, "POST", "/api/drafts/"+theirs.ID+"/versions/"+strconv.Itoa(kept), map[string]int{"revision": now.Revision}, &now)
	if !strings.Contains(string(now.Plan), "#112233") {
		t.Error("she doesn’t get back what she had")
	}

	// furniture goes along, but nothing that she would have to pay for
	mine = copied(theirs.ID)
	host.turnOn(http.StatusNoContent, mine, host.furnish(mine, with("hottub")).ID)
	said := host.ask(http.StatusPaymentRequired, "PUT", "/api/help/"+theirs.ID, map[string]string{"draft": mine}, nil)
	if n := ada.draft(theirs.ID); !strings.Contains(said, "Not paid") || !strings.Contains(string(n.Plan), "#112233") || !n.Ahead {
		t.Errorf("refused with %s, and hers is changed", said)
	}
	host.turnOn(http.StatusNoContent, mine, host.furnish(mine, with("plant")).ID)
	host.ask(http.StatusNoContent, "PUT", "/api/help/"+theirs.ID, map[string]string{"draft": mine}, nil)
	if in, err := p.app.world.Inside.Furniture(t.Context(), theirs.ID); err != nil || !strings.Contains(string(in), "plant") {
		t.Errorf("it is furnished with %s: %v", in, err)
	}

	// a house from elsewhere on its plan is laid on the lot, and the one she had is a draft of hers
	aside := formed(t, "Bungalow")
	aside["buildings"].([]any)[0].(map[string]any)["at"] = []float64{200, 200}
	aside["site"] = map[string]any{"fencing": []any{}, "plants": []any{}, "fences": []any{}, "gates": []any{}, "solids": []any{}}
	own := host.brings(aside)
	host.ask(http.StatusNoContent, "PUT", "/api/help/"+theirs.ID, map[string]string{"draft": own.ID}, nil)
	if old, n := ada.draft(theirs.ID), ada.draft(ada.home()); n.ID == theirs.ID || n.ID == own.ID || old.Home || old.Placed || old.By != "Ada" || n.Credit.By != "Exoverse" {
		t.Errorf("she lives in %q by %q and %q, and had %+v", n.Name, n.By, n.Credit.By, old)
	}
	// one she never got to live in
	host.ask(http.StatusNoContent, "PUT", "/api/help/"+ada.home(), map[string]string{"draft": copied(tried.ID)}, nil)
	if n := ada.draft(ada.home()); strings.Contains(n.Name, "(") || n.By != "Ada" {
		t.Errorf("she lives in %q by %q", n.Name, n.By)
	}
	host.draft(own.ID) // the drafts stay
	host.ask(http.StatusConflict, "PUT", "/api/help/"+host.home(), map[string]string{"draft": own.ID}, nil)
	host.ask(http.StatusNotFound, "PUT", "/api/help/"+ada.home(), map[string]string{"draft": tried.ID}, nil)

	if log := host.ask(http.StatusOK, "GET", "/api/log", nil, nil); strings.Count(log, `"copy"`) != 3 || strings.Count(log, `"rebuild"`) != 5 || !strings.Contains(log, `"whom":"Ada"`) {
		t.Errorf("the log says %s", log)
	}
}

// A home can say which lot it is for. That finds the lot, and nobody but its owner ever reads it.
func TestAHomeKnowsItsAddress(t *testing.T) {
	aside(t)
	p := connecting(t)
	host, ada := p.enter("Host"), p.enter("Ada")
	ada.settle(1, 0)
	at := along(3)
	address := strconv.FormatFloat(at.Lat, 'f', 6, 64) + ", " + strconv.FormatFloat(at.Lon, 'f', 6, 64)
	form := formed(t, "Family house")
	form["address"] = " " + address + " "
	mine := host.brings(form)
	of := func(who *somebody, id string) string {
		for _, b := range who.all() {
			if b.ID == id {
				return b.Address
			}
		}
		return "none"
	}
	if got := of(host, mine.ID); got != address {
		t.Errorf("it is for %q", got)
	}
	if raw := host.ask(http.StatusOK, "GET", "/api/drafts/"+mine.ID, nil, nil); strings.Contains(raw, address) {
		t.Error("it is in the form, and so in every export")
	}
	host.ask(http.StatusBadRequest, "PUT", "/api/drafts/"+mine.ID, map[string]any{"revision": mine.Revision, "form": form}, nil)

	// the AI of an admin puts it there without a word about where, and isn't told
	ai := architect{p, p.introduce("App", home).in(host, "homes", "street").Access}
	if text := ai.does("get_home", map[string]any{"id": mine.ID}, nil); strings.Contains(text, address) {
		t.Error("the AI reads the address")
	}
	var stood struct{ ID string }
	ai.does("put_on_lot", map[string]any{"home": mine.ID}, &stood)
	var v homes.Around
	ai.does("look_at_street", map[string]any{"at": map[string]any{"lat": at.Lat, "lon": at.Lon}}, &v)
	if v.Lots[0].Home == nil || v.Lots[0].Home.ID != stood.ID {
		t.Errorf("on the lot is %+v", v.Lots[0].Home)
	}
	for _, raw := range []string{ada.ask(http.StatusOK, "GET", "/api/blueprints/"+stood.ID, nil, nil), ada.ask(http.StatusOK, "GET", "/api/blueprints", nil, nil), ada.ask(http.StatusOK, "GET", "/api/world/0/0", nil, nil)} {
		if strings.Contains(raw, address) {
			t.Error("somebody else is told the address")
		}
	}
	plain := cottage(t)
	var made struct{ ID, Seen string }
	ai.does("save_home", map[string]any{"home": plain, "own": true}, &made)
	ai.refused("put_on_lot", map[string]any{"home": made.ID}, "Give at")
	plain["address"] = address
	ai.does("save_home", map[string]any{"id": made.ID, "seen": made.Seen, "home": plain}, &made)
	if got := of(host, made.ID); got != address {
		t.Errorf("what the AI wrote is for %q", got)
	}

	// it stays with its owner when a copy goes to somebody else, and goes along when it is their own
	host.ask(http.StatusNoContent, "PUT", "/api/help/"+ada.home(), map[string]string{"draft": mine.ID}, nil)
	for _, b := range ada.all() {
		if b.Address != "" {
			t.Errorf("she got %q along with the home", b.Address)
		}
	}
	if got := of(host, host.begin(mine.ID, "Again").ID); got != address {
		t.Errorf("one's own copy is for %q", got)
	}
}
