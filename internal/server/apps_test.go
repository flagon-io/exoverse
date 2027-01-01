package server

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"net/http/httputil"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/modelcontextprotocol/go-sdk/auth"
	"github.com/modelcontextprotocol/go-sdk/mcp"
	"github.com/modelcontextprotocol/go-sdk/oauthex"
)

// Two hosts lead to one server: the one of the game, and one that only apps use. Nothing comes after the name of that one.
func TestAppsAtAnAddressOfTheirOwn(t *testing.T) {
	aside(t)
	var to *url.URL
	host := func() string {
		s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			(&httputil.ReverseProxy{Rewrite: func(q *httputil.ProxyRequest) { q.SetURL(to); q.Out.Host = q.In.Host }}).ServeHTTP(w, r)
		}))
		t.Cleanup(s.Close)
		return s.URL
	}
	c := conf(t)
	c.PublicURL, c.MCPURL = host(), host()
	if err := os.WriteFile(filepath.Join(c.Client, "mcp.html"), []byte(`<html lang="en"><code>http://exoverse.invalid/mcp</code><code>Read http://exoverse.invalid/llms.txt</code><img src="http://exoverse.invalid/icon.svg">`), 0o600); err != nil {
		t.Fatal(err)
	}
	p := start(t, c)
	to, _ = url.Parse(p.url)
	ada := p.enter("Ada")

	h, err := auth.NewAuthorizationCodeHandler(&auth.AuthorizationCodeHandlerConfig{
		DynamicClientRegistrationConfig: &auth.DynamicClientRegistrationConfig{Metadata: &oauthex.ClientRegistrationMetadata{ClientName: "Test app", RedirectURIs: []string{home}}},
		AuthorizationCodeFetcher: func(_ context.Context, a *auth.AuthorizationArgs) (*auth.AuthorizationResult, error) {
			if !strings.HasPrefix(a.URL, c.PublicURL+"/oauth/authorize?") {
				t.Errorf("she is asked at %s", a.URL)
			}
			u, err := url.Parse(a.URL)
			if err != nil {
				return nil, err
			}
			got := ada.says(http.StatusOK, p.url, u.RawQuery, true)
			return &auth.AuthorizationResult{Code: got.Get("code"), State: got.Get("state"), Iss: got.Get("iss")}, nil
		},
	})
	if err != nil {
		t.Fatal(err)
	}
	s, err := mcp.NewClient(&mcp.Implementation{Name: "test", Version: "1"}, nil).Connect(t.Context(), &mcp.StreamableClientTransport{Endpoint: c.MCPURL, OAuthHandler: h, DisableStandaloneSSE: true}, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	if out, err := s.CallTool(t.Context(), &mcp.CallToolParams{Name: "my_homes"}); err != nil || out.IsError {
		t.Errorf("it saw %+v: %v", out, err)
	}

	var about struct{ Address string }
	if ada.ask(http.StatusOK, "GET", "/api/connect/address", nil, &about); about.Address != c.MCPURL {
		t.Errorf("the settings say %q", about.Address)
	}
	stay := &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	for _, one := range []struct {
		method, at string
		status     int
		to         string
	}{
		{"GET", c.MCPURL + "/", http.StatusOK, ""},
		{"GET", c.MCPURL + "/llms.txt", http.StatusOK, ""},
		{"GET", c.MCPURL + "/_next/static/plan.js", http.StatusOK, ""},
		{"GET", c.MCPURL + "/mcp", http.StatusFound, c.MCPURL},
		{"GET", c.PublicURL + "/mcp", http.StatusFound, c.MCPURL},
		{"GET", c.MCPURL + "/signup?return_to=/mcp", http.StatusFound, c.PublicURL + "/signup?return_to=/mcp"},
		{"GET", c.MCPURL + "//far.example", http.StatusFound, c.PublicURL + "//far.example"},
		{"POST", c.PublicURL + "/mcp", http.StatusNotFound, ""},
		{"POST", c.MCPURL + "/api/signin", http.StatusNotFound, ""},
	} {
		r, _ := http.NewRequest(one.method, one.at, nil)
		r.Header.Set("Accept", "text/html")
		got, err := stay.Do(r)
		if err != nil {
			t.Fatal(err)
		}
		raw, _ := io.ReadAll(got.Body)
		_ = got.Body.Close()
		if got.StatusCode != one.status || got.Header.Get("Location") != one.to {
			t.Errorf("%s %s: %d to %q", one.method, one.at, got.StatusCode, got.Header.Get("Location"))
		}
		if strings.HasSuffix(one.at, c.MCPURL+"/") && (!strings.Contains(string(raw), "<code>"+c.MCPURL+"</code>") || !strings.Contains(string(raw), "Read "+c.MCPURL+"/llms.txt")) {
			t.Errorf("the page says %s", raw)
		}
	}
}
