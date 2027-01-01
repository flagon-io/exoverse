package accounts

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/post"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// Those who look after a world: its host, whom nobody can take that from, and whoever the host or another admin has made one. They can sign
// somebody out and shut them out, and everything they do is written down where nobody can take it away again.

// AdminAPI is for whoever looks after this world.
func (s *Service) AdminAPI(do Handler) http.Handler {
	return s.API(func(w http.ResponseWriter, r *http.Request, me *Player) error {
		if !me.Runs() {
			return web.Refuse(http.StatusForbidden, "Only admins can do that")
		}
		return do(w, r, me)
	})
}

// Named is whom a line begins with, by their username, and the rest of it.
func (s *Service) Named(ctx context.Context, line string) (*Account, string, error) {
	line = strings.TrimPrefix(strings.TrimSpace(line), "@")
	name, rest, _ := strings.Cut(strings.Join(strings.Fields(line), " "), " ")
	a, err := s.one(ctx, "lower(name) = lower($1)", name)
	if a == nil {
		return nil, line, err
	}
	return a, rest, nil
}

// SetAdmin has somebody look after this world, or no longer.
func (s *Service) SetAdmin(ctx context.Context, by, whom *Account, on bool) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		// as they are now, and not as they were when somebody began to type
		if err := s.db.Turn(ctx, "admins"); err != nil {
			return err
		}
		if err := s.still(ctx, by); err != nil {
			return err
		}
		now, err := s.Get(ctx, whom.ID)
		if err != nil {
			return err
		}
		did := "deop"
		switch {
		case now == nil:
			return web.Refuse(http.StatusNotFound, "No such player")
		case on && now.Runs():
			return web.Refuse(http.StatusConflict, "%s is an admin already", now.Name)
		case on:
			did = "op"
		case now.Host:
			return web.Refuse(http.StatusForbidden, "%s runs this world. Nobody can take that away", now.Name)
		case !now.Admin:
			return web.Refuse(http.StatusConflict, "%s is no admin", now.Name)
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE accounts.accounts SET admin = $2 WHERE id = $1", now.ID, on); err != nil {
			return err
		}
		return s.Note(ctx, by, did, now, "")
	})
}

// still refuses whoever was an admin a moment ago.
func (s *Service) still(ctx context.Context, by *Account) error {
	now, err := s.Get(ctx, by.ID)
	if err == nil && (now == nil || !now.Runs()) {
		err = web.Refuse(http.StatusForbidden, "Only admins can do that")
	}
	return err
}

// mayShut refuses to sign out or shut out another one who looks after this world.
func (s *Service) mayShut(ctx context.Context, by *Account, id string) (*Account, error) {
	if err := s.still(ctx, by); err != nil {
		return nil, err
	}
	whom, err := s.Get(ctx, id)
	switch {
	case err != nil:
		return nil, err
	case whom == nil:
		return nil, web.Refuse(http.StatusNotFound, "No such player")
	case whom.ID == by.ID:
		return nil, web.Refuse(http.StatusUnprocessableEntity, "That is you")
	case whom.Host:
		return nil, web.Refuse(http.StatusForbidden, "%s runs this world, and stays", whom.Name)
	case whom.Admin:
		return nil, web.Refuse(http.StatusForbidden, "%s is an admin. /deop them first", whom.Name)
	}
	return whom, nil
}

// Kick signs somebody out of every browser. They can come right back.
func (s *Service) Kick(ctx context.Context, by *Account, id, why string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.db.Turn(ctx, "admins"); err != nil {
			return err
		}
		whom, err := s.mayShut(ctx, by, id)
		if err != nil {
			return err
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM accounts.sessions WHERE account = $1", id); err != nil {
			return err
		}
		return s.Note(ctx, by, "kick", whom, why)
	})
}

// Ban shuts somebody out, for some time or, with none, until somebody lets them in again. Their apps go as well, and what is theirs stays.
func (s *Service) Ban(ctx context.Context, by *Account, id, why string, long time.Duration) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.db.Turn(ctx, "admins"); err != nil {
			return err
		}
		whom, err := s.mayShut(ctx, by, id)
		if err != nil {
			return err
		}
		var until *time.Time
		note := "for good"
		if long > 0 {
			at := time.Now().Add(long)
			until, note = &at, "until "+at.UTC().Format("Jan 2, 15:04 UTC")
		}
		if why != "" {
			note += ": " + why
		}
		q := s.db.Q(ctx)
		if _, err := q.Exec(ctx, "INSERT INTO accounts.bans (account, why, until, by) VALUES ($1, $2, $3, $4) ON CONFLICT (account) DO UPDATE SET why = excluded.why, until = excluded.until, by = excluded.by, created_at = now()", id, why, until, by.ID); err != nil {
			return err
		}
		// links that would let another browser in as them end too
		for _, sql := range []string{"DELETE FROM accounts.sessions WHERE account = $1", "DELETE FROM accounts.pairings WHERE account = $1"} {
			if _, err := q.Exec(ctx, sql, id); err != nil {
				return err
			}
		}
		if err := s.shutApps(ctx, id); err != nil {
			return err
		}
		return s.Note(ctx, by, "ban", whom, note)
	})
}

