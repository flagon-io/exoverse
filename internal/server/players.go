package server

import (
	"encoding/json/jsontext"
	"net/http"
	"regexp"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/clients/story"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/web"
)

// Profile is a player's page: what everybody who plays here may know of them. Where they live, where they are and how much money they have
// is not part of it. Since is the month they came in, and Won the days: to the minute they could be held next to what happens on a street.
type Profile struct {
	ID    string         `json:"id"`
	Name  string         `json:"name"`
	Looks jsontext.Value `json:"looks"`
	Host  bool           `json:"host,omitzero"`
	Admin bool           `json:"admin,omitzero"`
	Since int64          `json:"since"`
	story.Card
}

// Best is somebody on the list of the best at something.
type Best struct {
	Name  string `json:"name"`
	N     int64  `json:"n"`
	Place int    `json:"place"`
}

// bestOf is how many are on such a list.
const bestOf = 10

// playerPage is the address of somebody's page, or of who is best at something. All of them are the same file, which reads from the address whose it is.
var playerPage = regexp.MustCompile(`^/players/(by/[a-z]+|[A-Za-z0-9][A-Za-z0-9_-]*)$`)

func (a *App) playersRoutes(mux *http.ServeMux) {
	mux.Handle("GET /api/players/{name}", a.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx := r.Context()
		apart, err := a.social.Apart(ctx, me.ID)
		if err != nil {
			return err
		}
		p, err := a.who.Called(ctx, r.PathValue("name"))
		if err != nil {
			return err
		}
		// whoever is blocked hears the same as if there were nobody
		if p == nil || slices.Contains(apart, p.ID) {
			return web.Refuse(http.StatusNotFound, "Nobody here goes by that name")
		}
		out := Profile{ID: p.ID, Name: p.Name, Looks: p.Looks, Host: p.Host, Admin: p.Runs()}
		if out.Since, err = a.who.Since(ctx, p.ID); err != nil {
			return err
		}
		if out.Card, err = a.told.Card(ctx, p.ID); err != nil {
			return err
		}
		came := time.UnixMilli(out.Since).UTC()
		out.Since = time.Date(came.Year(), came.Month(), 1, 0, 0, 0, 0, time.UTC).UnixMilli()
		if p.ID != me.ID {
			for _, steps := range out.Won {
				for i := range steps {
					steps[i] -= steps[i] % (24 * 60 * 60)
				}
			}
		}
		w.Header().Set("Cache-Control", "private, no-store")
		return web.Answer(w, http.StatusOK, out)
	}))
	mux.Handle("GET /api/records/{stat}", a.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx, stat := r.Context(), r.PathValue("stat")
		if !slices.ContainsFunc(content.Get().Records, func(c content.Record) bool { return c.ID == stat }) {
			return web.Refuse(http.StatusNotFound, "Nobody counts that")
		}
		without, err := a.social.Apart(ctx, me.ID)
		if err != nil {
			return err
		}
		banned, err := a.who.Banned(ctx)
		if err != nil {
			return err
		}
		all, err := a.told.Best(ctx, stat, append(without, banned...), bestOf)
		if err != nil {
			return err
		}
		names, err := a.who.Names(ctx)
		if err != nil {
			return err
		}
		out := make([]Best, 0, len(all))
		for _, b := range all {
			if name := names[b.Account]; name != "" {
				out = append(out, Best{name, b.N, b.Place})
			}
		}
		w.Header().Set("Cache-Control", "private, no-store")
		return web.Answer(w, http.StatusOK, out)
	}))
}
