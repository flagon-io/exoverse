package server

import (
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/config"
)

const given, chosen = "seven dusty lampshades", "a boat full of wasps"

// signs is what comes of signing in: the cookie, if there is one, and whether a letter went out instead.
func (p *place) signs(who, word string) (cookie string, letter bool) {
	p.t.Helper()
	r := p.post("/api/signin", map[string]string{"who": who, "password": word})
	if r.StatusCode != http.StatusNoContent && r.StatusCode != http.StatusOK {
		return "", false
	}
	if all := r.Cookies(); len(all) > 0 {
		return all[0].Value, false
	}
	return "", true
}

// Nobody is the host by being the first. Somebody at the terminal says who is, and that one chooses a password before anything else.
func TestTheHostIsMadeAtTheTerminal(t *testing.T) {
	aside(t)
	c := conf(t)
	c.Open = true
	p := start(t, c)
	r := p.post("/api/signup", map[string]string{"name": "First", "born": "1990-05-17", "email": "first@example.com", "password": given})
	first := &somebody{place: p, cookie: r.Cookies()[0].Value}
	var me Me
	first.ask(http.StatusOK, "GET", "/api/me", nil, &me)
	if me.Host || me.Admin {
		t.Fatalf("the first one is %+v", me)
	}

	who := p.app.Accounts()
	if _, _, err := who.Make(t.Context(), accounts.Making{Name: "Boss"}); err == nil {
		t.Error("an account without an address")
	}
	if _, _, err := who.Make(t.Context(), accounts.Making{Name: "Boss", Email: "nowhere"}); err == nil {
		t.Error("an account with an address that is none")
	}
	a, word, err := who.Make(t.Context(), accounts.Making{Name: "Boss", Email: "boss@example.com", Host: true})
	if err != nil || !a.Host || !a.Renew || a.Aged || len(word) < 20 {
		t.Fatalf("made %+v: %v", a, err)
	}
	cookie, _ := p.signs("boss", word)
	boss := &somebody{place: p, cookie: cookie}
	me = Me{}
	boss.ask(http.StatusOK, "GET", "/api/me", nil, &me)
	if !me.Renew || me.Host || me.Email != "" {
		t.Errorf("before choosing a password they hear %+v", me)
	}
	// nothing else works, not even what goes before the question about their age
	for path, method := range map[string]string{"/api/people": "GET", "/api/me/data": "GET", "/api/me/born": "POST", "/api/me/leave": "POST", "/api/me/login": "PUT", "/api/pairings": "POST", "/api/save": "GET", "/api/stream": "GET", "/api/world": "GET", "/api/connect": "GET"} {
		if got := boss.status(method, path); got != http.StatusForbidden && got != http.StatusNotFound && got != http.StatusMethodNotAllowed {
			t.Errorf("%s %s answers %d", method, path, got)
		}
	}
	if got := boss.status("GET", "/api/play"); got != http.StatusForbidden {
		t.Errorf("the line of the game answers %d", got)
	}
	for _, no := range []string{"short", word, "boss@example.com", "1234567890"} {
		boss.ask(http.StatusUnprocessableEntity, "POST", "/api/me/password", map[string]string{"password": no}, nil)
	}
	boss.ask(http.StatusNoContent, "POST", "/api/me/password", map[string]string{"password": chosen}, nil)
	me = Me{}
	boss.ask(http.StatusOK, "GET", "/api/me", nil, &me)
	if me.Renew || !me.Host || !me.Ask {
		t.Errorf("afterwards they are %+v", me)
	}
	boss.ask(http.StatusConflict, "POST", "/api/me/password", map[string]string{"password": given}, nil) // that was once
	if c, _ := p.signs("boss", word); c != "" {
		t.Error("the one from the terminal still works")
	}
	if c, _ := p.signs("boss", chosen); c == "" {
		t.Error("their own doesn't work")
	}

	// whoever lost theirs is given another, and keeps everything. And there is never a second host
	b, again, err := who.Make(t.Context(), accounts.Making{Name: "first", Host: true})
	if err != nil || b.Name != "First" || again == word {
		t.Fatalf("%+v, %v", b, err)
	}
	first.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
	if c, _ := p.signs("first", given); c != "" {
		t.Error("the old password still works")
	}
	if h, err := who.Host(t.Context()); err != nil || h.ID != b.ID {
		t.Errorf("the host is %+v, %v", h, err)
	}
}

