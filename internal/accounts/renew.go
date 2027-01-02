package accounts

import (
	"context"
	"crypto/rand"
	"net/http"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/post"
	"github.com/flagon-io/exoverse/internal/web"
)

// Passwords that don't count any more. Whoever has one can do nothing before they have chosen another: because whoever runs this world
// gave it to them, or because others may know it.
//
// Somebody else who knows the old one must not be the one who chooses. So where an address is confirmed and letters are really sent, the
// old one opens nothing at all: it only has a letter go there. Only without that one chooses right after signing in.

// byLetter says whether somebody has to choose their new password with a letter.
func (s *Service) byLetter(l *Login) bool { return l.Confirmed && s.cfg.Post.Sends() }

// expire has passwords not count any more, and signs those out who have one: every browser, link and program of theirs. That is one
// account, or with none everybody's. Whoever only ever came by a link has no password, and stays. It says who it was.
func (s *Service) expire(ctx context.Context, id *string) ([]string, error) {
	q := s.db.Q(ctx)
	all, err := database.All[struct{ ID string }](ctx, q, "UPDATE accounts.accounts SET renew = true WHERE id IN (SELECT account FROM accounts.logins) AND ($1::uuid IS NULL OR id = $1) RETURNING id", id)
	if err != nil {
		return nil, err
	}
	out := make([]string, len(all))
	for i, a := range all {
		out[i] = a.ID
	}
	for _, sql := range []string{"DELETE FROM accounts.sessions WHERE account::text = ANY($1::text[])", "DELETE FROM accounts.pairings WHERE account::text = ANY($1::text[]) OR home::text = ANY($1::text[])"} {
		if _, err := q.Exec(ctx, sql, out); err != nil {
			return nil, err
		}
	}
	for _, id := range out {
		if err := s.shutApps(ctx, id); err != nil {
			return nil, err
		}
	}
	return out, nil
}

// Renew has somebody choose a new password before they do anything else. Only the host can ask that of those who look after this world.
func (s *Service) Renew(ctx context.Context, by *Account, id string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.db.Turn(ctx, "admins"); err != nil {
			return err
		}
		if err := s.still(ctx, by); err != nil {
			return err
		}
		whom, err := s.Get(ctx, id)
		if err != nil {
			return err
		}
		if whom == nil {
			return web.Refuse(http.StatusNotFound, "No such player")
		}
		if whom.Runs() && !by.Host {
			return web.Refuse(http.StatusForbidden, "%s looks after this world. Only the host can ask that of them", whom.Name)
		}
		who, err := s.expire(ctx, &id)
		if err != nil {
			return err
		}
		if len(who) == 0 {
			return web.Refuse(http.StatusUnprocessableEntity, "%s came by a link and has no password", whom.Name)
		}
		return s.Note(ctx, by, "renew", whom, "")
	})
}

// RenewAll is the same for everybody at once, whoever asks for it included: for when passwords may have got out. It says who it was.
func (s *Service) RenewAll(ctx context.Context, by *Account) (who []string, err error) {
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.db.Turn(ctx, "admins"); err != nil {
			return err
		}
		now, err := s.Get(ctx, by.ID)
		if err != nil {
			return err
		}
		if now == nil || !now.Host {
			return web.Refuse(http.StatusForbidden, "Only the host of this world can do that")
		}
		if who, err = s.expire(ctx, nil); err != nil {
			return err
		}
		return s.Note(ctx, by, "renew", nil, "everybody")
	})
	return
}

// renewed writes down a new password in the place of one that doesn't count any more.
func (s *Service) renewed(ctx context.Context, me *Player, l *Login, word string) error {
	if err := good(word, me.Name, l.Email); err != nil {
		return err
	}
	if err := s.another(ctx, l, word); err != nil {
		return err
	}
	word, err := hashed(ctx, word)
	if err != nil {
		return err
	}
	return s.db.Do(ctx, func(ctx context.Context) error {
		q := s.db.Q(ctx)
		// not if it was done meanwhile, or the password is another one by now
		t, err := q.Exec(ctx, "UPDATE accounts.logins SET password = $2, changed_at = now() WHERE account = $1 AND password = $3", me.ID, word, l.Password)
		if err == nil && t.RowsAffected() == 0 {
			err = web.Refuse(http.StatusConflict, "Your password was just changed. Sign in again")
		}
		if err != nil {
			return err
		}
		if _, err := q.Exec(ctx, "UPDATE accounts.accounts SET renew = false WHERE id = $1", me.ID); err != nil {
			return err
		}
		_, err = q.Exec(ctx, "DELETE FROM accounts.sessions WHERE account = $1 AND id <> $2", me.ID, me.Session.ID)
		return err
	})
}

