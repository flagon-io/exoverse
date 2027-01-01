package accounts

import (
	"context"
	"encoding/json/jsontext"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/post"
	"github.com/flagon-io/exoverse/internal/web"
)

// Somebody deletes their own account, or asks for everything there is about them.

// grace is how long an account that was deleted can still be taken back, by signing in. Until then all of it stands as it was.
const grace = 7 * 24 * time.Hour

// Leave deletes the account of somebody, who says once more that it is them: with their password, or, if they never had one, by typing
// their username. Without a password there is no way back in, so it goes at once, and no time comes back.
func (s *Service) Leave(ctx context.Context, r *http.Request, me *Account, word string) (until time.Time, err error) {
	if err := s.slowly(ctx, "login", me.ID, 10, 10*time.Minute); err != nil {
		return until, err
	}
	l, err := s.LoginOf(ctx, me.ID)
	if err != nil {
		return until, err
	}
	// an address that nobody has confirmed isn't looked at, or trying some would tell whose this world is
	if me.Host || l != nil && l.Confirmed && s.cfg.Admin != "" && strings.EqualFold(l.Email, s.cfg.Admin) {
		return until, web.Refuse(http.StatusForbidden, "You run this world, so your account stays. Whoever has the server names somebody else first")
	}
	if l == nil {
		if !strings.EqualFold(strings.TrimSpace(word), me.Name) {
			return until, web.Refuse(http.StatusForbidden, "That is not your username")
		}
		if err := s.Remove(ctx, me.ID); err != nil {
			return until, err
		}
		s.Changed(ctx)
		return until, nil
	}
	if ok, err := fits(ctx, word, l.Password); err != nil || !ok {
		if err == nil {
			err = web.Refuse(http.StatusForbidden, "That is not your password")
		}
		return until, err
	}
	until = time.Now().Add(grace)
	err = s.db.Do(ctx, func(ctx context.Context) error {
		for _, sql := range []string{"DELETE FROM accounts.sessions WHERE account = $1", "DELETE FROM accounts.pairings WHERE account = $1 OR home = $1", "DELETE FROM accounts.letters WHERE account = $1"} {
			if _, err := s.db.Q(ctx).Exec(ctx, sql, me.ID); err != nil {
				return err
			}
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE accounts.accounts SET leaves_at = $2 WHERE id = $1", me.ID, until); err != nil {
			return err
		}
		return s.shutApps(ctx, me.ID)
	})
	if err != nil {
		return until, err
	}
	letter := post.Letter{To: l.Email, Subject: "Your Exoverse account will be deleted", Title: "Goodbye, then",
		Say:   []string{"Your account was just deleted, and every browser and app was signed out. Everything in it goes for good on " + until.UTC().Format("January 2, 15:04 UTC") + "."},
		After: []string{"Changed your mind, or it wasn’t you? Sign in before then, and all of it stays. If it wasn’t you, choose a new password as well."}}
	if site, err := s.site(r); err == nil {
		letter.Go, letter.Link = "Sign in and keep it", site+"/login"
	}
	s.tell(ctx, me.ID, letter)
	return until, nil
}

// leaves is when somebody goes for good, or nil for nearly everybody.
func (s *Service) leaves(ctx context.Context, id string) (*time.Time, error) {
	r, _, err := database.One[struct{ At *time.Time }](ctx, s.db.Q(ctx), "SELECT leaves_at FROM accounts.accounts WHERE id = $1", id)
	return r.At, err
}

// gone removes those whose time is over. No clock wakes the server for it: it happens when it starts, and while somebody plays.
func (s *Service) gone(ctx context.Context) error {
	all, err := database.All[struct{ ID string }](ctx, s.db.Q(ctx), "SELECT id FROM accounts.accounts WHERE leaves_at <= now() AND NOT host")
	if err != nil || len(all) == 0 {
		return err
	}
	var errs []error
	for _, a := range all {
		errs = append(errs, s.db.Do(ctx, func(ctx context.Context) error {
			// they may have come back a moment ago, or another server was faster
			_, still, err := database.One[struct{ ID string }](ctx, s.db.Q(ctx), "SELECT id FROM accounts.accounts WHERE id = $1 AND leaves_at <= now() AND NOT host FOR UPDATE", a.ID)
			if err != nil || !still {
				return err
			}
			return s.Remove(ctx, a.ID)
		}))
	}
	s.Changed(ctx)
	return errors.Join(errs...)
}

// ---------- everything there is about somebody ----------

// Whole is what is kept about somebody in here, for themselves. Nothing in it lets anybody in: no password, no cookie, no code, nor what
// any of them was hashed to.
type Whole struct {
	ID        string     `json:"id"`
	Username  string     `json:"username"`
	Email     string     `json:"email,omitzero"`
	Confirmed *time.Time `json:"email_confirmed,omitzero"`
	Changed   *time.Time `json:"sign_in_changed,omitzero"`
	Created   time.Time  `json:"created"`
	// Minor is from when on they are 18, if they aren't. When they were born is kept nowhere.
	Minor    *time.Time     `json:"under_18_until,omitzero"`
	Host     bool           `json:"runs_this_world"`
	Admin    bool           `json:"admin"`
	Looks    jsontext.Value `json:"looks"`
	Carries  Kept           `json:"carries"`
	Browsers []Browser      `json:"browsers"`
	// Did is what they did as an admin, and Done what admins did about them.
	Did  []Deed `json:"did_as_admin"`
	Done []Deed `json:"done_by_admins"`
}
type Browser struct {
	Name    string    `json:"name"`
	Created time.Time `json:"signed_in"`
	Seen    time.Time `json:"last_seen"`
}
type Deed struct {
	Did  string    `json:"did"`
	Note string    `json:"note"`
	At   time.Time `json:"at"`
}

func (s *Service) Whole(ctx context.Context, id string) (*Whole, error) {
	type row struct {
		ID, Name           string
		Email              *string
		Confirmed, Changed *time.Time
		Created            time.Time
		Minor              *time.Time
		Host, Admin        bool
		Looks              jsontext.Value
		Kept               Kept
	}
	q := s.db.Q(ctx)
	r, ok, err := database.One[row](ctx, q, "SELECT a.id, a.name, l.email, l.confirmed_at, l.changed_at, a.created_at, a.minor_until, a.host, a.admin, a.looks, a.kept FROM accounts.accounts a LEFT JOIN accounts.logins l ON l.account = a.id WHERE a.id = $1", id)
	if err == nil && !ok {
		err = web.Refuse(http.StatusNotFound, "No such player")
	}
	if err != nil {
		return nil, err
	}
	delete(r.Kept, Told) // the story has it, as it is now
	w := &Whole{ID: r.ID, Username: r.Name, Confirmed: r.Confirmed, Changed: r.Changed, Created: r.Created, Minor: r.Minor, Host: r.Host, Admin: r.Admin, Looks: r.Looks, Carries: r.Kept}
	if r.Email != nil {
		w.Email = *r.Email
	}
	if w.Browsers, err = database.All[Browser](ctx, q, "SELECT name, created_at, seen_at FROM accounts.sessions WHERE account = $1 ORDER BY created_at", id); err != nil {
		return nil, err
	}
	if w.Did, err = database.All[Deed](ctx, q, "SELECT did, note, created_at FROM accounts.log WHERE who = $1 ORDER BY id", id); err != nil {
		return nil, err
	}
	// that somebody reported them is between that one and the admins
	w.Done, err = database.All[Deed](ctx, q, "SELECT did, note, created_at FROM accounts.log WHERE whom = $1 AND did <> 'settle' ORDER BY id", id)
	return w, err
}
