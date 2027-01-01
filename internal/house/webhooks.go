package house

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"net/http"
	"slices"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// Things that happen elsewhere and are sent here: a doorbell, an automation, a script.

// field is a text in some JSON that may be null, and whether it is in there at all.
func field(raw []byte, name string) (*string, bool, error) {
	var all map[string]jsontext.Value
	if err := json.Unmarshal(raw, &all); err != nil {
		return nil, false, web.Refuse(http.StatusBadRequest, "Can't read that")
	}
	v, has := all[name]
	if !has {
		return nil, false, nil
	}
	var s *string
	if err := json.Unmarshal(v, &s); err != nil {
		return nil, false, web.Refuse(http.StatusBadRequest, "%s has to be text", name)
	}
	return s, true, nil
}

type webhook struct {
	ID      string
	Name    string
	Created time.Time
}

// incoming is what they send. Devices: what some are doing now; this reports, and switches nothing.
type incoming struct {
	Type     string                    `json:"type"`
	Text     *string                   `json:"text"`
	ID       *string                   `json:"id"`
	Devices  map[string]jsontext.Value `json:"devices"`
	Followup *struct {
		Text string  `json:"text"`
		Room *string `json:"room"`
	} `json:"followup"`
}

// receive takes it in; false when the same one was here before.
func (s *Service) receive(ctx context.Context, of string, from webhook, m incoming) (fresh bool, err error) {
	err = s.db.Do(ctx, func(ctx context.Context) error {
		t, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO house.events (source, key, type, text) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING", from.ID, m.ID, m.Type, m.Text)
		if err != nil || t.RowsAffected() == 0 {
			return err
		}
		fresh = true
		if m.Followup != nil {
			if _, err := s.addFollowup(ctx, m.Followup.Text, m.Followup.Room, from.Name); err != nil {
				return err
			}
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM house.events WHERE id <= (SELECT max(id) FROM house.events) - 1000"); err != nil {
			return err
		}
		return s.report(ctx, of, m.Devices)
	})
	if err != nil || !fresh {
		return false, err
	}
	s.tell(ctx, of, m.Devices)
	if m.Followup != nil {
		s.live.Changed(ctx, live.Followups)
	}
	s.live.Event(ctx, live.Event{Source: from.Name, Type: m.Type, Text: m.Text, At: time.Now().UnixMilli()})
	return true, nil
}

func (s *Service) webhookRoutes(mux *http.ServeMux) {
	// for other systems, which have no cookie: they send the token of a webhook made on the settings page
	mux.Handle("POST /api/webhooks", web.Handle(s.log, func(w http.ResponseWriter, r *http.Request) error {
		how, token, _ := strings.Cut(r.Header.Get("Authorization"), " ")
		if !strings.EqualFold(how, "bearer") {
			token = ""
		}
		from, ok, err := database.One[webhook](r.Context(), s.db.Q(r.Context()), "SELECT id, name, created_at FROM house.webhooks WHERE hash = $1", secret.Hash(token))
		if err != nil {
			return err
		}
		if !ok {
			return web.Refuse(http.StatusUnauthorized, "Unknown webhook token")
		}
		raw, err := web.Body(w, r, 64<<10)
		if err != nil {
			return err
		}
		if err := content.Check("incoming", raw); err != nil {
			return web.Refuse(http.StatusBadRequest, "%s", err)
		}
		var m incoming
		if err := json.Unmarshal(raw, &m); err != nil {
			return web.Refuse(http.StatusBadRequest, "%s", err)
		}
		// webhooks are the host's, and tell about their home
		host, err := s.who.Host(r.Context())
		if err != nil {
			return err
		}
		if host == nil {
			return web.Refuse(http.StatusConflict, "Nobody lives here yet")
		}
		all, err := s.devices(r.Context(), host.ID)
		if err != nil {
			return err
		}
		for id := range m.Devices {
			if !slices.ContainsFunc(all, func(d device) bool { return d.ID == id }) {
				return web.Refuse(http.StatusBadRequest, "devices.%s: unknown device", id)
			}
		}
		fresh, err := s.receive(r.Context(), host.ID, from, m)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusAccepted, map[string]bool{"received": fresh})
	}))
	mux.Handle("GET /api/webhooks/tokens", s.who.HostAPI(func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		all, err := database.All[webhook](r.Context(), s.db.Q(r.Context()), "SELECT id, name, created_at FROM house.webhooks ORDER BY created_at, id")
		if err != nil {
			return err
		}
		out := []map[string]any{}
		for _, h := range all {
			out = append(out, map[string]any{"id": h.ID, "name": h.Name, "created_at": database.Ms(h.Created)})
		}
		return web.Answer(w, http.StatusOK, out)
	}))
	// the answer is the only time the token is shown
	mux.Handle("POST /api/webhooks/tokens", s.who.HostAPI(func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		var in struct {
			Name string `json:"name"`
		}
		if err := web.Read(w, r, 1024, &in); err != nil {
			return err
		}
		name, err := web.Text("name", in.Name, 1, 60)
		if err != nil {
			return err
		}
		token := secret.New()
		if _, err := s.db.Q(r.Context()).Exec(r.Context(), "INSERT INTO house.webhooks (id, name, hash) VALUES ($1, $2, $3)", secret.ID(), name, secret.Hash(token)); err != nil {
			return err
		}
		return web.Answer(w, http.StatusCreated, map[string]string{"token": token})
	}))
	mux.Handle("DELETE /api/webhooks/tokens/{id}", s.who.HostAPI(func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		t, err := s.db.Q(r.Context()).Exec(r.Context(), "DELETE FROM house.webhooks WHERE id = $1", r.PathValue("id"))
		if err != nil {
			return err
		}
		if t.RowsAffected() == 0 {
			return web.Refuse(http.StatusNotFound, "No such webhook")
		}
		return web.Done(w)
	}))
}
