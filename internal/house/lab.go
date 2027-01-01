package house

import (
	"context"
	"encoding/json/jsontext"
	"net/http"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/web"
)

// The lab. Everybody has one, wherever they live, and it begins the same for all: internal/content has what stands in it. What somebody
// tries out in the Editor are layouts like those of a home. The one that counts is in house.labs, and is only ever what is different.

func (s *Service) labOf(ctx context.Context, account string) (jsontext.Value, error) {
	r, _, err := database.One[struct{ Data jsontext.Value }](ctx, s.db.Q(ctx), "SELECT data FROM house.labs WHERE account = $1", account)
	return r.Data, err
}

// setLab puts it into the lab. Nil is for the way it comes.
func (s *Service) setLab(ctx context.Context, account string, data jsontext.Value) error {
	if data == nil {
		_, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM house.labs WHERE account = $1", account)
		return err
	}
	_, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO house.labs (account, data) VALUES ($1, $2) ON CONFLICT (account) DO UPDATE SET data = excluded.data, updated_at = now()", account, data)
	return err
}

func (s *Service) labRoutes(mux *http.ServeMux) {
	mux.Handle("GET /api/lab", s.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		data, err := s.labOf(r.Context(), me.ID)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, map[string]any{"data": data})
	}))
	mux.Handle("PUT /api/lab", s.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var ask struct {
			Data jsontext.Value `json:"data"`
		}
		if err := web.Read(w, r, 4<<20, &ask); err != nil {
			return err
		}
		if ask.Data.Kind() == 'n' {
			ask.Data = nil
		}
		if ask.Data != nil {
			if err := furnishing(ask.Data); err != nil {
				return err
			}
			wrong, err := content.LabWrongs(ask.Data)
			if err != nil {
				return err
			}
			if len(wrong) > 0 {
				return web.Refuse(http.StatusBadRequest, "Something in it can’t be like that: %s", wrong[0].Why)
			}
		}
		if err := s.homes.Paid(r.Context(), me.ID, "", ask.Data); err != nil {
			return err
		}
		if err := s.setLab(r.Context(), me.ID, ask.Data); err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.Lab)
		return web.Done(w)
	}))
}
