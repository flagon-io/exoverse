package server

import (
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strconv"
	"testing"

	"github.com/flagon-io/exoverse/internal/web"
)

func TestFloodsStopAtTheGate(t *testing.T) {
	count := func(n int, method, path string, from func(i int) string) (through int) {
		h := atMost(slog.New(slog.DiscardHandler), func(r *http.Request) string { return r.Header.Get("From") }, http.HandlerFunc(func(http.ResponseWriter, *http.Request) { through++ }))
		for i := range n {
			r := httptest.NewRequest(method, path, nil)
			r.Header.Set("From", from(i))
			w := httptest.NewRecorder()
			h.ServeHTTP(w, r)
			if w.Code != http.StatusOK && (w.Code != http.StatusTooManyRequests || w.Header().Get("Retry-After") == "") {
				t.Fatalf("it says %d with %v", w.Code, w.Header())
			}
		}
		return through
	}
	one := func(int) string { return "203.0.113.7" }
	for name, c := range map[string]struct {
		method, path string
		from         func(int) string
		least, most  int
	}{
		"asking":                      {"GET", "/api/world", one, 800, 1000},
		"changing":                    {"PUT", "/api/layouts/x", one, 200, 300},
		"what costs":                  {"POST", "/api/settle/search", one, 60, 70},
		"one line has many addresses": {"POST", "/api/drafts", func(i int) string { return "2001:db8::" + strconv.Itoa(i) }, 60, 70},
		"others have their own":       {"POST", "/api/drafts", func(i int) string { return "203.0." + strconv.Itoa(i/250) + "." + strconv.Itoa(i%250) }, 2000, 2000},
		"a picture is no question":    {"GET", "/_next/static/x.js", one, 2000, 2000},
		"at home, or behind a proxy":  {"POST", "/api/drafts", func(int) string { return "172.17.0.1" }, 2000, 2000},
	} {
		if n := count(2000, c.method, c.path, c.from); n < c.least || n > c.most {
			t.Errorf("%s: %d of 2000 went through, want %d to %d", name, n, c.least, c.most)
		}
	}
}

// What another one of our servers passes on was counted there.
func TestWhatWasCountedIsNotCountedAgain(t *testing.T) {
	n := 0
	h := atMost(slog.New(slog.DiscardHandler), func(*http.Request) string { return "203.0.113.7" }, http.HandlerFunc(func(http.ResponseWriter, *http.Request) { n++ }))
	for range 500 {
		r := httptest.NewRequest("POST", "/api/drafts", nil)
		h.ServeHTTP(httptest.NewRecorder(), r.WithContext(web.Tracing(r.Context(), web.Trace{Passed: true})))
	}
	if n != 500 {
		t.Errorf("%d of 500 went through", n)
	}
}

func TestACrowdForgetsOnlyWhoLeft(t *testing.T) {
	p := paces{every: 1 << 40, most: 1}
	if !p.may("busy") || p.may("busy") {
		t.Fatal("one is one")
	}
	for i := range crowd + 5 {
		p.may(strconv.Itoa(i))
	}
	if p.may("busy") {
		t.Error("a crowd makes it forget who asked too much")
	}
	if len(p.all)+len(p.before) > 2*crowd {
		t.Error("it grows")
	}
}
