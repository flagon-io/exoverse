package server

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"maps"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/coder/websocket"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/config"
	"github.com/flagon-io/exoverse/internal/database/testdb"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/secret"
)

// The whole server, the way a client meets it.

// somewhere at sea, so that no home is given away
var sea = geo.LatLon{Lat: 10.001, Lon: -30.002}

// flat is a map of the sea with a row of houses along a street, and services that know nothing else. at: where along the street the
// houses begin, in feet from the corner of the tile, if not where they usually do.
func flat(t testing.TB, at ...float64) string { return town(t, nil, at...) }

// outlined is a building on that map.
func outlined(id int, tags map[string]string, q []geo.Point) map[string]any {
	a, at := geo.TileOf(sea).Frame(0), []geo.LatLon{}
	for _, p := range append(slices.Clone(q), q[0]) {
		at = append(at, a.ToEarth(p))
	}
	return map[string]any{"type": "way", "id": id, "tags": tags, "geometry": at}
}

// town is the same with more on it.
func town(t testing.TB, more []any, at ...float64) string {
	if len(at) == 0 {
		for i := range 8 {
			at = append(at, 100+float64(i)*110)
		}
	}
	a := geo.TileOf(sea).Frame(0)
	line := func(id int, tags map[string]string, points ...geo.Point) map[string]any {
		at := []geo.LatLon{}
		for _, p := range points {
			at = append(at, a.ToEarth(p))
		}
		return map[string]any{"type": "way", "id": id, "tags": tags, "geometry": at}
	}
	all := []any{line(1, map[string]string{"highway": "residential", "name": "Sea Street"}, geo.Point{0, 600}, geo.Point{max(1200, at[len(at)-1]+300), 600})}
	for i, x := range at {
		all = append(all, line(10+i, map[string]string{"building": "house"}, append(geo.Rect(x, 500, 50, 40), geo.Point{x, 500})...))
	}
	raw, err := json.Marshal(map[string]any{"elements": append(all, more...)})
	if err != nil {
		t.Fatal(err)
	}
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/map" {
			_, _ = w.Write(raw)
			return
		}
		http.Error(w, "no", http.StatusNotFound)
	}))
	t.Cleanup(s.Close)
	return s.URL
}

type place struct {
	t    *testing.T
	url  string
	app  *App
	conf config.Config
	// more: the other servers that answer under this address
	more []*App
}

// mark looks who is at home, on every server.
func (p *place) mark() {
	for _, a := range append(p.more, p.app) {
		a.play.Mark()
	}
}

// data is a folder that goes away afterwards. A map may still be on its way into it when the server has stopped.
func data(t testing.TB) string {
	d, err := os.MkdirTemp("", "exoverse")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { soon(t, "the folder is gone", func() bool { return os.RemoveAll(d) == nil }) })
	return d
}

func conf(t testing.TB) config.Config {
	t.Helper()
	db, out, folder := testdb.URL(t), flat(t), t.TempDir()
	if err := os.WriteFile(filepath.Join(folder, "index.html"), []byte("<title>the game</title>"), 0o600); err != nil {
		t.Fatal(err)
	}
	for name, page := range map[string]string{"login.html": `<html lang="en"><title>the door</title><meta property="og:image" content="http://exoverse.invalid/opengraph-image.jpg">`, "opengraph-image.jpg": "a picture", "signup.html": `<html lang="en"><title>the form</title>`, "signup.txt": "parts", "settings.html": "settings", "_next/static/plan.js": "let plan"} {
		if err := errors.Join(os.MkdirAll(filepath.Dir(filepath.Join(folder, name)), 0o700), os.WriteFile(filepath.Join(folder, name), []byte(page), 0o600)); err != nil {
			t.Fatal(err)
		}
	}
	c := config.Config{Roles: "all", Site: "https://exoverse.invalid", DatabaseURL: testdb.Pooled(t, db), DatabaseDirect: db, DatabaseMost: 6, DataDir: data(t), Client: folder, Shutdown: 5 * time.Second, LogFormat: "text"}
	c.Sources.Flights = "none"
	c.Sources.Overpass, c.Sources.Canopy, c.Sources.Terrain, c.Sources.Lidar, c.Sources.Weather, c.Sources.Orbits, c.Sources.Search, c.Sources.Vector = out+"/map", out, out, out, out, out, out, out
	return c
}

// seats is how many tests may run at once. Each has servers of its own, and they share one Postgres, which has a hundred connections.
var seats = make(chan struct{}, 6)

// aside lets a test run beside others. Not for those that change what all of them share, as the ones of the telemetry do.
func aside(t *testing.T) {
	t.Helper()
	t.Parallel()
	n := 1
	if shape == "parts" || shape == "twice" {
		n = 2 // more programs for each
	}
	together.Lock() // or two that want two each could wait for the other
	for range n {
		seats <- struct{}{}
	}
	together.Unlock()
	t.Cleanup(func() {
		for range n {
			<-seats
		}
	})
}

var together sync.Mutex

// start runs a server until the test is over, and fails if it doesn't end the way it should.
func start(t *testing.T, c config.Config) *place {
	t.Helper()
	if c.Roles == "all" && c.ClusterPort == 0 && !c.Split() {
		switch shape {
		case "parts":
			return apart(t, c)
		case "twice":
			return twice(t, c)
		}
	}
	return alone(t, c)
}

// logs is where the servers of a test write.
var logs slog.Handler = slog.DiscardHandler

// alone runs one program.
func alone(t *testing.T, c config.Config) *place {
	t.Helper()
	line, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	c.Addr = line.Addr().String()
	ctx, stop := context.WithCancel(context.Background())
	a, err := New(ctx, c, slog.New(logs))
	if err != nil {
		stop()
		_ = line.Close()
		t.Fatal(err)
	}
	a.line = line // kept open all the while, or somebody else could take the port
	over := make(chan error, 1)
	go func() { over <- a.Serve(ctx) }()
	t.Cleanup(func() {
		http.DefaultClient.CloseIdleConnections() // the server waits a while for those that never asked anything
		stop()
		if err := <-over; err != nil {
			t.Error(err)
		}
		a.Close()
	})
	p := &place{t: t, url: "http://" + c.Addr, app: a, conf: c}
	soon(t, "the server is up", func() bool {
		r, err := http.Get(p.url + "/readyz")
		if err != nil {
			return false
		}
		_ = r.Body.Close()
		return r.StatusCode == http.StatusOK
	})
	return p
}

// soon waits for something that takes a moment.
func soon(t testing.TB, what string, is func() bool) {
	t.Helper()
	for end := time.Now().Add(10 * time.Second); time.Now().Before(end); time.Sleep(20 * time.Millisecond) {
		if is() {
			return
		}
	}
	t.Fatalf("it never came to it that %s", what)
}

// somebody is a browser that is in.
type somebody struct {
	*place
	cookie string
	id     string
}

