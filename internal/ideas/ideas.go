// Package ideas keeps the mail of the universes that are still being built: a few lines from whoever came by. The host reads it, and no
// other player ever sees any of it.
package ideas

import (
	"context"
	"log/slog"
	"net/http"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/calls"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/leaving"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/web"
)

// Service is the mailbox.
type Service struct {
	db  *database.DB
	who *accounts.Client
	log *slog.Logger
}

// NewService opens it. Whoever goes for good takes their ideas along.
func NewService(db *database.DB, who *accounts.Client, log *slog.Logger) *Service {
	return &Service{db, who, log}
}

// Desk is where the other domains ask.
func (s *Service) Desk() *calls.Desk {
	d := calls.NewDesk("ideas")
	leaving.Answer(d, "ideas", s.forget)
	leaving.AnswerWhole(d, "ideas", s.whole)
	return d
}

func (s *Service) forget(ctx context.Context, id string) error {
	_, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM ideas.ideas WHERE account = $1", id)
	return err
}

// Post puts an idea into the mailbox of a place. How long one may be, and how many a day, is in src/rules/universes/works.ts.
func (s *Service) Post(ctx context.Context, account, place, idea string) error {
	rules := content.Earth().Works
	if !slices.Contains(rules.Places, place) {
		return web.Refuse(http.StatusNotFound, "There is no mailbox there")
	}
	idea, err := web.Text("An idea", idea, rules.Idea.Least, rules.Idea.Most)
	if err != nil {
		return err
	}
	return s.db.Do(ctx, func(ctx context.Context) error {
		// one after the other, or two at once would both be the last one for today
		if err := s.db.Turn(ctx, "ideas "+account); err != nil {
			return err
		}
		var today int
		if err := s.db.Q(ctx).QueryRow(ctx, "SELECT count(*) FROM ideas.ideas WHERE account = $1 AND created_at > now() - interval '1 day'", account).Scan(&today); err != nil {
			return err
		}
		if today >= rules.Idea.Daily {
			return web.Refuse(http.StatusTooManyRequests, "The mailbox is full of you. Come back tomorrow")
		}
		_, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO ideas.ideas (place, account, idea) VALUES ($1, $2, $3)", place, account, idea)
		return err
	})
}

// Idea is one of them, and who had it.
type Idea struct {
	ID    int64  `json:"id"`
	Place string `json:"place"`
	Who   string `json:"who"`
	Idea  string `json:"idea"`
	At    int64  `json:"at"`
}

const page = 100

// All are the latest ones, the newest first. before: only those that are older than that one, or 0.
func (s *Service) All(ctx context.Context, before int64) ([]Idea, error) {
	type row struct {
		ID                   int64
		Place, Account, Idea string
		At                   time.Time
	}
	rows, err := database.All[row](ctx, s.db.Q(ctx), "SELECT id, place, account, idea, created_at FROM ideas.ideas WHERE $1 = 0 OR id < $1 ORDER BY id DESC LIMIT $2", before, page)
	if err != nil {
		return nil, err
	}
	names, err := s.who.Names(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]Idea, len(rows))
	for i, r := range rows {
		out[i] = Idea{r.ID, r.Place, names[r.Account], r.Idea, database.Ms(r.At)}
	}
	return out, nil
}

// Routes are the slot of the mailbox, and the door at the back of it.
func (s *Service) Routes(mux *http.ServeMux) {
	mux.Handle("POST /api/ideas", s.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			Place string `json:"place"`
			Idea  string `json:"idea"`
		}
		if err := web.Read(w, r, 8<<10, &in); err != nil {
			return err
		}
		if err := s.Post(r.Context(), me.ID, in.Place, in.Idea); err != nil {
			return err
		}
		return web.Done(w)
	}))
	mux.Handle("GET /api/ideas", s.who.HostAPI(func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		before := 0
		if r.URL.Query().Has("before") {
			var err error
			if before, err = web.Whole(r, "before", 1, 1<<53); err != nil {
				return err
			}
		}
		all, err := s.All(r.Context(), int64(before))
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	}))
}
