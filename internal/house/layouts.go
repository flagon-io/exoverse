package house

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"net/http"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// Saved ways to furnish the house. The house itself isn't in here: a layout only says what is different.

// Layout is one. It belongs to the home, whoever of those who live there made it, and wherever that home stands or doesn't. On: the one
// that it is furnished by.
type Layout struct {
	ID       string         `json:"id"`
	Name     string         `json:"name"`
	Data     jsontext.Value `json:"data"`
	Revision int            `json:"revision"`
	On       bool           `json:"on"`
	Created  int64          `json:"created_at"`
	Updated  int64          `json:"updated_at"`
}

var errLayout = web.Refuse(http.StatusNotFound, "No such layout")

func (s *Service) layoutsWhere(ctx context.Context, where string, by ...any) ([]Layout, error) {
	type row struct {
		ID, Name         string
		Data             jsontext.Value
		Revision         int
		On               bool
		Created, Updated time.Time
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), "SELECT id, name, data, revision, chosen, created_at, updated_at FROM house.layouts "+where+" ORDER BY created_at, id", by...)
	out := make([]Layout, len(all))
	for i, r := range all {
		out[i] = Layout{r.ID, r.Name, r.Data, r.Revision, r.On, database.Ms(r.Created), database.Ms(r.Updated)}
	}
	return out, err
}
func (s *Service) layout(ctx context.Context, in inside, id string) (*Layout, error) {
	all, err := s.layoutsWhere(ctx, "WHERE "+here+" AND id = $4", in.of, in.home, in.lab, id)
	if err != nil {
		return nil, err
	}
	if len(all) == 0 {
		return nil, errLayout
	}
	return &all[0], nil
}

// furnishing checks a layout. What is added has to be something that can be drawn.
func furnishing(raw jsontext.Value) error {
	if err := content.Check("layout", raw); err != nil {
		return web.Refuse(http.StatusBadRequest, "%s", err)
	}
	var all struct {
		Added []struct {
			Kind string `json:"kind"`
		} `json:"added"`
	}
	if err := json.Unmarshal(raw, &all); err != nil {
		return web.Refuse(http.StatusBadRequest, "%s", err)
	}
	for _, a := range all.Added {
		if !content.KnownFurniture(a.Kind) {
			return web.Refuse(http.StatusBadRequest, "There is no such furniture: %s", a.Kind)
		}
	}
	return nil
}

// inside is a place to furnish, and whose it is: a home, their lab, or neither while they have no home yet.
type inside struct {
	of   string
	home *string
	lab  bool
}

// here is for what is in one of them: of, home and lab come first.
const here = "account = $1 AND home IS NOT DISTINCT FROM $2::uuid AND lab = $3"

// within is a home of somebody, or nothing for before they have one.
func within(of, home string) inside {
	if home == "" {
		return inside{of: of}
	}
	return inside{of: of, home: &home}
}

// in is for the furniture of the home that is asked about with ?home=: one's own, whoever lives there or nobody. Without it, it is that of
// the home one lives in, which everybody can move around who does. ?home=lab is one's own lab.
func (s *Service) in(do func(w http.ResponseWriter, r *http.Request, in inside) error) http.Handler {
	return s.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx := r.Context()
		ask := r.URL.Query().Get("home")
		if ask == "lab" {
			return do(w, r, inside{of: me.ID, lab: true})
		}
		of, err := s.homes.LivesWith(ctx, me.ID)
		if err != nil {
			return err
		}
		home, err := s.homes.LivesIn(ctx, of)
		if err != nil {
			return err
		}
		if ask != "" && ask != home {
			own, err := s.homes.OwnsHome(ctx, ask, me.ID)
			if err != nil {
				return err
			}
			if !own {
				return web.Refuse(http.StatusNotFound, "No such home")
			}
			of, home = me.ID, ask
		}
		return do(w, r, within(of, home))
	})
}