func (p *place) enter(name string) *somebody {
	p.t.Helper()
	ctx := context.Background()
	host, err := p.app.who.Host(ctx)
	if err != nil {
		p.t.Fatal(err)
	}
	var a *accounts.Account
	if host != nil || p.app.cfg.Admin != "" {
		a, err = p.app.who.Add(ctx, name)
	} else if a, _, err = p.app.who.Make(ctx, accounts.Making{Name: name, Email: "first@example.com", Host: true}); err == nil {
		// as if they had chosen their password long ago, and came by a link
		_, err = p.app.db.Q(ctx).Exec(ctx, "UPDATE accounts.accounts SET aged = true, renew = false WHERE id = $1", a.ID)
		if err == nil {
			_, err = p.app.db.Q(ctx).Exec(ctx, "DELETE FROM accounts.logins WHERE account = $1", a.ID)
		}
	}
	if err != nil {
		p.t.Fatal(err)
	}
	c, err := p.app.who.Enter(ctx, a.ID, "Test")
	if err != nil {
		p.t.Fatal(err)
	}
	return &somebody{p, c, a.ID}
}
func (s *somebody) at(p *place) *somebody { return &somebody{p, s.cookie, s.id} }

// ask asks, and reads the answer into out, if there is one to read it into. It has to be the status that was expected.
func (s *somebody) ask(want int, method, path string, body, out any) string {
	s.t.Helper()
	var in io.Reader
	kind := "application/json"
	switch b := body.(type) {
	case nil:
	case []byte:
		in, kind = bytes.NewReader(b), "video/mp4"
	default:
		raw, err := json.Marshal(b)
		if err != nil {
			s.t.Fatal(err)
		}
		in = bytes.NewReader(raw)
	}
	r, err := http.NewRequest(method, s.url+path, in)
	if err != nil {
		s.t.Fatal(err)
	}
	r.Header.Set("Content-Type", kind)
	if s.cookie != "" {
		r.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: s.cookie})
	}
	got, err := http.DefaultClient.Do(r)
	if err != nil {
		s.t.Fatal(err)
	}
	defer got.Body.Close()
	raw, err := io.ReadAll(got.Body)
	if err != nil {
		s.t.Fatal(err)
	}
	if got.StatusCode != want {
		s.t.Fatalf("%s %s: %d, want %d: %.300s", method, path, got.StatusCode, want, raw)
	}
	if out != nil {
		if err := json.Unmarshal(raw, out, json.MatchCaseInsensitiveNames(true)); err != nil {
			s.t.Fatalf("%s %s: %v in %.300s", method, path, err, raw)
		}
	}
	return string(raw)
}

// settle moves into a house on the street of the map, in a starter home.
func (s *somebody) settle(house, quarters int) {
	s.t.Helper()
	s.ask(http.StatusOK, "POST", "/api/settle", map[string]any{"at": along(house), "plan": "starter", "quarters": quarters}, nil)
}

// along is in the middle of a house on that street.
func along(house int) geo.LatLon {
	return geo.TileOf(sea).Frame(0).ToEarth(geo.Point{125 + float64(house)*110, 520})
}

func TestTheDoor(t *testing.T) {
	aside(t)
	c := conf(t)
	c.Site = "https://example.com"
	p := start(t, c)
	nobody := &somebody{place: p}
	browser := &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	leads := func(cookie, from, to string) {
		t.Helper()
		q, _ := http.NewRequest("GET", p.url+from, nil)
		if cookie != "" {
			q.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: cookie})
		}
		if r, err := browser.Do(q); err != nil || r.Header.Get("Location") != to {
			t.Errorf("%s leads to %q, not %q: %v", from, r.Header.Get("Location"), to, err)
		}
	}
	leads("", "/", "/login")
	leads("", "/site", "https://example.com")
	leads("", "/settings", "/login?return_to=%2Fsettings")
	leads("", "/plan.json?a=1&b=2", "/login?return_to=%2Fplan.json%3Fa%3D1%26b%3D2")
	if page := nobody.ask(http.StatusOK, "GET", "/login", nil, nil); !strings.Contains(page, "the door") {
		t.Errorf("somebody at the door saw %q", page)
	}
	// nobody gets in here without an invitation, and the page knows
	if page := nobody.ask(http.StatusOK, "GET", "/signup", nil, nil); !strings.Contains(page, `<html data-closed="" lang="en">`) {
		t.Errorf("somebody new saw %q", page)
	}
	// a link that is sent to somebody brings a picture, by its whole address
	if page := nobody.ask(http.StatusOK, "GET", "/login", nil, nil); !strings.Contains(page, `content="`+p.url+`/opengraph-image.jpg"`) {
		t.Errorf("the card for a link says %q", page)
	}
	nobody.ask(http.StatusOK, "GET", "/opengraph-image.jpg", nil, nil)
	nobody.ask(http.StatusOK, "GET", "/signup.txt", nil, nil)
	nobody.ask(http.StatusOK, "GET", "/_next/static/plan.js", nil, nil) // what the door is made of
	nobody.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)

	host := p.enter("Host")
	if page := host.ask(http.StatusOK, "GET", "/", nil, nil); !strings.Contains(page, "the game") {
		t.Errorf("the host saw %q", page)
	}
	// whoever is in has no use for the form, and goes nowhere but to a page of ours
	for from, to := range map[string]string{"/login": "/", "/signup": "/", "/password_reset": "/account/password", "/login?return_to=%2Fsettings%3Fa%3D1": "/settings?a=1", "/login?return_to=https%3A%2F%2Fexample.com": "/", "/login?return_to=%2F%2Fexample.com": "/", "/login?return_to=%2F%5Cexample.com": "/", "/login?return_to=%2Flogin": "/", "/login?return_to=%2Findex.txt%3F_rsc%3Dabc": "/", "/login?return_to=%2Fsettings.txt%3F_rsc%3Dabc": "/settings", "/login?return_to=%2Fsettings%2F__next._tree.txt": "/settings", "/login?return_to=%2F%2Fexample.com%2Fa.txt": "/"} {
		leads(host.cookie, from, to)
	}
	// an invitation works once, and looking at it doesn't use it up
	var made struct{ Links []struct{ URL string } }
	host.ask(http.StatusCreated, "POST", "/api/pairings", map[string]bool{"friend": true}, &made)
	_, code, _ := strings.Cut(made.Links[0].URL, "/pair/")
	if r, err := browser.Get(p.url + "/pair/" + code); err != nil || r.Header.Get("Location") != "/signup#invite="+code {
		t.Fatalf("the invitation leads to %v, %v", r, err)
	}
	in := map[string]string{"name": "Friend", "born": "1990-05-17", "email": "friend@example.com", "password": "a boat full of bees", "invite": code}
	// a username is one word that anybody can type
	for _, name := range []string{"Two Words", "a@b", "x", "-dash", "Ünal", "waytoolongtobeausernamehere"} {
		wrong := maps.Clone(in)
		wrong["name"] = name
		nobody.ask(http.StatusUnprocessableEntity, "POST", "/api/signup", wrong, nil)
	}
	// and nobody comes in, or calls themselves later, what could be taken for whoever looks after this world
	for _, name := range []string{"Admin", "4dm1n", "the-admin", "Site_Admin2", "Moderator", "ExoverseTeam", "Support", "H0st", "h_ost"} {
		posing := maps.Clone(in)
		posing["name"] = name
		nobody.ask(http.StatusConflict, "POST", "/api/signup", posing, nil)
	}
	uninvited := maps.Clone(in)
	delete(uninvited, "invite")
	nobody.ask(http.StatusForbidden, "POST", "/api/signup", uninvited, nil)
	r := p.post("/api/signup", in)
	if r.StatusCode != http.StatusNoContent || len(r.Cookies()) != 1 || !r.Cookies()[0].HttpOnly {
		t.Fatalf("came in with %d and %v", r.StatusCode, r.Cookies())
	}
	in["name"], in["email"] = "Another", "another@example.com"
	if r := p.post("/api/signup", in); r.StatusCode != http.StatusGone {
		t.Errorf("an invitation worked twice: %d", r.StatusCode)
	}
	// a link for a browser of one's own
	host.ask(http.StatusCreated, "POST", "/api/pairings", map[string]bool{"friend": false}, &made)
	_, code, _ = strings.Cut(made.Links[0].URL, "/pair/")
	for i, want := range []int{1, 0} {
		got, err := browser.PostForm(p.url+"/pair/"+code, nil)
		if err != nil {
			t.Fatal(err)
		}
		_ = got.Body.Close()
		if len(got.Cookies()) != want {
			t.Errorf("link, time %d: %v", i+1, got.Cookies())
		}
	}
	friend := &somebody{place: p, cookie: r.Cookies()[0].Value}
	var me Me
	friend.ask(http.StatusOK, "GET", "/api/me", nil, &me)
	if me.Name != "Friend" || me.Host || me.God || me.Of != "Host" {
		t.Errorf("they are %+v", me)
	}
	friend.ask(http.StatusForbidden, "GET", "/api/save", nil, nil)

	friend.ask(http.StatusConflict, "PATCH", "/api/me", map[string]string{"name": "Admin"}, nil)
	friend.ask(http.StatusConflict, "PATCH", "/api/me", map[string]string{"name": "H0ST"}, nil)
	friend.ask(http.StatusNoContent, "PATCH", "/api/me", map[string]string{"name": "Badminton"}, nil)
	friend.ask(http.StatusNoContent, "PATCH", "/api/me", map[string]string{"name": "Friend"}, nil)
	host.ask(http.StatusNoContent, "PATCH", "/api/me", map[string]string{"name": "Admin"}, nil)
	host.ask(http.StatusNoContent, "PATCH", "/api/me", map[string]string{"name": "Host"}, nil)

	// other sites ask for nothing in their name
	q, _ := http.NewRequest("PATCH", p.url+"/api/me", strings.NewReader(`{"name":"Fool"}`))
	q.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: friend.cookie})
	q.Header.Set("Origin", "http://elsewhere.test")
	if r, err := http.DefaultClient.Do(q); err != nil || r.StatusCode != http.StatusForbidden {
		t.Errorf("another site got %v, %v", r, err)
	}
	// and who was shown out is out
	host.ask(http.StatusNoContent, "DELETE", "/api/people/"+me.ID, nil, nil)
	friend.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
}

