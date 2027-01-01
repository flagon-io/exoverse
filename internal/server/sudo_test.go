package server

import (
	"bytes"
	"crypto"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json/v2"
	"fmt"
	"io"
	"math/big"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/config"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/social"
	"github.com/flagon-io/exoverse/internal/sudo"
)

// access is a Cloudflare Access of our own: it has a key, says which one, and signs who somebody is.
type access struct {
	t   *testing.T
	url string
	key *rsa.PrivateKey
}

func b64(raw []byte) string { return base64.RawURLEncoding.EncodeToString(raw) }

func signing(t *testing.T) *access {
	t.Helper()
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatal(err)
	}
	raw, _ := json.Marshal(map[string]any{"keys": []any{map[string]string{"kty": "RSA", "alg": "RS256", "use": "sig", "kid": "one", "n": b64(key.N.Bytes()), "e": b64(big.NewInt(int64(key.E)).Bytes())}}})
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/cdn-cgi/access/certs" {
			http.NotFound(w, r)
			return
		}
		_, _ = w.Write(raw)
	}))
	t.Cleanup(s.Close)
	return &access{t, s.URL, key}
}

// pass is a token for somebody, with whatever a test wants to be different about it.
func (a *access) pass(email string, but map[string]any) string {
	a.t.Helper()
	says := map[string]any{"iss": a.url, "aud": []string{"the console"}, "email": email, "sub": "x", "iat": time.Now().Unix(), "exp": time.Now().Add(time.Minute).Unix()}
	for k, v := range but {
		says[k] = v
	}
	raw, err := json.Marshal(says)
	if err != nil {
		a.t.Fatal(err)
	}
	line := b64([]byte(`{"alg":"RS256","kid":"one"}`)) + "." + b64(raw)
	sum := sha256.Sum256([]byte(line))
	sig, err := rsa.SignPKCS1v15(rand.Reader, a.key, crypto.SHA256, sum[:])
	if err != nil {
		a.t.Fatal(err)
	}
	return line + "." + b64(sig)
}

// console is the other port, and what one comes there with.
type console struct {
	t    *testing.T
	url  string
	pass string
}

func (c console) ask(want int, method, path string, body, out any, more ...string) string {
	c.t.Helper()
	raw, err := json.Marshal(body)
	if err != nil {
		c.t.Fatal(err)
	}
	r, err := http.NewRequest(method, c.url+path, bytes.NewReader(raw))
	if err != nil {
		c.t.Fatal(err)
	}
	r.Header.Set("Content-Type", "application/json")
	if c.pass != "" {
		r.Header.Set(sudo.Token, c.pass)
	}
	for i := 0; i+1 < len(more); i += 2 {
		r.Header.Set(more[i], more[i+1])
	}
	got, err := http.DefaultClient.Do(r)
	if err != nil {
		c.t.Fatal(err)
	}
	defer got.Body.Close()
	raw, err = io.ReadAll(got.Body)
	if err != nil {
		c.t.Fatal(err)
	}
	if got.StatusCode != want {
		c.t.Fatalf("%s %s: %d, want %d: %.300s", method, path, got.StatusCode, want, raw)
	}
	if out != nil {
		if err := json.Unmarshal(raw, out, json.MatchCaseInsensitiveNames(true)); err != nil {
			c.t.Fatalf("%s %s: %v in %.300s", method, path, err, raw)
		}
	}
	return string(raw)
}

// login gives somebody an address, confirmed or not.
func (s *somebody) login(email string, confirmed bool) {
	s.t.Helper()
	if _, err := s.app.db.Q(s.t.Context()).Exec(s.t.Context(), "INSERT INTO accounts.logins (account, email, password, confirmed_at) VALUES ($1, $2, 'none', CASE WHEN $3 THEN now() END)", s.id, email, confirmed); err != nil {
		s.t.Fatal(err)
	}
}

