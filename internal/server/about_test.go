package server

import (
	"encoding/json/v2"
	"io"
	"maps"
	"net/http"
	"net/http/httptest"
	"os"
	"slices"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/accounts"
)

func TestTheVersionIsThatOfTheGame(t *testing.T) {
	raw, err := os.ReadFile("../../web/play/package.json")
	if err != nil {
		t.Fatal(err)
	}
	var p struct{ Version string }
	if err := json.Unmarshal(raw, &p, json.MatchCaseInsensitiveNames(true)); err != nil || p.Version != Version {
		t.Errorf("web/play/package.json says %q, and the server %q: %v", p.Version, Version, err)
	}
}

func TestWhatAServerSaysAboutItself(t *testing.T) {
	aside(t)
	c := conf(t)
	c.Name, c.MaxPlayers, c.Open, c.Site = "Sea Street", 2, true, "none"
	p := start(t, c)
	get := func(path, cookie string) (*http.Response, string) {
		t.Helper()
		q, _ := http.NewRequest("GET", p.url+path, nil)
		q.Header.Set("Origin", "https://elsewhere.invalid")
		if cookie != "" {
			q.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: cookie})
		}
		r, err := (&http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}).Do(q)
		if err != nil {
			t.Fatal(err)
		}
		defer r.Body.Close()
		raw, _ := io.ReadAll(r.Body)
		return r, string(raw)
	}
	ada, bob, cleo := p.enter("Ada"), p.enter("Bob"), p.enter("Cleo")
	r, said := get(aboutPath, "")
	if r.StatusCode != http.StatusOK || r.Header.Get("Access-Control-Allow-Origin") != "*" || r.Header.Get("Access-Control-Allow-Credentials") != "" || r.Header.Get("Set-Cookie") != "" {
		t.Errorf("%d with %v", r.StatusCode, r.Header)
	}
	// all there is in it. Whoever adds a word to it: it is for everybody, on any site
	var all map[string]any
	if err := json.Unmarshal([]byte(said), &all); err != nil {
		t.Fatal(err)
	}
	if want := map[string]any{"game": "exoverse", "name": "Sea Street", "version": Version, "players": 0., "room": 2., "open": true}; !maps.Equal(all, want) {
		t.Errorf("it says %v, not %v", all, want)
	}

	// who plays is a number, and the same for whoever is in
	for i, s := range []*somebody{ada, bob, cleo} {
		s.settle(i, 0)
	}
	a, b := ada.play(), bob.play()
	a.stand(t, 0)
	b.stand(t, 3)
	soon(t, "two are counted", func() bool { _, said = get(aboutPath, cleo.cookie); return strings.Contains(said, `"players":2`) })
	for _, secret := range []string{"Ada", "Bob", "Cleo", ada.id, bob.id, "30.002"} {
		if strings.Contains(said, secret) {
			t.Errorf("it gives away %q: %s", secret, said)
		}
	}

	// there is no room for a third, who hears why. A second page of somebody who is there needs none
	cleo.play().hear(t, "that it is full", func(m map[string]any) bool { return m["kind"] == "full" && m["count"] == 2. })
	bob.play().hear(t, "that they are in", func(m map[string]any) bool { return m["kind"] == "you" })

	// no other answer can be read from another site
	for _, path := range []string{"/", "/login", "/healthz", "/readyz", "/api/me", "/api/people", "/api/world", "/api/nothing", "/llms.txt", "/.well-known/oauth-protected-resource"} {
		if r, _ := get(path, ada.cookie); r.Header.Get("Access-Control-Allow-Origin") != "" && !strings.HasPrefix(path, "/.well-known/") {
			t.Errorf("%s can be read from anywhere", path)
		}
	}
	// a server without a website about it stays with itself
	if r, _ := get("/site", ""); r.Header.Get("Location") != "/" {
		t.Errorf("the logo leads to %q", r.Header.Get("Location"))
	}

	// whoever asks all the time is told to stop, in a way that their page can read
	for range 100 {
		if r, _ = get(aboutPath, ""); r.StatusCode != http.StatusOK {
			break
		}
	}
	if r.StatusCode != http.StatusTooManyRequests || r.Header.Get("Access-Control-Allow-Origin") != "*" {
		t.Errorf("after a hundred times it says %d with %v", r.StatusCode, r.Header)
	}
}

// Only where somebody chooses a server may a page ask other hosts anything, and there only that one address.
func TestOnlyPagesWithTheListAskOtherServers(t *testing.T) {
	game := &pages{Handler: http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { _, _ = io.WriteString(w, `<html lang="en">`) }), policy: policy}
	others := []string{"'self'", "http://*:*/api/server", "https://*:*/api/server"}
	for page, want := range map[string][]string{
		"/password_reset": {"'self'"}, "/confirm_email": {"'self'"}, "/credits": {"'self'"}, "/login": others, "/signup": others,
	} {
		w := httptest.NewRecorder()
		doorway(game, w, httptest.NewRequest("GET", page, nil), "http://127.0.0.1", "")
		p := sources(w.Header().Get("Content-Security-Policy"))
		if !slices.Equal(p["connect-src"], want) {
			t.Errorf("%s may ask %v, not %v", page, p["connect-src"], want)
		}
		if !slices.Equal(p["script-src"], []string{"'self'"}) || !slices.Equal(p["default-src"], []string{"'none'"}) {
			t.Errorf("%s has the policy %v", page, p)
		}
	}
}
