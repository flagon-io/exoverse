package server

import (
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestAPlayersPage(t *testing.T) {
	aside(t)
	c := conf(t)
	if err := os.WriteFile(filepath.Join(c.Client, "players.html"), []byte("<title>the players</title>"), 0o600); err != nil {
		t.Fatal(err)
	}
	p := start(t, c)
	host, ann, ben := p.enter("Host"), p.enter("Ann"), p.enter("Ben")
	ann.settle(2, 0)
	for _, at := range []string{"/players", "/players/Ann", "/players/nobody-yet", "/players/by/quests"} {
		if got := ben.ask(http.StatusOK, "GET", at, nil, nil); !strings.Contains(got, "the players") {
			t.Errorf("%s is %s", at, got)
		}
	}
	earn := func(who *somebody, times int) {
		t.Helper()
		deeds := []any{}
		for range times {
			deeds = append(deeds, map[string]any{"do": "earn", "by": "parcel", "cash": 1})
		}
		who.ask(http.StatusOK, "POST", "/api/me/story", map[string]any{"id": "one page of theirs", "deeds": deeds}, nil)
	}
	earn(ann, 3)
	earn(ben, 1)

	var page Profile
	got := ben.ask(http.StatusOK, "GET", "/api/players/aNN", nil, &page)
	if page.Name != "Ann" || page.ID != ann.id || page.Since == 0 || page.Won == nil {
		t.Errorf("her page says %+v", page)
	}
	if n := page.Numbers["earned"]; n.N != 3 || n.Place != 1 || n.Of != 2 {
		t.Errorf("her wages are %+v", n)
	}
	// nobody reads there where she lives, where she is, or what she has
	for _, never := range []string{`"home"`, `"at"`, `"lots"`, `"cash"`, `"email"`, `"hatch"`, `"tie"`} {
		if strings.Contains(got, never) {
			t.Errorf("her page tells everybody %s: %s", never, got)
		}
	}
	best := func(who *somebody) (names string) {
		t.Helper()
		var all []Best
		who.ask(http.StatusOK, "GET", "/api/records/earned", nil, &all)
		for _, b := range all {
			names += b.Name + " "
		}
		return
	}
	if got := best(ben); got != "Ann Ben " {
		t.Errorf("the best are %s", got)
	}
	ben.ask(http.StatusNotFound, "GET", "/api/records/cash", nil, nil)
	ben.ask(http.StatusNotFound, "GET", "/api/players/Nobody", nil, nil)

	// two of whom one blocked the other don't find each other, in neither direction
	ann.ask(http.StatusNoContent, "PUT", "/api/blocks/"+ben.id, nil, nil)
	ben.ask(http.StatusNotFound, "GET", "/api/players/Ann", nil, nil)
	ann.ask(http.StatusNotFound, "GET", "/api/players/Ben", nil, nil)
	if a, b := best(ann), best(ben); a != "Ann " || b != "Ben " {
		t.Errorf("after that Ann sees %q and Ben %q", a, b)
	}
	// and whoever is shut out is on nobody's list
	host.types(http.StatusOK, "near", "/ban Ann 1h")
	if got := best(host); got != "Ben " {
		t.Errorf("with Ann banned the best are %q", got)
	}
}
