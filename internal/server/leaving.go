package server

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"mime"
	"net/http"
	"time"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/clients/leaving"
	"github.com/flagon-io/exoverse/internal/config"
	"github.com/flagon-io/exoverse/internal/web"
)

// bornRoutes are for somebody who has an account from before anybody was asked when they were born.
func (a *App) bornRoutes(mux *http.ServeMux) {
	mux.Handle("POST /api/me/born", a.who.Early(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			Born string `json:"born"`
		}
		if err := web.Read(w, r, 256, &in); err != nil {
			return err
		}
		gone, err := a.who.Born(r.Context(), w, r, &me.Account, in.Born)
		if err != nil {
			return err
		}
		if gone {
			a.live.Out(r.Context(), me.ID)
			a.play.Out(r.Context(), me.ID)
			a.who.Changed(r.Context())
			http.SetCookie(w, &http.Cookie{Name: accounts.Cookie, Path: "/", HttpOnly: true, SameSite: http.SameSiteLaxMode, MaxAge: -1, Secure: web.Origin(r).Scheme == "https"})
		}
		return web.Answer(w, http.StatusOK, map[string]bool{"gone": gone})
	}))
}

// leavingRoutes are how somebody gets everything there is about them, and how they go for good.
func (a *App) leavingRoutes(mux *http.ServeMux) {
	a.bornRoutes(mux)
	mux.Handle("GET /api/me/data", a.who.Early(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx := r.Context()
		if err := a.who.Slowly(ctx, "data", me.ID, 10, time.Hour); err != nil {
			return err
		}
		type part struct {
			name string
			what any
		}
		mine, err := a.who.Whole(ctx, me.ID)
		if err != nil {
			return err
		}
		people, err := a.social.Whole(ctx, me.ID)
		if err != nil {
			return err
		}
		all := []part{{"made", time.Now().UTC()}, {"account", mine}, {"people", people}}
		for _, d := range config.Domains {
			if d == "accounts" {
				continue
			}
			raw, err := leaving.Whole(ctx, a.ways[d], d, me.ID)
			if err != nil {
				return err
			}
			all = append(all, part{d, raw})
		}
		houses, err := a.homes.Houses(ctx, me.ID)
		if err != nil {
			return err
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "private, no-store")
		w.Header().Set("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": "exoverse-" + me.Name + ".json"}))
		// Somebody can have many homes, and all of them at once would be a lot to hold. So the rest goes out as it comes. If it can't all be
		// had, the line breaks, and nobody takes half a file for a whole one.
		to := jsontext.NewEncoder(w, jsontext.WithIndent(" "))
		put := func(err error) {
			if err != nil {
				a.log.Warn("a file of somebody's data broke off", "request", web.TraceOf(ctx).Request, "error", web.Kind(err))
				panic(http.ErrAbortHandler)
			}
		}
		put(to.WriteToken(jsontext.BeginObject))
		for _, p := range all {
			put(to.WriteToken(jsontext.String(p.name)))
			put(json.MarshalEncode(to, p.what))
		}
		put(to.WriteToken(jsontext.String("houses")))
		put(to.WriteToken(jsontext.BeginArray))
		for _, h := range houses {
			raw, err := a.homes.WholeHouse(ctx, me.ID, h.ID)
			put(err)
			put(to.WriteValue(raw))
		}
		put(to.WriteToken(jsontext.EndArray))
		put(to.WriteToken(jsontext.EndObject))
		return nil
	}))
	mux.Handle("POST /api/me/leave", a.who.Early(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			// Word is their password, or their username if they never had one.
			Word string `json:"word"`
		}
		if err := web.Read(w, r, 8192, &in); err != nil {
			return err
		}
		until, err := a.who.Leave(r.Context(), r, &me.Account, in.Word)
		if err != nil {
			return err
		}
		a.live.Out(r.Context(), me.ID)
		a.play.Out(r.Context(), me.ID)
		http.SetCookie(w, &http.Cookie{Name: accounts.Cookie, Path: "/", HttpOnly: true, SameSite: http.SameSiteLaxMode, MaxAge: -1, Secure: web.Origin(r).Scheme == "https"})
		out := struct {
			// Until is when it goes for good, or nothing if it is gone.
			Until int64 `json:"until,omitzero"`
		}{}
		if !until.IsZero() {
			out.Until = until.UnixMilli()
		}
		return web.Answer(w, http.StatusOK, out)
	}))
}
