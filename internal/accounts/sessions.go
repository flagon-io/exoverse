package accounts

import (
	"context"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// Which browsers are in, and as whom. One gets in by a link that works once and for a few minutes, which the server prints when nobody
// is in yet and which a browser that is in shows as a QR code; or with a password.

const year = 365 * 24 * 60 * 60

const sessionColumns = "id, name, account, created_at, seen_at"

// NewPairing makes the code of a link into the world: as someone who is in it already, or for somebody new.
func (s *Service) NewPairing(ctx context.Context, good time.Duration, as *string) (string, error) {
	code := secret.New()
	if _, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM accounts.pairings WHERE expires_at < now()"); err != nil {
		return "", err
	}
	_, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO accounts.pairings (hash, expires_at, account) VALUES ($1, $2, $3)", secret.Hash(code), time.Now().Add(good), as)
	return code, err
}

// Waits says whether a code still works, and whom it lets in: someone by name, or somebody new.
func (s *Service) Waits(ctx context.Context, code string) (as string, ok bool, err error) {
	as, ok, err = scalar(ctx, s.db, "SELECT coalesce(a.name, '') FROM accounts.pairings p LEFT JOIN accounts.accounts a ON a.id = p.account WHERE p.hash = $1 AND p.expires_at > now()", secret.Hash(code))
	return
}

// InviteHome makes the code of a link that leads into the home of a player, for somebody new or for somebody who is here already.
func (s *Service) InviteHome(ctx context.Context, good time.Duration, of string) (string, error) {
	code, err := s.NewPairing(ctx, good, nil)
	if err == nil {
		_, err = s.db.Q(ctx).Exec(ctx, "UPDATE accounts.pairings SET home = $2 WHERE hash = $1", secret.Hash(code), of)
	}
	return code, err
}

// Invitations is how many such links are out, and Uninvite ends them all.
func (s *Service) Invitations(ctx context.Context, of string) (n int, err error) {
	err = s.db.Q(ctx).QueryRow(ctx, "SELECT count(*) FROM accounts.pairings WHERE home = $1 AND expires_at > now()", of).Scan(&n)
	return
}
func (s *Service) Uninvite(ctx context.Context, of string) error {
	_, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM accounts.pairings WHERE home = $1", of)
	return err
}

var errInvitation = web.Refuse(http.StatusGone, "This invitation has run out. Ask for a new one")

// UseInvitation says whose home a link leads into, for somebody who is here already. It works once. UnuseInvitation gives it back, if
// nothing came of it.
func (s *Service) UseInvitation(ctx context.Context, code string) (accounts.Used, error) {
	u, ok, err := database.One[accounts.Used](ctx, s.db.Q(ctx), "DELETE FROM accounts.pairings WHERE hash = $1 AND expires_at > now() AND home IS NOT NULL RETURNING home, expires_at", secret.Hash(code))
	if err == nil && !ok {
		err = errInvitation
	}
	return u, err
}
func (s *Service) UnuseInvitation(ctx context.Context, code string, u accounts.Used) error {
	_, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO accounts.pairings (hash, expires_at, home) SELECT $1, $2, id FROM accounts.accounts WHERE id = $3 ON CONFLICT DO NOTHING", secret.Hash(code), u.Until, u.Of)
	return err
}
func scalar(ctx context.Context, db *database.DB, sql string, args ...any) (string, bool, error) {
	type one struct{ V string }
	v, ok, err := database.One[one](ctx, db.Q(ctx), sql, args...)
	return v.V, ok, err
}

// Enter lets a browser in as someone, unless they are shut out. What comes back is its cookie. Every way in ends here,
// and whoever comes in keeps an account that they had deleted.
func (s *Service) Enter(ctx context.Context, as, browser string) (string, error) {
	if err := s.shut(ctx, as); err != nil {
		return "", err
	}
	if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE accounts.accounts SET leaves_at = NULL WHERE id = $1 AND leaves_at IS NOT NULL", as); err != nil {
		return "", err
	}
	key := secret.New()
	_, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO accounts.sessions (id, hash, name, account) VALUES ($1, $2, $3, $4)", secret.ID(), secret.Hash(key), browser, as)
	return key, err
}

// Pair trades the code of somebody who has an account for a cookie, once. Nothing comes back for one that doesn't work.
func (s *Service) Pair(ctx context.Context, code, browser string) (cookie string, err error) {
	err = s.db.Do(ctx, func(ctx context.Context) error {
		as, ok, err := scalar(ctx, s.db, "DELETE FROM accounts.pairings WHERE hash = $1 AND expires_at > now() AND account IS NOT NULL RETURNING account", secret.Hash(code))
		if err != nil || !ok {
			return err
		}
		cookie, err = s.Enter(ctx, as, browser)
		return err
	})
	return
}

