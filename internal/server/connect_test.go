package server

import (
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json/v2"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"testing"

	"github.com/modelcontextprotocol/go-sdk/auth"
	"github.com/modelcontextprotocol/go-sdk/mcp"
	"github.com/modelcontextprotocol/go-sdk/oauthex"

	share "github.com/flagon-io/exoverse/content"
	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/secret"
)

const (
	home  = "http://localhost:7777/callback"
	proof = "a-word-that-only-the-app-knows-and-nobody-else"
)

func s256(s string) string {
	h := sha256.Sum256([]byte(s))
	return base64.RawURLEncoding.EncodeToString(h[:])
}

func connecting(t *testing.T) *place {
	c := conf(t)
	for name, page := range map[string]string{"mcp.html": `<html lang="en"><title>connect</title><code>http://exoverse.invalid/mcp</code>`, "oauth/authorize.html": "may it?"} {
		at := filepath.Join(c.Client, name)
		if err := os.MkdirAll(filepath.Dir(at), 0o700); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(at, []byte(page), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	return start(t, c)
}

// app is one that introduced itself.
type app struct {
	*place
	id string
}

func (p *place) introduce(name string, back ...string) app {
	p.t.Helper()
	var out struct {
		ID string `json:"client_id"`
	}
	(&somebody{place: p}).ask(http.StatusCreated, "POST", "/oauth/register", map[string]any{"client_name": name, "redirect_uris": back, "token_endpoint_auth_method": "client_secret_basic", "software_id": "x"}, &out)
	return app{p, out.ID}
}

// wants is what the app sends somebody's browser along with.
func (a app) wants(but ...string) string {
	q := url.Values{"response_type": {"code"}, "client_id": {a.id}, "redirect_uri": {home}, "state": {"s=1&2"}, "code_challenge": {s256(proof)}, "code_challenge_method": {"S256"}, "resource": {a.url + "/mcp"}, "scope": {"look homes buy"}}
	for i := 0; i < len(but); i += 2 {
		q.Set(but[i], but[i+1])
	}
	return q.Encode()
}

// says is what somebody answers on the page that asks them, and where that leads.
func (s *somebody) says(want int, from, query string, allow bool, may ...string) url.Values {
	s.t.Helper()
	if may == nil {
		may = []string{}
	}
	raw, err := json.Marshal(map[string]any{"query": query, "allow": allow, "may": may})
	if err != nil {
		s.t.Fatal(err)
	}
	r, _ := http.NewRequest("POST", s.url+"/api/connect", strings.NewReader(string(raw)))
	r.Header.Set("Content-Type", "application/json")
	if from != "" {
		r.Header.Set("Origin", from)
	}
	r.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: s.cookie})
	got, err := http.DefaultClient.Do(r)
	if err != nil {
		s.t.Fatal(err)
	}
	defer got.Body.Close()
	raw, _ = io.ReadAll(got.Body)
	if got.StatusCode != want {
		s.t.Fatalf("saying it: %d, want %d: %s", got.StatusCode, want, raw)
	}
	var out struct {
		To string `json:"to"`
	}
	if want != http.StatusOK {
		return nil
	}
	if err := json.Unmarshal(raw, &out); err != nil {
		s.t.Fatal(err)
	}
	u, err := url.Parse(out.To)
	if err != nil || !strings.HasPrefix(out.To, home+"?") {
		s.t.Fatalf("it leads to %q: %v", out.To, err)
	}
	return u.Query()
}

type pair struct {
	Access  string `json:"access_token"`
	Refresh string `json:"refresh_token"`
	Scope   string `json:"scope"`
	Error   string `json:"error"`
}