func running(t *testing.T, more ...func(*config.Config)) (*place, *access, console) {
	t.Helper()
	aside(t)
	a, c := signing(t), conf(t)
	folder := t.TempDir()
	if err := os.WriteFile(filepath.Join(folder, "index.html"), []byte("<title>the console</title>"), 0o600); err != nil {
		t.Fatal(err)
	}
	line, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	c.Roles, c.Dev, c.Sudo.Team, c.Sudo.Audience, c.Sudo.Client, c.Sudo.Addr = "all,sudo", true, a.url, "the console", folder, line.Addr().String()
	_ = line.Close()
	for _, set := range more {
		set(&c)
	}
	p := start(t, c)
	return p, a, console{t, "http://" + c.Sudo.Addr, ""}
}

func TestTheConsoleHasTwoDoors(t *testing.T) {
	p, a, out := running(t)
	host, ada, ben := p.enter("Host"), p.enter("Ada"), p.enter("Ben")
	host.login("host@example.com", true)
	ada.login("ada@example.com", true)
	ben.login("ben@example.com", false)
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE accounts.accounts SET admin = true WHERE id = $1", ben.id); err != nil {
		t.Fatal(err)
	}
	other := signing(t)
	for what, pass := range map[string]string{
		"nobody vouches for them":               "",
		"it is no token":                        "abc",
		"somebody else signed it":               other.pass("host@example.com", map[string]any{"iss": a.url}),
		"it is for another application":         a.pass("host@example.com", map[string]any{"aud": []string{"the wiki"}}),
		"it is from another team":               a.pass("host@example.com", map[string]any{"iss": "https://other.cloudflareaccess.com"}),
		"it is over":                            a.pass("host@example.com", map[string]any{"exp": time.Now().Add(-time.Minute).Unix()}),
		"it is a program without an address":    a.pass("", nil),
		"they are no admin":                     a.pass("ada@example.com", nil),
		"the address was never confirmed":       a.pass("ben@example.com", nil),
		"nobody in this world has that address": a.pass("eve@example.com", nil),
	} {
		in := out
		in.pass = pass
		for _, path := range []string{"/", "/api/me", "/lots", "/api/lots", "/_next/static/plan.js"} {
			if got := in.ask(http.StatusForbidden, "GET", path, nil, nil); strings.Contains(got, "console") {
				t.Errorf("%s, and %s says %s", what, path, got)
			}
		}
	}
	// the cookie of the host is worth nothing here
	out.ask(http.StatusForbidden, "GET", "/api/me", nil, nil, "Cookie", accounts.Cookie+"="+host.cookie)

	in := out
	in.pass = a.pass("Host@Example.com", nil)
	if got := in.ask(http.StatusOK, "GET", "/", nil, nil); !strings.Contains(got, "the console") {
		t.Errorf("the host sees %s", got)
	}
	in.ask(http.StatusForbidden, "POST", "/api/players/"+ada.id+"/kick", nil, nil, "Origin", "https://evil.example")
	// players find none of it, and no token gets anybody in there
	for _, path := range []string{"/api/players/" + ada.id, "/api/players"} {
		host.ask(http.StatusNotFound, "GET", path, nil, nil)
	}
	// the last word is never the first door's: an admin no more is out at once
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE accounts.accounts SET admin = true WHERE id = $1", ada.id); err != nil {
		t.Fatal(err)
	}
	in.pass = a.pass("ada@example.com", nil)
	in.ask(http.StatusOK, "GET", "/api/me", nil, nil)
	host.types(http.StatusOK, "near", "/deop Ada")
	in.ask(http.StatusForbidden, "GET", "/api/me", nil, nil)
}

