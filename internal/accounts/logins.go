package accounts

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"strings"
	"time"
	"unicode/utf8"

	"golang.org/x/crypto/argon2"
	"golang.org/x/text/unicode/norm"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/owed"
	"github.com/flagon-io/exoverse/internal/post"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// How somebody comes in: a username or an email address, and a password.

// Login is what an account has of that.
type Login struct {
	Account   string
	Email     string
	Confirmed bool
	Password  string
}

const loginColumns = "account, email, confirmed_at IS NOT NULL, password"

func (s *Service) login(ctx context.Context, where string, by ...any) (*Login, error) {
	l, ok, err := database.One[Login](ctx, s.db.Q(ctx), "SELECT "+loginColumns+" FROM accounts.logins WHERE "+where, by...)
	if !ok {
		return nil, err
	}
	return &l, err
}

// LoginOf is that of an account, or nil for one that only ever came by a link.
func (s *Service) LoginOf(ctx context.Context, id string) (*Login, error) {
	return s.login(ctx, "account = $1", id)
}

// ---------- passwords ----------

// What OWASP asks for at least. How it was hashed stands in the hash, so that it can be made harder later.
const (
	memory  = 19 * 1024
	rounds  = 2
	saltLen = 16
	hashLen = 32
)

// each takes 19 MB while it is worked out
var atOnce = make(chan struct{}, 4)

func work(ctx context.Context, word string, salt []byte, t, m uint32, n uint32) ([]byte, error) {
	select {
	case atOnce <- struct{}{}:
		defer func() { <-atOnce }()
	case <-ctx.Done():
		return nil, ctx.Err()
	}
	return argon2.IDKey([]byte(norm.NFKC.String(word)), salt, t, m, 1, n), nil
}
func hashed(ctx context.Context, word string) (string, error) {
	salt := make([]byte, saltLen)
	_, _ = rand.Read(salt) // never fails
	h, err := work(ctx, word, salt, rounds, memory, hashLen)
	b := base64.RawStdEncoding.EncodeToString
	return fmt.Sprintf("$argon2id$v=%d$m=%d,t=%d,p=1$%s$%s", argon2.Version, memory, rounds, b(salt), b(h)), err
}

// nobodys takes as long to compare with as a real one, so that nobody can tell from the time it takes which names there are.
var nobodys = fmt.Sprintf("$argon2id$v=%d$m=%d,t=%d,p=1$%s$%s", argon2.Version, memory, rounds, strings.Repeat("A", 22), strings.Repeat("A", 43))

func fits(ctx context.Context, word, hash string) (bool, error) {
	var version int
	var m, t uint32
	all := strings.Split(hash, "$")
	if len(all) != 6 {
		return false, nil
	}
	if _, err := fmt.Sscanf(all[2]+" "+all[3], "v=%d m=%d,t=%d,p=1", &version, &m, &t); err != nil || version != argon2.Version {
		return false, nil
	}
	salt, err := base64.RawStdEncoding.DecodeString(all[4])
	if err != nil {
		return false, nil
	}
	want, err := base64.RawStdEncoding.DecodeString(all[5])
	if err != nil {
		return false, nil
	}
	got, err := work(ctx, word, salt, t, m, uint32(len(want)))
	return err == nil && subtle.ConstantTimeCompare(got, want) == 1, err
}

const shortest = 10

func good(word string, but ...string) error {
	n := utf8.RuneCountInString(word)
	if n < shortest || len(word) > 1000 {
		return web.Refuse(http.StatusUnprocessableEntity, "A password needs at least %d characters. A few words in a row make a good one", shortest)
	}
	for _, b := range but {
		if strings.EqualFold(word, b) {
			return web.Refuse(http.StatusUnprocessableEntity, "That password is the first one anybody would try")
		}
	}
	if strings.Count(word, word[:1]) == len(word) || strings.Contains("12345678901234567890 qwertyuiopasdfghjkl password1234567890", strings.ToLower(word)) {
		return web.Refuse(http.StatusUnprocessableEntity, "That password is the first one anybody would try")
	}
	return nil
}