// trades posts a form the way an app does.
func (p *place) trades(at string, f url.Values) (int, pair) {
	p.t.Helper()
	r, err := http.PostForm(p.url+at, f)
	if err != nil {
		p.t.Fatal(err)
	}
	defer r.Body.Close()
	var out pair
	raw, _ := io.ReadAll(r.Body)
	if len(raw) > 0 {
		if err := json.Unmarshal(raw, &out); err != nil {
			p.t.Fatalf("%s: %v", raw, err)
		}
	}
	if r.StatusCode == http.StatusOK && at == "/oauth/token" && r.Header.Get("Cache-Control") != "no-store" {
		p.t.Error("somebody on the way could keep a token")
	}
	return r.StatusCode, out
}
func (a app) code(code string, but ...string) url.Values {
	f := url.Values{"grant_type": {"authorization_code"}, "client_id": {a.id}, "code": {code}, "code_verifier": {proof}, "redirect_uri": {home}, "resource": {a.url + "/mcp"}}
	for i := 0; i < len(but); i += 2 {
		f.Set(but[i], but[i+1])
	}
	return f
}
func (a app) renewing(token string) url.Values {
	return url.Values{"grant_type": {"refresh_token"}, "client_id": {a.id}, "refresh_token": {token}, "resource": {a.url + "/mcp"}}
}

// in is what an app has once somebody said yes.
func (a app) in(who *somebody, may ...string) pair {
	a.t.Helper()
	status, out := a.trades("/oauth/token", a.code(who.says(http.StatusOK, a.url, a.wants(), true, may...).Get("code")))
	if status != http.StatusOK || out.Access == "" || out.Refresh == "" {
		a.t.Fatalf("it got %d %+v", status, out)
	}
	return out
}

// tools asks for the list of tools with a token, and gives back how that went and all of the answer.
func (p *place) tools(token string) (int, http.Header, string) {
	p.t.Helper()
	r, _ := http.NewRequest("POST", p.url+"/mcp", strings.NewReader(`{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}`))
	r.Header.Set("Content-Type", "application/json")
	r.Header.Set("Accept", "application/json, text/event-stream")
	r.Header.Set("MCP-Protocol-Version", "2025-06-18")
	if token != "" {
		r.Header.Set("Authorization", "Bearer "+token)
	}
	got, err := http.DefaultClient.Do(r)
	if err != nil {
		p.t.Fatal(err)
	}
	defer got.Body.Close()
	raw, _ := io.ReadAll(got.Body)
	return got.StatusCode, got.Header, string(raw)
}
func (p *place) works(token string, want bool) {
	p.t.Helper()
	status, _, _ := p.tools(token)
	if want && status != http.StatusOK || !want && status != http.StatusUnauthorized {
		p.t.Errorf("with that token it gets %d", status)
	}
}

