package server

import (
	"cmp"
	"net/http"
	"time"

	"github.com/flagon-io/exoverse/internal/web"
)

// Version is that of the game, as in web/play/package.json.
const Version = "0.0.1"

const aboutPath = "/api/server"

// about is what a server says about itself to whoever looks for one to join, before they are anybody here: numbers, and nothing about who
// plays. web/play/src/rules/base/servers.ts reads it, on the pages of other servers too, which may be older or newer than this one.
type about struct {
	Game    string `json:"game"`
	Name    string `json:"name"`
	Version string `json:"version"`
	Players int    `json:"players"`
	// Room is how many can play at once, or nothing if nobody counts.
	Room *int `json:"room"`
	// Open is whether anybody may make an account.
	Open bool `json:"open"`
}

// aboutRoutes is the one answer that pages of other servers may read. It takes no cookie, and asks no database: a server that sleeps goes
// on sleeping.
func (a *App) aboutRoutes(mux *http.ServeMux) {
	pace := &paces{every: time.Second, most: 20}
	mux.HandleFunc("GET "+aboutPath, web.Handle(a.log, func(w http.ResponseWriter, r *http.Request) error {
		// for whoever is refused as well, or their page could not tell that from a server that isn't there
		w.Header().Set("Access-Control-Allow-Origin", "*")
		if !pace.may(a.players.From(r)) {
			w.Header().Set("Retry-After", "5")
			return web.Refuse(http.StatusTooManyRequests, "Slow down a little")
		}
		says := about{Game: "exoverse", Name: cmp.Or(a.cfg.Name, "Exoverse"), Version: Version, Players: a.play.Count(), Open: a.cfg.Open}
		if a.cfg.MaxPlayers > 0 {
			says.Room = &a.cfg.MaxPlayers
		}
		return web.Answer(w, http.StatusOK, says)
	}))
}