// Passwords may have got out, so everybody has to choose another. Whoever knows an old one must not be able to.
func TestOldPasswordsStopCounting(t *testing.T) {
	smtp, got := letterbox(t)
	p, a, c := running(t, func(c *config.Config) {
		c.Open, c.SMTP, c.MailFrom, c.PublicURL = true, smtp, "noreply@example.com", "http://localhost:3000"
	})
	c.pass = a.pass("host@example.com", nil)
	host := p.enter("Host")
	host.login("host@example.com", true)
	up := func(name string) *somebody {
		t.Helper()
		r := p.post("/api/signup", map[string]string{"name": name, "born": "1990-05-17", "email": name + "@example.com", "password": given})
		if r.StatusCode != http.StatusNoContent {
			t.Fatal(name, r.StatusCode)
		}
		s := &somebody{place: p, cookie: r.Cookies()[0].Value}
		var me Me
		s.ask(http.StatusOK, "GET", "/api/me", nil, &me)
		s.id = me.ID
		return s
	}
	code := func(at string) string {
		t.Helper()
		for {
			select {
			case l := <-got:
				if _, after, ok := strings.Cut(l, at+"#code="); ok {
					return strings.Fields(after)[0]
				}
			case <-time.After(5 * time.Second):
				t.Fatal("no letter came")
			}
		}
	}
	ann := up("ann")
	p.post("/api/email/confirm", map[string]string{"code": code("/confirm_email")})
	ben := up("ben") // who never opened the letter
	code("/confirm_email")
	guest := p.enter("Guest") // and one who came by a link

	// one alone
	c.ask(http.StatusNoContent, "POST", "/api/players/"+ann.id+"/renew", nil, nil)
	ann.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
	ben.ask(http.StatusOK, "GET", "/api/me", nil, nil)
	c.ask(http.StatusUnprocessableEntity, "POST", "/api/players/"+guest.id+"/renew", nil, nil)
	var file struct{ Renew bool }
	c.ask(http.StatusOK, "GET", "/api/players/"+ann.id, nil, &file)
	if !file.Renew {
		t.Error("the console doesn't say so")
	}

	// her address is confirmed, so the old password only has a letter go there, and a wrong one not even that
	if cookie, letter := p.signs("ann", "not the password"); cookie != "" || letter {
		t.Error("a wrong password does something")
	}
	if cookie, letter := p.signs("ann", given); cookie != "" || !letter {
		t.Fatal("the old password still lets somebody in")
	}
	key := code("/password_reset/new")
	if r := p.post("/api/password/reset", map[string]string{"code": key, "password": given}); r.StatusCode != http.StatusUnprocessableEntity {
		t.Errorf("the old one was taken again: %d", r.StatusCode)
	}
	if r := p.post("/api/password/reset", map[string]string{"code": key, "password": chosen}); r.StatusCode != http.StatusNoContent {
		t.Errorf("the letter doesn't work: %d", r.StatusCode)
	}
	if cookie, _ := p.signs("ann", chosen); cookie == "" {
		t.Error("she isn't let in with the new one")
	}

	// everybody, and only if the host means it
	c.ask(http.StatusBadRequest, "POST", "/api/renew", map[string]string{"sure": "yes"}, nil)
	var out struct{ Many int }
	c.ask(http.StatusOK, "POST", "/api/renew", map[string]string{"sure": "everybody"}, &out)
	if out.Many != 3 {
		t.Errorf("%d have to, not 3", out.Many)
	}
	for _, s := range []*somebody{host, ben} {
		s.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
	}
	guest.ask(http.StatusOK, "GET", "/api/me", nil, nil) // without a password there is none that could be known
	cookie, _ := p.signs("ben", given)
	ben.cookie = cookie
	ben.ask(http.StatusForbidden, "GET", "/api/people", nil, nil)
	ben.ask(http.StatusNoContent, "POST", "/api/me/password", map[string]string{"password": chosen}, nil)
	ben.ask(http.StatusOK, "GET", "/api/people", nil, nil)
	c.ask(http.StatusOK, "GET", "/api/me", nil, nil) // the console has a door of its own

	// an admin can't ask it of the host, nor of everybody
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE accounts.accounts SET admin = true WHERE id = $1", ann.id); err != nil {
		t.Fatal(err)
	}
	c.pass = a.pass("ann@example.com", nil)
	c.ask(http.StatusForbidden, "POST", "/api/players/"+host.id+"/renew", nil, nil)
	c.ask(http.StatusForbidden, "POST", "/api/renew", map[string]string{"sure": "everybody"}, nil)
	c.ask(http.StatusNoContent, "POST", "/api/players/"+ben.id+"/renew", nil, nil)
}

// status is what a request is answered with, whatever that is.
func (s *somebody) status(method, path string) int {
	s.t.Helper()
	r, _ := http.NewRequestWithContext(s.t.Context(), method, s.url+path, strings.NewReader("{}"))
	r.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: s.cookie})
	r.Header.Set("Content-Type", "application/json")
	r.Header.Set("Origin", s.url)
	got, err := http.DefaultClient.Do(r)
	if err != nil {
		s.t.Fatal(err)
	}
	_ = got.Body.Close()
	return got.StatusCode
}
