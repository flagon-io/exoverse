package server

import (
	"bytes"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/coder/websocket"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/world"
)

// born is the birthday of somebody of that age.
func born(years int) string {
	return time.Now().UTC().AddDate(-years, 0, -40).Format(time.DateOnly)
}

// offering is a server with one capital, which is at sea in front of the row of houses, so that it knows where to pick a street.
func offering(t *testing.T) *place {
	t.Helper()
	c := conf(t)
	c.ContentDir, c.Open = t.TempDir(), true
	at := along(3)
	raw := fmt.Sprintf(`{"region":"ZZ","name":"Nowhere","city":"Wet City","at":[%f,%f]}`, at.Lat, at.Lon)
	if err := errors.Join(os.Mkdir(filepath.Join(c.ContentDir, "capitals"), 0o700), os.WriteFile(filepath.Join(c.ContentDir, "capitals", "zz.json"), []byte(raw), 0o600)); err != nil {
		t.Fatal(err)
	}
	p := alone(t, c)
	p.app.world.OfferWithin = 0
	return p
}

// sends asks with these cookies, and says what came back.
func (p *place) sends(path string, body any, cookies ...*http.Cookie) (*http.Response, string) {
	p.t.Helper()
	raw, err := json.Marshal(body)
	if err != nil {
		p.t.Fatal(err)
	}
	r, err := http.NewRequest("POST", p.url+path, bytes.NewReader(raw))
	if err != nil {
		p.t.Fatal(err)
	}
	r.Header.Set("Content-Type", "application/json")
	for _, c := range cookies {
		r.AddCookie(c)
	}
	got, err := http.DefaultClient.Do(r)
	if err != nil {
		p.t.Fatal(err)
	}
	defer got.Body.Close()
	said, err := io.ReadAll(got.Body)
	if err != nil {
		p.t.Fatal(err)
	}
	return got, string(said)
}

// joins makes an account the way the form does it.
func (p *place) joins(name, born string) *somebody {
	p.t.Helper()
	r, say := p.sends("/api/signup", map[string]string{"name": name, "born": born, "email": strings.ToLower(name) + "@example.com", "password": said})
	if r.StatusCode != http.StatusNoContent || len(r.Cookies()) != 1 {
		p.t.Fatalf("%s came in with %d: %s", name, r.StatusCode, say)
	}
	s := &somebody{place: p, cookie: r.Cookies()[0].Value}
	s.id = s.me().ID
	return s
}

func (p *place) rows(sql string, by ...any) (n int) {
	p.t.Helper()
	if err := p.app.db.Q(p.t.Context()).QueryRow(p.t.Context(), sql, by...).Scan(&n); err != nil {
		p.t.Fatal(err)
	}
	return n
}

// safely is a log that many write at once.
type safely struct {
	mu   sync.Mutex
	text strings.Builder
}

func (s *safely) Write(b []byte) (int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.text.Write(b)
}
func (s *safely) String() string {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.text.String()
}

func TestNobodyUnder13GetsAnAccount(t *testing.T) {
	// not beside others: what all of them write goes to the same place
	var log safely
	was := logs
	logs = slog.NewTextHandler(&log, nil)
	t.Cleanup(func() { logs = was })
	p := start(t, conf(t))
	host := p.enter("Host")
	var made struct{ Links []struct{ URL string } }
	host.ask(http.StatusCreated, "POST", "/api/pairings", map[string]bool{"friend": true}, &made)
	_, code, _ := strings.Cut(made.Links[0].URL, "/pair/")

	// no date and no real date get no account, and say so at the date
	in := map[string]string{"name": "Kid", "email": "kid@example.com", "password": said, "invite": code}
	for _, date := range []string{"", "yesterday", "2001-02-30", time.Now().AddDate(1, 0, 0).Format(time.DateOnly), "1800-01-01"} {
		in["born"] = date
		if r, say := p.sends("/api/signup", in); r.StatusCode != http.StatusUnprocessableEntity || !strings.Contains(say, `"born"`) {
			t.Errorf("born %q: %d, %s", date, r.StatusCode, say)
		}
	}
	for _, path := range []string{"/api/signup/age", "/api/signup"} {
		body := any(in)
		if in["born"] = born(12); path != "/api/signup" {
			body = map[string]string{"born": born(12)}
		}
		r, say := p.sends(path, body)
		if r.StatusCode != http.StatusForbidden || len(r.Cookies()) != 1 {
			t.Fatalf("%s: %d, %v", path, r.StatusCode, r.Cookies())
		}
		// which answer would have done is not for them to know
		if strings.ContainsAny(strings.TrimPrefix(say, "{"), "0123456789") {
			t.Errorf("%s gives a hint: %s", path, say)
		}
		mark := r.Cookies()[0]
		if mark.Value != "1" || !mark.HttpOnly || mark.MaxAge < 3600 {
			t.Errorf("the mark is %v", mark)
		}
		// another date changes nothing in that browser, and the answer is the same
		for _, again := range []string{"/api/signup/age", "/api/signup"} {
			body := any(map[string]string{"born": born(30)})
			if again == "/api/signup" {
				in["born"], body = born(30), in
			}
			if r, same := p.sends(again, body, mark); r.StatusCode != http.StatusForbidden || same != say {
				t.Errorf("another date at %s: %d, %s", again, r.StatusCode, same)
			}
		}
	}
	if n := p.rows("SELECT count(*) FROM accounts.accounts"); n != 1 {
		t.Errorf("%d accounts", n)
	}
	if n := p.rows("SELECT count(*) FROM accounts.logins"); n != 0 {
		t.Errorf("%d logins", n)
	}
	if strings.Contains(strings.ToLower(log.String()), "kid") || strings.Contains(log.String(), born(12)) {
		t.Errorf("the log has %s", log.String())
	}
	// the invitation is as good as before, for whoever is old enough
	in["name"], in["email"], in["born"] = "Parent", "parent@example.com", born(40)
	if r, say := p.sends("/api/signup", in); r.StatusCode != http.StatusNoContent {
		t.Errorf("the invitation is used up: %d, %s", r.StatusCode, say)
	}
}

