package server

import (
	"crypto/sha256"
	"encoding/base64"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"testing"
	"testing/fstest"
)

func hashed(script string) string {
	sum := sha256.Sum256([]byte(script))
	return "'sha256-" + base64.StdEncoding.EncodeToString(sum[:]) + "'"
}

// sources takes a policy apart.
func sources(policy string) map[string][]string {
	all := map[string][]string{}
	for d := range strings.SplitSeq(policy, ";") {
		if f := strings.Fields(d); len(f) > 0 {
			all[f[0]] = f[1:]
		}
	}
	return all
}

func TestWhatAPageMayRun(t *testing.T) {
	const first, second = `self.at="http://exoverse.invalid/mcp"`, "if(1<2)\nrun()"
	in := t.TempDir()
	for name, page := range map[string]string{
		"index.html": `<html lang="en"><script src="/_next/a.js" async=""></script><script id="_R_">` + second + `</script><script>` + second + `</script>`,
		"login.html": `<html lang="en"><script>` + first + `</script>`,
		"404.html":   `<script>` + second + `</script>`,
		"worker.js":  "self.onmessage=null",
	} {
		if err := os.WriteFile(filepath.Join(in, name), []byte(page), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	game, err := client(in, slog.New(slog.DiscardHandler))
	if err != nil {
		t.Fatal(err)
	}
	ask := func(h http.HandlerFunc, at string) http.Header {
		w := httptest.NewRecorder()
		safe(h).ServeHTTP(w, httptest.NewRequest(http.MethodGet, at, nil))
		return w.Header()
	}
	door := func(site string) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) { doorway(game, w, r, site, `data-closed="" `) }
	}
	for what, c := range map[string]struct {
		got  http.Header
		runs []string
	}{
		"a page":          {ask(game.ServeHTTP, "/"), []string{"'self'", hashed(second)}},
		"no page":         {ask(game.ServeHTTP, "/nowhere"), []string{"'self'", hashed(second)}},
		"a worker":        {ask(game.ServeHTTP, "/worker.js"), []string{"'self'"}},
		"with an address": {ask(door("http://192.0.2.7:3000"), "/login"), []string{"'self'", hashed(`self.at="http://192.0.2.7:3000/mcp"`)}},
	} {
		p := sources(c.got.Get("Content-Security-Policy"))
		if !slices.Equal(p["script-src"], c.runs) {
			t.Errorf("%s runs %v, not %v", what, p["script-src"], c.runs)
		}
		if !slices.Equal(p["default-src"], []string{"'none'"}) || !slices.Equal(p["frame-ancestors"], []string{"'none'"}) || !slices.Equal(p["style-src"], []string{"'self'"}) {
			t.Errorf("%s has the policy %v", what, p)
		}
		for d, from := range p {
			for _, s := range from {
				// the door alone may ask other servers how they are, and nothing else
				if strings.Contains(s, "eval") || s == "'unsafe-inline'" && d != "style-src-attr" || strings.Contains(s, "://") && !(what == "with an address" && d == "connect-src" && strings.HasSuffix(s, "://*:*/api/server")) || s == "*" {
					t.Errorf("%s lets %s have %s", what, d, s)
				}
			}
		}
		if _, ok := p["upgrade-insecure-requests"]; ok {
			t.Errorf("%s doesn't work over plain http", what)
		}
	}
	// what somebody writes into the address becomes no script of its own
	page := httptest.NewRecorder()
	door(`http://x</script><script>alert(1)</script>`)(page, httptest.NewRequest(http.MethodGet, "/login", nil))
	if strings.Contains(page.Body.String(), "<script>alert") || strings.Contains(page.Header().Get("Content-Security-Policy"), hashed("alert(1)")) {
		t.Error("an address became a script")
	}
	if got := ask(func(w http.ResponseWriter, _ *http.Request) { _, _ = io.WriteString(w, "{}") }, "/api/me").Get("Content-Security-Policy"); got != bare {
		t.Errorf("an answer has the policy %q", got)
	}
}

func TestTheDevelopmentServerMayDoMore(t *testing.T) {
	next := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, _ = io.WriteString(w, `<html lang="en"><script>1</script>`)
	}))
	defer next.Close()
	game, err := client(next.URL, slog.New(slog.DiscardHandler))
	if err != nil {
		t.Fatal(err)
	}
	for what, h := range map[string]http.HandlerFunc{
		"a page":   game.ServeHTTP,
		"the door": func(w http.ResponseWriter, r *http.Request) { doorway(game, w, r, "http://127.0.0.1", "") },
	} {
		w := httptest.NewRecorder()
		safe(h).ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/", nil))
		if got := w.Header().Values("Content-Security-Policy"); !slices.Equal(got, []string{making}) {
			t.Errorf("%s has the policies %q", what, got)
		}
	}
	// a hash would switch 'unsafe-inline' off again
	if strings.Contains(making, "sha256-") {
		t.Error("the development server can't write scripts into its pages")
	}
}

