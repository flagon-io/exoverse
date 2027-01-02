package sudo

import (
	"context"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"uuid"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/social"
	"github.com/flagon-io/exoverse/internal/web"
)

// Config says who stands in front: the address of a team at Cloudflare Access, and what Access calls this application.
type Config struct{ Team, Audience string }

type Service struct {
	log    *slog.Logger
	door   *door
	who    *accounts.Service
	social *social.Service
	homes  *homes.Client
}

func NewService(cfg Config, who *accounts.Service, people *social.Service, at *homes.Client, log *slog.Logger) *Service {
	return &Service{log, newDoor(cfg.Team, cfg.Audience, who, log), who, people, at}
}

// page is how much of a list comes at once.
const page = 50

// Person is everything about a player that there is to see.
type Person struct {
	accounts.File
	Lots    []homes.Taken   `json:"lots"`
	Lives   string          `json:"lives,omitzero"` // with whom, if it isn't a home of their own
	Models  []homes.Model   `json:"models"`
	Reports []social.Report `json:"reports"`
}

// Handler is the console: its pages, and what they ask. Everything in it is behind the door.
func (s *Service) Handler(pages http.Handler) http.Handler {
	mux := http.NewServeMux()
	on := func(path string, do func(w http.ResponseWriter, r *http.Request) error) {
		mux.Handle(path, web.Handle(s.log, func(w http.ResponseWriter, r *http.Request) error {
			w.Header().Set("Cache-Control", "private, no-store")
			return do(w, r)
		}))
	}
	get := func(path string, do func(ctx context.Context, r *http.Request) (any, error)) {
		on("GET "+path, func(w http.ResponseWriter, r *http.Request) error {
			out, err := do(r.Context(), r)
			if err != nil {
				return err
			}
			return web.Answer(w, http.StatusOK, out)
		})
	}
	file := func(path, kind string, do func(ctx context.Context, id string) ([]byte, error)) {
		on("GET "+path, func(w http.ResponseWriter, r *http.Request) error {
			raw, err := do(r.Context(), r.PathValue("id"))
			if err != nil {
				return err
			}
			w.Header().Set("Content-Type", kind)
			w.Header().Set("X-Content-Type-Options", "nosniff")
			_, err = w.Write(raw)
			return err
		})
	}
	act := func(path string, do func(ctx context.Context, by *accounts.Account, id string) error) {
		on("POST "+path, func(w http.ResponseWriter, r *http.Request) error {
			if err := do(r.Context(), admin(r.Context()), r.PathValue("id")); err != nil {
				return err
			}
			return web.Done(w)
		})
	}

	get("/api/me", func(ctx context.Context, _ *http.Request) (any, error) {
		me := admin(ctx)
		return map[string]any{"id": me.ID, "name": me.Name, "host": me.Host}, nil
	})

	get("/api/reports", func(ctx context.Context, _ *http.Request) (any, error) { return s.social.Reports(ctx) })
	act("/api/reports/{id}/settle", func(ctx context.Context, by *accounts.Account, id string) error {
		id, err := known(id)
		if err != nil {
			return err
		}
		return s.social.Settle(ctx, by, id)
	})

	// a name or an address is typed into the body, so that it stands in no address, and in nobody's log of them
	on("POST /api/players", func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			Find string `json:"find"`
			Skip int    `json:"skip"`
		}
		if err := web.Read(w, r, 4<<10, &in); err != nil {
			return err
		}
		find, err := web.Text("find", in.Find, 0, 320)
		if err != nil {
			return err
		}
		if in.Skip < 0 || in.Skip > furthest {
			return errFar
		}
		all, err := s.who.Find(r.Context(), find, in.Skip, page)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	})
	get("/api/players/{id}", func(ctx context.Context, r *http.Request) (any, error) {
		id, err := known(r.PathValue("id"))
		if err != nil {
			return nil, err
		}
		return s.person(ctx, id)
	})
	act("/api/players/{id}/kick", func(ctx context.Context, by *accounts.Account, id string) error {
		whom, err := s.somebody(ctx, id)
		if err != nil {
			return err
		}
		return s.social.Kick(ctx, by, whom.ID, "")
	})
	act("/api/players/{id}/unban", func(ctx context.Context, by *accounts.Account, id string) error {
		whom, err := s.somebody(ctx, id)
		if err != nil {
			return err
		}
		return s.social.Unban(ctx, by, whom)
	})
	act("/api/players/{id}/letter", func(ctx context.Context, _ *accounts.Account, id string) error {
		whom, err := s.somebody(ctx, id)
		if err != nil {
			return err
		}
		return s.who.LetterFor(ctx, whom.ID)
	})
	act("/api/players/{id}/renew", func(ctx context.Context, by *accounts.Account, id string) error {
		whom, err := s.somebody(ctx, id)
		if err != nil {
			return err
		}
		return s.social.Renew(ctx, by, whom.ID)
	})
	// everybody at once. The word is there so that no slip of a finger does it
	on("POST /api/renew", func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			Sure string `json:"sure"`
		}
		if err := web.Read(w, r, 1024, &in); err != nil {
			return err
		}
		if in.Sure != "everybody" {
			return web.Refuse(http.StatusBadRequest, "Type everybody, if that is what you want")
		}
		n, err := s.social.RenewAll(r.Context(), admin(r.Context()))
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, map[string]int{"many": n})
	})
	on("POST /api/players/{id}/ban", func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			// For is how long: 30m, 2h, 7d or forever. Why is for them to read, if there is anything to say.
			For string `json:"for"`
			Why string `json:"why,omitzero"`
		}
		if err := web.Read(w, r, 4<<10, &in); err != nil {
			return err
		}
		why, err := web.Text("why", in.Why, 0, 300)
		if err != nil {
			return err
		}
		long, ok := social.Span(in.For)
		if !ok {
			return web.Refuse(http.StatusBadRequest, "For how long? 30m, 2h, 7d or forever")
		}
		whom, err := s.somebody(r.Context(), r.PathValue("id"))
		if err != nil {
			return err
		}
		if err := s.social.Ban(r.Context(), admin(r.Context()), whom.ID, why, long); err != nil {
			return err
		}
		return web.Done(w)
	})

	get("/api/lots", func(ctx context.Context, r *http.Request) (any, error) {
		skip, err := skipped(r)
		if err != nil {
			return nil, err
		}
		return s.homes.Taken(ctx, homes.Which{Skip: skip, Most: page})
	})
	get("/api/lots/{id}", func(ctx context.Context, r *http.Request) (any, error) {
		return one(s.homes.Taken(ctx, homes.Which{ID: r.PathValue("id"), Most: 1}))
	})
	get("/api/homes/{id}/plan", func(ctx context.Context, r *http.Request) (any, error) {
		id, err := known(r.PathValue("id"))
		if err != nil {
			return nil, err
		}
		return s.homes.PlanOn(ctx, id)
	})

	on("POST /api/homes/{id}/bar", func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			Why string `json:"why,omitzero"`
		}
		if err := web.Read(w, r, 4096, &in); err != nil {
			return err
		}
		id, err := known(r.PathValue("id"))
		if err != nil {
			return err
		}
		why, err := web.Text("why", in.Why, 0, 200)
		if err != nil {
			return err
		}
		if err := s.homes.Bar(r.Context(), admin(r.Context()).ID, id, why); err != nil {
			return err
		}
		return web.Done(w)
	})
	act("/api/homes/{id}/unbar", func(ctx context.Context, by *accounts.Account, id string) error {
		id, err := known(id)
		if err != nil {
			return err
		}
		return s.homes.Unbar(ctx, by.ID, id)
	})

	get("/api/models", func(ctx context.Context, r *http.Request) (any, error) {
		skip, err := skipped(r)
		if err != nil {
			return nil, err
		}
		return s.homes.Models(ctx, homes.Which{Skip: skip, Most: page})
	})
	get("/api/models/{id}", func(ctx context.Context, r *http.Request) (any, error) {
		return one(s.homes.Models(ctx, homes.Which{ID: r.PathValue("id"), Most: 1}))
	})
	file("/api/models/{id}/file", "model/gltf-binary", s.homes.ModelFile)
	// in also brings back what was out, and gone deletes the file of what is out
	for _, state := range []string{"in", "out", "gone"} {
		act("/api/models/{id}/"+state, func(ctx context.Context, by *accounts.Account, id string) error {
			return s.homes.Decide(ctx, by.ID, id, state)
		})
	}

	// what players brought for everybody, and what an admin says to it
	get("/api/buildings", func(ctx context.Context, r *http.Request) (any, error) {
		skip, err := skipped(r)
		if err != nil {
			return nil, err
		}
		return s.homes.Brought(ctx, homes.Which{Skip: skip, Most: page})
	})
	get("/api/buildings/{id}", func(ctx context.Context, r *http.Request) (any, error) {
		id, err := known(r.PathValue("id"))
		if err != nil {
			return nil, err
		}
		return one(s.homes.Brought(ctx, homes.Which{ID: id, Most: 1}))
	})
	act("/api/buildings/{id}/in", func(ctx context.Context, by *accounts.Account, id string) error {
		id, err := known(id)
		if err != nil {
			return err
		}
		return s.homes.AnswerBrought(ctx, by.ID, id, true, "")
	})
	on("POST /api/buildings/{id}/back", func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			// Why is for whoever brought it, if there is anything to say.
			Why string `json:"why,omitzero"`
		}
		if err := web.Read(w, r, 4096, &in); err != nil {
			return err
		}
		id, err := known(r.PathValue("id"))
		if err != nil {
			return err
		}
		why, err := web.Text("why", in.Why, 0, 300)
		if err != nil {
			return err
		}
		if err := s.homes.AnswerBrought(r.Context(), admin(r.Context()).ID, id, false, why); err != nil {
			return err
		}
		return web.Done(w)
	})

	// what stands there for everybody. An id has a space in it for a capitol, which an address has as a line
	get("/api/works", func(ctx context.Context, _ *http.Request) (any, error) { return s.homes.Works(ctx) })
	put := func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			Name   string       `json:"name,omitzero"`
			At     *geo.LatLon  `json:"at,omitzero"`
			Turn   float64      `json:"turn,omitzero"`
			GLB    []byte       `json:"glb,omitzero"`
			Credit homes.Credit `json:"credit"`
		}
		if err := web.Read(w, r, 2<<20, &in); err != nil {
			return err
		}
		id, err := s.homes.PutWork(r.Context(), homes.Putting{By: admin(r.Context()).ID, ID: spaced(r.PathValue("id")), Name: in.Name, At: in.At, Turn: in.Turn, GLB: in.GLB, Credit: in.Credit})
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, map[string]string{"id": id})
	}
	on("POST /api/works", put)
	on("POST /api/works/{id}", put)
	act("/api/works/{id}/away", func(ctx context.Context, by *accounts.Account, id string) error {
		return s.homes.ShowWork(ctx, by.ID, spaced(id), false)
	})
	act("/api/works/{id}/back", func(ctx context.Context, by *accounts.Account, id string) error {
		return s.homes.ShowWork(ctx, by.ID, spaced(id), true)
	})

	on("/api/", func(http.ResponseWriter, *http.Request) error { return errNothing })
	// it is one page, and every place in it has an address of its own
	for _, at := range []string{"/reports", "/players", "/players/{id}", "/lots", "/lots/{id}", "/models", "/models/{id}", "/buildings", "/buildings/{id}", "/works", "/works/{id}"} {
		mux.HandleFunc("GET "+at, func(w http.ResponseWriter, r *http.Request) {
			r = r.Clone(r.Context())
			r.URL.Path, r.URL.RawPath = "/", ""
			pages.ServeHTTP(w, r)
		})
	}
	mux.Handle("/", pages)
	return s.door.guard(mux)
}