func TestADateOfBirthIsKeptNowhere(t *testing.T) {
	aside(t)
	p := offering(t)
	p.enter("Host")
	ada, teen := p.joins("Ada", born(30)), p.joins("Teen", born(15))
	if n := p.rows("SELECT count(*) FROM accounts.accounts WHERE id = $1 AND aged AND minor_until IS NULL", ada.id); n != 1 {
		t.Error("somebody grown up counts as something else")
	}
	// the first of a month, and not before their birthday
	if n := p.rows("SELECT count(*) FROM accounts.accounts WHERE id = $1 AND aged AND extract(day FROM minor_until) = 1 AND minor_until > now() + interval '2 years'", teen.id); n != 1 {
		t.Error("nobody knows until when they are under 18")
	}
	for _, s := range []*somebody{ada, teen} {
		all := s.ask(http.StatusOK, "GET", "/api/me/data", nil, nil) + s.ask(http.StatusOK, "GET", "/api/me", nil, nil)
		if strings.Contains(all, born(30)) || strings.Contains(all, born(15)) {
			t.Error("the date is still there")
		}
	}
	// nobody else hears that somebody is under 18
	for _, path := range []string{"/api/people?name=Teen", "/api/players/Teen", "/api/faces"} {
		if says := strings.ToLower(ada.ask(http.StatusOK, "GET", path, nil, nil)); strings.Contains(says, "minor") || strings.Contains(says, "aged") || strings.Contains(says, "until") {
			t.Errorf("%s says %s", path, says)
		}
	}
	// and once they are 18 nothing is left of it
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE accounts.accounts SET minor_until = now() - interval '1 day' WHERE id = $1", teen.id); err != nil {
		t.Fatal(err)
	}
	teen.ask(http.StatusOK, "POST", "/api/settle/street", along(0), nil)
	if err := p.app.who.Tidy(t.Context()); err != nil {
		t.Fatal(err)
	}
	if n := p.rows("SELECT count(*) FROM accounts.accounts WHERE minor_until IS NOT NULL"); n != 0 {
		t.Error("it still says that they were under 18")
	}
}

type offer struct {
	At     geo.LatLon
	Name   string
	Street struct{ Lots []any }
}

