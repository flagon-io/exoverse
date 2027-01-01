package agent

import (
	"crypto/tls"
	"errors"
	"net/http"
	"net/http/httptest"
	"net/netip"
	"net/url"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func TestOnlyTheInternetIsAbroad(t *testing.T) {
	for at, want := range map[string]bool{
		"1.1.1.1": true, "2606:4700::1111": true, "::ffff:1.1.1.1": true,
		"127.0.0.1": false, "10.1.2.3": false, "172.16.0.1": false, "192.168.1.1": false, "169.254.169.254": false, "100.64.0.1": false, "0.0.0.0": false, "198.18.0.1": false,
		"224.0.0.1": false, "255.255.255.255": false, "::1": false, "::": false, "fe80::1": false, "fd00::1": false, "::ffff:127.0.0.1": false, "::ffff:10.0.0.1": false,
		"64:ff9b::a00:1": false, "2002:7f00:1::": false, "2001:db8::1": false, "ff02::1": false,
	} {
		if abroad(netip.MustParseAddr(at)) != want {
			t.Errorf("%s abroad: %v", at, !want)
		}
	}
}

// An app names an address that leads to where only the server can go. A name that is looked up gets no further than a number, and nobody is
// followed who sends us on.
func TestNobodyIsLedIntoThePrivateNetwork(t *testing.T) {
	var asked atomic.Int32
	inside := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		asked.Add(1)
		_, _ = w.Write([]byte("{}"))
	}))
	defer inside.Close()
	trusting := func(t *http.Transport) { t.TLSClientConfig = &tls.Config{InsecureSkipVerify: true} }
	named := strings.Replace(inside.URL, "127.0.0.1", "localhost", 1)
	for _, at := range []string{inside.URL + "/app.json", named + "/app.json"} {
		if _, _, err := fetch(t.Context(), outside(abroad, trusting), at); !errors.Is(err, errPrivate) {
			t.Errorf("%s: %v", at, err)
		}
	}
	if n := asked.Load(); n != 0 {
		t.Errorf("it was asked %d times", n)
	}
	// the same server can be read once such addresses are fine, so it is the address that was in the way
	everywhere := outside(func(netip.Addr) bool { return true }, trusting)
	if _, _, err := fetch(t.Context(), everywhere, inside.URL+"/app.json"); err != nil {
		t.Error(err)
	}
	asked.Store(0)
	on := httptest.NewTLSServer(http.RedirectHandler(inside.URL+"/secret", http.StatusFound))
	defer on.Close()
	if _, _, err := fetch(t.Context(), everywhere, on.URL+"/app.json"); err == nil || asked.Load() != 0 {
		t.Errorf("it was sent on: %v", err)
	}
}

func TestAPageOfAnAppIsShortAndQuick(t *testing.T) {
	var says func(w http.ResponseWriter, r *http.Request)
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { says(w, r) }))
	defer s.Close()
	by := outside(func(netip.Addr) bool { return true }, nil)
	says = func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write(make([]byte, mostSaid+1)) }
	if _, _, err := fetch(t.Context(), by, s.URL); err == nil {
		t.Error("it read more than it should")
	}
	says = func(_ http.ResponseWriter, r *http.Request) { <-r.Context().Done() }
	by.Timeout = 50 * time.Millisecond
	if _, _, err := fetch(t.Context(), by, s.URL); err == nil {
		t.Error("it waited for one that never answers")
	}
	by.Timeout = 5 * time.Second
	for says_, want := range map[string]time.Duration{"": 5 * time.Minute, "no-store, max-age=0": 5 * time.Minute, "public, max-age=3600": time.Hour, "max-age=999999999": 24 * time.Hour, "s-maxage=99999": 5 * time.Minute} {
		says = func(w http.ResponseWriter, _ *http.Request) { w.Header().Set("Cache-Control", says_) }
		if _, good, err := fetch(t.Context(), by, s.URL); err != nil || good != want {
			t.Errorf("%q is good for %v: %v", says_, good, err)
		}
	}
}

func TestWhatAnAppSaysAboutItself(t *testing.T) {
	const id = "https://app.example/me.json"
	for raw, fine := range map[string]bool{
		`{"client_id":"https://app.example/me.json","client_name":"App","redirect_uris":["https://app.example/back"],"more":1}`:                                       true,
		`{"client_id":"https://app.example/other.json","client_name":"App","redirect_uris":["https://app.example/back"]}`:                                             false,
		`{"client_id":"https://app.example/me.json","redirect_uris":["https://app.example/back"]}`:                                                                    false,
		`{"client_id":"https://app.example/me.json","client_name":"App","redirect_uris":[]}`:                                                                          false,
		`{"client_id":"https://app.example/me.json","client_name":"App","redirect_uris":["https://app.example/back"],"client_secret":"x"}`:                            false,
		`{"client_id":"https://app.example/me.json","client_name":"App","redirect_uris":["https://app.example/back"],"token_endpoint_auth_method":"private_key_jwt"}`: false,
		`<html>`: false,
	} {
		if _, err := described(id, []byte(raw)); (err == nil) != fine {
			t.Errorf("%s: %v", raw, err)
		}
	}
	if n := named("  Cl\u202eau\u200bde\n\x00Code "); n != "Claude Code" {
		t.Errorf("it is called %q", n)
	}
	for at, fine := range map[string]bool{"https://app.example/me.json": true, "https://app.example": false, "https://app.example/": false, "http://app.example/me.json": false, "https://app.example:8443/me.json": false,
		"https://a:b@app.example/me.json": false, "https://app.example/me.json#x": false, "https://app.example/a/../me.json": false} {
		if (addressed(at) == nil) != fine {
			t.Errorf("%s is an address: %v", at, !fine)
		}
	}
}

func TestSomebodyIsOnlySentBackWhereTheAppSaid(t *testing.T) {
	c := client{Redirects: []string{"http://localhost/callback", "http://127.0.0.1:33418/", "https://app.example/back?a=1", "cursor://anysphere.cursor-mcp/oauth/callback", "com.example.app://back/", "javascript://x/%0aalert(1)", "http://far.example/back"}}
	for at, want := range map[string]bool{
		"http://localhost/callback": true, "http://localhost:51234/callback": true, "http://127.0.0.1:9/": true, "https://app.example/back?a=1": true,
		"cursor://anysphere.cursor-mcp/oauth/callback": true, "com.example.app://back/": true,
		"http://localhost:51234/callback/": false, "http://localhost:51234/other": false, "http://localhost:51234/callback?x=1": false, "http://127.0.0.1:51234/callback": false, "https://localhost/callback": false,
		"http://localhost:0/callback": false, "http://localhost:99999/callback": false, "http://localhost@far.example/callback": false, "http://localhost:1@far.example/callback": false, "http://localhost.far.example/callback": false,
		"https://app.example:444/back?a=1": false, "https://app.example/back": false, "https://app.example/back?a=1#x": false, "https://APP.example/back?a=1": false, "https://far.example/back?a=1": false,
		`http://localhost\@far.example/callback`: false, "javascript://x/%0aalert(1)": false, "http://far.example/back": false, "ms-msdt://x": false, "": false,
	} {
		if _, is := c.back(at); is != want {
			t.Errorf("%s: %v", at, is)
		}
	}
	// what was in the address already stays there
	u, _ := c.back("https://app.example/back?a=1")
	q := &request{client: &c, back: u, state: "s&t"}
	if to := q.to("https://game.example", url.Values{"code": {"x"}}); to != "https://app.example/back?a=1&code=x&iss=https%3A%2F%2Fgame.example&state=s%26t" {
		t.Error(to)
	}
}