func TestTheConsoleShowsEverything(t *testing.T) {
	p, a, in := running(t)
	host, ada, ben := p.enter("Host"), p.enter("Ada"), p.enter("Ben")
	host.login("host@example.com", true)
	ada.login("ada@example.com", true)
	in.pass = a.pass("host@example.com", nil)
	ada.settle(0, 0)

	// every place has an address of its own, and it is the same page
	for _, at := range []string{"/reports", "/players", "/players/" + ada.id, "/lots", "/lots/abc", "/models", "/models/abc", "/works", "/works/capitol_US-CO"} {
		if got := in.ask(http.StatusOK, "GET", at, nil, nil); !strings.Contains(got, "the console") {
			t.Errorf("%s is %s", at, got)
		}
	}
	in.ask(http.StatusNotFound, "GET", "/api/elsewhere", nil, nil)

	ben.ask(http.StatusNoContent, "POST", "/api/reports", map[string]string{"whom": ada.id, "why": "Loud at night"}, nil)
	var reports []social.Report
	in.ask(http.StatusOK, "GET", "/api/reports", nil, &reports)
	if len(reports) != 1 || reports[0].Whom != "Ada" || reports[0].Who != "Ben" {
		t.Fatalf("what is open: %+v", reports)
	}
	settle := "/api/reports/" + reports[0].ID + "/settle"
	in.ask(http.StatusNoContent, "POST", settle, nil, nil)
	in.ask(http.StatusNotFound, "POST", settle, nil, nil)

	find := func(what string) (names []string) {
		var all []accounts.Entry
		in.ask(http.StatusOK, "POST", "/api/players", map[string]any{"find": what, "skip": 0}, &all)
		for _, e := range all {
			names = append(names, e.Name)
		}
		return
	}
	for what, want := range map[string][]string{"": {"Ben", "Ada", "Host"}, "AD": {"Ada"}, "@ben": {"Ben"}, "ADA@example.com": {"Ada"}, "a@example.com": nil, "example.com": nil, "%": nil} {
		if got := find(what); !slices.Equal(got, want) {
			t.Errorf("by %q one finds %v, and not %v", what, got, want)
		}
	}

	at := "/api/players/" + ada.id
	var file sudo.Person
	in.ask(http.StatusOK, "GET", at, nil, &file)
	if file.Name != "Ada" || file.Email != "ada@example.com" || !file.Confirmed || file.Browsers != 1 || len(file.Lots) != 1 || len(file.Reports) != 1 || file.Reports[0].Closed == 0 {
		t.Errorf("her page: %+v", file)
	}
	in.ask(http.StatusServiceUnavailable, "POST", at+"/letter", nil, nil) // no PUBLIC_URL here
	in.ask(http.StatusNotFound, "GET", "/api/players/nobody", nil, nil)

	in.ask(http.StatusBadRequest, "POST", at+"/ban", map[string]string{"for": "a while"}, nil)
	in.ask(http.StatusNoContent, "POST", at+"/ban", map[string]string{"why": "Again", "for": "7d"}, nil)
	ada.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
	file = sudo.Person{}
	in.ask(http.StatusOK, "GET", at, nil, &file)
	if file.Shut == nil || file.Shut.Why != "Again" || file.Shut.Until == 0 || file.Browsers != 0 {
		t.Errorf("her page after that: %+v", file.File)
	}
	in.ask(http.StatusNoContent, "POST", at+"/unban", nil, nil)
	in.ask(http.StatusNoContent, "POST", "/api/players/"+ben.id+"/kick", nil, nil)
	ben.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
	in.ask(http.StatusUnprocessableEntity, "POST", "/api/players/"+host.id+"/ban", map[string]string{"for": "1h"}, nil)
}