// ---------- not too often ----------

// slowly counts what somebody tries, and refuses when it gets too much. Servers that share the work count together.
func (s *Service) slowly(ctx context.Context, what, who string, most int, in time.Duration) error {
	var times int
	err := s.db.Q(ctx).QueryRow(ctx, `INSERT INTO accounts.tries AS t (who, times, since) VALUES ($1, 1, now())
		ON CONFLICT (who) DO UPDATE SET times = CASE WHEN t.since < now() - $2::interval THEN 1 ELSE t.times + 1 END, since = CASE WHEN t.since < now() - $2::interval THEN now() ELSE t.since END
		RETURNING times`, secret.Hash(what+"\n"+strings.ToLower(who)), in).Scan(&times)
	if err == nil && times > most {
		err = web.Refuse(http.StatusTooManyRequests, "That was tried too often. Wait a few minutes")
	}
	return err
}

// Slowly is the same for other domains.
func (s *Service) Slowly(ctx context.Context, what, who string, most int, in time.Duration) error {
	return s.slowly(ctx, what, who, most, in)
}

// Tidy throws away what is over: links that ran out, what was counted, and accounts that were deleted a while ago.
func (s *Service) Tidy(ctx context.Context) error {
	for _, sql := range []string{"DELETE FROM accounts.letters WHERE expires_at < now()", "DELETE FROM accounts.tries WHERE since < now() - interval '1 day'",
		// whoever is 18 is like everybody else, and nobody can tell that they weren't
		"UPDATE accounts.accounts SET minor_until = NULL WHERE minor_until <= now()"} {
		if _, err := s.db.Q(ctx).Exec(ctx, sql); err != nil {
			return err
		}
	}
	return s.gone(ctx)
}

// ---------- letters ----------

// site is the address that goes into a letter. It is never what the browser says it is: whoever asks for somebody else's letter could
// have it lead anywhere.
func (s *Service) site(r *http.Request) (string, error) {
	if s.cfg.PublicURL != "" {
		return s.cfg.PublicURL, nil
	}
	at := &url.URL{Scheme: "http", Host: r.Host}
	ip := net.ParseIP(at.Hostname())
	if at.Hostname() == "localhost" || ip != nil && (ip.IsLoopback() || ip.IsPrivate()) {
		return at.String(), nil
	}
	s.log.Error("no letters without PUBLIC_URL")
	return "", web.Refuse(http.StatusServiceUnavailable, "This server can't send mail yet")
}

func (s *Service) letter(ctx context.Context, r *http.Request, kind string, a *Account, email string) error {
	first, due := kind == "first", kind == "renew"
	if first || due {
		kind = "reset" // it leads to the same place
	}
	site, err := s.site(r)
	if err != nil {
		return err
	}
	code, long := secret.New(), 48*time.Hour
	l := post.Letter{To: email, Name: a.Name, Subject: "Confirm your email for Exoverse", Title: "Is this you?", Say: []string{"Open this to confirm that the address is yours. It works for two days."},
		Go: "Yes, it’s me", Link: site + "/confirm_email#code=" + code, After: []string{"If you didn’t make an account, you can throw this away."}}
	if kind == "reset" {
		long = time.Hour
		l.Subject, l.Title, l.Say = "A new password for Exoverse", "Locked out?", []string{"Open this to choose a new password. It works once, for an hour."}
		l.Go, l.Link, l.After = "Choose a new password", site+"/password_reset/new#code="+code, []string{"If you didn’t ask for it, you can throw this away. Your password stays as it is."}
	}
	if due {
		l.Title, l.Say = "Time for another one", []string{"Somebody signed in with your password, and it doesn’t count any more: whoever runs this world asked for a new one.", "Open this to choose it. It works once, for an hour."}
		l.After = []string{"If that wasn’t you, somebody else knows your old password. It opens nothing here any more, but choose a new one all the same, and change it wherever else you use it."}
	}
	if first {
		l.Subject, l.Title, l.Say = "Your account for Exoverse", "This world is yours", []string{"Open this to choose a password. That makes the account yours, and this world with it. It works once, for an hour."}
		l.Go, l.After = "Choose a password", []string{"If you didn’t ask for it, you can throw this away."}
	}
	if _, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM accounts.letters WHERE account = $1 AND kind = $2", a.ID, kind); err != nil {
		return err
	}
	if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO accounts.letters (hash, account, kind, email, expires_at) VALUES ($1, $2, $3, $4, $5)", secret.Hash(code), a.ID, kind, email, time.Now().Add(long)); err != nil {
		return err
	}
	// nobody waits for it, and from how long it takes nobody learns whether there was anybody to write to
	go func() {
		if err := s.cfg.Post.Send(context.WithoutCancel(ctx), l); err != nil {
			s.log.Error("a letter was not sent", "kind", kind, "error", web.Kind(err))
		}
	}()
	return nil
}

