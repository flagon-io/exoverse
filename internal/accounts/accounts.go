// Package accounts knows the players. An account is a name, what one looks like, and the home one has. One comes in with a password, and
// each browser stays in by a cookie until it is signed out.
package accounts

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"log/slog"
	"maps"
	"math/big"
	"net/http"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"golang.org/x/text/unicode/norm"

	"github.com/flagon-io/exoverse/internal/calls"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/leaving"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/owed"
	"github.com/flagon-io/exoverse/internal/post"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

const (
	// Told is the story, among the things that players carry. It isn't one that a browser may hand in: the server keeps count itself.
	Told = "house:story"
)

// What the other domains know of players as well is in the client.
type (
	Account = accounts.Account
	Session = accounts.Session
	Player  = accounts.Player
	Handler = accounts.Handler
	Thing   = accounts.Thing
	Kept    = accounts.Kept
	Link    = accounts.Link
)

const (
	House  = accounts.House
	Cookie = accounts.Cookie
)

const columns = "id, name, looks, host, home, admin, aged, minor_until, renew"

type Config struct {
	Open, Dev bool
	PublicURL string
	Addr      string
	// Post sends letters. IPHeader is where a proxy says who asks.
	Post     *post.Office
	IPHeader string
	// Admin is the email address of whoever is to be the host, if it isn't made at the terminal (Make).
	Admin string
	// Console is the address of the console, for letters to the admins.
	Console string
}
type Service struct {
	db   *database.DB
	log  *slog.Logger
	cfg  Config
	desk *calls.Desk
	// Client is how everybody asks for players, and in here it is no different: API, God, Who.
	*accounts.Client
	owes    *owed.Book
	homes   *homes.Client
	leaving []func(ctx context.Context, id string) error
	forgets []string
	// Changed is called when somebody came or went, and Tell has something to say to one player, if a page of theirs is open.
	Changed func(ctx context.Context)
	Tell    func(ctx context.Context, who, text string)
}

func NewService(db *database.DB, cfg Config, log *slog.Logger) *Service {
	s := &Service{db: db, cfg: cfg, log: log, desk: calls.NewDesk("accounts"), owes: owed.New(db, "accounts.owed", log), Changed: func(context.Context) {}, Tell: func(context.Context, string, string) {}}
	accounts.Answer(s.desk, s)
	s.Client = accounts.NewClient(calls.Here(s.desk), cfg.Dev, cfg.IPHeader, log)
	return s
}

// Desk is where the others ask, and Owes what they are still to be told.
func (s *Service) Desk() *calls.Desk { return s.desk }
func (s *Service) Owes() *owed.Book  { return s.owes }

// Leaving has something done when a player goes for good, together with the rest or not at all: for the packages of this domain.
func (s *Service) Leaving(do func(ctx context.Context, id string) error) {
	s.leaving = append(s.leaving, do)
}

// Forgets names a domain that keeps something about players: it is told when one goes for good, right after that.
func (s *Service) Forgets(domain string, to calls.Way) {
	s.forgets = append(s.forgets, domain)
	s.owes.To("forget in "+domain, one(func(ctx context.Context, id string) error { return leaving.Forget(ctx, to, domain, id) }))
}

// Homes says where people live, and Apps lets programs in as somebody.
func (s *Service) Homes(to *homes.Client) {
	s.homes = to
	type two struct{ A, B string }
	s.owes.To("join", one(func(ctx context.Context, in two) error {
		err := to.Join(ctx, in.A, in.B)
		no, refused := errors.AsType[*web.Refused](err)
		if !refused {
			return err
		}
		l, e := to.Lives(ctx, in.A)
		if e != nil {
			return e
		}
		if l != nil && l.Owner == in.B {
			return nil // they are in: this was asked twice
		}
		text := no.Say + ". Your account is yours all the same: find a home of your own, or ask them again later"
		if out, ok := ctx.Value(notIn{}).(*string); ok {
			*out = text
		} else {
			s.Tell(ctx, in.A, text)
		}
		return err
	}))
	s.owes.To("part", one(func(ctx context.Context, in two) error { return to.Parted(ctx, in.A, in.B) }))
}
func (s *Service) Apps(to calls.Way) {
	s.owes.To("shut", one(func(ctx context.Context, id string) error { return leaving.Shut(ctx, to, id) }))
}