// post asks as nobody, and shows the whole answer.
func (p *place) post(path string, body any) *http.Response {
	p.t.Helper()
	raw, err := json.Marshal(body)
	if err != nil {
		p.t.Fatal(err)
	}
	r, err := http.Post(p.url+path, "application/json", bytes.NewReader(raw))
	if err != nil {
		p.t.Fatal(err)
	}
	_ = r.Body.Close()
	return r
}

// letterbox is a mail server that shows what it gets.
func letterbox(t *testing.T) (address string, got chan string) {
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = l.Close() })
	got = make(chan string, 20)
	go func() {
		for {
			c, err := l.Accept()
			if err != nil {
				return
			}
			go func() {
				defer c.Close()
				say := func(s string) { _, _ = io.WriteString(c, s+"\r\n") }
				in := bufio.NewScanner(c)
				say("220 here")
				for in.Scan() {
					switch word, _, _ := strings.Cut(in.Text(), " "); word {
					case "DATA":
						say("354 go on")
						var all strings.Builder
						for in.Scan() && in.Text() != "." {
							all.WriteString(in.Text() + "\n")
						}
						got <- all.String()
						say("250 thanks")
					case "QUIT":
						say("221 bye")
						return
					default:
						say("250 fine")
					}
				}
			}()
		}
	}()
	return "smtp://" + l.Addr().String(), got
}

func TestSomebodyMakesAnAccountAndLosesThePassword(t *testing.T) {
	aside(t)
	c := conf(t)
	c.Open, c.MailFrom = true, "Exoverse <noreply@example.com>"
	var mail chan string
	c.SMTP, mail = letterbox(t)
	p := start(t, c)
	nobody := &somebody{place: p}
	var told []string // the letters without a link
	code := func(kind string) string {
		t.Helper()
		for {
			select {
			case l := <-mail:
				if _, after, ok := strings.Cut(l, p.url+map[string]string{"confirm": "/confirm_email", "reset": "/password_reset/new"}[kind]+"#code="); ok && strings.Contains(l, "To: ") {
					return strings.Fields(after)[0]
				}
				told = append(told, l)
			case <-time.After(10 * time.Second):
				t.Fatalf("no letter with a link to %s came", kind)
				return ""
			}
		}
	}
	as := func(r *http.Response, want int) *somebody {
		t.Helper()
		if r.StatusCode != want {
			t.Fatalf("got %d, want %d", r.StatusCode, want)
		}
		if len(r.Cookies()) == 0 {
			return nil
		}
		return &somebody{place: p, cookie: r.Cookies()[0].Value}
	}
	const word = "a boat full of bees"
	up := func(name, email, password string) *http.Response {
		return p.post("/api/signup", map[string]string{"name": name, "born": "1990-05-17", "email": email, "password": password})
	}
	as(up("Ada", "not an address", word), http.StatusUnprocessableEntity)
	as(up("Ada", "ada@example.com", "short"), http.StatusUnprocessableEntity)
	as(up("ada@home", "ada@example.com", word), http.StatusUnprocessableEntity)
	ada := as(up("Ada", "Ada@example.com", word), http.StatusNoContent)
	as(up("ADA", "other@example.com", word), http.StatusConflict)
	var me Me
	ada.ask(http.StatusOK, "GET", "/api/me", nil, &me)
	if me.Name != "Ada" || me.Email != "Ada@example.com" || me.Confirmed || me.Host {
		t.Errorf("she is %+v", me)
	}
	// being the first makes nobody the host, so that is done for her
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE accounts.accounts SET host = true WHERE id = $1", me.ID); err != nil {
		t.Fatal(err)
	}
	first := code("confirm")
	as(p.post("/api/email/confirm", map[string]string{"code": first}), http.StatusNoContent)
	as(p.post("/api/email/confirm", map[string]string{"code": first}), http.StatusGone)
	ada.ask(http.StatusOK, "GET", "/api/me", nil, &me)
	if !me.Confirmed {
		t.Error("her address is not confirmed")
	}
	as(up("Eve", "ada@EXAMPLE.com", word), http.StatusConflict)

	in := func(who, password string) *http.Response {
		return p.post("/api/signin", map[string]string{"who": who, "password": password})
	}
	as(in("ada", word), http.StatusNoContent)
	as(in("ada@example.com", word), http.StatusNoContent)
	as(in("ada", "a boat full of wasps"), http.StatusUnauthorized)
	as(in("nobody", word), http.StatusUnauthorized)

	// there is no telling who has an account
	as(p.post("/api/password/forgot", map[string]string{"email": "nobody@example.com"}), http.StatusNoContent)
	as(p.post("/api/password/forgot", map[string]string{"email": "ada@example.com"}), http.StatusNoContent)
	reset := code("reset")
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "INSERT INTO agent.agents (id, account, name, client, host, resource, may) VALUES ($1, $2, 'Robot', 'app', '', 'https://example.com/mcp', '{look}')", secret.ID(), me.ID); err != nil {
		t.Fatal(err)
	}
	const next = "a train full of ants"
	back := as(p.post("/api/password/reset", map[string]string{"code": reset, "password": next}), http.StatusNoContent)
	as(p.post("/api/password/reset", map[string]string{"code": reset, "password": word}), http.StatusGone)
	ada.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil) // whoever was in is out
	as(in("ada", word), http.StatusUnauthorized)
	if all := back.ask(http.StatusOK, "GET", "/api/agents", nil, nil); strings.Contains(all, "Robot") {
		t.Error("a program with a key is still in")
	}

	// another address has to be confirmed again
	back.ask(http.StatusForbidden, "PUT", "/api/me/login", map[string]string{"current": word, "email": "new@example.com"}, nil)
	back.ask(http.StatusNoContent, "PUT", "/api/me/login", map[string]string{"current": next, "email": "new@example.com"}, nil)
	code("confirm")
	for len(told) < 2 {
		select {
		case l := <-mail:
			told = append(told, l)
		case <-time.After(10 * time.Second):
			t.Fatalf("nobody was told that the password and the email changed: %q", told)
		}
	}
	back.ask(http.StatusOK, "GET", "/api/me", nil, &me)
	if me.Email != "new@example.com" || me.Confirmed {
		t.Errorf("she is %+v", me)
	}
	// nobody's address or password is in a saved world, and whoever is in it still gets in after it was loaded
	if inParts {
		unsaved(back)
	} else {
		raw := back.ask(http.StatusOK, "GET", "/api/save", nil, nil)
		if strings.Contains(raw, "example.com") || strings.Contains(raw, "argon2") {
			t.Error("a saved world has logins in it")
		}
		var world map[string]any
		back.ask(http.StatusOK, "GET", "/api/save", nil, &world)
		back.ask(http.StatusNoContent, "PUT", "/api/save", world, nil)
	}
	as(in("ada", next), http.StatusNoContent)
	back.ask(http.StatusNoContent, "POST", "/api/signout", nil, nil)
	back.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)

	// and nobody gets to try for ever
	for range 12 {
		last := in("ada", "x")
		if last.StatusCode == http.StatusTooManyRequests {
			nobody.ask(http.StatusOK, "GET", "/readyz", nil, nil)
			return
		}
	}
	t.Error("somebody tried for ever")
}

