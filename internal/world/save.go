package world

import (
	"context"
	"fmt"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/saved"
)

// Save writes down the land and what stands on it. Bureaus aren't in it: each is written down again with its gas station.
func (s *Service) Save(ctx context.Context, w *saved.World) (err error) {
	if w.Claims, err = database.All[saved.Claim](ctx, s.db.Q(ctx), "SELECT plot, tile, outline::text, account, (extract(epoch FROM created_at) * 1000)::bigint FROM world.claims ORDER BY created_at, plot"); err != nil {
		return err
	}
	if w.Blueprints, err = database.All[saved.Blueprint](ctx, s.db.Q(ctx), `SELECT id, name, data::text, tile, x, z, turn, account,  (extract(epoch FROM created_at) * 1000)::bigint, open,
		whole::text, off, ahead::text, ahead_off, revision, built, stood::text, based, (extract(epoch FROM updated_at) * 1000)::bigint, ahead_whole::text, ahead_inside::text, spared::text, builder, credit::text, came::text, address FROM world.blueprints ORDER BY created_at, id`); err != nil {
		return err
	}
	if w.Goods, err = database.All[saved.Good](ctx, s.db.Q(ctx), "SELECT account, good, many, (extract(epoch FROM created_at) * 1000)::bigint FROM world.goods ORDER BY account, good"); err != nil {
		return err
	}
	if w.Versions, err = database.All[saved.Earlier](ctx, s.db.Q(ctx), "SELECT blueprint, n, note, data::text, off, furniture::text, (extract(epoch FROM created_at) * 1000)::bigint, whole::text FROM world.versions ORDER BY blueprint, n"); err != nil {
		return err
	}
	if w.Homes, err = database.All[saved.Home](ctx, s.db.Q(ctx), "SELECT account, blueprint, (extract(epoch FROM created_at) * 1000)::bigint FROM world.homes ORDER BY created_at, account"); err != nil {
		return err
	}
	if w.Keys, err = database.All[saved.Pair](ctx, s.db.Q(ctx), "SELECT owner, account, (extract(epoch FROM created_at) * 1000)::bigint FROM world.keys ORDER BY created_at, owner, account"); err != nil {
		return err
	}
	w.Housemates, err = database.All[saved.Housemate](ctx, s.db.Q(ctx), "SELECT account, owner, aside::text, (extract(epoch FROM created_at) * 1000)::bigint FROM world.housemates ORDER BY created_at, account")
	return err
}

// Load puts what was saved in the place of what is here.
func (s *Service) Load(ctx context.Context, w *saved.World) error {
	q := s.db.Q(ctx)
	// a saved world doesn't say which lots were picked for somebody: that would say who is under 18
	type picked struct{ Plot, Account string }
	offered, err := database.All[picked](ctx, q, "SELECT plot, account FROM world.claims WHERE offered")
	if err != nil {
		return err
	}
	for _, sql := range []string{"DELETE FROM world.offers", "DELETE FROM world.asked", "DELETE FROM world.keys", "DELETE FROM world.housemates", "DELETE FROM world.homes", "DELETE FROM world.claims", "DELETE FROM world.blueprints", "DELETE FROM world.goods"} {
		if _, err := q.Exec(ctx, sql); err != nil {
			return err
		}
	}
	if err := s.owes.Clear(ctx); err != nil {
		return err
	}
	for _, g := range w.Goods {
		if _, err := q.Exec(ctx, "INSERT INTO world.goods (account, good, many, created_at) VALUES ($1, $2, $3, $4)", g.Account, g.Good, g.Many, saved.When(g.Created)); err != nil {
			return err
		}
	}
	for _, c := range w.Claims {
		if _, err := q.Exec(ctx, "INSERT INTO world.claims (plot, tile, outline, account, created_at) VALUES ($1, $2, $3::text::jsonb, $4, $5)", c.Plot, c.Tile, c.Outline, c.Account, saved.When(c.Created)); err != nil {
			return err
		}
	}
	for _, o := range offered {
		if _, err := q.Exec(ctx, "UPDATE world.claims SET offered = true WHERE plot = $1 AND account = $2", o.Plot, o.Account); err != nil {
			return err
		}
	}
	for _, b := range w.Blueprints {
		if _, err := read([]byte(b.Data)); err != nil {
			return fmt.Errorf("the house %q: %w", b.Name, err)
		}
		if b.Off == nil {
			b.Off = []string{}
		}
		if _, err := q.Exec(ctx, `INSERT INTO world.blueprints (id, name, data, tile, x, z, turn, account, created_at, open, whole, off, ahead, ahead_off, revision, built, stood, based, updated_at, ahead_whole, spared, builder, came, ahead_inside, credit, address)
			VALUES ($1, $2, $3::text::jsonb, $4, $5, $6, $7, $8, $9, $10, $11::text::jsonb, $12, $13::text::jsonb, $14, $15, $16, $17::text::jsonb, $18, $19, $20::text::jsonb, $21::text::jsonb, $22, $23::text::jsonb, $24::text::jsonb, $25::text::jsonb, $26)`, b.ID, b.Name, b.Data, b.Tile, b.X, b.Z, b.Turn, b.Account, saved.When(b.Created), b.Open,
			b.Whole, b.Off, b.Ahead, b.AheadOff, b.Revision, b.Built, b.Stood, b.Based, saved.When(b.Updated), b.AheadWhole, b.Spared, b.Builder, b.Came, b.AheadInside, b.Credit, b.Address); err != nil {
			return err
		}
	}
	for _, v := range w.Versions {
		if v.Off == nil {
			v.Off = []string{}
		}
		if _, err := q.Exec(ctx, "INSERT INTO world.versions (blueprint, n, note, data, off, furniture, created_at, whole) VALUES ($1, $2, $3, $4::text::jsonb, $5, $6::text::jsonb, $7, $8::text::jsonb)", v.Blueprint, v.N, v.Note, v.Data, v.Off, v.Furniture, saved.When(v.Created), v.Whole); err != nil {
			return err
		}
	}
	for _, h := range w.Homes {
		if _, err := q.Exec(ctx, "INSERT INTO world.homes (account, blueprint, created_at) VALUES ($1, $2, $3)", h.Account, h.Blueprint, saved.When(h.Created)); err != nil {
			return err
		}
	}
	for _, k := range w.Keys {
		if _, err := q.Exec(ctx, "INSERT INTO world.keys (owner, account, created_at) VALUES ($1, $2, $3)", k.Of, k.To, saved.When(k.Created)); err != nil {
			return err
		}
	}
	for _, m := range w.Housemates {
		if _, err := q.Exec(ctx, "INSERT INTO world.housemates (account, owner, aside, created_at) VALUES ($1, $2, $3::text::jsonb, $4)", m.Account, m.Owner, m.Aside, saved.When(m.Created)); err != nil {
			return err
		}
	}
	return nil
}