// tell writes to somebody about something that was done to their account, so that they know if it wasn't them. It says where to go, and
// has no link that lets anybody in.
func (s *Service) tell(ctx context.Context, account string, l post.Letter) {
	a, err := s.Get(ctx, account)
	if err != nil || a == nil {
		return
	}
	l.Name = a.Name
	s.send(ctx, l)
}

// send has a letter go out while nobody waits for it.
func (s *Service) send(ctx context.Context, l post.Letter) {
	go func() {
		if err := s.cfg.Post.Send(context.WithoutCancel(ctx), l); err != nil {
			s.log.Error("a letter was not sent", "about", l.Subject, "error", web.Kind(err))
		}
	}()
}
func (s *Service) changed(ctx context.Context, r *http.Request, account, to string) {
	site, err := s.site(r)
	if err != nil {
		return
	}
	s.tell(ctx, account, post.Letter{To: to, Subject: "Your Exoverse password was changed", Title: "New password",
		Say: []string{"The password of your account was just changed, and every other browser was signed out.", "If that was you, all is well. If it wasn’t, choose a new one at once."}, Go: "That wasn’t me", Link: site + "/password_reset"})
}

type opened struct {
	Account string
	Email   string
}

func (s *Service) open(ctx context.Context, kind, code string) (*opened, error) {
	o, ok, err := database.One[opened](ctx, s.db.Q(ctx), "DELETE FROM accounts.letters WHERE hash = $1 AND kind = $2 AND expires_at > now() RETURNING account, email", secret.Hash(code), kind)
	if err == nil && !ok {
		err = web.Refuse(http.StatusGone, "This link has run out. Ask for a new one")
	}
	return &o, err
}

// confirm has somebody prove that an address is theirs, with a link that was sent there.
func (s *Service) confirm(ctx context.Context, account, email string) error {
	other, err := s.login(ctx, "lower(email) = lower($1) AND confirmed_at IS NOT NULL AND account <> $2", email, account)
	if err != nil {
		return err
	}
	if other != nil {
		return web.Refuse(http.StatusConflict, "That email belongs to another account by now")
	}
	_, err = s.db.Q(ctx).Exec(ctx, "UPDATE accounts.logins SET confirmed_at = coalesce(confirmed_at, now()) WHERE account = $1 AND lower(email) = lower($2)", account, email)
	return err
}

// crown makes an account the host if it has the address that the settings name. It only does so for somebody who has just shown that both
// are theirs, the address and the account: anybody can make an account with somebody else's address and wait for them to confirm it.
func (s *Service) crown(ctx context.Context, account string) error {
	if s.cfg.Admin == "" {
		return nil
	}
	l, err := s.login(ctx, "account = $1 AND lower(email) = lower($2) AND confirmed_at IS NOT NULL", account, s.cfg.Admin)
	if err != nil || l == nil {
		return err
	}
	return s.reign(ctx, account)
}

