package database

import (
	"context"
	"errors"
	"fmt"
	"log/slog"

	"github.com/jackc/pgx/v5"
)

// ours are the accounts that outlive a world that is thrown away: the host, and whoever looks after it with them.
const ours = "(SELECT id FROM accounts.accounts WHERE host OR admin)"

// aside says what of theirs is kept, in the order in which it goes back. What ties them to somebody is only kept if that one stays as well.
// Whoever adds a table that has an account in it adds it here too, or to the ones that same_test.go lists as left behind.
var aside = []struct{ table, where string }{
	{"accounts.accounts", "id IN " + ours},
	{"accounts.logins", "account IN " + ours},
	{"accounts.sessions", "account IN " + ours},
	{"world.claims", "account IN " + ours},
	{"world.blueprints", "account IN " + ours},
	{"world.models", "who IN " + ours},
	{"world.works", "who IN " + ours + " AND (model IS NULL OR model IN (SELECT id FROM world.models WHERE who IN " + ours + "))"},
	{"world.versions", "blueprint IN (SELECT id FROM world.blueprints WHERE account IN " + ours + ")"},
	{"world.removed", "blueprint IN (SELECT id FROM world.blueprints WHERE account IN " + ours + ") AND model IN (SELECT id FROM world.models WHERE who IN " + ours + ")"},
	{"world.homes", "account IN " + ours},
	{"world.housemates", "account IN " + ours + " AND owner IN " + ours},
	{"world.asked", "account IN " + ours + " AND owner IN " + ours},
	{"world.keys", "account IN " + ours + " AND owner IN " + ours},
	{"world.goods", "account IN " + ours},
	{"space.outposts", "account IN " + ours},
	{"space.finds", "account IN " + ours},
	{"house.layouts", "account IN " + ours},
	{"house.labs", "account IN " + ours},
	{"house.devices", "account IN " + ours},
	{"story.stories", "account IN " + ours},
	{"story.receipts", "account IN " + ours},
	{"story.records", "account IN " + ours},
	{"agent.clients", "id IN (SELECT client FROM agent.agents WHERE account IN " + ours + ")"},
	{"agent.agents", "account IN " + ours},
	{"agent.tokens", "agent IN (SELECT id FROM agent.agents WHERE account IN " + ours + ")"},
	{"social.friends", "asker IN " + ours + " AND asked IN " + ours},
	{"social.blocks", "account IN " + ours + " AND other IN " + ours},
}

func there(ctx context.Context, q Querier, table string) (is bool, err error) {
	err = q.QueryRow(ctx, "SELECT to_regclass($1) IS NOT NULL", table).Scan(&is)
	return is, err
}

// putAside writes down what outlives the world, in the transaction that throws the rest away. What is still there from a time when it could
// not be put back is the real thing, and what is in the tables since then is not.
func putAside(ctx context.Context, tx pgx.Tx) error {
	if is, err := there(ctx, tx, "public.kept_aside"); err != nil || is {
		return err
	}
	if is, err := there(ctx, tx, "accounts.accounts"); err != nil || !is {
		return err
	}
	if _, err := tx.Exec(ctx, "CREATE TABLE public.kept_aside (n bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text NOT NULL, body jsonb NOT NULL)"); err != nil {
		return err
	}
	for _, a := range aside {
		if is, err := there(ctx, tx, a.table); err != nil {
			return err
		} else if !is {
			continue // from before there was one
		}
		// better no new version than one that has forgotten them: whatever goes wrong here ends all of it
		if _, err := tx.Exec(ctx, "INSERT INTO public.kept_aside (name, body) SELECT $1, to_jsonb(t) FROM "+a.table+" t WHERE "+a.where, a.table); err != nil {
			return fmt.Errorf("%s: %w", a.table, err)
		}
	}
	return nil
}

// putBack gives them everything again, once the tables are there. A column that is gone is left out, and a new one begins as it does for
// everybody. All of it goes back or nothing does, and then it stays aside.
func putBack(ctx context.Context, cfg *pgx.ConnConfig, log *slog.Logger) error {
	c, err := pgx.ConnectConfig(ctx, cfg)
	if err != nil {
		return errors.New("database: it can't be reached") // and not why, since a password may be in it
	}
	defer func() { _ = c.Close(context.WithoutCancel(ctx)) }()
	return pgx.BeginFunc(ctx, c, func(tx pgx.Tx) error {
		// several that start together take turns
		if _, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock(hashtextextended('kept_aside', 0))"); err != nil {
			return err
		}
		if is, err := there(ctx, tx, "public.kept_aside"); err != nil || !is {
			return err
		}
		names, err := All[struct{ Name string }](ctx, tx, "SELECT name FROM public.kept_aside GROUP BY name ORDER BY min(n)")
		if err != nil {
			return err
		}
		var all int64
		for _, t := range names {
			if is, err := there(ctx, tx, t.Name); err != nil {
				return err
			} else if !is {
				log.Warn("what was kept has no table any more", "table", t.Name)
				continue
			}
			var columns string
			if err := tx.QueryRow(ctx, `SELECT coalesce(string_agg(quote_ident(attname), ', ' ORDER BY attnum), '') FROM pg_attribute
				WHERE attrelid = to_regclass($1) AND attnum > 0 AND NOT attisdropped AND attgenerated = '' AND attidentity <> 'a'
				AND (SELECT body FROM public.kept_aside WHERE name = $1 LIMIT 1) ? attname`, t.Name).Scan(&columns); err != nil {
				return err
			}
			if columns == "" {
				continue
			}
			done, err := tx.Exec(ctx, "INSERT INTO "+t.Name+" ("+columns+") SELECT "+columns+" FROM (SELECT (jsonb_populate_record(NULL::"+t.Name+", body)).* FROM public.kept_aside WHERE name = $1 ORDER BY n) k", t.Name)
			if err != nil {
				return fmt.Errorf("database: %s can't be put back, and is still in public.kept_aside: %w", t.Name, err)
			}
			all += done.RowsAffected()
		}
		// whoever is gone built nothing, and what is gone was no beginning
		if _, err := tx.Exec(ctx, `UPDATE world.blueprints SET builder = NULL, credit = CASE WHEN credit ? 'what' THEN credit ELSE credit - 'by' END WHERE builder NOT IN (SELECT id FROM accounts.accounts);
			UPDATE world.blueprints b SET based = NULL WHERE based IS NOT NULL AND NOT EXISTS (SELECT FROM world.blueprints o WHERE o.id = b.based);
			DROP TABLE public.kept_aside`); err != nil {
			return err
		}
		if all > 0 {
			log.Info("the host and the admins have everything back", "rows", all)
		}
		return nil
	})
}