// one makes a call of something that takes one thing.
func one[In any](do func(ctx context.Context, in In) error) owed.Do {
	return func(ctx context.Context, body jsontext.Value) error {
		var in In
		if err := json.Unmarshal(body, &in); err != nil {
			return err
		}
		return do(ctx, in)
	}
}

// shut has every program of somebody shut out: they got back in with a letter, or were banned. It is about nothing else, so it waits for
// nothing.
func (s *Service) shutApps(ctx context.Context, id string) error {
	return s.owes.Owe(ctx, owed.Debt{Account: id, About: "apps of " + id, What: "shut", Body: id})
}

// Part has two who are friends no more give back each other's keys.
func (s *Service) Part(ctx context.Context, a, b string) error {
	return s.owes.Owe(ctx, owed.Debt{Account: a, About: "keys of " + a, What: "part", Body: map[string]string{"A": a, "B": b}})
}

func (s *Service) All(ctx context.Context) ([]Account, error) {
	return database.All[Account](ctx, s.db.Q(ctx), "SELECT "+columns+" FROM accounts.accounts ORDER BY created_at, id")
}

// Some is those with these ids, whoever of them there is.
func (s *Service) Some(ctx context.Context, ids []string) ([]Account, error) {
	return database.All[Account](ctx, s.db.Q(ctx), "SELECT "+columns+" FROM accounts.accounts WHERE id::text = ANY($1::text[]) ORDER BY created_at, id", ids)
}

// Names is what everybody is called, by their ids.
func (s *Service) Names(ctx context.Context) (map[string]string, error) {
	all, err := s.All(ctx)
	out := make(map[string]string, len(all))
	for _, a := range all {
		out[a.ID] = a.Name
	}
	return out, err
}
func (s *Service) one(ctx context.Context, where string, by ...any) (*Account, error) {
	a, ok, err := database.One[Account](ctx, s.db.Q(ctx), "SELECT "+columns+" FROM accounts.accounts WHERE "+where, by...)
	if !ok {
		return nil, err
	}
	return &a, err
}

// Get is somebody, or nil.
func (s *Service) Get(ctx context.Context, id string) (*Account, error) {
	return s.one(ctx, "id = $1", id)
}

// Called is whoever goes by that username, or nil.
func (s *Service) Called(ctx context.Context, name string) (*Account, error) {
	return s.one(ctx, "lower(name) = lower($1)", name)
}

// Since is when somebody came.
func (s *Service) Since(ctx context.Context, id string) (ms int64, err error) {
	err = s.db.Q(ctx).QueryRow(ctx, "SELECT (extract(epoch FROM created_at) * 1000)::bigint FROM accounts.accounts WHERE id = $1", id).Scan(&ms)
	return
}

// Host is whoever runs this world, or nil as long as there is nobody.
func (s *Service) Host(ctx context.Context) (*Account, error) { return s.one(ctx, "host") }

var blanks = regexp.MustCompile(`[\p{C}\p{Z}\s]+`)

func cut(s string, most int) string {
	if r := []rune(s); len(r) > most {
		return string(r[:most])
	}
	return s
}
func clean(name string) string {
	return strings.TrimSpace(cut(strings.TrimSpace(blanks.ReplaceAllString(norm.NFC.String(name), " ")), 24))
}
func (s *Service) taken(ctx context.Context, name string, but *string) (is bool, err error) {
	err = s.db.Q(ctx).QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM accounts.accounts WHERE lower(name) = lower($1) AND id IS DISTINCT FROM $2)", name, but).Scan(&is)
	return
}

// Add is for somebody new, who is grown up.
func (s *Service) Add(ctx context.Context, name string) (*Account, error) {
	return s.add(ctx, name, false, &age{}, player)
}

// role is what somebody new is here. Nobody becomes the host by being the first: see Make and crown.
type role int

const (
	player role = iota
	// admin may be called something that sounds like one
	admin
)