func TestSomebodyUnder18LivesWhereAStreetWasPickedForThem(t *testing.T) {
	aside(t)
	p := offering(t)
	host := p.enter("Host")
	host.settle(0, 0)
	teen, ada := p.joins("Teen", born(15)), p.joins("Ada", born(30))
	if me := teen.ask(http.StatusOK, "GET", "/api/me", nil, nil); !strings.Contains(me, `"minor":true`) || strings.Contains(me, `"ask"`) {
		t.Errorf("their page isn't told: %s", me)
	}
	no := func(what, method, path string, body any) {
		t.Helper()
		if says := teen.ask(http.StatusForbidden, method, path, body, nil); !strings.Contains(says, "under 18") {
			t.Errorf("%s: %s", what, says)
		}
	}
	// no way from an address to a lot, whatever one asks
	no("the search", "POST", "/api/settle/search", map[string]string{"text": "1 Sea Street"})
	no("a street", "POST", "/api/settle/street", along(0))
	no("fits", "POST", "/api/settle/fits", along(0))
	wish := func(at geo.LatLon) map[string]any { return map[string]any{"at": at, "plan": "starter", "quarters": 0} }
	no("a try", "POST", "/api/settle/try", wish(along(0)))
	no("moving in", "POST", "/api/settle", wish(along(0)))
	// whoever is grown up picks for themselves
	ada.ask(http.StatusConflict, "POST", "/api/settle/offer", map[string]any{}, nil)

	var got, same offer
	teen.ask(http.StatusOK, "POST", "/api/settle/offer", map[string]any{}, &got)
	teen.ask(http.StatusOK, "POST", "/api/settle/offer", map[string]any{}, &same)
	if got.Name != "Sea Street" || len(got.Street.Lots) == 0 || same.At != got.At {
		t.Fatalf("offered %+v, and then %+v", got, same)
	}
	no("a lot beside what was picked", "POST", "/api/settle", wish(along(0)))
	// another one takes the place of the first
	var other offer
	for range 30 {
		if teen.ask(http.StatusOK, "POST", "/api/settle/offer", map[string]any{"another": true}, &other); other.At != got.At {
			break
		}
	}
	if other.At == got.At {
		t.Fatal("there never was another one")
	}
	no("what was picked before", "POST", "/api/settle", wish(got.At))
	teen.ask(http.StatusOK, "POST", "/api/settle/fits", other.At, nil)
	teen.ask(http.StatusOK, "POST", "/api/settle/try", wish(other.At), nil)
	teen.ask(http.StatusOK, "POST", "/api/settle", wish(other.At), nil)
	if teen.me().Home == nil {
		t.Fatal("they live nowhere")
	}
	// they may put another house there, and still not go elsewhere
	teen.ask(http.StatusOK, "POST", "/api/settle", map[string]any{"at": other.At, "plan": "starter", "quarters": 2}, nil)
	no("moving away", "POST", "/api/settle", wish(got.At))
	// a click on the map is no way around it
	kid := p.joins("Kid", born(14))
	if err := p.app.world.MoveInWith(t.Context(), kid.id, host.id); err != nil {
		t.Fatal(err)
	}
	var lot world.Where
	host.ask(http.StatusOK, "POST", "/api/world", other.At, &lot)
	lot.X += 110 // next door
	if other.At.Lon > along(6).Lon {
		lot.X -= 220
	}
	if about := kid.ask(http.StatusOK, "POST", "/api/claims/about", lot, nil); !strings.Contains(about, "under 18") {
		t.Errorf("the map says nothing: %s", about)
	}
	kid.ask(http.StatusForbidden, "POST", "/api/claims", lot, nil)
	if n := p.rows("SELECT count(*) FROM world.claims WHERE account = $1", kid.id); n != 0 {
		t.Error("they have a lot that they clicked")
	}
}