// Awaited says whether whoever the settings name as the host still has to make their account.
func (s *Service) Awaited(ctx context.Context) (bool, error) {
	if s.cfg.Admin == "" {
		return false, nil
	}
	l, err := s.login(ctx, "lower(email) = lower($1) AND confirmed_at IS NOT NULL", s.cfg.Admin)
	return err == nil && l == nil, err
}

// expect has an account ready for the host of a world that takes in nobody else. Nobody can come in with it: its password is chosen
// with the letter, so typing the address of somebody else leads nowhere.
func (s *Service) expect(ctx context.Context, name string) (a *Account, err error) {
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.db.Turn(ctx, "accounts"); err != nil {
			return err
		}
		l, err := s.login(ctx, "lower(email) = lower($1) AND password = $2 LIMIT 1", s.cfg.Admin, nobodys)
		if err != nil {
			return err
		}
		if l != nil {
			a, err = s.Get(ctx, l.Account)
			return err
		}
		if a, err = s.add(ctx, name, false, nil, player); err != nil {
			return err
		}
		_, err = s.db.Q(ctx).Exec(ctx, "INSERT INTO accounts.logins (account, email, password) VALUES ($1, $2, $3)", a.ID, s.cfg.Admin, nobodys)
		return err
	})
	return a, err
}

// Seed has an account that is always there while somebody works on the game: name:email:password. How good the password is doesn't matter,
// which is why the settings refuse this anywhere else. It is grown up, and never asked when it was born, also one that was there before.
func (s *Service) Seed(ctx context.Context, all string) error {
	name, rest, _ := strings.Cut(all, ":")
	email, word, _ := strings.Cut(rest, ":")
	word, err := hashed(ctx, word)
	if err != nil {
		return err
	}
	return s.db.Do(ctx, func(ctx context.Context) error {
		a, err := s.one(ctx, "lower(name) = lower($1)", clean(name))
		if err != nil {
			return err
		}
		if a == nil {
			if a, err = s.add(ctx, name, true, &age{}, admin); err != nil {
				return err
			}
		}
		if _, err := s.db.Q(ctx).Exec(ctx, `INSERT INTO accounts.logins (account, email, password, confirmed_at) VALUES ($1, $2, $3, now()) ON CONFLICT (account) DO UPDATE
			SET email = excluded.email, password = excluded.password, confirmed_at = now()`, a.ID, email, word); err != nil {
			return err
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE accounts.accounts SET renew = false, aged = true WHERE id = $1", a.ID); err != nil {
			return err
		}
		if host, err := s.Host(ctx); err != nil || host == nil && s.cfg.Admin == "" {
			if err == nil {
				err = s.reign(ctx, a.ID)
			}
			return err
		}
		return s.crown(ctx, a.ID)
	})
}

// ---------- the ways in ----------

func (s *Service) freeEmail(ctx context.Context, raw string, but *string) (string, error) {
	email, ok := post.Address(raw)
	if !ok {
		return "", web.Refuse(http.StatusUnprocessableEntity, "That is not an email address")
	}
	other, err := s.login(ctx, "lower(email) = lower($1) AND confirmed_at IS NOT NULL AND account IS DISTINCT FROM $2", email, but)
	if err == nil && other != nil {
		err = web.Refuse(http.StatusConflict, "There is an account with that email already. Sign in instead")
	}
	return email, err
}

// find is whoever goes by a name or an email address. One that was never confirmed counts as long as only one account has it.
func (s *Service) find(ctx context.Context, who string) (*Login, error) {
	who = strings.TrimSpace(who)
	if !strings.Contains(who, "@") {
		return s.login(ctx, "account = (SELECT id FROM accounts.accounts WHERE lower(name) = lower($1))", clean(who))
	}
	all, err := database.All[Login](ctx, s.db.Q(ctx), "SELECT "+loginColumns+" FROM accounts.logins WHERE lower(email) = lower($1) ORDER BY confirmed_at NULLS LAST LIMIT 2", who)
	if err != nil || len(all) == 0 || len(all) == 2 && !all[0].Confirmed {
		return nil, err
	}
	return &all[0], nil
}