func TestTheConsoleShowsLotsAndModels(t *testing.T) {
	p, a, in := running(t)
	host, ada := p.enter("Host"), p.enter("Ada")
	host.login("host@example.com", true)
	in.pass = a.pass("host@example.com", nil)
	host.settle(9, 0)
	ada.settle(0, 0)
	form, glb := modeled(t, 0)
	id := form["model"].(map[string]any)["id"].(string)
	var d draft
	ada.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"form": form}, &d)

	// a model is in the queue as soon as somebody brought it, and not only once a home with it stands
	queue := func() (all []homes.Model) {
		t.Helper()
		in.ask(http.StatusOK, "GET", "/api/models", nil, &all)
		return
	}
	if all := queue(); len(all) != 1 || all[0].ID != id || all[0].State != "waiting" || all[0].By != "Ada" || all[0].Lot != "" || all[0].Home == "" || all[0].Bytes != len(glb) || all[0].Size[1] < 5 || all[0].Credit.By != "Carla" {
		t.Fatalf("the queue: %+v", all)
	}
	ada.makeHome(d.ID)

	var lots []homes.Taken
	in.ask(http.StatusOK, "GET", "/api/lots", nil, &lots)
	if len(lots) != 2 || lots[0].Name != "Ada" || lots[1].Name != "Host" {
		t.Fatalf("the lots: %+v", lots)
	}
	l := lots[0]
	spot := along(0)
	if geo.TileOf(l.At) != geo.TileOf(spot) || geo.Dist(geo.TileOf(spot).Frame(0).ToPlan(l.At), geo.TileOf(spot).Frame(0).ToPlan(spot)) > 150 {
		t.Errorf("her lot is at %v, and she settled at %v", l.At, spot)
	}
	if len(l.Lot) < 3 || l.Feet < 1000 || l.Home == nil || l.Home.Model != id || l.Home.State != "waiting" || len(l.Home.Outline) < 3 || !geo.Inside(l.Lot, geo.Middle(l.Home.Outline)) {
		t.Errorf("her lot: %+v, %+v", l, l.Home)
	}
	var same homes.Taken
	in.ask(http.StatusOK, "GET", "/api/lots/"+l.ID, nil, &same)
	if same.ID != l.ID || same.Who != ada.id {
		t.Errorf("by its id one gets %+v", same)
	}
	in.ask(http.StatusNotFound, "GET", "/api/lots/none", nil, nil)
	in.ask(http.StatusOK, "GET", "/api/lots?skip=2", nil, &lots)
	if len(lots) != 0 {
		t.Errorf("after the last one come %+v", lots)
	}
	in.ask(http.StatusBadRequest, "GET", "/api/lots?skip=-1", nil, nil)
	// the console draws it like the Editor, with the rooms and with the model that nobody has looked at yet
	var plan struct {
		House struct {
			Model struct{ ID string }
			Zones struct{ Main []any }
		}
	}
	in.ask(http.StatusOK, "GET", "/api/homes/"+l.Home.ID+"/plan", nil, &plan)
	if plan.House.Model.ID != id || len(plan.House.Zones.Main) == 0 {
		t.Errorf("the plan of her home: %+v", plan)
	}
	in.ask(http.StatusNotFound, "GET", "/api/homes/"+ada.id+"/plan", nil, nil)

	if all := queue(); all[0].Lot != l.ID {
		t.Errorf("her model stands on %q, and not on %q", all[0].Lot, l.ID)
	}
	at := "/api/models/" + id
	if got := in.ask(http.StatusOK, "GET", at+"/file", nil, nil); got != string(glb) {
		t.Error("another model comes out than went in")
	}
	in.ask(http.StatusNoContent, "POST", at+"/in", nil, nil)
	if all := queue(); all[0].State != "in" {
		t.Errorf("after it was let in it is %q", all[0].State)
	}
	in.ask(http.StatusConflict, "POST", at+"/gone", nil, nil)
	in.ask(http.StatusNoContent, "POST", at+"/out", nil, nil)
	// only the console still has it, and knows where it stood
	if all := queue(); len(all) != 1 || all[0].State != "out" || all[0].Lot != l.ID || all[0].Credit.By != "Carla" || time.Until(time.UnixMilli(all[0].Until)).Round(24*time.Hour) != 60*24*time.Hour {
		t.Errorf("after it was taken out: %+v", all)
	}
	in.ask(http.StatusOK, "GET", at+"/file", nil, nil)
	ada.ask(http.StatusNotFound, "GET", at, nil, nil)
	in.ask(http.StatusNoContent, "POST", at+"/in", nil, nil)
	if all := queue(); all[0].State != "in" || all[0].Until != 0 || all[0].Lot != l.ID {
		t.Errorf("after it was brought back: %+v", all)
	}
	in.ask(http.StatusNoContent, "POST", at+"/out", nil, nil)
	in.ask(http.StatusNoContent, "POST", at+"/gone", nil, nil)
	if all := queue(); len(all) != 1 || all[0].State != "out" || all[0].Bytes != 0 || all[0].Until != 0 || all[0].Lot != "" {
		t.Errorf("after its file was deleted: %+v", all)
	}
	in.ask(http.StatusNotFound, "GET", at+"/file", nil, nil)
	in.ask(http.StatusUnprocessableEntity, "POST", at+"/in", nil, nil)
	in.ask(http.StatusNotFound, "POST", "/api/models/none/in", nil, nil)
}