// A real client that knows nothing but the address finds everything else by itself.
func TestAnAppConnectsWithNothingButTheAddress(t *testing.T) {
	aside(t)
	p := connecting(t)
	p.enter("Host") // who is asked about more
	ada := p.enter("Ada")
	asked := 0
	h, err := auth.NewAuthorizationCodeHandler(&auth.AuthorizationCodeHandlerConfig{
		DynamicClientRegistrationConfig: &auth.DynamicClientRegistrationConfig{Metadata: &oauthex.ClientRegistrationMetadata{ClientName: "Test app", RedirectURIs: []string{home}}},
		AuthorizationCodeFetcher: func(_ context.Context, a *auth.AuthorizationArgs) (*auth.AuthorizationResult, error) {
			asked++
			u, err := url.Parse(a.URL)
			if err != nil {
				return nil, err
			}
			var q struct {
				As, App string
				To      map[string]string
				May     []string
			}
			ada.ask(http.StatusOK, "GET", "/api/connect?"+u.RawQuery, nil, &q)
			if q.As != "Ada" || q.App != "Test app" || q.To["host"] != "localhost" || q.To["kind"] != "here" || len(q.May) != 3 {
				t.Errorf("she is asked %+v", q)
			}
			got := ada.says(http.StatusOK, p.url, u.RawQuery, true, "homes")
			return &auth.AuthorizationResult{Code: got.Get("code"), State: got.Get("state"), Iss: got.Get("iss")}, nil
		},
	})
	if err != nil {
		t.Fatal(err)
	}
	s, err := mcp.NewClient(&mcp.Implementation{Name: "test", Version: "1"}, nil).Connect(t.Context(), &mcp.StreamableClientTransport{Endpoint: p.url + "/mcp", OAuthHandler: h, DisableStandaloneSSE: true}, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	all, err := s.ListTools(t.Context(), nil)
	if err != nil {
		t.Fatal(err)
	}
	var names []string
	for _, one := range all.Tools {
		names = append(names, one.Name)
	}
	if !slices.Contains(names, "my_homes") || !slices.Contains(names, "save_home") || slices.Contains(names, "buy_furniture") {
		t.Errorf("she allowed homes, and it can %v", names)
	}
	out, err := s.CallTool(t.Context(), &mcp.CallToolParams{Name: "my_homes"})
	if err != nil || out.IsError || !strings.Contains(out.Content[0].(*mcp.TextContent).Text, `"player":"Ada"`) {
		t.Errorf("it saw %+v: %v", out, err)
	}
	if out, err := s.CallTool(t.Context(), &mcp.CallToolParams{Name: "buy_furniture", Arguments: map[string]any{"own": map[string]int{"hottub": 1}, "pay": 2400}}); err == nil && !out.IsError {
		t.Error("it could do what she left out")
	}
	// whoever builds with an AI hears what the story will miss, and it is saved all the same
	out, err = s.CallTool(t.Context(), &mcp.CallToolParams{Name: "save_home", Arguments: map[string]any{"home": cottage(t), "own": true}})
	if err != nil || out.IsError || !strings.Contains(out.Content[0].(*mcp.TextContent).Text, "Without it the story stops at") {
		t.Errorf("it was told %+v: %v", out, err)
	}
	if asked != 1 {
		t.Errorf("she was asked %d times", asked)
	}
	var list []struct {
		ID   string   `json:"id"`
		Name string   `json:"name"`
		Key  bool     `json:"key"`
		Host string   `json:"host"`
		May  []string `json:"may"`
		Seen *int64   `json:"seen_at"`
	}
	ada.ask(http.StatusOK, "GET", "/api/agents", nil, &list)
	if len(list) != 1 || list[0].Name != "Test app" || list[0].Key || list[0].Host != "localhost" || list[0].Seen == nil || !slices.Equal(list[0].May, []string{"look", "homes"}) {
		t.Fatalf("she sees %+v", list)
	}
	eve := p.enter("Eve")
	eve.ask(http.StatusNotFound, "DELETE", "/api/agents/"+list[0].ID, nil, nil)
	ada.ask(http.StatusNoContent, "DELETE", "/api/agents/"+list[0].ID, nil, nil)
}

func TestWhatAProgramFindsAtTheAddress(t *testing.T) {
	aside(t)
	p := connecting(t)
	nobody := &somebody{place: p}
	status, h, _ := p.tools("")
	if at := h.Get("WWW-Authenticate"); status != http.StatusUnauthorized || !strings.Contains(at, `resource_metadata="`+p.url+`/.well-known/oauth-protected-resource/mcp"`) || !strings.Contains(at, `scope="look homes buy"`) {
		t.Errorf("a stranger hears %d %q", status, at)
	}
	var about struct {
		Resource string   `json:"resource"`
		Servers  []string `json:"authorization_servers"`
	}
	for _, at := range []string{"/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp"} {
		if nobody.ask(http.StatusOK, "GET", at, nil, &about); about.Resource != p.url+"/mcp" || !slices.Equal(about.Servers, []string{p.url}) {
			t.Errorf("%s says %+v", at, about)
		}
	}
	nobody.ask(http.StatusNotFound, "GET", "/.well-known/openid-configuration", nil, nil)
	get := func(method, accept string) (*http.Response, string) {
		r, _ := http.NewRequest(method, p.url+"/mcp", nil)
		r.Header.Set("Accept", accept)
		got, err := http.DefaultClient.Do(r)
		if err != nil {
			t.Fatal(err)
		}
		defer got.Body.Close()
		raw, _ := io.ReadAll(got.Body)
		return got, string(raw)
	}
	if r, page := get("GET", "text/html,*/*;q=0.8"); r.StatusCode != http.StatusOK || !strings.Contains(page, "<code>"+p.url+"/mcp</code>") || r.Header.Get("X-Frame-Options") != "DENY" {
		t.Errorf("a browser gets %d %s", r.StatusCode, page)
	}
	for _, how := range [][2]string{{"GET", "text/event-stream"}, {"GET", "*/*"}, {"DELETE", ""}, {"PUT", "text/html"}} {
		if r, _ := get(how[0], how[1]); r.StatusCode != http.StatusMethodNotAllowed || r.Header.Get("Allow") != "POST" {
			t.Errorf("%v gets %d", how, r.StatusCode)
		}
	}
	text := nobody.ask(http.StatusOK, "GET", "/llms.txt", nil, nil)
	if !strings.Contains(text, "--transport http exoverse "+p.url+"/mcp") || !strings.Contains(text, "codex mcp add exoverse --url "+p.url+"/mcp") || strings.Contains(text, "{address}") {
		t.Errorf("in plain text it says %s", text)
	}
}

// The page says what an AI can do, and that has to be what it can do.
func TestThePageNamesEveryTool(t *testing.T) {
	aside(t)
	p := connecting(t)
	var page struct {
		May []struct {
			Tools []string `json:"tools"`
		} `json:"may"`
	}
	if err := json.Unmarshal(share.Connect, &page); err != nil {
		t.Fatal(err)
	}
	src, err := os.ReadFile("../agent/agent.go")
	if err != nil {
		t.Fatal(err)
	}
	_, _, said := p.tools(p.introduce("App", home).in(p.enter("Host"), "homes", "buy", "street").Access)
	n := 0
	for _, m := range page.May {
		for _, one := range m.Tools {
			n++
			if !strings.Contains(said, `"name":"`+one+`"`) {
				t.Errorf("there is no %s", one)
			}
		}
	}
	if there := strings.Count(string(src), "add(s, srv, \""); there != n {
		t.Errorf("there are %d tools, and the page names %d", there, n)
	}
}

func TestWhoeverIsntInSignsInFirstAndKeepsWhatTheAppWanted(t *testing.T) {
	aside(t)
	c := conf(t)
	c.Open = true
	if err := os.MkdirAll(filepath.Join(c.Client, "oauth"), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(c.Client, "oauth", "authorize.html"), []byte("may it?"), 0o600); err != nil {
		t.Fatal(err)
	}
	p := start(t, c)
	a := p.introduce("App", home)
	to := "/oauth/authorize?" + a.wants()
	browser := &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	r, err := browser.Get(p.url + to)
	if err != nil {
		t.Fatal(err)
	}
	_ = r.Body.Close()
	at, err := url.Parse(r.Header.Get("Location"))
	if err != nil || at.Path != "/login" || at.Query().Get("return_to") != to {
		t.Fatalf("somebody who isn't in goes to %q", r.Header.Get("Location"))
	}
	made := p.post("/api/signup", map[string]string{"name": "Ada", "born": "1990-05-17", "email": "ada@example.com", "password": "a boat full of bees"})
	if made.StatusCode != http.StatusNoContent {
		t.Fatal(made.StatusCode)
	}
	ada := &somebody{place: p, cookie: made.Cookies()[0].Value}
	// whoever is in and opens the door goes on from there, with all of it
	q, _ := http.NewRequest("GET", p.url+"/login?return_to="+url.QueryEscape(to), nil)
	q.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: ada.cookie})
	if r, err = browser.Do(q); err != nil || r.Header.Get("Location") != to {
		t.Fatalf("and then to %q: %v", r.Header.Get("Location"), err)
	}
	_ = r.Body.Close()
	if page := ada.ask(http.StatusOK, "GET", to, nil, nil); page != "may it?" {
		t.Errorf("she sees %q", page)
	}
	got := ada.says(http.StatusOK, p.url, a.wants(), true)
	if got.Get("state") != "s=1&2" || got.Get("iss") != p.url || got.Get("code") == "" {
		t.Errorf("the app gets %v", got)
	}
}

