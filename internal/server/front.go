package server

import (
	"fmt"
	"net/http"
	"slices"

	"github.com/flagon-io/exoverse/internal/calls"
	"github.com/flagon-io/exoverse/internal/config"
)

// paths are the ways in to each domain, for whoever stands at the address that players know and doesn't have the domain itself. One that
// ends with a slash is everything below it. The more exact one goes first, so homes and accounts can share a word. A test compares it with
// what the domains really answer.
var paths = map[string][]string{
	"accounts": {
		"/api/me", "/api/me/", "/api/people", "/api/people/", "/api/signin", "/api/signout", "/api/signup", "/api/signup/", "/api/invitation",
		"/api/password/", "/api/email/", "/api/sessions", "/api/sessions/", "/api/pairings", "/pair/",
		"/api/chat", "/api/friends", "/api/friends/", "/api/players/", "/api/records/", "/api/faces", "/api/blocks/", "/api/party", "/api/party/", "/api/reports", "/api/reports/", "/api/log",
	},
	"apps": {"/mcp", "/llms.txt", "/.well-known/", "/oauth/register", "/oauth/token", "/oauth/revoke", "/api/agents", "/api/agents/", "/api/connect", "/api/connect/"},
	"homes": {
		"/api/world", "/api/world/", "/api/claims", "/api/claims/", "/api/settle", "/api/settle/", "/api/blueprints", "/api/blueprints/", "/api/starters", "/api/drafts", "/api/drafts/", "/api/goods", "/api/models", "/api/models/", "/api/brought", "/api/brought/", "/api/offer", "/api/unread", "/api/unread/", "/api/unclaimed", "/api/unclaimed/", "/api/help/",
		"/api/household", "/api/household/", "/api/keys", "/api/keys/", "/api/keyring/", "/api/sights/",
		"/api/house", "/api/devices/", "/api/layouts", "/api/layouts/", "/api/lab", "/api/followups", "/api/followups/", "/api/media/", "/api/webhooks", "/api/webhooks/",
	},
	"ideas":   {"/api/ideas"},
	"space":   {"/api/outposts", "/api/outposts/", "/api/finds"},
	"story":   {"/api/me/story", "/api/me/story/", "/api/comics", "/api/comics/"},
	"gateway": {"/api/play", "/api/stream"},
}

// passOn sends what players ask of a domain that is elsewhere to the program that has it.
func (a *App) passOn(mux *http.ServeMux) error {
	for _, d := range slices.Concat(config.Domains, []string{"gateway"}) {
		at := a.cfg.Where(d)
		if at == "" {
			continue
		}
		to, err := calls.Through(a.log, at, a.cfg.ClusterSecret, a.players.From)
		if err != nil {
			return fmt.Errorf("%s: %w", d, err)
		}
		for _, p := range paths[d] {
			mux.Handle(p, to)
		}
	}
	return nil
}
