package accounts

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"

	"rsc.io/qr"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/web"
)

var mobile = regexp.MustCompile(`Mobile|Android|iPhone`)

func (s *Service) let(w http.ResponseWriter, r *http.Request, cookie string) {
	http.SetCookie(w, &http.Cookie{Name: Cookie, Value: cookie, Path: "/", HttpOnly: true, SameSite: http.SameSiteLaxMode, MaxAge: year, Secure: web.Origin(r).Scheme == "https"})
}

// Routes are the ways in: the door, links, and what one carries.
func (s *Service) Routes(mux *http.ServeMux) {
	s.loginRoutes(mux)
	// asks first: a link preview or a virus scanner that opens the link must not use it up
	mux.Handle("GET /pair/{code}", web.Handle(s.log, func(w http.ResponseWriter, r *http.Request) error {
		as, ok, err := s.Waits(r.Context(), r.PathValue("code"))
		switch {
		case err != nil:
			return err
		case !ok:
			tooLate(w)
		case as != "":
			page{Title: "Come in as " + as, Text: "This browser gets into the world as this player.", Form: `<form method="post"><button>Come in</button></form>`}.show(w)
		default:
			// the code goes behind the #, which no browser sends to anybody
			w.Header().Set("Cache-Control", "no-store")
			http.Redirect(w, r, "/signup#invite="+url.PathEscape(r.PathValue("code")), http.StatusSeeOther)
		}
		return nil
	}))
	mux.Handle("POST /pair/{code}", web.Handle(s.log, func(w http.ResponseWriter, r *http.Request) error {
		if web.Foreign(r) {
			tooLate(w)
			return nil
		}
		cookie, err := s.Pair(r.Context(), r.PathValue("code"), browserOf(r.UserAgent()))
		if err != nil {
			return err
		}
		if cookie == "" {
			tooLate(w)
			return nil
		}
		s.Changed(r.Context())
		s.let(w, r, cookie)
		to := "/"
		if mobile.MatchString(r.UserAgent()) {
			to = "/phone"
		}
		w.Header().Set("Cache-Control", "no-store")
		http.Redirect(w, r, to, http.StatusSeeOther)
		return nil
	}))
	// a link that lets one more browser of one's own in, or a friend, and the QR code of it for every address this server may have
	mux.Handle("POST /api/pairings", s.API(func(w http.ResponseWriter, r *http.Request, me *Player) error {
		var in struct {
			Friend bool `json:"friend"`
		}
		if err := web.Read(w, r, 1024, &in); err != nil {
			return err
		}
		minutes, as := 10, &me.ID
		if in.Friend {
			minutes, as = 24*60, nil
		}
		code, err := s.NewPairing(r.Context(), time.Duration(minutes)*time.Minute, as)
		if err != nil {
			return err
		}
		links, err := s.Shown(r, code)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusCreated, map[string]any{"links": links, "minutes": minutes})
	}))

	mux.Handle("GET /api/sessions", s.API(func(w http.ResponseWriter, r *http.Request, me *Player) error {
		all, err := s.Sessions(r.Context(), me.ID)
		if err != nil {
			return err
		}
		out := []map[string]any{}
		for _, one := range all {
			out = append(out, map[string]any{"id": one.ID, "name": one.Name, "account": one.Account, "created_at": database.Ms(one.Created), "seen_at": database.Ms(one.Seen), "me": one.ID == me.Session.ID})
		}
		return web.Answer(w, http.StatusOK, out)
	}))
	mux.Handle("DELETE /api/sessions/{id}", s.API(func(w http.ResponseWriter, r *http.Request, me *Player) error {
		ok, err := s.Forget(r.Context(), me.ID, r.PathValue("id"))
		if err != nil {
			return err
		}
		if !ok {
			return web.Refuse(http.StatusNotFound, "No such browser")
		}
		return web.Done(w)
	}))
	// what the player owns and has planted, so that it is there on every device
	mux.Handle("PUT /api/me/kept", s.API(func(w http.ResponseWriter, r *http.Request, me *Player) error {
		raw, err := web.Body(w, r, 512<<10)
		if err != nil {
			return err
		}
		var each map[string]jsontext.Value
		if err := json.Unmarshal(raw, &each); err != nil {
			return web.Refuse(http.StatusBadRequest, "Can't read that")
		}
		more := Kept{}
		for key, one := range each {
			if !Carries(key) {
				return web.Refuse(http.StatusBadRequest, "Nobody carries %q", key)
			}
			var t Thing
			if err := web.Parse(one, &t); err != nil {
				return err
			}
			more[key] = t
		}
		if err := s.Keep(r.Context(), me.ID, more); err != nil {
			return err
		}
		return web.Done(w)
	}))
	// shows a player out, with their houses and their land
	mux.Handle("DELETE /api/people/{id}", s.HostAPI(func(w http.ResponseWriter, r *http.Request, me *Player) error {
		err := s.db.Do(r.Context(), func(ctx context.Context) error {
			whom, err := s.Get(ctx, r.PathValue("id"))
			if err != nil {
				return err
			}
			if err := s.Remove(ctx, r.PathValue("id")); err != nil {
				return err
			}
			return s.Note(ctx, &me.Account, "remove", whom, "")
		})
		if err != nil {
			return err
		}
		s.Changed(r.Context())
		return web.Done(w)
	}))
}

// ShownAt is the link of a code, at every address this server may have. origin is the one that whoever asks has used.
func (s *Service) ShownAt(_ context.Context, origin, code string) (links []Link, err error) {
	at, err := url.Parse(origin)
	if err != nil {
		return nil, err
	}
	for _, a := range s.addresses(at) {
		to := a + "/pair/" + code
		svg, err := square(to)
		if err != nil {
			return nil, err
		}
		links = append(links, Link{URL: to, SVG: svg})
	}
	return links, nil
}

// square is the QR code of an address, as a drawing.
func square(text string) (string, error) {
	c, err := qr.Encode(text, qr.M)
	if err != nil {
		return "", err
	}
	const margin = 2
	var d strings.Builder
	for y := range c.Size {
		for x := 0; x < c.Size; x++ {
			from := x
			for x < c.Size && c.Black(x, y) {
				x++
			}
			if x > from {
				fmt.Fprintf(&d, "M%d %dh%dv1h-%dz", from+margin, y+margin, x-from, x-from)
			}
		}
	}
	n := c.Size + margin*2
	return fmt.Sprintf(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" shape-rendering="crispEdges"><path fill="#ffffff" d="M0 0h%dv%dH0z"/><path fill="#131211" d="%s"/></svg>`, n, n, n, n, d.String()), nil
}