func TestNobodySaysYesForSomebodyElse(t *testing.T) {
	aside(t)
	p := connecting(t)
	ada, a := p.enter("Ada"), p.introduce("App", home)
	for _, from := range []string{"", "https://far.example", strings.Replace(p.url, "127.0.0.1", "localhost", 1), "null"} {
		ada.says(http.StatusForbidden, from, a.wants(), true)
	}
	(&somebody{place: p}).says(http.StatusUnauthorized, p.url, a.wants(), true)
	if got := ada.says(http.StatusOK, p.url, a.wants(), false); got.Get("error") != "access_denied" || got.Has("code") || got.Get("state") != "s=1&2" || got.Get("iss") != p.url {
		t.Errorf("after a no the app hears %v", got)
	}
	r, err := http.Get(p.url + "/login")
	if err != nil {
		t.Fatal(err)
	}
	_ = r.Body.Close()
	if r.Header.Get("X-Frame-Options") != "DENY" || !strings.Contains(r.Header.Get("Content-Security-Policy"), "frame-ancestors 'none'") {
		t.Error("another site could put our pages into one of its own")
	}
}

func TestWhatAnAppMayNotAskFor(t *testing.T) {
	aside(t)
	p := connecting(t)
	ada, a := p.enter("Ada"), p.introduce("App", home)
	// nobody is sent anywhere if it isn't sure where that is
	for _, but := range [][]string{{"redirect_uri", "https://far.example/callback"}, {"redirect_uri", "http://localhost:7777/other"}, {"redirect_uri", "http://127.0.0.1:7777/callback"}, {"redirect_uri", ""}, {"client_id", "nobody"}, {"client_id", ""},
		{"client_id", "https://127.0.0.1/app.json"}, {"client_id", "https://localhost/app.json"}, {"client_id", "http://far.example/app.json"}} {
		ada.ask(http.StatusBadRequest, "GET", "/api/connect?"+a.wants(but...), nil, nil)
		ada.says(http.StatusBadRequest, p.url, a.wants(but...), true)
	}
	for _, but := range [][]string{{"code_challenge", ""}, {"code_challenge", "short"}, {"code_challenge_method", "plain"}, {"code_challenge_method", ""}, {"response_type", "token"}, {"resource", "https://far.example/mcp"}, {"resource", p.url}} {
		if got := ada.says(http.StatusOK, p.url, a.wants(but...), true); got.Has("code") || !got.Has("error") {
			t.Errorf("%v: %v", but, got)
		}
	}
	// the port is any that is free
	ada.ask(http.StatusOK, "GET", "/api/connect?"+a.wants("redirect_uri", "http://localhost:1234/callback"), nil, nil)
	// no more than it asked for, and no more than she ticked
	if _, got := a.trades("/oauth/token", a.code(ada.says(http.StatusOK, p.url, a.wants("scope", "look buy"), true, "homes", "buy").Get("code"))); got.Scope != "look buy" {
		t.Errorf("it got %q", got.Scope)
	}
	nobody := &somebody{place: p}
	for _, back := range []string{"http://far.example/callback", "javascript://x/%0aalert(1)", "ms-msdt://x", "https://a@far.example/"} {
		nobody.ask(http.StatusBadRequest, "POST", "/oauth/register", map[string]any{"client_name": "x", "redirect_uris": []string{back}}, nil)
	}
}