// age is what is known of somebody's age: until when they are a minor, if they are. None at all for whoever wasn't asked yet.
type age struct{ until *time.Time }

// A username is one word that anybody can type: to sign in, and to name somebody in the chat. Nothing in it looks like something else, and
// without an @ it is never taken for an address.
var (
	username = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9_-]{1,23}$`)
	unusual  = regexp.MustCompile(`[^A-Za-z0-9_-]+`)
)

func named(raw string) (string, error) {
	name := strings.TrimSpace(raw)
	switch {
	case len(name) < 2:
		return "", web.Refuse(http.StatusUnprocessableEntity, "A username needs at least 2 characters")
	case !username.MatchString(name):
		return "", web.Refuse(http.StatusUnprocessableEntity, "Up to 24 letters, digits, - and _, and a letter or digit first")
	}
	return name, nil
}

// Names that sound as if somebody looked after this world. Only whoever does can be called so.
var (
	alike    = strings.NewReplacer("-", "", "_", "", "0", "o", "1", "l", "i", "l", "3", "e", "4", "a", "5", "s", "7", "t")
	official = regexp.MustCompile(`^(the)?(admln|moderator|exoverse|flagon|offlclal)|(admln|moderator|exoverse|flagon|offlclal)[0-9]*$|^(host|mod|mods|staff|support|system|server)[0-9]*$`)
)

// read is what a name looks like at a glance: Ann-1 and annI are the same.
func read(name string) string { return alike.Replace(strings.ToLower(name)) }

// posing says whether a name could be taken for an admin, or for one of those there are. id: whose name it is to be, if they are here already.
// own: they do look after this world.
func (s *Service) posing(ctx context.Context, name string, id *string, own bool) (bool, error) {
	all, err := database.All[struct{ ID, Name string }](ctx, s.db.Q(ctx), "SELECT id, name FROM accounts.accounts WHERE host OR admin")
	if err != nil {
		return false, err
	}
	for _, a := range all {
		if id != nil && a.ID == *id {
			own = true
		} else if read(a.Name) == read(name) {
			return true, nil
		}
	}
	return !own && official.MatchString(read(name)), nil
}

var errPosing = web.Refuse(http.StatusConflict, "That one could be taken for an admin. Pick another")

// exactly: that very name, or none at all.
func (s *Service) add(ctx context.Context, name string, exactly bool, is *age, as role) (*Account, error) {
	if !exactly {
		name = strings.Trim(cut(strings.TrimLeft(unusual.ReplaceAllString(name, "-"), "-_"), 24), "-")
	}
	wanted, err := named(name)
	if err != nil {
		if exactly {
			return nil, err
		}
		wanted = "Player"
	}
	id := secret.ID()
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.db.Turn(ctx, "accounts"); err != nil {
			return err
		}
		free := wanted
		for n := 2; ; n++ {
			is, err := s.taken(ctx, free, nil)
			if err != nil {
				return err
			}
			if is && exactly {
				return web.Refuse(http.StatusConflict, "Somebody has that username already")
			}
			if !is {
				if is, err = s.posing(ctx, free, nil, as == admin); err != nil {
					return err
				}
				if is && exactly {
					return errPosing
				}
				if is && official.MatchString(read(wanted)) {
					// no number behind it makes that better
					wanted, free = "Player", "Player"
					continue
				}
			}
			if !is {
				break
			}
			free = cut(wanted, 20) + "-" + big.NewInt(int64(n)).String()
		}
		var until *time.Time
		if is != nil {
			until = is.until
		}
		_, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO accounts.accounts (id, name, aged, minor_until) VALUES ($1, $2, $3, $4)", id, free, is != nil, until)
		return err
	})
	if err != nil {
		return nil, err
	}
	return s.Get(ctx, id)
}

// Rename calls somebody something else.
func (s *Service) Rename(ctx context.Context, id, name string) error {
	if a, err := s.Get(ctx, id); err != nil || a != nil && a.Name == clean(name) {
		return err
	}
	name, err := named(name)
	if err != nil {
		return err
	}
	return s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.db.Turn(ctx, "accounts"); err != nil {
			return err
		}
		if is, err := s.taken(ctx, name, &id); err != nil || is {
			if err == nil {
				err = web.Refuse(http.StatusConflict, "Somebody has that username already")
			}
			return err
		}
		if is, err := s.posing(ctx, name, &id, false); err != nil || is {
			if err == nil {
				err = errPosing
			}
			return err
		}
		_, err := s.db.Q(ctx).Exec(ctx, "UPDATE accounts.accounts SET name = $2 WHERE id = $1", id, name)
		return err
	})
}
func (s *Service) SetLooks(ctx context.Context, id string, looks jsontext.Value) error {
	_, err := s.db.Q(ctx).Exec(ctx, "UPDATE accounts.accounts SET looks = $2 WHERE id = $1", id, looks)
	return err
}
func (s *Service) SetHome(ctx context.Context, id string, home *string) error {
	_, err := s.db.Q(ctx).Exec(ctx, "UPDATE accounts.accounts SET home = $2 WHERE id = $1", id, home)
	return err
}

// Remove shows somebody out for good, with everything that is theirs here.
func (s *Service) Remove(ctx context.Context, id string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		a, err := s.Get(ctx, id)
		if err != nil {
			return err
		}
		if a == nil {
			return web.Refuse(http.StatusNotFound, "No such player")
		}
		if a.Host {
			return web.Refuse(http.StatusUnprocessableEntity, "The host stays")
		}
		for _, do := range s.leaving {
			if err := do(ctx, id); err != nil {
				return err
			}
		}
		for _, sql := range []string{"DELETE FROM accounts.bans WHERE account = $1", "UPDATE accounts.bans SET by = NULL WHERE by = $1", "DELETE FROM accounts.owed WHERE account = $1", "DELETE FROM accounts.accounts WHERE id = $1"} {
			if _, err := s.db.Q(ctx).Exec(ctx, sql, id); err != nil {
				return err
			}
		}
		for _, domain := range s.forgets {
			if err := s.owes.Owe(ctx, owed.Debt{Account: id, About: domain + " without " + id, What: "forget in " + domain, Body: id}); err != nil {
				return err
			}
		}
		return nil
	})
}

// ---------- what a player carries from one device to the next ----------

func (s *Service) kept(ctx context.Context, id, how string) (Kept, error) {
	all := Kept{}
	return all, s.db.Q(ctx).QueryRow(ctx, "SELECT kept FROM accounts.accounts WHERE id = $1"+how, id).Scan(&all)
}
func (s *Service) Kept(ctx context.Context, id string) (Kept, error) { return s.kept(ctx, id, "") }
func (s *Service) setKept(ctx context.Context, id string, all Kept) error {
	_, err := s.db.Q(ctx).Exec(ctx, "UPDATE accounts.accounts SET kept = $2 WHERE id = $1", id, all)
	return err
}

// Keep keeps whatever is newer than what is here.
func (s *Service) Keep(ctx context.Context, id string, more Kept) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		all, err := s.kept(ctx, id, " FOR UPDATE")
		if err != nil {
			return err
		}
		for _, key := range content.Earth().Carried {
			m, ok := more[key]
			if key == Told || !ok || m.At <= all[key].At {
				continue
			}
			m.At = min(m.At, float64(time.Now().Add(time.Minute).UnixMilli()))
			all[key] = m
		}
		return s.setKept(ctx, id, all)
	})
}

// Resettle is for somebody whose front door is another one from now on: whatever they told from the old one is gone, and this is there
// instead.
func (s *Service) Resettle(ctx context.Context, id string, around Kept) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		all, err := s.kept(ctx, id, " FOR UPDATE")
		if errors.Is(err, pgx.ErrNoRows) {
			return nil // they left meanwhile
		}
		if err != nil {
			return err
		}
		maps.DeleteFunc(all, func(key string, _ Thing) bool { return accounts.Local(key) })
		for key, t := range around.Around() {
			t.At = float64(time.Now().UnixMilli()) // newer than what a browser may still have
			all[key] = t
		}
		return s.setKept(ctx, id, all)
	})
}

// Carries says whether a browser may hand something in under that name.
func Carries(key string) bool { return slices.Contains(content.Earth().Carried, key) }