const furthest = 1_000_000

var (
	errNothing = web.Refuse(http.StatusNotFound, "There is nothing here")
	errFar     = web.Refuse(http.StatusBadRequest, "The list doesn’t go that far down")
)

// skipped is how much of a list somebody has already.
func skipped(r *http.Request) (int, error) {
	raw := r.URL.Query().Get("skip")
	if raw == "" {
		return 0, nil
	}
	n, err := strconv.Atoi(raw)
	if err != nil || n < 0 || n > furthest {
		return 0, errFar
	}
	return n, nil
}

// one is the only one there is, or a no.
func one[T any](all []T, err error) (any, error) {
	if err != nil {
		return nil, err
	}
	if len(all) == 0 {
		return nil, errNothing
	}
	return all[0], nil
}

func spaced(id string) string { return strings.ReplaceAll(id, "_", " ") }

// known is an id, or a no: the database would say so less kindly.
func known(id string) (string, error) {
	u, err := uuid.Parse(id)
	if err != nil {
		return "", web.Refuse(http.StatusNotFound, "There is nothing by that id")
	}
	return u.String(), nil
}

func (s *Service) somebody(ctx context.Context, id string) (*accounts.Account, error) {
	id, err := known(id)
	if err != nil {
		return nil, err
	}
	a, err := s.who.Get(ctx, id)
	if err == nil && a == nil {
		err = web.Refuse(http.StatusNotFound, "No such player")
	}
	return a, err
}

func (s *Service) person(ctx context.Context, id string) (*Person, error) {
	f, err := s.who.FileOf(ctx, id)
	if err != nil {
		return nil, err
	}
	if f == nil {
		return nil, web.Refuse(http.StatusNotFound, "No such player")
	}
	p := &Person{File: *f}
	if p.Lots, err = s.homes.Taken(ctx, homes.Which{Who: id, Most: page}); err != nil {
		return nil, err
	}
	if p.Models, err = s.homes.Models(ctx, homes.Which{Who: id, Most: page}); err != nil {
		return nil, err
	}
	l, err := s.homes.Lives(ctx, id)
	if err != nil {
		return nil, err
	}
	if l != nil && l.Owner != id {
		owner, err := s.who.Get(ctx, l.Owner)
		if err != nil {
			return nil, err
		}
		if owner != nil {
			p.Lives = owner.Name
		}
	}
	p.Reports, err = s.social.ReportsAbout(ctx, id)
	return p, err
}