func TestACodeIsGoodOnceForWhoeverAskedForIt(t *testing.T) {
	aside(t)
	p := connecting(t)
	ada, a, other := p.enter("Ada"), p.introduce("App", home), p.introduce("Other", home)
	fresh := func() string { return ada.says(http.StatusOK, p.url, a.wants(), true, "homes").Get("code") }
	for _, but := range [][]string{{"code_verifier", "another-word-that-is-long-enough-to-be-looked-at"}, {"code_verifier", ""}, {"code_verifier", s256(proof)}, {"client_id", other.id}, {"redirect_uri", "http://localhost:7778/callback"}, {"resource", "https://far.example/mcp"}} {
		code := fresh()
		if status, got := p.trades("/oauth/token", a.code(code, but...)); status != http.StatusBadRequest || got.Error != "invalid_grant" && got.Error != "invalid_target" {
			t.Errorf("%v: %d %+v", but, status, got)
		}
		// and that was the only try
		if status, _ := p.trades("/oauth/token", a.code(code)); status != http.StatusBadRequest {
			t.Errorf("%v: it could try again", but)
		}
	}
	code := fresh()
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE agent.codes SET expires_at = now() - interval '1 second' WHERE used_at IS NULL"); err != nil {
		t.Fatal(err)
	}
	if status, _ := p.trades("/oauth/token", a.code(code)); status != http.StatusBadRequest {
		t.Error("a code that ran out still works")
	}
	// one that comes twice takes away what it gave
	code = fresh()
	_, got := p.trades("/oauth/token", a.code(code))
	p.works(got.Access, true)
	if status, _ := p.trades("/oauth/token", a.code(code)); status != http.StatusBadRequest {
		t.Error("a code worked twice")
	}
	p.works(got.Access, false)
	// many at once are no way around that
	code = fresh()
	var good int
	var mu sync.Mutex
	var all sync.WaitGroup
	for range 8 {
		all.Go(func() {
			if status, _ := p.trades("/oauth/token", a.code(code)); status == http.StatusOK {
				mu.Lock()
				good++
				mu.Unlock()
			}
		})
	}
	all.Wait()
	if good != 1 {
		t.Errorf("%d of them got in with one code", good)
	}
}

