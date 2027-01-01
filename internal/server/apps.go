package server

import (
	"net/http"
	"net/url"
	"slices"
	"strings"

	"github.com/flagon-io/exoverse/internal/web"
)

// named gives apps an address of their own, like https://mcp.exoverse.io, with nothing after it. An app that sends something there is at /mcp,
// and a browser gets the page about it. Everything else on that page leads to where the game is. at is empty where they share one address, and
// then it is the one of the game with /mcp at its end.
func named(at, game string, next http.Handler) http.Handler {
	own, err := url.Parse(at)
	if at == "" || err != nil {
		return next
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if web.TraceOf(r.Context()).Passed {
			next.ServeHTTP(w, r) // the one in front has done this already
			return
		}
		here, look := strings.EqualFold(web.Origin(r).Host, own.Host), r.Method == http.MethodGet || r.Method == http.MethodHead
		to := ""
		switch p := r.URL.Path; {
		case here && p == "/":
			u := *r.URL
			u.Path, u.RawPath = "/mcp", ""
			r.URL = &u
		case p == "/mcp":
			to = at
		case !here, p == "/llms.txt", strings.HasPrefix(p, "/.well-known/"), strings.HasPrefix(p, "/_next/"), slices.Contains(icons, p):
		default:
			to = game + r.URL.RequestURI()
		}
		if to == "" {
			next.ServeHTTP(w, r)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		if !look {
			// it would send its token along, and that one isn't good there
			http.Error(w, "Apps connect to "+at, http.StatusNotFound)
			return
		}
		http.Redirect(w, r, to, http.StatusFound)
	})
}