// Unban lets somebody in again.
func (s *Service) Unban(ctx context.Context, by, whom *Account) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.still(ctx, by); err != nil {
			return err
		}
		t, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM accounts.bans WHERE account = $1 AND (until IS NULL OR until > now())", whom.ID)
		if err != nil {
			return err
		}
		if t.RowsAffected() == 0 {
			return web.Refuse(http.StatusConflict, "%s isn’t banned", whom.Name)
		}
		return s.Note(ctx, by, "unban", whom, "")
	})
}

// Banned are those who are shut out right now.
func (s *Service) Banned(ctx context.Context) ([]string, error) {
	all, err := database.All[struct{ ID string }](ctx, s.db.Q(ctx), "SELECT account FROM accounts.bans WHERE until IS NULL OR until > now()")
	out := make([]string, len(all))
	for i, a := range all {
		out[i] = a.ID
	}
	return out, err
}

// shut refuses whoever is banned, and says why and for how long.
func (s *Service) shut(ctx context.Context, id string) error {
	type ban struct {
		Why   string
		Until *time.Time
	}
	b, ok, err := database.One[ban](ctx, s.db.Q(ctx), "SELECT why, until FROM accounts.bans WHERE account = $1 AND (until IS NULL OR until > now())", id)
	if err != nil || !ok {
		return err
	}
	say := "You are banned from this world"
	if b.Until != nil {
		say += " until " + b.Until.UTC().Format("January 2, 15:04 UTC")
	}
	if b.Why != "" {
		say += ". They say why: " + b.Why
	}
	return web.Refuse(http.StatusForbidden, "%s", say)
}

// Note writes down what somebody did who looks after this world. There is no way to take a line back: the table refuses it too.
func (s *Service) Note(ctx context.Context, by *Account, did string, whom *Account, note string) error {
	var id *string
	name := ""
	if whom != nil {
		id, name = &whom.ID, whom.Name
	}
	_, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO accounts.log (id, who, name, did, whom, whose, note) VALUES ($1, $2, $3, $4, $5, $6, $7)", secret.ID(), by.ID, by.Name, did, id, name, note)
	return err
}

// TellAdmins writes to everybody who looks after this world and has an address that is theirs.
func (s *Service) TellAdmins(ctx context.Context, w accounts.Waits) error {
	all, err := database.All[struct{ Name, Email string }](ctx, s.db.Q(ctx), "SELECT a.name, l.email FROM accounts.accounts a JOIN accounts.logins l ON l.account = a.id WHERE (a.host OR a.admin) AND l.confirmed_at IS NOT NULL ORDER BY a.created_at")
	if err != nil || len(all) == 0 {
		return err
	}
	l := post.Letter{Title: "To look at", Go: "Look at it"}
	some := func(n int, one, many string) string {
		if n == 1 {
			return one
		}
		return fmt.Sprintf(many, n)
	}
	var what []string
	if w.Buildings > 0 {
		what = append(what, some(w.Buildings, "a building", "%d buildings"))
	}
	if w.Homes > 0 {
		what = append(what, some(w.Homes, "a model around a home", "%d models around homes"))
	}
	l.Subject = "To look at: " + strings.Join(what, " and ")
	if w.Buildings == 1 && w.Homes == 0 && len(w.Shown) == 1 {
		l.Subject = "To look at: " + w.Shown[0].Name
	}
	them := "It waits"
	if w.Buildings+w.Homes > 1 {
		them, l.Go = "They wait", "Look at them"
	}
	l.Say = []string{"Somebody brought " + strings.Join(what, " and ") + ". " + them + " for an admin: nobody else sees it before you let it in."}
	if w.Buildings+w.Homes > 1 {
		l.Say[0] = "Players brought " + strings.Join(what, " and ") + ". " + them + " for an admin: nobody else sees them before you let them in."
	}
	for _, x := range w.Shown {
		l.Shown = append(l.Shown, post.Exhibit(x))
	}
	if n := w.Buildings - len(w.Shown); n > 0 {
		l.After = append(l.After, some(n, "And one more.", "And %d more."))
	}
	if s.cfg.Console != "" {
		l.Link = s.cfg.Console + w.Path
	}
	for _, a := range all {
		l.To, l.Name = a.Email, a.Name
		s.send(ctx, l)
	}
	return nil
}

// NoteOf is the same for another part of the game, which only knows who it was by their id.
func (s *Service) NoteOf(ctx context.Context, by, did string, whom *string, note string) error {
	a, err := s.Get(ctx, by)
	if err != nil {
		return err
	}
	if a == nil || !a.Runs() {
		return web.Refuse(http.StatusForbidden, "Only for admins")
	}
	var b *Account
	if whom != nil {
		if b, err = s.Get(ctx, *whom); err != nil {
			return err
		}
	}
	return s.Note(ctx, a, did, b, note)
}

// Noted is a line of that.
type Noted struct {
	ID   string `json:"id"`
	Who  string `json:"who"`
	Did  string `json:"did"`
	Whom string `json:"whom,omitzero"`
	Note string `json:"note,omitzero"`
	At   int64  `json:"at"`
}

// Log is what was written down, the newest first. before: only what is older than that line.
func (s *Service) Log(ctx context.Context, before *string, most int) ([]Noted, error) {
	return database.All[Noted](ctx, s.db.Q(ctx), "SELECT id, name, did, whose, note, (extract(epoch FROM created_at) * 1000)::bigint FROM accounts.log WHERE $1::uuid IS NULL OR id < $1 ORDER BY id DESC LIMIT $2", before, most)
}