func TestTheHostIsWhoeverTheSettingsName(t *testing.T) {
	aside(t)
	c := conf(t)
	smtp, got := letterbox(t)
	c.MailFrom = "noreply@example.com"
	c.SMTP, c.Open, c.Admin = smtp, true, "Boss@example.com"
	p := start(t, c)
	word := "seven dusty lampshades"
	up := func(name, email string) string {
		t.Helper()
		r := p.post("/api/signup", map[string]string{"name": name, "born": "1990-05-17", "email": email, "password": word})
		if r.StatusCode != http.StatusNoContent {
			t.Fatalf("%s: %d", name, r.StatusCode)
		}
		return r.Cookies()[0].Value
	}
	code := func(kind string) string {
		t.Helper()
		select {
		case l := <-got:
			_, after, ok := strings.Cut(l, "#code=")
			if !ok || strings.Contains(l, "/password_reset/new") != (kind == "reset") {
				t.Fatalf("no %s in the letter", kind)
			}
			return strings.Fields(after)[0]
		case <-time.After(5 * time.Second):
			t.Fatal("no letter came")
			return ""
		}
	}
	host := func(cookie string) bool {
		t.Helper()
		var me struct{ Host bool }
		(&somebody{p, cookie, ""}).ask(http.StatusOK, "GET", "/api/me", nil, &me)
		return me.Host
	}
	// neither the first one here, nor somebody who only says that the address is theirs
	first := up("First", "first@example.com")
	code("confirm")
	thief := up("Thief", "boss@example.com")
	if host(first) || host(thief) {
		t.Fatal("somebody is the host without having shown who they are")
	}
	// the letter opened by its owner, who isn't in as the one who made the account
	if r := p.post("/api/email/confirm", map[string]string{"code": code("confirm")}); r.StatusCode != http.StatusNoContent {
		t.Fatal(r.StatusCode)
	}
	if host(thief) {
		t.Fatal("whoever took the address became the host")
	}
	// with a new password it is theirs, and whoever was in is out
	p.post("/api/password/forgot", map[string]string{"email": "boss@example.com"})
	r := p.post("/api/password/reset", map[string]string{"code": code("reset"), "password": "a boat full of wasps"})
	if r.StatusCode != http.StatusNoContent || !host(r.Cookies()[0].Value) {
		t.Fatal("the owner of the address is not the host")
	}
	(&somebody{p, thief, ""}).ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
}

func TestSignUpsAreClosedForEverybodyButTheHost(t *testing.T) {
	aside(t)
	c := conf(t)
	smtp, got := letterbox(t)
	c.MailFrom = "noreply@example.com"
	c.SMTP, c.Admin = smtp, "Boss@example.com"
	p := start(t, c)
	nobody := &somebody{place: p}
	word := "seven dusty lampshades"
	page := func() string { return nobody.ask(http.StatusOK, "GET", "/signup", nil, nil) }
	if !strings.Contains(page(), `data-closed="" data-awaited=""`) {
		t.Error("the page has nothing for the host")
	}
	// not with a password of one's own, whoever one says one is
	for _, email := range []string{"boss@example.com", "other@example.com"} {
		nobody.ask(http.StatusForbidden, "POST", "/api/signup", map[string]string{"name": "Thief", "born": "1990-05-17", "email": email, "password": word}, nil)
	}
	// anybody can ask, all get the same answer, and only one gets a letter
	for _, email := range []string{"other@example.com", "boss@example.com", "BOSS@example.com"} {
		r := p.post("/api/signup/host", map[string]string{"name": "Boss", "email": email})
		if r.StatusCode != http.StatusNoContent || len(r.Cookies()) != 0 {
			t.Fatalf("%s: %d, %v", email, r.StatusCode, r.Cookies())
		}
	}
	codes := map[string]bool{}
	for range 2 {
		select {
		case l := <-got:
			_, after, ok := strings.Cut(l, "/password_reset/new#code=")
			if !ok || !strings.Contains(l, "To: Boss@example.com") {
				t.Fatal("not the letter for the host")
			}
			codes[strings.Fields(after)[0]] = true
		case <-time.After(5 * time.Second):
			t.Fatal("no letter came")
		}
	}
	select {
	case <-got:
		t.Error("somebody else got a letter")
	case <-time.After(200 * time.Millisecond):
	}
	// the last letter is the one that works
	in := 0
	for code := range codes {
		r := p.post("/api/password/reset", map[string]string{"code": code, "password": word})
		if r.StatusCode != http.StatusNoContent {
			continue
		}
		in++
		var me struct {
			Name string
			Host bool
		}
		(&somebody{p, r.Cookies()[0].Value, ""}).ask(http.StatusOK, "GET", "/api/me", nil, &me)
		if me.Name != "Boss" || !me.Host {
			t.Errorf("came in as %+v", me)
		}
	}
	if in != 1 {
		t.Errorf("%d letters worked", in)
	}
	// and from then on there is nothing left to ask for
	if strings.Contains(page(), "data-awaited") {
		t.Error("the host is still waited for")
	}
	p.post("/api/signup/host", map[string]string{"name": "Again", "email": "boss@example.com"})
	for quiet := false; !quiet; {
		select {
		case l := <-got: // one says that the password was changed
			if strings.Contains(l, "#code=") {
				t.Error("a second account for the host")
			}
		case <-time.After(200 * time.Millisecond):
			quiet = true
		}
	}
}