func (s *Service) layoutRoutes(mux *http.ServeMux) {
	mux.Handle("GET /api/layouts", s.in(func(w http.ResponseWriter, r *http.Request, in inside) error {
		all, err := s.layoutsWhere(r.Context(), "WHERE "+here, in.of, in.home, in.lab)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	}))
	mux.Handle("POST /api/layouts", s.in(func(w http.ResponseWriter, r *http.Request, in inside) error {
		var ask struct {
			Name string         `json:"name"`
			Data jsontext.Value `json:"data"`
		}
		if err := web.Read(w, r, 4<<20, &ask); err != nil {
			return err
		}
		name, err := web.Text("name", ask.Name, 1, 60)
		if err != nil {
			return err
		}
		if err := furnishing(ask.Data); err != nil {
			return err
		}
		ctx, id := r.Context(), secret.ID()
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO house.layouts (id, name, data, account, home, lab) VALUES ($1, $2, $3, $4, $5, $6)", id, name, ask.Data, in.of, in.home, in.lab); err != nil {
			return err
		}
		made, err := s.layout(ctx, in, id)
		if err != nil {
			return err
		}
		s.live.Changed(ctx, live.Layouts)
		return web.Answer(w, http.StatusCreated, made)
	}))
	// saves over the version someone has seen, and refuses when another window was first
	mux.Handle("PUT /api/layouts/{id}", s.in(func(w http.ResponseWriter, r *http.Request, in inside) error {
		var ask struct {
			Revision int            `json:"revision"`
			Name     *string        `json:"name"`
			Data     jsontext.Value `json:"data,omitzero"`
		}
		if err := web.Read(w, r, 4<<20, &ask); err != nil {
			return err
		}
		if ask.Name != nil {
			name, err := web.Text("name", *ask.Name, 1, 60)
			if err != nil {
				return err
			}
			ask.Name = &name
		}
		if ask.Data != nil {
			if err := furnishing(ask.Data); err != nil {
				return err
			}
		}
		ctx, id := r.Context(), r.PathValue("id")
		var now *Layout
		err := s.furnishes(ctx, in, func(ctx context.Context) error {
			was, err := s.layout(ctx, in, id)
			if err != nil {
				return err
			}
			// whoever is late hears that, and not what it costs
			if was.Revision == ask.Revision && was.On && ask.Data != nil {
				if err := s.real(ctx, in, ask.Data); err != nil {
					return err
				}
			}
			t, err := s.db.Q(ctx).Exec(ctx, "UPDATE house.layouts SET name = coalesce($3, name), data = coalesce($4, data), revision = revision + 1, updated_at = now() WHERE id = $1 AND revision = $2", id, ask.Revision, ask.Name, ask.Data)
			if err != nil {
				return err
			}
			if t.RowsAffected() == 0 {
				return web.Refuse(http.StatusConflict, "Somebody just changed this layout, or you did in another window")
			}
			now, err = s.layout(ctx, in, id)
			return err
		})
		if err != nil {
			return err
		}
		s.live.Changed(ctx, live.Layouts)
		return web.Answer(w, http.StatusOK, now)
	}))
	mux.Handle("DELETE /api/layouts/{id}", s.in(func(w http.ResponseWriter, r *http.Request, in inside) error {
		t, err := s.db.Q(r.Context()).Exec(r.Context(), "DELETE FROM house.layouts WHERE "+here+" AND id = $4", in.of, in.home, in.lab, r.PathValue("id"))
		if err != nil {
			return err
		}
		if t.RowsAffected() == 0 {
			return errLayout
		}
		s.live.Changed(r.Context(), live.Layouts)
		return web.Done(w)
	}))
	// which one one's home is furnished by; null for the way it is on the plan
	mux.Handle("PUT /api/house", s.in(func(w http.ResponseWriter, r *http.Request, in inside) error {
		var ask struct {
			Layout *string `json:"layout"`
		}
		if err := web.Read(w, r, 1024, &ask); err != nil {
			return err
		}
		err := s.furnishes(r.Context(), in, func(ctx context.Context) error {
			var data jsontext.Value
			if ask.Layout != nil {
				l, err := s.layout(ctx, in, *ask.Layout)
				if err != nil {
					return err
				}
				data = l.Data
			}
			if err := s.real(ctx, in, data); err != nil {
				return err
			}
			return s.turnOn(ctx, in, ask.Layout)
		})
		if err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.Layouts)
		return web.Done(w)
	}))
}