// ByCookie is the player and the browser that a cookie belongs to, by its hash, or nil.
func (s *Service) ByCookie(ctx context.Context, hash string) (*Player, error) {
	in, ok, err := database.One[Session](ctx, s.db.Q(ctx), "SELECT "+sessionColumns+" FROM accounts.sessions WHERE hash = $1", hash)
	if err != nil || !ok {
		return nil, err
	}
	a, err := s.Get(ctx, in.Account)
	if err != nil || a == nil {
		return nil, err
	}
	if time.Since(in.Seen) > time.Hour {
		if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE accounts.sessions SET seen_at = now() WHERE id = $1", in.ID); err != nil {
			return nil, err
		}
	}
	return &Player{Account: *a, Session: in}, nil
}

// Sessions are the browsers somebody is in with.
func (s *Service) Sessions(ctx context.Context, of string) ([]Session, error) {
	return database.All[Session](ctx, s.db.Q(ctx), "SELECT "+sessionColumns+" FROM accounts.sessions WHERE account = $1 ORDER BY seen_at DESC", of)
}

// Nobody says whether no browser is in at all.
func (s *Service) Nobody(ctx context.Context) (none bool, err error) {
	err = s.db.Q(ctx).QueryRow(ctx, "SELECT NOT EXISTS (SELECT 1 FROM accounts.sessions)").Scan(&none)
	return
}

// Forget signs one of somebody's browsers out.
func (s *Service) Forget(ctx context.Context, of, id string) (bool, error) {
	t, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM accounts.sessions WHERE id = $1 AND account = $2", id, of)
	return t.RowsAffected() > 0, err
}

// browserOf is a name for a browser, so that someone can tell their devices apart.
func browserOf(agent string) string {
	first := func(all [][2]string, or string) string {
		for _, a := range all {
			if regexp.MustCompile(a[0]).MatchString(agent) {
				return a[1]
			}
		}
		return or
	}
	device := first([][2]string{{"iPhone", "iPhone"}, {"iPad", "iPad"}, {"Android", "Android phone"}, {"Windows", "Windows PC"}, {"Macintosh", "Mac"}, {"Linux", "Linux PC"}}, "Browser")
	browser := first([][2]string{{"Edg/", "Edge"}, {"Firefox|FxiOS", "Firefox"}, {"Chrome|CriOS", "Chrome"}, {"Safari", "Safari"}}, "")
	if browser == "" {
		return device
	}
	return device + ", " + browser
}

// ---------- where a phone finds this server ----------

var (
	own     = regexp.MustCompile(`^(localhost|127\.|\[::1\]|0\.0\.0\.0)`)
	virtual = regexp.MustCompile(`(?i)vethernet|wsl|docker|virtualbox|vmware|hyper-v|loopback|^br-|^veth`)
)

func lanAddresses() (all []string) {
	cards, _ := net.Interfaces()
	for _, c := range cards {
		if virtual.MatchString(c.Name) || c.Flags&net.FlagUp == 0 || c.Flags&net.FlagLoopback != 0 {
			continue
		}
		at, _ := c.Addrs()
		for _, a := range at {
			if n, ok := a.(*net.IPNet); ok && n.IP.To4() != nil && !n.IP.IsLinkLocalUnicast() {
				all = append(all, n.IP.String())
			}
		}
	}
	home := func(a string) int {
		if strings.HasPrefix(a, "192.168.") {
			return 0
		}
		return 1
	}
	slices.SortStableFunc(all, func(a, b string) int { return home(a) - home(b) })
	return all
}

// addresses are all worth trying, the likeliest first.
func (s *Service) addresses(at *url.URL) []string {
	if s.cfg.PublicURL != "" {
		return []string{s.cfg.PublicURL}
	}
	if !own.MatchString(at.Host) {
		return []string{at.String()}
	}
	port := at.Port()
	if port != "" {
		port = ":" + port
	}
	var all []string
	for _, a := range lanAddresses() {
		all = append(all, at.Scheme+"://"+a+port)
	}
	if all == nil {
		return []string{at.String()}
	}
	return all
}

// Links are the addresses of a new way in, for whoever sits at the server.
func (s *Service) Links(ctx context.Context, good time.Duration, as *string) ([]string, error) {
	code, err := s.NewPairing(ctx, good, as)
	if err != nil {
		return nil, err
	}
	all := []string{s.cfg.PublicURL}
	if s.cfg.PublicURL == "" {
		_, port, _ := net.SplitHostPort(s.cfg.Addr)
		all = []string{"http://localhost:" + port}
		for _, a := range lanAddresses() {
			all = append(all, "http://"+a+":"+port)
		}
	}
	for i := range all {
		all[i] += "/pair/" + code
	}
	return all, nil
}