// Every inline script gets its hash, so it is here that one which nobody meant to have is noticed. `make build` runs it over what it built.
func TestNoInlineScriptSlipsIn(t *testing.T) {
	in := os.Getenv("EXOVERSE_BUILT")
	if in == "" {
		t.Skip("EXOVERSE_BUILT doesn't say where the built client is")
	}
	known := []string{
		"(self.__next_f=self.__next_f||[]).push(", "self.__next_f.push(", `(globalThis["TURBOPACK"]`, // by Next
		"if(/[#&]invite=/.test(location.hash))document.documentElement.dataset.invited=", "try{var m=sessionStorage.getItem('house:mode')", // Early.tsx
	}
	handler, whole := regexp.MustCompile(`(?i)<[a-z][^>]*\s(on[a-z]+=|(href|src|action)="?\s*javascript:)`), regexp.MustCompile(`(?is)(<script\b[^>]*>).*?</script>`)
	many := 0
	err := filepath.WalkDir(in, func(at string, d fs.DirEntry, err error) error {
		if err != nil || !strings.HasSuffix(at, ".html") {
			return err
		}
		page, err := os.ReadFile(at)
		if err != nil {
			return err
		}
		many++
		for _, m := range script.FindAllSubmatch(page, -1) {
			if s := string(m[2]); s != "" && !slices.ContainsFunc(known, func(k string) bool { return strings.HasPrefix(s, k) }) {
				t.Errorf("%s has a script that isn't known: %.120s", d.Name(), s)
			}
		}
		rest := whole.ReplaceAll(page, []byte("$1"))
		if m := handler.Find(rest); m != nil {
			t.Errorf("%s has a script in a tag, which the policy blocks: %.200s", d.Name(), m)
		}
		if strings.Contains(strings.ToLower(string(rest)), "<style") {
			t.Errorf("%s has a style sheet written into it, which the policy blocks", d.Name())
		}
		if n := len(policy(page)); n > 3000 {
			t.Errorf("the policy of %s has %d characters, more than some proxies take in a header", d.Name(), n)
		}
		return nil
	})
	if err != nil || many == 0 {
		t.Fatalf("%d pages in %s: %v", many, in, err)
	}
}

func TestPartsOfAPageAreFoundWhereverItWasBuilt(t *testing.T) {
	const windows, linux, asked = "a/__next.!KGRvb3Ip/a/__PAGE__.txt", "b/__next.!KGRvb3Ip.b.__PAGE__.txt", "/%s/__next.!KGRvb3Ip.%[1]s.__PAGE__.txt"
	h := built(fstest.MapFS{windows: {Data: []byte("a")}, linux: {Data: []byte("b")}, "secret.txt": {Data: []byte("no")}})
	for _, want := range []string{"a", "b", "c"} {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest(http.MethodGet, fmt.Sprintf(asked, want), nil))
		if found := w.Code == http.StatusOK && w.Body.String() == want; found != (want != "c") {
			t.Errorf("%s: %d %q", want, w.Code, w.Body)
		}
	}
}

func TestWhatWasPackedWithTheBuildGoesOutThatWay(t *testing.T) {
	const at = "_next/static/chunks/"
	h := built(fstest.MapFS{at + "a.js": {Data: []byte("plain")}, at + "a.js.br": {Data: []byte("packed")}, at + "b.js": {Data: []byte("plain")}})
	for _, c := range []struct{ name, takes, how, body string }{
		{"a.js", "gzip, deflate, br, zstd", "br", "packed"},
		{"a.js", "gzip, deflate", "", "plain"}, // as over plain http
		{"a.js", "", "", "plain"},
		{"b.js", "br", "", "plain"},
	} {
		w, r := httptest.NewRecorder(), httptest.NewRequest(http.MethodGet, "/"+at+c.name, nil)
		r.Header.Set("Accept-Encoding", c.takes)
		h.ServeHTTP(w, r)
		got := w.Header()
		if w.Code != http.StatusOK || w.Body.String() != c.body || got.Get("Content-Encoding") != c.how || !strings.HasPrefix(got.Get("Content-Type"), "text/javascript") || !strings.Contains(got.Get("Cache-Control"), "immutable") {
			t.Errorf("%s for %q: %d %q %v", c.name, c.takes, w.Code, w.Body, got)
		}
	}
}