func TestSomebodyFromBeforeIsAskedOnce(t *testing.T) {
	aside(t)
	p := offering(t)
	host, ada, teen, kid := p.enter("Host"), p.enter("Ada"), p.enter("Teen"), p.enter("Kid")
	ada.settle(0, 0)
	teen.settle(1, 0)
	kid.settle(2, 0)
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE accounts.accounts SET aged = false"); err != nil {
		t.Fatal(err)
	}
	line := func(s *somebody) int {
		t.Helper()
		ws, r, err := websocket.Dial(t.Context(), "ws"+strings.TrimPrefix(p.url, "http")+"/api/play", &websocket.DialOptions{HTTPHeader: http.Header{"Cookie": {accounts.Cookie + "=" + s.cookie}, "Origin": {p.url}}})
		if err == nil {
			_ = ws.CloseNow()
		}
		if r == nil {
			t.Fatal(err)
		}
		return r.StatusCode
	}
	// nothing goes before that, for admins and the host neither
	for _, s := range []*somebody{host, ada, teen, kid} {
		if me := s.ask(http.StatusOK, "GET", "/api/me", nil, nil); !strings.Contains(me, `"ask":true`) {
			t.Errorf("nobody asks them: %s", me)
		}
		for _, path := range []string{"/api/people", "/api/household", "/api/blueprints", "/api/stream", "/api/me/story"} {
			s.ask(http.StatusForbidden, "GET", path, nil, nil)
		}
		if got := line(s); got != http.StatusForbidden {
			t.Errorf("they play: %d", got)
		}
	}
	// what is theirs they can still have
	ada.ask(http.StatusOK, "GET", "/api/me/data", nil, nil)
	ada.ask(http.StatusUnprocessableEntity, "POST", "/api/me/born", map[string]string{"born": "never"}, nil)
	ada.ask(http.StatusOK, "POST", "/api/me/born", map[string]string{"born": born(30)}, nil)
	ada.ask(http.StatusConflict, "POST", "/api/me/born", map[string]string{"born": born(15)}, nil)
	if ada.me().Home == nil || line(ada) != http.StatusSwitchingProtocols {
		t.Error("somebody grown up lost their home")
	}

	// under 18, in a home that they picked: it waits until they have one on a street that was picked for them
	teen.ask(http.StatusOK, "POST", "/api/me/born", map[string]string{"born": born(15)}, nil)
	if teen.me().Home != nil || line(teen) != http.StatusConflict {
		t.Error("they still live where they said")
	}
	teen.ask(http.StatusForbidden, "POST", "/api/settle", map[string]any{"at": along(1), "plan": "starter", "quarters": 0}, nil)
	var got offer
	teen.ask(http.StatusOK, "POST", "/api/settle/offer", map[string]any{}, &got)
	// it costs nothing, however long ago they came
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE world.claims SET created_at = now() - interval '9 days'"); err != nil {
		t.Fatal(err)
	}
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE story.stories SET story = jsonb_set(story, '{money}', '0') WHERE account = $1", teen.id); err != nil {
		t.Fatal(err)
	}
	teen.ask(http.StatusOK, "POST", "/api/settle", map[string]any{"at": got.At, "plan": "starter", "quarters": 0}, nil)
	if teen.me().Home == nil || line(teen) != http.StatusSwitchingProtocols {
		t.Error("they have no home on the new street")
	}

	// too young: the account goes at once, with everything in it, and the browser is marked
	raw, _ := json.Marshal(map[string]string{"born": born(11)})
	r, _ := http.NewRequest("POST", p.url+"/api/me/born", bytes.NewReader(raw))
	r.Header.Set("Content-Type", "application/json")
	r.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: kid.cookie})
	out, err := http.DefaultClient.Do(r)
	if err != nil {
		t.Fatal(err)
	}
	defer out.Body.Close()
	if out.StatusCode != http.StatusOK || !slices.ContainsFunc(out.Cookies(), func(c *http.Cookie) bool { return c.Name == "asked" && c.MaxAge > 0 }) {
		t.Errorf("they are told %d, %v", out.StatusCode, out.Cookies())
	}
	kid.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
	if n := p.rows("SELECT count(*) FROM accounts.accounts WHERE id = $1", kid.id); n != 0 {
		t.Error("the account is still there")
	}
	soon(t, "their home is gone", func() bool { return p.rows("SELECT count(*) FROM world.claims WHERE account = $1", kid.id) == 0 })
	// where somebody was told no, nobody else loses their account
	if r, _ := p.sends("/api/me/born", map[string]string{"born": born(11)}, &http.Cookie{Name: accounts.Cookie, Value: host.cookie}, &http.Cookie{Name: "asked", Value: "1"}); r.StatusCode != http.StatusForbidden {
		t.Errorf("answered in a marked browser: %d", r.StatusCode)
	}
	// the host's can't go, so it stays shut
	host.ask(http.StatusOK, "POST", "/api/me/born", map[string]string{"born": born(11)}, nil)
	host.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
	if n := p.rows("SELECT count(*) FROM accounts.accounts WHERE id = $1 AND NOT aged", host.id); n != 1 {
		t.Error("the world has no host")
	}
}

func TestSomebodyUnder18MovesInWithWhoeverAsksThem(t *testing.T) {
	aside(t)
	p := offering(t)
	p.enter("Host")
	ada, teen := p.joins("Ada", born(30)), p.joins("Teen", born(15))
	ada.settle(0, 0)
	// by themselves they get nowhere
	teen.ask(http.StatusForbidden, "POST", "/api/settle/street", along(0), nil)
	if err := p.app.world.MoveInWith(t.Context(), teen.id, ada.id); err != nil {
		t.Fatal(err)
	}
	if me := teen.me(); me.Home == nil || me.Household == nil || me.Household.Name != "Ada" {
		t.Errorf("they live at %+v", me.Home)
	}
	// the home is theirs when Ada goes, and it is one that somebody typed the address of
	if err := p.app.who.Remove(t.Context(), ada.id); err != nil {
		t.Fatal(err)
	}
	soon(t, "they have to move", func() bool { return teen.me().Home == nil })
}