func TestATokenIsRenewedOnceAndTwiceEndsIt(t *testing.T) {
	aside(t)
	p := connecting(t)
	ada, a, other := p.enter("Ada"), p.introduce("App", home), p.introduce("Other", home)
	first := a.in(ada, "buy")
	if status, _ := p.trades("/oauth/token", other.renewing(first.Refresh)); status != http.StatusBadRequest {
		t.Error("another app could renew it")
	}
	if status, got := p.trades("/oauth/token", url.Values{"grant_type": {"refresh_token"}, "client_id": {a.id}, "refresh_token": {first.Refresh}, "resource": {"https://far.example/mcp"}}); status != http.StatusBadRequest || got.Error != "invalid_target" {
		t.Errorf("for something else it got %d %+v", status, got)
	}
	p.works(first.Refresh, false) // that is no token to come in with
	status, second := p.trades("/oauth/token", a.renewing(first.Refresh))
	if status != http.StatusOK || second.Refresh == first.Refresh || second.Scope != "look buy" {
		t.Fatalf("it got %d %+v", status, second)
	}
	p.works(second.Access, true)
	if status, got := p.trades("/oauth/token", a.renewing(first.Refresh)); status != http.StatusBadRequest || got.Error != "invalid_grant" {
		t.Errorf("the second time it got %d %+v", status, got)
	}
	p.works(first.Access, false)
	p.works(second.Access, false)
	if status, _ := p.trades("/oauth/token", a.renewing(second.Refresh)); status != http.StatusBadRequest {
		t.Error("the newest one still works")
	}
	if left := ada.ask(http.StatusOK, "GET", "/api/agents", nil, nil); left != "[]" {
		t.Errorf("still there: %s", left)
	}
}