// notIn is where it is put, while somebody signs up, that the home they were invited to had filled up at that very moment.
type notIn struct{}

func (s *Service) loginRoutes(mux *http.ServeMux) {
	door := func(path string, most int64, do func(w http.ResponseWriter, r *http.Request) error) {
		mux.Handle(path, web.Handle(s.log, func(w http.ResponseWriter, r *http.Request) error {
			if web.Foreign(r) {
				return web.Refuse(http.StatusForbidden, "Asked from another site")
			}
			if err := s.slowly(r.Context(), "door", s.From(r), 60, 10*time.Minute); err != nil {
				return err
			}
			r.Body = http.MaxBytesReader(w, r.Body, most)
			return do(w, r)
		}))
	}
	enter := func(w http.ResponseWriter, r *http.Request, id string) error {
		leaves, err := s.leaves(r.Context(), id)
		if err != nil {
			return err
		}
		cookie, err := s.Enter(r.Context(), id, browserOf(r.UserAgent()))
		if err != nil {
			return err
		}
		s.let(w, r, cookie)
		if leaves != nil {
			return web.Answer(w, http.StatusOK, map[string]string{"say": "You had deleted this account. Now that you are back it stays, with everything in it"})
		}
		return web.Done(w)
	}

	// Asked before anything else, so that whoever gets no account hasn't typed anything else yet.
	door("POST /api/signup/age", 256, func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			Born string `json:"born"`
		}
		if err := web.Read(w, r, 256, &in); err != nil {
			return err
		}
		if _, err := ask(w, r, in.Born); err != nil {
			return err
		}
		return web.Done(w)
	})
	door("POST /api/signup", 8192, func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			Name     string `json:"name"`
			Email    string `json:"email"`
			Password string `json:"password"`
			Born     string `json:"born"`
			Invite   string `json:"invite,omitzero"`
		}
		if err := web.Read(w, r, 8192, &in); err != nil {
			return err
		}
		ctx := r.Context()
		if in.Invite == "" && !s.cfg.Open {
			return web.Refuse(http.StatusForbidden, "This world takes nobody in without an invitation")
		}
		until, err := ask(w, r, in.Born)
		if err != nil {
			return err
		}
		if err := good(in.Password, in.Name, in.Email); err != nil {
			return web.About("password", err)
		}
		word, err := hashed(ctx, in.Password)
		if err != nil {
			return err
		}
		var a *Account
		var not string // why they don't live where the invitation led
		err = s.db.Do(context.WithValue(ctx, notIn{}, &not), func(ctx context.Context) error {
			email, err := s.freeEmail(ctx, in.Email, nil)
			if err != nil {
				return web.About("email", err)
			}
			var with *string // whose home the invitation leads into
			if in.Invite != "" {
				to, ok, err := database.One[struct{ Home *string }](ctx, s.db.Q(ctx), "DELETE FROM accounts.pairings WHERE hash = $1 AND expires_at > now() AND account IS NULL RETURNING home", secret.Hash(in.Invite))
				if err != nil {
					return err
				}
				with = to.Home
				if !ok {
					return errInvitation
				}
			}
			if a, err = s.add(ctx, in.Name, true, &age{until}, player); err != nil {
				return web.About("name", err)
			}
			if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO accounts.logins (account, email, password) VALUES ($1, $2, $3)", a.ID, email, word); err != nil {
				return err
			}
			in.Email = email
			if with != nil {
				if err := s.homes.HasRoom(ctx, *with); err != nil {
					return err
				}
				return s.owes.Owe(ctx, owed.Debt{Account: a.ID, What: "join", Body: map[string]string{"A": a.ID, "B": *with}})
			}
			return nil
		})
		if err != nil {
			return err
		}
		if err := s.letter(ctx, r, "confirm", a, in.Email); err != nil {
			s.log.Warn("somebody new got no letter", "error", web.Kind(err)) // they are in all the same
		}
		s.Changed(ctx)
		if not == "" {
			return enter(w, r, a.ID)
		}
		cookie, err := s.Enter(ctx, a.ID, browserOf(r.UserAgent()))
		if err != nil {
			return err
		}
		s.let(w, r, cookie)
		return web.Answer(w, http.StatusOK, map[string]string{"say": not})
	})

	// Whose home an invitation leads into, before anybody says yes: their name, and nothing about where that is. Asking doesn't use it up.
	door("POST /api/invitation", 1024, func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			Code string `json:"code"`
		}
		if err := web.Read(w, r, 1024, &in); err != nil {
			return err
		}
		name, ok, err := scalar(r.Context(), s.db, "SELECT coalesce(a.name, '') FROM accounts.pairings p LEFT JOIN accounts.accounts a ON a.id = p.home WHERE p.hash = $1 AND p.expires_at > now() AND p.account IS NULL", secret.Hash(in.Code))
		if err != nil {
			return err
		}
		if !ok {
			return errInvitation
		}
		return web.Answer(w, http.StatusOK, map[string]string{"home": name})
	})

	// Sign-ups are closed, but not for whoever runs this world. The answer is the same for every address, and says nothing about whose it is.
	door("POST /api/signup/host", 2048, func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			Name  string `json:"name"`
			Email string `json:"email"`
		}
		if err := web.Read(w, r, 2048, &in); err != nil {
			return err
		}
		ctx := r.Context()
		name, err := named(in.Name)
		if err != nil {
			return web.About("name", err)
		}
		email, ok := post.Address(in.Email)
		if !ok {
			return web.About("email", web.Refuse(http.StatusUnprocessableEntity, "That is not an email address"))
		}
		if err := s.slowly(ctx, "forgot", email, 4, time.Hour); err != nil {
			return err
		}
		if _, err := s.site(r); err != nil {
			return err
		}
		if !strings.EqualFold(email, s.cfg.Admin) {
			return web.Done(w)
		}
		if still, err := s.Awaited(ctx); err != nil || !still {
			if err == nil {
				err = web.Done(w)
			}
			return err
		}
		a, err := s.expect(ctx, name)
		if err != nil {
			return err
		}
		if err := s.letter(ctx, r, "first", a, s.cfg.Admin); err != nil {
			return err
		}
		return web.Done(w)
	})

	door("POST /api/signin", 8192, func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			Who      string `json:"who"`
			Password string `json:"password"`
		}
		if err := web.Read(w, r, 8192, &in); err != nil {
			return err
		}
		ctx := r.Context()
		if err := s.slowly(ctx, "signin", in.Who, 10, 10*time.Minute); err != nil {
			return err
		}
		l, err := s.find(ctx, in.Who)
		if err != nil {
			return err
		}
		hash := nobodys
		if l != nil {
			hash = l.Password
		}
		ok, err := fits(ctx, in.Password, hash)
		if err != nil {
			return err
		}
		if !ok || l == nil {
			return web.Refuse(http.StatusUnauthorized, "The username or the password is wrong")
		}
		if a, err := s.Get(ctx, l.Account); err != nil {
			return err
		} else if a != nil && a.Renew && s.byLetter(l) {
			// somebody else may know this one too, so it is whoever reads the letters who chooses the next
			if err := s.shut(ctx, a.ID); err != nil {
				return err
			}
			if err := s.slowly(ctx, "forgot", l.Email, 4, time.Hour); err != nil {
				return err
			}
			if err := s.letter(ctx, r, "renew", a, l.Email); err != nil {
				return err
			}
			return web.Answer(w, http.StatusOK, map[string]bool{"letter": true})
		}
		return enter(w, r, l.Account)
	})

	mux.Handle("POST /api/signout", s.First(func(w http.ResponseWriter, r *http.Request, me *Player) error {
		if _, err := s.Forget(r.Context(), me.ID, me.Session.ID); err != nil {
			return err
		}
		http.SetCookie(w, &http.Cookie{Name: Cookie, Path: "/", HttpOnly: true, SameSite: http.SameSiteLaxMode, MaxAge: -1, Secure: web.Origin(r).Scheme == "https"})
		return web.Done(w)
	}))

	// the answer is the same whether there is such an account or not
	door("POST /api/password/forgot", 2048, func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			Email string `json:"email"`
		}
		if err := web.Read(w, r, 2048, &in); err != nil {
			return err
		}
		ctx := r.Context()
		email, ok := post.Address(in.Email)
		if !ok {
			return web.About("email", web.Refuse(http.StatusUnprocessableEntity, "That is not an email address"))
		}
		if err := s.slowly(ctx, "forgot", email, 4, time.Hour); err != nil {
			return err
		}
		if _, err := s.site(r); err != nil {
			return err
		}
		l, err := s.find(ctx, email)
		if err != nil {
			return err
		}
		if l != nil {
			a, err := s.Get(ctx, l.Account)
			if err != nil {
				return err
			}
			if err := s.letter(ctx, r, "reset", a, l.Email); err != nil {
				return err
			}
		}
		return web.Done(w)
	})
	door("POST /api/password/reset", 8192, func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			Code     string `json:"code"`
			Password string `json:"password"`
		}
		if err := web.Read(w, r, 8192, &in); err != nil {
			return err
		}
		ctx := r.Context()
		if err := good(in.Password); err != nil {
			return web.About("password", err)
		}
		word, err := hashed(ctx, in.Password)
		if err != nil {
			return err
		}
		var id, email string
		err = s.db.Do(ctx, func(ctx context.Context) error {
			o, err := s.open(ctx, "reset", in.Code)
			if err != nil {
				return err
			}
			id, email = o.Account, o.Email
			if a, err := s.Get(ctx, id); err != nil {
				return err
			} else if a != nil && a.Renew {
				l, err := s.LoginOf(ctx, id)
				if err != nil {
					return err
				}
				if l != nil {
					if err := s.another(ctx, l, in.Password); err != nil {
						return web.About("password", err)
					}
				}
			}
			// whoever got the letter has shown whose address it is
			if err := s.confirm(ctx, id, o.Email); err != nil {
				return err
			}
			if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE accounts.logins SET password = $2, changed_at = now() WHERE account = $1", id, word); err != nil {
				return err
			}
			if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE accounts.accounts SET renew = false WHERE id = $1", id); err != nil {
				return err
			}
			// whoever else was in is out
			for _, sql := range []string{"DELETE FROM accounts.sessions WHERE account = $1", "DELETE FROM accounts.pairings WHERE account = $1 OR home = $1"} {
				if _, err := s.db.Q(ctx).Exec(ctx, sql, id); err != nil {
					return err
				}
			}
			// and so is every program that had a key
			if err := s.shutApps(ctx, id); err != nil {
				return err
			}
			return s.crown(ctx, id)
		})
		if err != nil {
			return err
		}
		s.changed(ctx, r, id, email)
		return enter(w, r, id)
	})
	door("POST /api/email/confirm", 1024, func(w http.ResponseWriter, r *http.Request) error {
		var in struct {
			Code string `json:"code"`
		}
		if err := web.Read(w, r, 1024, &in); err != nil {
			return err
		}
		err := s.db.Do(r.Context(), func(ctx context.Context) error {
			o, err := s.open(ctx, "confirm", in.Code)
			if err != nil {
				return err
			}
			if err := s.confirm(ctx, o.Account, o.Email); err != nil {
				return err
			}
			if me, err := s.Who(ctx, r); err != nil || me == nil || me.ID != o.Account {
				return err
			}
			return s.crown(ctx, o.Account)
		})
		if err != nil {
			return err
		}
		s.Changed(r.Context())
		return web.Done(w)
	})
	mux.Handle("POST /api/me/confirm", s.API(func(w http.ResponseWriter, r *http.Request, me *Player) error {
		ctx := r.Context()
		l, err := s.LoginOf(ctx, me.ID)
		if err != nil {
			return err
		}
		if l == nil || l.Confirmed {
			return web.Done(w)
		}
		if err := s.slowly(ctx, "confirm", me.ID, 4, time.Hour); err != nil {
			return err
		}
		if err := s.letter(ctx, r, "confirm", &me.Account, l.Email); err != nil {
			return err
		}
		return web.Done(w)
	}))
	s.renewRoutes(mux)
	// another address or another password, or the first ones for somebody who came by a link before there were any
	mux.Handle("PUT /api/me/login", s.API(func(w http.ResponseWriter, r *http.Request, me *Player) error {
		var in struct {
			Current  string `json:"current,omitzero"`
			Email    string `json:"email,omitzero"`
			Password string `json:"password,omitzero"`
		}
		if err := web.Read(w, r, 8192, &in); err != nil {
			return err
		}
		ctx := r.Context()
		if err := s.slowly(ctx, "login", me.ID, 10, 10*time.Minute); err != nil {
			return err
		}
		l, err := s.LoginOf(ctx, me.ID)
		if err != nil {
			return err
		}
		next, before := Login{Account: me.ID}, ""
		if l != nil {
			if ok, err := fits(ctx, in.Current, l.Password); err != nil || !ok {
				if err == nil {
					err = web.Refuse(http.StatusForbidden, "That is not your password now")
				}
				return err
			}
			next, before = *l, l.Email
		} else if in.Email == "" || in.Password == "" {
			return web.Refuse(http.StatusUnprocessableEntity, "It takes an email address and a password")
		}
		if in.Email != "" && !strings.EqualFold(in.Email, next.Email) {
			if next.Email, err = s.freeEmail(ctx, in.Email, &me.ID); err != nil {
				return err
			}
			next.Confirmed = false
		}
		if in.Password != "" {
			if err := good(in.Password, me.Name, next.Email); err != nil {
				return err
			}
			if next.Password, err = hashed(ctx, in.Password); err != nil {
				return err
			}
		}
		err = s.db.Do(ctx, func(ctx context.Context) error {
			if _, err := s.db.Q(ctx).Exec(ctx, `INSERT INTO accounts.logins (account, email, password) VALUES ($1, $2, $3) ON CONFLICT (account) DO UPDATE
				SET email = excluded.email, password = excluded.password, changed_at = now(), confirmed_at = CASE WHEN $4 THEN logins.confirmed_at END`, me.ID, next.Email, next.Password, next.Confirmed); err != nil {
				return err
			}
			if in.Password == "" {
				return nil
			}
			_, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM accounts.sessions WHERE account = $1 AND id <> $2", me.ID, me.Session.ID)
			return err
		})
		if err != nil {
			return err
		}
		if before != "" && in.Password != "" {
			s.changed(ctx, r, me.ID, before)
		}
		if before != "" && !strings.EqualFold(before, next.Email) {
			s.tell(ctx, me.ID, post.Letter{To: before, Subject: "Another email for your Exoverse account", Title: "New address",
				Say: []string{"Your account goes by another email now, and letters go there from here on.", "If that was you, all is well. If it wasn’t, somebody has your password. Write to whoever runs the world you play in."}})
		}
		if !next.Confirmed {
			if err := s.letter(ctx, r, "confirm", &me.Account, next.Email); err != nil {
				return err
			}
		}
		s.Changed(ctx)
		return web.Done(w)
	}))
}