func TestTheAccountForWorkingOnTheGame(t *testing.T) {
	aside(t)
	c := conf(t)
	c.Dev, c.DevAccount = true, "ada:ada@example.com:password,bob:bob@example.com:password"
	for range 2 { // also the second time
		p := start(t, c)
		for _, name := range []string{"ada", "bob"} {
			r := p.post("/api/signin", map[string]string{"who": name + "@example.com", "password": "password"})
			if r.StatusCode != http.StatusNoContent {
				t.Fatal(name, r.StatusCode)
			}
			var me struct{ Host, Ask, Minor bool }
			(&somebody{p, r.Cookies()[0].Value, ""}).ask(http.StatusOK, "GET", "/api/me", nil, &me)
			if me.Host != (name == "ada") {
				t.Errorf("%s is the host: %v", name, me.Host)
			}
			if me.Ask || me.Minor {
				t.Errorf("%s is asked when they were born: %v, and is a minor: %v", name, me.Ask, me.Minor)
			}
		}
		// as if they were there from before it was asked
		if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE accounts.accounts SET aged = false"); err != nil {
			t.Fatal(err)
		}
	}
	c.PublicURL = "https://example.com"
	if c.Validate() == nil {
		t.Error("it would be there for everybody")
	}
}

func TestPlayersCarryWhatIsNewest(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host := p.enter("Host")
	put := func(cash, at int) {
		host.ask(http.StatusNoContent, "PUT", "/api/me/kept", map[string]any{"house:purse": map[string]any{"value": map[string]int{"cash": cash}, "at": at}}, nil)
	}
	put(5, 10)
	put(3, 9)
	host.ask(http.StatusBadRequest, "PUT", "/api/me/kept", map[string]any{"other": map[string]any{"value": 1, "at": 10}}, nil)
	var me Me
	host.ask(http.StatusOK, "GET", "/api/me", nil, &me)
	if got := string(me.Kept["house:purse"].Value); !strings.Contains(got, "5") {
		t.Errorf("they carry %s", got)
	}
}

func TestABundleOfDeedsCountsOnceAlsoWhenAnotherCameInBetween(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host := p.enter("Host")
	send := func(id string) (cash int) {
		var out struct{ Story struct{ Cash int } }
		host.ask(http.StatusOK, "POST", "/api/me/story", map[string]any{"id": id, "deeds": []any{map[string]any{"do": "earn", "by": "parcel", "cash": 1}}}, &out)
		return out.Story.Cash
	}
	was := send("one page's")
	if now := send("another page's"); now != was+1 {
		t.Fatalf("it doesn't count what is new: %d after %d", now, was)
	}
	if now := send("one page's"); now != was+1 {
		t.Errorf("it counted twice: %d after %d", now, was)
	}
}

func TestTheServerCountsWhatSomebodyBuysInAShop(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host := p.enter("Host")
	var out struct {
		Story struct {
			Cash int
			Bag  map[string]int
		}
		Got []any
	}
	n := 0
	send := func(deed map[string]any) {
		n++
		out.Story.Bag = nil
		host.ask(http.StatusOK, "POST", "/api/me/story", map[string]any{"id": fmt.Sprintf("a shop, bundle %d", n), "deeds": []any{deed}}, &out)
	}
	apples := map[string]any{"do": "shop", "trade": "groceries", "at": 12, "what": "apple", "many": 2}
	for range 4 {
		send(map[string]any{"do": "earn", "by": "parcel", "cash": 1})
	}
	was := out.Story.Cash
	send(apples)
	if out.Story.Bag["apple"] != 2 || out.Story.Cash >= was {
		t.Fatalf("two apples: %+v, from %d", out.Story, was)
	}
	left := out.Story.Cash
	send(map[string]any{"do": "use", "what": "apple"})
	if out.Story.Bag["apple"] != 1 || out.Story.Cash != left {
		t.Errorf("one eaten: %+v", out.Story)
	}
	// a hardware shop has no apples, and nobody eats what they don't carry
	send(map[string]any{"do": "shop", "trade": "hardware", "at": 12, "what": "apple", "many": 1})
	send(map[string]any{"do": "use", "what": "loaf"})
	if out.Story.Bag["apple"] != 1 || out.Story.Cash != left {
		t.Errorf("it took what makes no sense: %+v", out.Story)
	}
	host.ask(http.StatusBadRequest, "POST", "/api/me/story", map[string]any{"id": "a bundle of nonsense", "deeds": []any{map[string]any{"do": "shop", "trade": "groceries", "at": 12, "what": "gold", "many": 1}}}, nil)
}

type tile struct {
	Plots []struct {
		ID      string
		Outline []geo.Point
		Why     string
	}
	Held []struct {
		Plot, Name string
		Since      int64
	}
	Lots []struct{ ID string }
}

func TestLandBelongsToWhoeverClaimsItFirst(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, friend, guest := p.enter("Host"), p.enter("Friend"), p.enter("Guest")
	host.settle(0, 0)
	friend.settle(1, 0)
	var on tile
	host.ask(http.StatusOK, "GET", "/api/world/0/0", nil, &on)
	held := map[string]bool{}
	for _, h := range on.Held {
		held[h.Plot] = true
		if h.Name == "" && h.Since != 0 {
			t.Error("a stranger is told when a lot was claimed")
		} else if ago := time.Since(time.Unix(h.Since, 0)); h.Name != "" && (ago < -time.Minute || ago > time.Hour) {
			t.Errorf("a lot claimed just now says it was %v ago", ago)
		}
	}
	free := []map[string]any{}
	ids := []string{}
	for _, l := range on.Plots {
		if m := geo.Middle(l.Outline); l.Why == "" && !held[l.ID] {
			free, ids = append(free, map[string]any{"e": 0, "s": 0, "x": m[0], "z": m[1]}), append(ids, l.ID)
		}
	}
	if len(free) < 4 {
		t.Fatalf("a street with 8 houses has %d lots to claim: %+v", len(free), on)
	}
	// whoever has a house has their one lot under it, and only gets another one by moving there
	host.ask(http.StatusConflict, "POST", "/api/claims", free[0], nil)
	host.ask(http.StatusForbidden, "PATCH", "/api/me", map[string]string{"home": ids[0]}, nil)
	// somebody who lives with others and has none can claim one. The first is a present, and so is another one on the same day
	friend.takeIn(guest)
	var got struct{ Price int }
	guest.ask(http.StatusCreated, "POST", "/api/claims", free[0], &got)
	if got.Price != 0 {
		t.Errorf("the first one costs $%d", got.Price)
	}
	refused := host.ask(http.StatusConflict, "POST", "/api/claims", free[0], nil)
	guest.ask(http.StatusCreated, "POST", "/api/claims", free[1], &got)
	if got.Price != 0 || p.lots(guest) != ids[1] {
		t.Errorf("the second one costs $%d, and they have %q", got.Price, p.lots(guest))
	}
	// after that it costs money, which has to be there
	p.aged(guest)
	if had := p.money(guest, -150); had != 200 {
		t.Errorf("somebody new has $%d", had)
	}
	// saying that one is rich doesn't make it so
	guest.ask(http.StatusNoContent, "PUT", "/api/me/kept", map[string]any{"house:purse": map[string]any{"value": map[string]any{"cash": 100_000}, "at": 11}}, nil)
	guest.ask(http.StatusPaymentRequired, "POST", "/api/claims", free[2], nil)
	if p.lots(guest) != ids[1] {
		t.Errorf("they couldn't pay, and have %q", p.lots(guest))
	}
	p.money(guest, 100_000)
	guest.ask(http.StatusCreated, "POST", "/api/claims", free[2], &got)
	if left := p.money(guest, 0); got.Price <= 0 || left != 100_050-got.Price || p.lots(guest) != ids[2] {
		t.Errorf("for $%d they have $%d left, and %q", got.Price, left, p.lots(guest))
	}
	refused += host.ask(http.StatusConflict, "POST", "/api/claims", free[2], nil)
	// that it is taken, and not by whom: they are no friends
	if strings.Contains(refused, "Guest") {
		t.Errorf("the others heard %s", refused)
	}
	host.ask(http.StatusOK, "GET", "/api/world/0/0", nil, &on)
	if len(on.Held) != 3 {
		t.Errorf("the signs say %+v", on.Held)
	}
	host.ask(http.StatusNotFound, "DELETE", "/api/claims/"+ids[2], nil, nil)
	guest.ask(http.StatusNoContent, "DELETE", "/api/claims/"+ids[2], nil, nil)
	if p.lots(guest) != "" {
		t.Errorf("they still have %q", p.lots(guest))
	}
}