func TestOurOwnModels(t *testing.T) {
	p, a, in := running(t)
	host, ada := p.enter("Host"), p.enter("Ada")
	host.login("host@example.com", true)
	in.pass = a.pass("host@example.com", nil)
	ada.settle(0, 0)
	_, glb := modeled(t, 0)
	_, other := modeled(t, 1)
	credit := homes.Credit{What: "A tower", By: "Carla", At: "https://example.com/tower", License: "CC BY 4.0"}
	works := func() map[string]homes.Work {
		t.Helper()
		var all []homes.Work
		in.ask(http.StatusOK, "GET", "/api/works", nil, &all)
		out := map[string]homes.Work{}
		for _, w := range all {
			out[w.ID] = w
		}
		return out
	}
	type mark struct {
		ID   string
		Gone bool
		Work *struct {
			Model, Name, By string
			Clear           [][3]float64
			Credit          homes.Credit
		}
	}
	// what somebody next to a spot sees there
	marks := func(at geo.LatLon) map[string]mark {
		t.Helper()
		e, s := geo.TileOf(sea).Steps(geo.TileOf(at))
		var all []mark
		ada.ask(http.StatusOK, "GET", fmt.Sprintf("/api/world/landmarks?e=%d&s=%d", e, s), nil, &all)
		out := map[string]mark{}
		for _, m := range all {
			out[m.ID] = m
		}
		return out
	}
	models := func() (n int) {
		t.Helper()
		if err := p.app.db.Q(t.Context()).QueryRow(t.Context(), "SELECT count(*) FROM world.models").Scan(&n); err != nil {
			t.Fatal(err)
		}
		return
	}

	all := works()
	if all["chrysler"].Kind != "landmark" || all["chrysler"].State != "" || !all["colosseum"].Stays || !all["goldengate"].Stays {
		t.Fatalf("ours: %+v", all)
	}
	tower := *all["chrysler"].At

	// one of ours makes way for another
	in.ask(http.StatusUnprocessableEntity, "POST", "/api/works/chrysler", map[string]any{"credit": homes.Credit{}, "glb": glb}, nil)
	in.ask(http.StatusUnprocessableEntity, "POST", "/api/works/chrysler", map[string]any{"credit": credit}, nil)
	in.ask(http.StatusBadRequest, "POST", "/api/works/chrysler", map[string]any{"credit": credit, "glb": []byte("glTF")}, nil)
	in.ask(http.StatusUnprocessableEntity, "POST", "/api/works/colosseum", map[string]any{"credit": credit, "glb": glb}, nil)
	in.ask(http.StatusNotFound, "POST", "/api/works/elsewhere", map[string]any{"credit": credit, "glb": glb}, nil)
	in.ask(http.StatusOK, "POST", "/api/works/chrysler", map[string]any{"credit": credit, "glb": glb}, nil)
	if w := works()["chrysler"]; w.State != "new" || w.By != "Host" || w.Credit.By != "Carla" || w.Bytes != len(glb) || w.Size[1] < 5 {
		t.Errorf("after that it is %+v", w)
	}
	m := marks(tower)["chrysler"]
	if m.Gone || m.Work == nil || m.Work.By != "Host" || m.Work.Credit.By != "Carla" || len(m.Work.Clear) == 0 {
		t.Fatalf("whoever stands there sees %+v", m)
	}
	if got := ada.ask(http.StatusOK, "GET", "/api/models/"+m.Work.Model, nil, nil); got != string(glb) {
		t.Error("another model comes out than went in")
	}
	// it is ours, and nobody has to look at it
	var queue []homes.Model
	in.ask(http.StatusOK, "GET", "/api/models", nil, &queue)
	if len(queue) != 0 {
		t.Errorf("it is among those of the players: %+v", queue)
	}
	// only what is said about it changes, and then the model
	credit.Changed = "Fewer faces"
	in.ask(http.StatusOK, "POST", "/api/works/chrysler", map[string]any{"credit": credit}, nil)
	in.ask(http.StatusOK, "POST", "/api/works/chrysler", map[string]any{"credit": credit, "glb": other}, nil)
	if w := works()["chrysler"]; w.Bytes != len(other) || w.Credit.Changed == "" || models() != 1 {
		t.Errorf("after the other model it is %+v, with %d models in all", w, models())
	}

	// put away, and back again
	in.ask(http.StatusNoContent, "POST", "/api/works/chrysler/away", nil, nil)
	if m := marks(tower)["chrysler"]; !m.Gone || m.Work != nil || works()["chrysler"].State != "away" || models() != 0 {
		t.Errorf("put away it is %+v, with %d models left", m, models())
	}
	in.ask(http.StatusNoContent, "POST", "/api/works/chrysler/back", nil, nil)
	in.ask(http.StatusNotFound, "POST", "/api/works/chrysler/back", nil, nil)
	in.ask(http.StatusUnprocessableEntity, "POST", "/api/works/colosseum/away", nil, nil)
	if m := marks(tower)["chrysler"]; m.ID == "" || m.Gone || m.Work != nil || works()["chrysler"].State != "" {
		t.Errorf("back again it is %+v", m)
	}

	// one of its own, but not on top of anybody
	add := func(want int, at geo.LatLon) (id string) {
		t.Helper()
		var out struct{ ID string }
		in.ask(want, "POST", "/api/works", map[string]any{"name": "The Tower", "at": at, "turn": 30, "credit": credit, "glb": glb}, &out)
		return out.ID
	}
	add(http.StatusConflict, along(0))
	add(http.StatusConflict, tower)
	add(http.StatusUnprocessableEntity, geo.LatLon{Lat: 89})
	if models() != 0 {
		t.Errorf("%d models stayed that were refused", models())
	}
	spot := along(6)
	id := add(http.StatusOK, spot)
	if w := works()[id]; w.Kind != "added" || w.Name != "The Tower" || w.Turn != 30 || w.At == nil || geo.TileOf(*w.At) != geo.TileOf(spot) {
		t.Errorf("what was added is %+v", w)
	}
	if m := marks(spot)[id]; m.Work == nil || m.Work.Name != "The Tower" {
		t.Errorf("whoever stands there sees %+v", m)
	}
	var sights, rooms []struct{ ID, Name string }
	ada.ask(http.StatusOK, "GET", "/api/world/sights", nil, &sights)
	ada.ask(http.StatusOK, "GET", "/api/world/works", nil, &rooms)
	if len(sights) == 0 || sights[len(sights)-1].Name != "The Tower" || len(rooms) != 1 || rooms[0].ID != id {
		t.Errorf("on the list of places: %+v, and on the map: %+v", sights[max(0, len(sights)-1):], rooms)
	}
	// a little to the side, which is over its own old spot
	in.ask(http.StatusOK, "POST", "/api/works/"+id, map[string]any{"name": "The Old Tower", "at": along(5), "turn": 0, "credit": credit}, nil)
	in.ask(http.StatusNoContent, "POST", "/api/works/"+id+"/away", nil, nil)
	if _, still := works()[id]; still || models() != 0 {
		t.Errorf("it is still there, or one of %d models is", models())
	}
	// a model that has to go takes what stands there with it, and nobody can bring it again
	id = add(http.StatusOK, spot)
	in.ask(http.StatusNoContent, "POST", "/api/models/"+works()[id].Model+"/out", nil, nil)
	if _, still := works()[id]; still {
		t.Error("it stands there without its model")
	}
	add(http.StatusUnprocessableEntity, spot)
	// players have no say in any of it
	ada.ask(http.StatusNotFound, "GET", "/api/works", nil, nil)
}
