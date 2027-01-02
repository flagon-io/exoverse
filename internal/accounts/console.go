package accounts

import (
	"context"
	"net/http"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/web"
)

// What the console asks (package sudo), and nobody else does.

// AdminBy is whoever looks after this world and has that email address, or nil. Only one that they have confirmed counts: anybody can say
// that some other address is theirs.
func (s *Service) AdminBy(ctx context.Context, email string) (*Account, error) {
	a, err := s.one(ctx, "(host OR admin) AND id = (SELECT account FROM accounts.logins WHERE lower(email) = lower($1) AND confirmed_at IS NOT NULL)", email)
	if err != nil || a == nil {
		return nil, err
	}
	// whoever is shut out of the world is shut out of this as well
	if no := s.shut(ctx, a.ID); no != nil {
		if web.IsRefused(no) {
			return nil, nil
		}
		return nil, no
	}
	return a, nil
}

// Entry is somebody on the list of players.
type Entry struct {
	ID     string `json:"id"`
	Name   string `json:"name"`
	Host   bool   `json:"host,omitzero"`
	Admin  bool   `json:"admin,omitzero"`
	Banned bool   `json:"banned,omitzero"`
	Since  int64  `json:"since"`
	// Seen is when a browser of theirs was last here, to the hour, or 0 if none is in.
	Seen int64 `json:"seen,omitzero"`
}

const entry = `SELECT a.id, a.name, a.host, a.admin, EXISTS (SELECT 1 FROM accounts.bans b WHERE b.account = a.id AND (b.until IS NULL OR b.until > now())),
	(extract(epoch FROM a.created_at) * 1000)::bigint, coalesce((SELECT (extract(epoch FROM max(seen_at)) * 1000)::bigint FROM accounts.sessions s WHERE s.account = a.id), 0) FROM accounts.accounts a `

// Find is the players whose name has that in it, or the one with that email address, the newest first. An address has to be all of one, so
// that nobody learns one by trying.
func (s *Service) Find(ctx context.Context, what string, skip, most int) ([]Entry, error) {
	what = strings.TrimSpace(what)
	if strings.Contains(strings.TrimPrefix(what, "@"), "@") {
		return database.All[Entry](ctx, s.db.Q(ctx), entry+"WHERE a.id IN (SELECT account FROM accounts.logins WHERE lower(email) = lower($1)) ORDER BY a.created_at DESC, a.id OFFSET $2 LIMIT $3", what, skip, most)
	}
	return database.All[Entry](ctx, s.db.Q(ctx), entry+"WHERE strpos(lower(a.name), lower($1)) > 0 OR $1 = '' ORDER BY a.created_at DESC, a.id OFFSET $2 LIMIT $3", strings.TrimPrefix(what, "@"), skip, most)
}

// Shut is that somebody is shut out.
type Shut struct {
	Why   string `json:"why"`
	Until int64  `json:"until,omitzero"` // 0: until somebody lets them in again
	Since int64  `json:"since"`
}

// File is what an account has to say about itself.
type File struct {
	Entry
	// Login: they have a password, and aren't only in by a link. Confirmed: the address is theirs.
	Login     bool   `json:"login"`
	Email     string `json:"email,omitzero"`
	Confirmed bool   `json:"confirmed"`
	Browsers  int    `json:"browsers"`
	// Renew: they have to choose a new password before they do anything else.
	Renew  bool  `json:"renew,omitzero"`
	Leaves int64 `json:"leaves,omitzero"` // when it goes for good, if they deleted it
	Shut   *Shut `json:"shut,omitzero"`
}

// FileOf is that of somebody, or nil.
func (s *Service) FileOf(ctx context.Context, id string) (*File, error) {
	e, ok, err := database.One[Entry](ctx, s.db.Q(ctx), entry+"WHERE a.id = $1", id)
	if err != nil || !ok {
		return nil, err
	}
	f := &File{Entry: e}
	if err := s.db.Q(ctx).QueryRow(ctx, "SELECT renew FROM accounts.accounts WHERE id = $1", id).Scan(&f.Renew); err != nil {
		return nil, err
	}
	l, err := s.LoginOf(ctx, id)
	if err != nil {
		return nil, err
	}
	if l != nil {
		f.Login, f.Email, f.Confirmed = true, l.Email, l.Confirmed
	}
	if err := s.db.Q(ctx).QueryRow(ctx, "SELECT count(*) FROM accounts.sessions WHERE account = $1", id).Scan(&f.Browsers); err != nil {
		return nil, err
	}
	at, err := s.leaves(ctx, id)
	if err != nil {
		return nil, err
	}
	if at != nil {
		f.Leaves = database.Ms(*at)
	}
	b, ok, err := database.One[Shut](ctx, s.db.Q(ctx), `SELECT why, coalesce((extract(epoch FROM until) * 1000)::bigint, 0), (extract(epoch FROM created_at) * 1000)::bigint
		FROM accounts.bans WHERE account = $1 AND (until IS NULL OR until > now())`, id)
	if ok {
		f.Shut = &b
	}
	return f, err
}

// LetterFor sends somebody the letter to choose a new password with, as if they had asked for it themselves. Whoever runs this world never
// gets to see what is in it.
func (s *Service) LetterFor(ctx context.Context, id string) error {
	if s.cfg.PublicURL == "" {
		return web.Refuse(http.StatusServiceUnavailable, "This server doesn’t know its own address, so the letter would lead nowhere. Set PUBLIC_URL")
	}
	a, err := s.Get(ctx, id)
	if err != nil {
		return err
	}
	l, err := s.LoginOf(ctx, id)
	if err != nil {
		return err
	}
	if a == nil || l == nil {
		return web.Refuse(http.StatusNotFound, "There is no address to write to")
	}
	if err := s.slowly(ctx, "forgot", l.Email, 4, time.Hour); err != nil {
		return err
	}
	return s.letter(ctx, nil, "reset", a, l.Email)
}