func TestASavedWorldIsTheSameOneAfterItWasLoaded(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, friend := p.enter("Host"), p.enter("Friend")
	host.ask(http.StatusCreated, "POST", "/api/layouts", map[string]any{"name": "Idea", "data": map[string]any{"moved": map[string]any{}, "removed": []string{}, "added": []string{}}}, nil)
	if inParts {
		unsaved(host)
		return
	}
	save := func() (out map[string]any) {
		host.ask(http.StatusOK, "GET", "/api/save", nil, &out)
		delete(out, "saved")
		return
	}
	before := save()
	late := p.enter("Late")
	host.ask(http.StatusNoContent, "PUT", "/api/save", before, nil)
	if a, b := fmt.Sprint(before), fmt.Sprint(save()); a != b {
		t.Errorf("it was\n%s\nand is\n%s", a, b)
	}
	friend.ask(http.StatusOK, "GET", "/api/me", nil, nil)
	late.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
	// and a broken one changes nothing
	host.ask(http.StatusUnprocessableEntity, "PUT", "/api/save", map[string]string{"house": "world"}, nil)
	broken := save()
	broken["claims"] = []map[string]any{{"plot": "x", "tile": "1-1", "outline": "[]", "account": "nobody", "created_at": 1}}
	host.ask(http.StatusUnprocessableEntity, "PUT", "/api/save", broken, nil)
	if a, b := fmt.Sprint(before), fmt.Sprint(save()); a != b {
		t.Errorf("a broken world left\n%s\nin the place of\n%s", b, a)
	}
}

func TestTheHouse(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host := p.enter("Host")
	// no window ever overwrites what another one saved
	var l struct {
		ID       string
		Revision int
	}
	none := map[string]any{"moved": map[string]any{}, "removed": []string{}, "added": []string{}}
	host.ask(http.StatusCreated, "POST", "/api/layouts", map[string]any{"name": "Idea", "data": none}, &l)
	host.ask(http.StatusOK, "PUT", "/api/layouts/"+l.ID, map[string]any{"revision": 1, "name": "Better idea"}, nil)
	host.ask(http.StatusConflict, "PUT", "/api/layouts/"+l.ID, map[string]any{"revision": 1, "name": "Old idea"}, nil)

	// a video plays in parts, and its file goes when the follow-up does
	var f, m struct{ ID string }
	host.ask(http.StatusCreated, "POST", "/api/followups", map[string]string{"text": "The lamp"}, &f)
	host.ask(http.StatusCreated, "POST", "/api/followups/"+f.ID+"/media", []byte("0123456789"), &m)
	files := func() (n int) {
		for _, err := range p.app.files().List(t.Context(), "media") {
			if err != nil {
				t.Fatal(err)
			}
			n++
		}
		return n
	}
	if files() != 1 {
		t.Errorf("%d files", files())
	}
	for span, want := range map[string]string{"bytes=2-4": "206 234", "bytes=-3": "206 789", "bytes=20-": "416"} {
		r, _ := http.NewRequest("GET", p.url+"/api/media/"+m.ID, nil)
		r.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: host.cookie})
		r.Header.Set("Range", span)
		got, err := http.DefaultClient.Do(r)
		if err != nil {
			t.Fatal(err)
		}
		raw, _ := io.ReadAll(got.Body)
		_ = got.Body.Close()
		if is := fmt.Sprint(got.StatusCode, " ", string(raw)); !strings.HasPrefix(is, want) {
			t.Errorf("%s: %s, want %s", span, is, want)
		}
	}
	host.ask(http.StatusNoContent, "DELETE", "/api/followups/"+f.ID, nil, nil)
	if files() != 0 {
		t.Error("the file stayed")
	}

	// a webhook brings the same event only once
	var hook struct{ Token string }
	host.ask(http.StatusCreated, "POST", "/api/webhooks/tokens", map[string]string{"name": "Doorbell"}, &hook)
	ring := func(token, body string) int {
		r, _ := http.NewRequest("POST", p.url+"/api/webhooks", strings.NewReader(body))
		r.Header.Set("Authorization", "Bearer "+token)
		r.Header.Set("Content-Type", "application/json")
		got, err := http.DefaultClient.Do(r)
		if err != nil {
			t.Fatal(err)
		}
		_ = got.Body.Close()
		return got.StatusCode
	}
	const event = `{"type":"ring","id":"1","followup":{"text":"Oil the gate"}}`
	if a, b := ring(hook.Token, event), ring(hook.Token, event); a >= 300 || b >= 300 {
		t.Errorf("rang with %d, then %d", a, b)
	}
	if n := strings.Count(host.ask(http.StatusOK, "GET", "/api/followups", nil, nil), "Oil the gate"); n != 1 {
		t.Errorf("it came %d times", n)
	}
	if got := ring("nonsense", event); got != http.StatusUnauthorized {
		t.Errorf("a stranger rang: %d", got)
	}
	if got := ring(hook.Token, `{"type":"x","devices":{"light.nowhere":{"on":true}}}`); got < 400 || got >= 500 {
		t.Errorf("a lamp nobody has: %d", got)
	}
}

// line is somebody who plays. What they are told is put together by kind and count.
type line struct {
	*websocket.Conn
	heard chan map[string]any
}

func (s *somebody) play() *line { s.t.Helper(); return s.playAs("") }