// furnishes is for changing how a home is furnished, one at a time. Whoever moves house takes the same turn.
func (s *Service) furnishes(ctx context.Context, in inside, do func(ctx context.Context) error) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.db.Turn(ctx, "home of "+in.of); err != nil {
			return err
		}
		return do(ctx)
	})
}

// real refuses furniture that isn't paid for, in the home that somebody lives in. A draft can have anything, and so can the one of the lab,
// which is asked about when it is put there.
func (s *Service) real(ctx context.Context, in inside, data jsontext.Value) error {
	if in.lab {
		return nil
	}
	home := ""
	if in.home != nil {
		home = *in.home
	}
	lives, err := s.homes.LivesIn(ctx, in.of)
	if err != nil || lives != home {
		return err
	}
	return s.homes.Paid(ctx, in.of, home, data)
}

// turnOn furnishes it by one of its layouts, or by none.
func (s *Service) turnOn(ctx context.Context, in inside, id *string) error {
	_, err := s.db.Q(ctx).Exec(ctx, "UPDATE house.layouts SET chosen = false WHERE chosen AND "+here, in.of, in.home, in.lab)
	if err != nil || id == nil {
		return err
	}
	_, err = s.db.Q(ctx).Exec(ctx, "UPDATE house.layouts SET chosen = true WHERE id = $1", *id)
	return err
}

// ---------- for the Editor, which keeps the homes ----------

// Furniture is how a home is furnished now, nil for the way it is on the plan.
func (s *Service) Furniture(ctx context.Context, home string) (jsontext.Value, error) {
	r, _, err := database.One[struct{ Data jsontext.Value }](ctx, s.db.Q(ctx), "SELECT data FROM house.layouts WHERE home = $1 AND chosen", home)
	return r.Data, err
}

// Furnish adds a layout to a home, and turns it on. It may come from a file.
func (s *Service) Furnish(ctx context.Context, account, home, name string, data jsontext.Value) error {
	if err := furnishing(data); err != nil {
		return err
	}
	id := secret.ID()
	if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO house.layouts (id, name, data, account, home) VALUES ($1, $2, $3, $4, $5)", id, name, data, account, home); err != nil {
		return err
	}
	return s.turnOn(ctx, within(account, home), &id)
}

// Refurnish writes over the way a home is furnished if that has this name, and adds one if it doesn't.
func (s *Service) Refurnish(ctx context.Context, account, home, name string, data jsontext.Value) error {
	if err := furnishing(data); err != nil {
		return err
	}
	t, err := s.db.Q(ctx).Exec(ctx, "UPDATE house.layouts SET data = $3 WHERE home = $1 AND chosen AND name = $2", home, name, data)
	if err != nil || t.RowsAffected() > 0 {
		return err
	}
	return s.Furnish(ctx, account, home, name, data)
}

// Furnishing refuses what is no way to furnish a home.
func (s *Service) Furnishing(data jsontext.Value) error { return furnishing(data) }

// Adopt gives a home what somebody made while they had none.
func (s *Service) Adopt(ctx context.Context, account, home string) error {
	_, err := s.db.Q(ctx).Exec(ctx, "UPDATE house.layouts SET home = $2, chosen = chosen AND NOT EXISTS (SELECT 1 FROM house.layouts WHERE account = $1 AND home = $2 AND chosen) WHERE account = $1 AND home IS NULL AND NOT lab", account, home)
	return err
}

// Furnished says whether a home has a layout.
func (s *Service) Furnished(ctx context.Context, home string) (is bool, err error) {
	err = s.db.Q(ctx).QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM house.layouts WHERE home = $1)", home).Scan(&is)
	return
}

// Clear throws away the furniture of a home that is gone.
func (s *Service) Clear(ctx context.Context, home string) error {
	_, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM house.layouts WHERE home = $1", home)
	return err
}
