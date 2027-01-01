package social

import (
	"context"
	"net/http"
	"strings"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/web"
)

func (s *Service) Routes(mux *http.ServeMux) {
	api := func(path string, do accounts.Handler) { mux.Handle(path, s.who.API(do)) }
	admin := func(path string, do accounts.Handler) { mux.Handle(path, s.who.AdminAPI(do)) }

	// by the username that somebody typed: they may not be there, and hear of it when they are
	api("POST /api/friends", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			Name string `json:"name"`
		}
		if err := web.Read(w, r, 1<<10, &in); err != nil {
			return err
		}
		a, err := s.who.Called(r.Context(), strings.TrimPrefix(strings.TrimSpace(in.Name), "@"))
		if err != nil {
			return err
		}
		if a == nil {
			return web.Refuse(http.StatusNotFound, "Nobody here goes by that name")
		}
		now, err := s.Befriend(r.Context(), &me.Account, a.ID)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, map[string]any{"friends": now, "name": a.Name})
	})
	api("PUT /api/friends/{id}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		now, err := s.Befriend(r.Context(), &me.Account, r.PathValue("id"))
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, map[string]bool{"friends": now})
	})
	for path, do := range map[string]func(context.Context, *accounts.Account, string) error{
		"DELETE /api/friends/{id}": s.Unfriend, "PUT /api/blocks/{id}": s.Block, "DELETE /api/blocks/{id}": s.Unblock,
	} {
		api(path, func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
			if err := do(r.Context(), &me.Account, r.PathValue("id")); err != nil {
				return err
			}
			return web.Done(w)
		})
	}

	api("GET /api/party", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		p, err := s.Party(r.Context(), me.ID)
		if err != nil {
			return err
		}
		w.Header().Set("Cache-Control", "private, no-store")
		return web.Answer(w, http.StatusOK, p)
	})
	for path, do := range map[string]func(context.Context, *accounts.Account, string) error{
		"PUT /api/party/people/{id}": s.Ask, "DELETE /api/party/people/{id}": s.Drop, "PUT /api/party/bids/{id}": s.Join, "DELETE /api/party/bids/{id}": s.Decline,
		"DELETE /api/party": func(ctx context.Context, me *accounts.Account, _ string) error { return s.Leave(ctx, me) },
	} {
		api(path, func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
			if err := do(r.Context(), &me.Account, r.PathValue("id")); err != nil {
				return err
			}
			return web.Done(w)
		})
	}

	api("GET /api/chat", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		said, err := s.Heard(r.Context(), me.ID)
		if err != nil {
			return err
		}
		w.Header().Set("Cache-Control", "private, no-store")
		return web.Answer(w, http.StatusOK, map[string]any{"commands": s.Commands(&me.Account), "said": said, "most": most})
	})
	api("POST /api/chat", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			To   string `json:"to"`
			Who  string `json:"who,omitzero"`
			Text string `json:"text"`
		}
		if err := web.Read(w, r, 4<<10, &in); err != nil {
			return err
		}
		out, err := s.Talk(r.Context(), &me.Account, in.To, in.Who, in.Text)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, out)
	})

	api("POST /api/reports", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			Whom string `json:"whom,omitzero"`
			// At is a lot, if it is about the home there.
			At  *geo.LatLon `json:"at,omitzero"`
			Why string      `json:"why"`
		}
		if err := web.Read(w, r, 4<<10, &in); err != nil {
			return err
		}
		if in.At != nil {
			if err := s.ReportHome(r.Context(), &me.Account, *in.At, in.Why); err != nil {
				return err
			}
			return web.Done(w)
		}
		if err := s.Report(r.Context(), &me.Account, in.Whom, in.Why); err != nil {
			return err
		}
		return web.Done(w)
	})
	admin("GET /api/reports", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		all, err := s.Reports(r.Context())
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	})
	admin("DELETE /api/reports/{id}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		if err := s.Settle(r.Context(), &me.Account, r.PathValue("id")); err != nil {
			return err
		}
		return web.Done(w)
	})
	admin("GET /api/log", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		var before *string
		if at := r.URL.Query().Get("before"); at != "" {
			before = &at
		}
		all, err := s.who.Log(r.Context(), before, 50)
		if err != nil {
			return err
		}
		if all == nil {
			all = []accounts.Noted{}
		}
		return web.Answer(w, http.StatusOK, all)
	})
}
