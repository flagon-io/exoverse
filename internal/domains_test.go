// Package internal_test keeps the domains of the server apart, so that each of them can become a service of its own (docs/server.md).
package internal_test

import (
	"go/parser"
	"go/token"
	"maps"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"testing"
)

const module = "github.com/flagon-io/exoverse/internal/"

// domains says which packages would move out together.
var domains = map[string][]string{
	"accounts": {"accounts", "social", "sudo"},
	"apps":     {"agent"},
	"homes":    {"world", "house", "form", "craft", "sketch", "hull"},
	"story":    {"story", "comics"},
	"space":    {"space"},
	"maps":     {"maps"},
	"play":     {"play", "live"},
	"ideas":    {"ideas"},
}

// shared belongs to nobody: it holds no data, or it is what puts the others together.
var shared = []string{"bus", "calls", "config", "content", "database", "geo", "land", "laz", "owed", "post", "roofs", "saved", "saves", "secret", "server", "store", "telemetry", "testbucket", "web"}

// links are the packages of one domain that still call another one in Go, instead of asking its client (clients, over calls). A new one is
// a mistake. Maps keep nothing that can't be asked for again, so homes have them in their own program for as long as nobody else needs any.
var links = []string{"world > maps"}

func domainOf(pkg string) string {
	for name, all := range domains {
		if slices.Contains(all, pkg) {
			return name
		}
	}
	return ""
}

// sources are the Go files of each package, without its tests.
func sources(t *testing.T) map[string][]string {
	t.Helper()
	files, err := filepath.Glob("*/*.go")
	if err != nil || len(files) == 0 {
		t.Fatal("no sources", err)
	}
	all := map[string][]string{}
	for _, f := range files {
		if !strings.HasSuffix(f, "_test.go") {
			pkg := filepath.Dir(f)
			all[pkg] = append(all[pkg], f)
		}
	}
	return all
}

func TestEveryPackageHasItsPlace(t *testing.T) {
	for pkg := range sources(t) {
		if domainOf(pkg) == "" && !slices.Contains(shared, pkg) {
			t.Errorf("internal/%s belongs to no domain: put it into domains, or into shared if it keeps nothing", pkg)
		}
	}
}

func TestDomainsStayApart(t *testing.T) {
	found := map[string]bool{}
	for pkg, files := range sources(t) {
		from := domainOf(pkg)
		for _, f := range files {
			parsed, err := parser.ParseFile(token.NewFileSet(), f, nil, parser.ImportsOnly)
			if err != nil {
				t.Fatal(err)
			}
			for _, i := range parsed.Imports {
				other, ours := strings.CutPrefix(strings.Trim(i.Path.Value, `"`), module)
				if to := domainOf(other); ours && to != "" && from != "" && to != from {
					found[pkg+" > "+other] = true
				}
			}
		}
	}
	for _, l := range slices.Sorted(maps.Keys(found)) {
		if !slices.Contains(links, l) {
			t.Errorf("a new link between domains: %s", l)
		}
	}
	for _, l := range links {
		if !found[l] {
			t.Errorf("%s is gone, well done: take it off the list", l)
		}
	}
}

// The clients are what everybody may know of a domain, so they know none from the inside; and nobody but the server puts a domain
// together.
func TestClientsKnowNoDomainFromTheInside(t *testing.T) {
	files, err := filepath.Glob("clients/*/*.go")
	if err != nil || len(files) == 0 {
		t.Fatal("no clients", err)
	}
	for pkg, more := range sources(t) {
		if slices.Contains(shared, pkg) && pkg != "server" && pkg != "saves" {
			files = append(files, more...)
		}
	}
	for _, f := range files {
		parsed, err := parser.ParseFile(token.NewFileSet(), f, nil, parser.ImportsOnly)
		if err != nil {
			t.Fatal(err)
		}
		for _, i := range parsed.Imports {
			if other, ours := strings.CutPrefix(strings.Trim(i.Path.Value, `"`), module); ours && domainOf(other) != "" {
				t.Errorf("%s knows %s", f, other)
			}
		}
	}
}

var (
	books      = regexp.MustCompile(`owed\.New\([^)]*"([a-z]+)\.owed"`)
	touched    = regexp.MustCompile(`(?i)\b(?:from|into|update|join|table|truncate|references)\s+(?:if (?:not )?exists\s+)?([a-z]+)\.[a-z_]+`)
	statements = regexp.MustCompile(`;\s*\n`)
	schema     = regexp.MustCompile(`(?i)create schema ([a-z]+)`)
)

// Nobody reads or writes what another domain keeps, and no key points across: tables could stand in different databases tomorrow.
func TestTablesStayWithTheirOwner(t *testing.T) {
	migrations, err := filepath.Glob("database/migrations/*.sql")
	if err != nil || len(migrations) == 0 {
		t.Fatal("no migrations", err)
	}
	schemas := map[string]bool{}
	for _, f := range migrations {
		b, err := os.ReadFile(f)
		if err != nil {
			t.Fatal(err)
		}
		for _, m := range schema.FindAllStringSubmatch(string(b), -1) {
			schemas[strings.ToLower(m[1])] = true
		}
		for _, s := range statements.Split(string(b), -1) {
			in := map[string]bool{}
			for _, m := range touched.FindAllStringSubmatch(s, -1) {
				in[domainOf(strings.ToLower(m[1]))] = true
			}
			if len(in) > 1 {
				t.Errorf("%s: one statement over %v", f, slices.Sorted(maps.Keys(in)))
			}
		}
	}
	for pkg, files := range sources(t) {
		for _, f := range files {
			if filepath.ToSlash(f) == "database/aside.go" {
				continue // before the first release it carries the hosts over a wiped world, whoever's tables that takes
			}
			b, err := os.ReadFile(f)
			if err != nil {
				t.Fatal(err)
			}
			for _, m := range slices.Concat(touched.FindAllStringSubmatch(string(b), -1), books.FindAllStringSubmatch(string(b), -1)) {
				if s := strings.ToLower(m[1]); schemas[s] && domainOf(s) != domainOf(pkg) {
					t.Errorf("%s uses a table of %s: %s", f, s, m[0])
				}
			}
		}
	}
}
