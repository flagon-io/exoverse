package house

import (
	"context"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/saved"
)

// Save writes down how the homes and the labs are furnished.
func (s *Service) Save(ctx context.Context, w *saved.World) (err error) {
	if w.Labs, err = database.All[saved.Lab](ctx, s.db.Q(ctx), "SELECT account, data::text FROM house.labs ORDER BY account"); err != nil {
		return err
	}
	w.Layouts, err = database.All[saved.Layout](ctx, s.db.Q(ctx), "SELECT id, name, data::text, revision, account, (extract(epoch FROM created_at) * 1000)::bigint, (extract(epoch FROM updated_at) * 1000)::bigint, home, lab, chosen FROM house.layouts ORDER BY created_at, id")
	return err
}

// Load puts what was saved in the place of what is here.
func (s *Service) Load(ctx context.Context, w *saved.World) error {
	q := s.db.Q(ctx)
	for _, sql := range []string{"DELETE FROM house.layouts", "DELETE FROM house.labs"} {
		if _, err := q.Exec(ctx, sql); err != nil {
			return err
		}
	}
	for _, l := range w.Layouts {
		if _, err := q.Exec(ctx, "INSERT INTO house.layouts (id, name, data, revision, account, created_at, updated_at, home, lab, chosen) VALUES ($1, $2, $3::text::jsonb, $4, $5, $6, $7, $8, $9, $10)", l.ID, l.Name, l.Data, l.Revision, l.Account, saved.When(l.Created), saved.When(l.Updated), l.Home, l.Lab, l.Chosen); err != nil {
			return err
		}
	}
	for _, l := range w.Labs {
		if _, err := q.Exec(ctx, "INSERT INTO house.labs (account, data) VALUES ($1, $2::text::jsonb)", l.Account, l.Data); err != nil {
			return err
		}
	}
	return nil
}
