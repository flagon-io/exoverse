package accounts

import (
	"context"
	"encoding/json/v2"
	"fmt"
	"net/http"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/saved"
	"github.com/flagon-io/exoverse/internal/web"
)

// Save writes down the players, and never their addresses or passwords. Their stories are added by the module that has them.
func (s *Service) Save(ctx context.Context, w *saved.World) (err error) {
	w.Accounts, err = database.All[saved.Account](ctx, s.db.Q(ctx), "SELECT id, name, looks::text, host::int, home, kept::text, NULL::text, (extract(epoch FROM created_at) * 1000)::bigint FROM accounts.accounts ORDER BY created_at, id")
	return err
}

// Load puts the players of a saved world in the place of those here. Browsers stay in if their player is among them, and the one that
// asks becomes the host's if not.
func (s *Service) Load(ctx context.Context, w *saved.World, session string) error {
	q := s.db.Q(ctx)
	in, err := database.All[saved.Session](ctx, q, "SELECT id, hash, name, (extract(epoch FROM created_at) * 1000)::bigint, (extract(epoch FROM seen_at) * 1000)::bigint, account FROM accounts.sessions")
	if err != nil {
		return err
	}
	// a saved world has no passwords in it: those who are in it keep the one they have here
	logins, err := database.All[Login](ctx, q, "SELECT "+loginColumns+" FROM accounts.logins")
	if err != nil {
		return err
	}
	// nor does it say who looks after this one: they still do
	type admin struct{ ID string }
	admins, err := database.All[admin](ctx, q, "SELECT id FROM accounts.accounts WHERE admin")
	if err != nil {
		return err
	}
	// and whoever is about to go for good still is
	type leaver struct {
		ID string
		At time.Time
	}
	leavers, err := database.All[leaver](ctx, q, "SELECT id, leaves_at FROM accounts.accounts WHERE leaves_at IS NOT NULL")
	if err != nil {
		return err
	}
	// and a password that doesn't count any more doesn't count after this either
	due, err := database.All[admin](ctx, q, "SELECT id FROM accounts.accounts WHERE renew")
	if err != nil {
		return err
	}
	// nor how old anybody is: whoever isn't here is asked again
	type person struct {
		ID    string
		Until *time.Time
	}
	people, err := database.All[person](ctx, q, "SELECT id, minor_until FROM accounts.accounts WHERE aged")
	if err != nil {
		return err
	}
	if _, err := q.Exec(ctx, "DELETE FROM accounts.accounts"); err != nil {
		return err
	}
	if err := s.owes.Clear(ctx); err != nil {
		return err
	}
	here, host := map[string]bool{}, ""
	for _, a := range w.Accounts {
		var kept Kept
		if err := json.Unmarshal([]byte(a.Kept), &kept); err != nil {
			return fmt.Errorf("what %s carries: %w", a.Name, err)
		}
		if _, err := q.Exec(ctx, "INSERT INTO accounts.accounts (id, name, looks, host, home, kept, created_at) VALUES ($1, $2, $3::text::jsonb, $4, $5, $6, $7)", a.ID, a.Name, a.Looks, a.Host != 0, a.Home, kept, saved.When(a.Created)); err != nil {
			return err
		}
		if here[a.ID] = true; a.Host != 0 {
			host = a.ID
		}
	}
	if host == "" {
		return web.Refuse(http.StatusUnprocessableEntity, "This saved world has no host")
	}
	for _, a := range admins {
		if _, err := q.Exec(ctx, "UPDATE accounts.accounts SET admin = true WHERE id = $1", a.ID); err != nil {
			return err
		}
	}
	for _, a := range due {
		if _, err := q.Exec(ctx, "UPDATE accounts.accounts SET renew = true WHERE id = $1", a.ID); err != nil {
			return err
		}
	}
	for _, a := range people {
		if _, err := q.Exec(ctx, "UPDATE accounts.accounts SET aged = true, minor_until = $2 WHERE id = $1", a.ID, a.Until); err != nil {
			return err
		}
	}
	for _, a := range leavers {
		if _, err := q.Exec(ctx, "UPDATE accounts.accounts SET leaves_at = $2 WHERE id = $1 AND NOT host", a.ID, a.At); err != nil {
			return err
		}
	}
	for _, l := range logins {
		if !here[l.Account] {
			continue
		}
		if _, err := q.Exec(ctx, "INSERT INTO accounts.logins (account, email, confirmed_at, password) VALUES ($1, $2, CASE WHEN $3 THEN now() END, $4)", l.Account, l.Email, l.Confirmed, l.Password); err != nil {
			return err
		}
	}
	for _, b := range in {
		if !here[b.Account] {
			if b.ID != session {
				continue
			}
			b.Account = host
		}
		if _, err := q.Exec(ctx, "INSERT INTO accounts.sessions (id, hash, name, created_at, seen_at, account) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING", b.ID, b.Hash, b.Name, saved.When(b.Created), saved.When(b.Seen), b.Account); err != nil {
			return err
		}
	}
	return nil
}