// playAs is a page that calls itself something, by which it is known again when it comes back.
func (s *somebody) playAs(key string) *line {
	s.t.Helper()
	c, r, err := websocket.Dial(context.Background(), strings.Replace(s.url, "http", "ws", 1)+"/api/play?key="+key, &websocket.DialOptions{HTTPHeader: http.Header{"Cookie": {accounts.Cookie + "=" + s.cookie}, "Origin": {s.url}}})
	if err != nil {
		s.t.Fatalf("%v, %v", r, err)
	}
	l := &line{c, make(chan map[string]any, 100)}
	go func() {
		defer close(l.heard)
		for {
			_, raw, err := c.Read(context.Background())
			if err != nil {
				return
			}
			var m map[string]any
			if json.Unmarshal(raw, &m) == nil {
				l.heard <- m
			}
		}
	}()
	s.t.Cleanup(func() { _ = c.CloseNow() })
	return l
}
func (l *line) stand(t *testing.T, e int) {
	t.Helper()
	if err := l.Write(context.Background(), websocket.MessageText, fmt.Appendf(nil, `{"at":{"e":%d,"s":0,"x":1,"z":1},"y":0,"yaw":0,"car":null}`, e)); err != nil {
		t.Fatal(err)
	}
}
func (l *line) hear(t *testing.T, what string, is func(map[string]any) bool) {
	t.Helper()
	late := time.After(10 * time.Second)
	for {
		select {
		case m, ok := <-l.heard:
			if !ok {
				t.Fatalf("the line went dead before %s", what)
			}
			if is(m) {
				return
			}
		case <-late:
			t.Fatalf("never heard %s", what)
		}
	}
}

// Two servers on one database act as one: one answers what is asked and the other one has the lines of those who play, or both do all
// of it.
func TestServersShareTheWork(t *testing.T) {
	aside(t)
	for _, roles := range [][2]string{{"all", "all"}, {"api,worker,gateway", "gateway"}} {
		t.Run(roles[1], func(t *testing.T) {
			c := conf(t)
			port := func() int {
				l, err := net.Listen("tcp", "127.0.0.1:0")
				if err != nil {
					t.Fatal(err)
				}
				defer l.Close()
				return l.Addr().(*net.TCPAddr).Port
			}
			a, b := c, c
			a.Roles, b.Roles = roles[0], roles[1]
			// open to nobody else, or the firewall of Windows asks about it after every build
			a.ClusterHost, b.ClusterHost = "127.0.0.1", "127.0.0.1"
			a.ClusterPort, b.ClusterPort = port(), port()
			a.ClusterSecret = strings.Repeat("only for a test ", 2)
			b.ClusterSecret = a.ClusterSecret
			a.ClusterRoutes, b.ClusterRoutes = []string{fmt.Sprintf("127.0.0.1:%d", b.ClusterPort)}, []string{fmt.Sprintf("127.0.0.1:%d", a.ClusterPort)}
			one, two := start(t, a), start(t, b)
			one.meets(0, 3)
			host, friend := one.enter("Host"), one.enter("Friend")
			if roles[1] == "gateway" {
				friend.at(two).ask(http.StatusNotFound, "GET", "/api/me", nil, nil)
			}

			// what changes on one server is heard on the other
			r, _ := http.NewRequest("GET", two.url+"/api/stream", nil)
			r.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: friend.cookie})
			ctx := t.Context()
			stream, err := http.DefaultClient.Do(r.WithContext(ctx))
			if err != nil {
				t.Fatal(err)
			}
			defer stream.Body.Close()
			news := make(chan string, 100)
			go func() {
				buf := make([]byte, 4096)
				for {
					n, err := stream.Body.Read(buf)
					if err != nil {
						return
					}
					news <- string(buf[:n])
				}
			}()
			soon(t, "the other server hears of a new name", func() bool {
				host.ask(http.StatusNoContent, "PATCH", "/api/me", map[string]string{"name": "Host"}, nil)
				for {
					select {
					case s := <-news:
						if strings.Contains(s, "changed") {
							return true
						}
					case <-time.After(50 * time.Millisecond):
						return false
					}
				}
			})

			// and those who play meet, whichever server they are on
			host.settle(0, 0)
			friend.settle(1, 0)
			mine, theirs := host.play(), friend.at(two).play()
			mine.stand(t, 0)
			theirs.stand(t, 3)
			name := func(m map[string]any) bool { return m["name"] == "Friend" }
			mine.hear(t, "the friend on the other server", name)
			soon(t, "both servers know where the friend is, and only tell the friend", func() bool {
				var all, own []Somebody
				host.ask(http.StatusOK, "GET", "/api/people", nil, &all)
				friend.ask(http.StatusOK, "GET", "/api/people", nil, &own)
				told := func(list []Somebody) bool {
					return slices.ContainsFunc(list, func(p Somebody) bool { return p.ID == friend.id && p.At != nil })
				}
				if told(all) {
					t.Error("the list tells a stranger where they are")
				}
				return told(own)
			})
			_ = theirs.Close(websocket.StatusNormalClosure, "")
			mine.hear(t, "that they left", func(m map[string]any) bool { return m["kind"] == "gone" || m["kind"] == "left" || m["kind"] == "away" })
		})
	}
}

// Whoever looks for their lot asks once, and the map of the lots may take its time.
func TestTheStreetWaitsForItsLots(t *testing.T) {
	aside(t)
	at := along(0)
	var asked atomic.Int32
	slow := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		if asked.Add(1) == 1 {
			time.Sleep(3 * time.Second)
		}
		const d = 0.00025
		ring := [][2]float64{{at.Lon - d, at.Lat - d}, {at.Lon - d, at.Lat + d}, {at.Lon + d, at.Lat + d}, {at.Lon + d, at.Lat - d}, {at.Lon - d, at.Lat - d}}
		_ = json.MarshalWrite(w, map[string]any{"features": []any{map[string]any{"geometry": map[string]any{"rings": []any{ring}}}}})
	}))
	defer slow.Close()
	c := conf(t)
	c.Sources.Parcels = slow.URL
	p := start(t, c)
	host := p.enter("Host")
	var street struct {
		Lots []struct{ Outline []geo.Point }
	}
	host.ask(http.StatusOK, "POST", "/api/settle/street", at, &street)
	if !slices.ContainsFunc(street.Lots, func(l struct{ Outline []geo.Point }) bool { return geo.Inside(l.Outline, geo.Point{0, 0}) }) {
		t.Errorf("none of the %d lots is the one that was asked about", len(street.Lots))
	}
}

