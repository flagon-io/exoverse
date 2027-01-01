package server

import (
	"cmp"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"testing"
)

// packages of a domain that answer players.
var answering = map[string][]string{
	"accounts": {"accounts", "social"}, "apps": {"agent"}, "homes": {"world", "house"}, "ideas": {"ideas"}, "space": {"space"}, "story": {"story", "comics"}, "gateway": {"play", "live"},
}

var (
	routed = regexp.MustCompile(`"((?:GET|POST|PUT|PATCH|DELETE) /[^" ]*)"|(?:HandleFunc|around)\("(/[^" ]*)"`)
	hole   = regexp.MustCompile(`\{[^}]*\}`)
)

// Every way in that a domain has is known at the front, and leads to that domain and to no other.
func TestTheFrontKnowsEveryWayIn(t *testing.T) {
	mux, count := http.NewServeMux(), 0
	for d, all := range paths {
		for _, p := range all {
			mux.Handle(p, http.RedirectHandler("/"+d, http.StatusFound))
		}
	}
	mux.Handle("/", http.NotFoundHandler())
	look := func(domain, file string) {
		raw, err := os.ReadFile(file)
		if err != nil {
			t.Fatal(err)
		}
		for _, m := range routed.FindAllStringSubmatch(string(raw), -1) {
			method, at, ok := strings.Cut(cmp.Or(m[1], m[2]), " ")
			if !ok {
				method, at = http.MethodGet, m[2]
			}
			if !strings.HasPrefix(at, "/api/") && !strings.HasPrefix(at, "/pair/") && domain != "apps" {
				continue
			}
			count++
			r, err := http.NewRequest(method, "http://exoverse.invalid"+hole.ReplaceAllString(at, "x"), nil)
			if err != nil {
				t.Fatal(err)
			}
			if _, by := mux.Handler(r); !slices.Contains(paths[domain], by) {
				t.Errorf("%s %s is of %s, and the front sends it by %q", method, at, domain, by)
			}
		}
	}
	for d, pkgs := range answering {
		for _, pkg := range pkgs {
			files, err := filepath.Glob("../" + pkg + "/*.go")
			if err != nil || len(files) == 0 {
				t.Fatal(pkg, err)
			}
			for _, f := range files {
				if !strings.HasSuffix(f, "_test.go") {
					look(d, f)
				}
			}
		}
	}
	look("accounts", "me.go")
	if count < 100 {
		t.Errorf("found only %d ways in: does the pattern still fit?", count)
	}
}