func TestATokenIsGoodHereAndOnlyAsLongAsThePlayerWants(t *testing.T) {
	aside(t)
	p := connecting(t)
	ada, a := p.enter("Ada"), p.introduce("App", home)
	sql := func(what string, with ...any) {
		t.Helper()
		if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), what, with...); err != nil {
			t.Fatal(err)
		}
	}
	p.works("nonsense", false)
	got := a.in(ada)
	p.works(got.Access, true)
	// one that was made for another address
	sql("UPDATE agent.agents SET resource = 'https://far.example/mcp'")
	p.works(got.Access, false)
	if status, _ := p.trades("/oauth/token", a.renewing(got.Refresh)); status != http.StatusBadRequest {
		t.Error("a token for another server could be renewed here")
	}
	sql("UPDATE agent.agents SET resource = $1", p.url+"/mcp")
	p.works(got.Access, true)
	sql("UPDATE agent.tokens SET expires_at = now() - interval '1 second' WHERE kind = 'access'")
	p.works(got.Access, false)
	_, got = p.trades("/oauth/token", a.renewing(got.Refresh))
	p.works(got.Access, true)
	// nothing that would let anybody in is in the database
	var there bool
	if err := p.app.db.Q(t.Context()).QueryRow(t.Context(), "SELECT EXISTS (SELECT 1 FROM agent.tokens WHERE hash IN ($1, $2))", got.Access, got.Refresh).Scan(&there); err != nil || there {
		t.Errorf("a token is kept as it is: %v", err)
	}

	// she disconnects it, and it is out at once
	var list []struct {
		ID string `json:"id"`
	}
	ada.ask(http.StatusOK, "GET", "/api/agents", nil, &list)
	ada.ask(http.StatusNoContent, "DELETE", "/api/agents/"+list[0].ID, nil, nil)
	p.works(got.Access, false)
	if status, _ := p.trades("/oauth/token", a.renewing(got.Refresh)); status != http.StatusBadRequest {
		t.Error("it came back in by itself")
	}
	// it signs itself out
	got = a.in(ada)
	if status, _ := p.trades("/oauth/revoke", url.Values{"client_id": {a.id}, "token": {got.Refresh}}); status != http.StatusOK {
		t.Error(status)
	}
	p.works(got.Access, false)

	// what nobody uses any more goes by itself, and what somebody uses stays
	got = a.in(ada)
	gone := a.in(ada)
	sql("UPDATE agent.tokens SET expires_at = now() - interval '1 second' WHERE agent = (SELECT agent FROM agent.tokens WHERE hash = $1)", secret.Hash(gone.Refresh))
	if err := p.app.agent.Tidy(t.Context()); err != nil {
		t.Fatal(err)
	}
	ada.ask(http.StatusOK, "GET", "/api/agents", nil, &list)
	if len(list) != 1 {
		t.Errorf("%d are left", len(list))
	}
	p.works(got.Access, true)
}

// Whoever got back in with a letter wants everybody else out: also an app that was just about to come in.
func TestAPasswordResetEndsAppsToo(t *testing.T) {
	aside(t)
	c := conf(t)
	var mail chan string
	c.Open = true
	c.SMTP, mail = letterbox(t)
	c.MailFrom = "Exoverse <noreply@example.com>"
	p := start(t, c)
	made := p.post("/api/signup", map[string]string{"name": "Ada", "born": "1990-05-17", "email": "ada@example.com", "password": "a boat full of bees"})
	ada := &somebody{place: p, cookie: made.Cookies()[0].Value}
	a := p.introduce("App", home)
	got := a.in(ada)
	waiting := ada.says(http.StatusOK, p.url, a.wants(), true).Get("code")
	p.post("/api/password/forgot", map[string]string{"email": "ada@example.com"})
	var code string
	for code == "" {
		if _, after, ok := strings.Cut(<-mail, "/password_reset/new#code="); ok {
			code = strings.Fields(after)[0]
		}
	}
	if r := p.post("/api/password/reset", map[string]string{"code": code, "password": "a train full of ants"}); r.StatusCode != http.StatusNoContent {
		t.Fatal(r.StatusCode)
	}
	p.works(got.Access, false)
	if status, _ := p.trades("/oauth/token", a.code(waiting)); status != http.StatusBadRequest {
		t.Error("the code still worked")
	}
}