// another refuses the password that somebody has now.
func (s *Service) another(ctx context.Context, l *Login, word string) error {
	same, err := fits(ctx, word, l.Password)
	if err == nil && same {
		err = web.Refuse(http.StatusUnprocessableEntity, "That is the one you have now. It takes another")
	}
	return err
}

func (s *Service) renewRoutes(mux *http.ServeMux) {
	mux.Handle("POST /api/me/password", s.First(func(w http.ResponseWriter, r *http.Request, me *Player) error {
		var in struct {
			Password string `json:"password"`
		}
		if err := web.Read(w, r, 8192, &in); err != nil {
			return err
		}
		ctx := r.Context()
		if !me.Renew {
			return web.Refuse(http.StatusConflict, "That takes the password you have now")
		}
		if err := s.slowly(ctx, "login", me.ID, 10, 10*time.Minute); err != nil {
			return err
		}
		l, err := s.LoginOf(ctx, me.ID)
		if err != nil {
			return err
		}
		if l == nil {
			return web.Refuse(http.StatusConflict, "You have no password")
		}
		if err := s.renewed(ctx, me, l, in.Password); err != nil {
			return web.About("password", err)
		}
		if !l.Confirmed {
			if err := s.letter(ctx, r, "confirm", &me.Account, l.Email); err != nil {
				s.log.Warn("no letter to confirm an address", "error", web.Kind(err)) // they are in all the same
			}
		}
		return web.Done(w)
	}))
}

// Making is an account that whoever sits at the server asks for.
type Making struct {
	Name, Email string
	// Host: this world is theirs from now on, and nobody else's. Admin: they look after it as well.
	Host, Admin bool
}

// Make has an account with a password that works until its owner has signed in and chosen one of their own. If there is one by that name
// already it gets a new password, and keeps everything else: that is also the way back in for whoever lost theirs and gets no mail.
func (s *Service) Make(ctx context.Context, m Making) (a *Account, word string, err error) {
	email := ""
	if m.Email != "" {
		var ok bool
		if email, ok = post.Address(m.Email); !ok {
			return nil, "", web.Refuse(http.StatusUnprocessableEntity, "%s is not an email address", m.Email)
		}
	}
	word = strings.ToLower(rand.Text())
	hash, err := hashed(ctx, word)
	if err != nil {
		return nil, "", err
	}
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if a, err = s.Called(ctx, m.Name); err != nil {
			return err
		}
		is := player
		if m.Host || m.Admin {
			is = admin
		}
		var l *Login
		if a == nil {
			// nobody asked them yet when they were born, so the game does
			if a, err = s.add(ctx, m.Name, true, nil, is); err != nil {
				return err
			}
		} else if l, err = s.LoginOf(ctx, a.ID); err != nil {
			return err
		}
		if email == "" && l != nil {
			email = l.Email
		}
		if email == "" {
			return web.Refuse(http.StatusUnprocessableEntity, "%s needs an email address", m.Name)
		}
		if _, err := s.freeEmail(ctx, email, &a.ID); err != nil {
			return err
		}
		q := s.db.Q(ctx)
		// the address counts once they have opened a letter there: until then this password is the way in
		if _, err := q.Exec(ctx, `INSERT INTO accounts.logins (account, email, password) VALUES ($1, $2, $3) ON CONFLICT (account) DO UPDATE
			SET email = excluded.email, password = excluded.password, changed_at = now(), confirmed_at = NULL`, a.ID, email, hash); err != nil {
			return err
		}
		if _, err := s.expire(ctx, &a.ID); err != nil {
			return err
		}
		if m.Admin {
			if _, err := q.Exec(ctx, "UPDATE accounts.accounts SET admin = true WHERE id = $1", a.ID); err != nil {
				return err
			}
		}
		if m.Host {
			if err := s.reign(ctx, a.ID); err != nil {
				return err
			}
		}
		a, err = s.Get(ctx, a.ID)
		return err
	})
	return a, word, err
}

// reign makes somebody the host. There is never more than one.
func (s *Service) reign(ctx context.Context, id string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.db.Turn(ctx, "accounts"); err != nil {
			return err
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE accounts.accounts SET host = false WHERE host AND id <> $1", id); err != nil {
			return err
		}
		_, err := s.db.Q(ctx).Exec(ctx, "UPDATE accounts.accounts SET host = true WHERE id = $1", id)
		return err
	})
}