func TestEverybodyHasAWorldAroundTheirOwnHome(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, friend := p.enter("Host"), p.enter("Friend")
	var me Me
	host.ask(http.StatusOK, "GET", "/api/me", nil, &me)
	if me.Home != nil {
		t.Errorf("somebody new lives at %+v", me.Home)
	}
	host.ask(http.StatusNotFound, "GET", "/api/world/0/0", nil, nil)
	var street struct{ Houses, Roads, Lots []jsontext.Value }
	host.ask(http.StatusOK, "POST", "/api/settle/street", along(0), &street)
	if len(street.Houses) != 8 || len(street.Roads) != 1 || len(street.Lots) == 0 {
		t.Errorf("the street has %d houses, %d roads and %d lots", len(street.Houses), len(street.Roads), len(street.Lots))
	}
	var tried struct {
		Outline []geo.Point
		Share   float64
	}
	host.ask(http.StatusOK, "POST", "/api/settle/try", map[string]any{"at": along(0), "plan": "starter", "quarters": 0}, &tried)
	if len(tried.Outline) < 4 || tried.Share <= 0 {
		t.Errorf("it would stand like %+v", tried)
	}

	// one of them brings a house, and nobody else gets to see more of its plan than the street does
	plan := host.brings(formed(t, "Family house"))
	friend.ask(http.StatusForbidden, "POST", "/api/settle", map[string]any{"at": along(3), "plan": plan.ID, "quarters": 0}, nil)
	host.ask(http.StatusOK, "POST", "/api/settle", map[string]any{"at": along(0), "plan": plan.ID, "quarters": 0}, nil)
	friend.outsideOnly(plan.ID)
	if said := friend.ask(http.StatusConflict, "POST", "/api/settle", map[string]any{"at": along(0), "plan": "starter", "quarters": 0}, nil); strings.Contains(said, plan.ID) {
		t.Errorf("they heard %s", said)
	}
	friend.settle(1, 1)
	host.ask(http.StatusOK, "GET", "/api/me", nil, &me)
	if me.Home == nil {
		t.Fatal("the host lives nowhere")
	}

	// each sees the same street, and it lies differently for each
	look := func(who *somebody) (at map[string]geo.Point, homes int) {
		var on tile
		who.ask(http.StatusOK, "GET", "/api/world/0/0", nil, &on)
		at = map[string]geo.Point{}
		for _, l := range on.Plots {
			at[l.ID] = geo.Middle(l.Outline)
		}
		return at, len(on.Lots)
	}
	one, _ := look(host)
	two, _ := look(friend)
	// a place both know of
	var id string
	for k := range one {
		if _, ok := two[k]; ok && (id == "" || one[k][0] > one[id][0]) {
			id = k
		}
	}
	if id == "" || geo.Dist(one[id], two[id]) < 100 {
		t.Fatalf("%q is at %v for one and at %v for the other", id, one[id], two[id])
	}
	p.sight(public)
	mine, theirs := host.opens(), friend.opens()
	mine.says(public, nil)
	theirs.says(public, nil)
	at := mine.hears("Friend", true)["at"].(map[string]any)
	want := mine.spot(public)
	if got := (geo.Point{at["x"].(float64), at["z"].(float64)}); geo.Dist(got, geo.Point{want["x"].(float64), want["z"].(float64)}) > 0.5 {
		t.Errorf("on the map of the host they are at %v, want %v", got, want)
	}
	var all []Somebody
	host.ask(http.StatusOK, "GET", "/api/people", nil, &all)
	for _, s := range all {
		if s.ID == friend.id && (s.At != nil || s.Home != nil) {
			t.Errorf("the list tells a stranger that they are at %+v and live at %+v", s.At, s.Home)
		}
		if s.ID == host.id && s.Home == nil {
			t.Error("the list doesn't say where one lives oneself")
		}
	}

	// moving house gives the old lot back
	host.ask(http.StatusOK, "POST", "/api/settle", map[string]any{"at": along(5), "plan": plan.ID, "quarters": 0}, nil)
	late := p.enter("Late")
	late.settle(0, 0)
}

func TestAHouseHasToFitOnItsLot(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host := p.enter("Host")
	// the starter, changed: with a house of that size, or with a fence that far out
	bring := func(change func(site map[string]any)) string {
		form := formed(t, "Family house")
		change(form["site"].(map[string]any))
		return host.brings(form).ID
	}
	big := bring(func(site map[string]any) {
		site["house"] = [][2]float64{{-150, -120}, {150, -120}, {150, 120}, {-150, 120}}
	})
	fenced := bring(func(site map[string]any) {
		site["fences"] = [][][2]float64{{{-140, -20}, {140, -20}}}
	})
	type answer struct {
		Why  string
		Yard bool
	}
	var fits map[string]answer
	host.ask(http.StatusOK, "POST", "/api/settle/fits", along(0), &fits)
	if a := fits["starter:family"]; a.Why != "" {
		t.Errorf("the starter doesn't fit: %s", a.Why)
	}
	if a := fits[big]; a.Yard || !strings.Contains(a.Why, "300 feet wide") {
		t.Errorf("of the big one it says %+v", a)
	}
	if a := fits[fenced]; !a.Yard || a.Why == "" {
		t.Errorf("of the long fence it says %+v", a)
	}
	for _, id := range []string{big, fenced} {
		host.ask(http.StatusConflict, "POST", "/api/settle", map[string]any{"at": along(0), "plan": id, "quarters": 0}, nil)
	}
	host.settle(0, 0)

	// one that was drawn in the Editor keeps nobody out: what has no room stays in the Editor, and they are told
	drawn := bring(func(site map[string]any) {
		site["fencing"] = []any{map[string]any{"id": "fence 1", "kind": "picket", "path": [][2]float64{{-140, -40}, {140, -40}}}}
	})
	type home struct {
		Site struct {
			Fencing []struct{ Path []geo.Point }
		}
	}
	wide := func(who *somebody, path string) float64 {
		var got struct {
			home
			Plan home
		}
		who.ask(http.StatusOK, "GET", path, nil, &got)
		all := append(got.Site.Fencing, got.Plan.Site.Fencing...)
		if len(all) != 1 {
			t.Fatalf("%s has %d fences", path, len(all))
		}
		return geo.Dist(all[0].Path[0], all[0].Path[len(all[0].Path)-1])
	}
	var change struct {
		Why  string
		Left []string
	}
	host.ask(http.StatusOK, "GET", "/api/drafts/"+drawn+"/home", nil, &change)
	if change.Why != "" || len(change.Left) == 0 || !strings.Contains(change.Left[0], "feet of the fence on the ") {
		t.Fatalf("it says %+v", change)
	}
	shown := wide(host, "/api/drafts/"+drawn+"/home")
	host.ask(http.StatusNoContent, "POST", "/api/drafts/"+drawn+"/home", map[string]int{"revision": 1}, nil)
	there := wide(host, "/api/blueprints/home")
	if shown != there {
		t.Errorf("the picture has %v feet of it, and %v stand there", shown, there)
	}
	if there > 200 || there < 20 || wide(host, "/api/blueprints/"+drawn) != there {
		t.Errorf("%v feet of it stand there", there)
	}
	if all := wide(host, "/api/drafts/"+drawn); all != 280 {
		t.Errorf("%v feet of it are left in the Editor", all)
	}
	// back in the Editor it is whole again
	var land struct{ ID string }
	host.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"from": drawn, "name": "Copy"}, &land)
	if all := wide(host, "/api/blueprints/"+land.ID); all != 280 {
		t.Errorf("%v feet of it are in a copy", all)
	}
}

func TestHomesStandInTheStatesForNow(t *testing.T) {
	aside(t)
	c := conf(t)
	c.HomesIn = "us"
	ada := start(t, c).enter("Ada")
	if in := ada.me().HomesIn; in != "us" {
		t.Errorf("nobody is told: %q", in)
	}
	for _, path := range []string{"/api/settle/street", "/api/settle/fits"} {
		ada.ask(http.StatusUnprocessableEntity, "POST", path, along(0), nil)
	}
	for _, path := range []string{"/api/settle/try", "/api/settle"} {
		ada.ask(http.StatusUnprocessableEntity, "POST", path, map[string]any{"at": along(0), "plan": "starter", "quarters": 0}, nil)
	}
	ada.ask(http.StatusUnprocessableEntity, "POST", "/api/settle/search", map[string]string{"text": "10.001, -30.002"}, nil)
	if ada.me().Home != nil {
		t.Error("lives there after all")
	}
}
