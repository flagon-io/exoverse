// Package social is who has to do with whom: friends, whom somebody would rather not meet, what they say to each other, and what those can
// do about it who look after a world. It belongs to the accounts, and what it needs of the others it is given by whoever puts them together.
package social

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/saved"
	"github.com/flagon-io/exoverse/internal/web"
)

const (
	mostFriends = 200
	mostBlocks  = 500
	quiet       = 24 * time.Hour      // a no stands for so long
	open        = 14 * 24 * time.Hour // and a question for so long, if nobody answers
)

// Others are what the rest of the server does for this.
type Others struct {
	// Near is who is close enough to hear somebody talk, and Playing whether they walk around at all.
	Near    func(ctx context.Context, who string) ([]string, error)
	Playing func(who string) bool
	// Mates are those who live with somebody, themselves included.
	Mates func(ctx context.Context, who string) ([]string, error)
	// Say brings a line to the pages of these players.
	Say func(ctx context.Context, to []string, l Line)
	// Changed has the pages of these players look again who there is and where.
	Changed func(ctx context.Context, who ...string)
	// Joined has the pages of these look again who is in their party. Nobody's home is another one for that.
	Joined func(ctx context.Context, who ...string)
	// Where is where those of these are who play, as somebody tells places. What a place looks like is nothing that this has to know.
	Where func(ctx context.Context, who string, of []string) (map[string]any, error)
	// Split keeps two apart in the world, or no longer. Parted is for two who are friends no more, in one go with that.
	Split  func(ctx context.Context, a, b string, on bool)
	Parted func(ctx context.Context, a, b string) error
	// Jump puts the story of somebody somewhere else, and says where. Stands is where somebody is, and Told has their pages look again.
	Jump   func(ctx context.Context, who, do, kind, which string) (string, error)
	Stands func(ctx context.Context, who string) (string, error)
	Told   func(ctx context.Context, who string)
	// Anew has the world look up again whom these belong to: their party and their friends.
	Anew func(ctx context.Context, who ...string)
	// LivedOn is the home that somebody lives in on the lot at a spot, and who.
	LivedOn func(ctx context.Context, at geo.LatLon) (homes.Lived, error)
	// Out closes every line of somebody who was signed out.
	Out func(ctx context.Context, who string)
}

type Service struct {
	db  *database.DB
	who *accounts.Service
	do  Others
	log *slog.Logger
}

// leaving is what happens in here when somebody goes for good. They take their friends and their words along, and what was whispered to
// them. A report that nobody has looked into yet stays until somebody has, for the sake of the other one in it: without a name if it is by
// them, and with what they said if it is about them.
var leaving = []string{
	"DELETE FROM social.friends WHERE asker = $1 OR asked = $1",
	"DELETE FROM social.blocks WHERE account = $1 OR other = $1",
	"DELETE FROM social.said WHERE account = $1 OR whom = $1",
	"UPDATE social.said SET heard = array_remove(heard, $1) WHERE heard @> ARRAY[$1::uuid]",
	"DELETE FROM social.reports WHERE (account = $1 OR whom = $1) AND closed_at IS NOT NULL",
	"UPDATE social.reports SET account = NULL WHERE account = $1",
	"UPDATE social.reports SET closed_by = NULL WHERE closed_by = $1",
}

// NewService opens it.
func NewService(db *database.DB, who *accounts.Service, do Others, log *slog.Logger) *Service {
	s := &Service{db, who, do, log}
	who.Leaving(func(ctx context.Context, id string) error {
		for _, sql := range leaving {
			if _, err := db.Q(ctx).Exec(ctx, sql, id); err != nil {
				return err
			}
		}
		if _, err := db.Q(ctx).Exec(ctx, "DELETE FROM social.bids WHERE account = $1 OR by = $1", id); err != nil {
			return err
		}
		if err := s.seats(ctx); err != nil {
			return err
		}
		_, err := s.out(ctx, id)
		return err
	})
	return s
}

// Tidy throws away what was said more than a day ago, and parties that nobody is in any more.
func (s *Service) Tidy(ctx context.Context) error {
	_, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM social.said WHERE created_at < now() - $1::interval", kept)
	_, old := s.db.Q(ctx).Exec(ctx, "DELETE FROM social.friends WHERE since IS NULL AND created_at < now() - $1::interval", open)
	return errors.Join(err, old, s.tidyParties(ctx))
}

// Tie is what one has to do with somebody.
type Tie string

const (
	Friend  Tie = "friend"
	Asked   Tie = "asked" // by oneself, and there is no answer yet
	Asks    Tie = "asks"
	Blocked Tie = "blocked"
)

// Ties are everybody whom somebody has to do with. Of whoever blocked them it says nothing: they would only be told so.
func (s *Service) Ties(ctx context.Context, who string) (map[string]Tie, error) {
	type row struct{ Other, Tie string }
	all, err := database.All[row](ctx, s.db.Q(ctx), `SELECT CASE WHEN asker = $1 THEN asked ELSE asker END, CASE WHEN since IS NOT NULL THEN 'friend' WHEN asker = $1 THEN 'asked' ELSE 'asks' END
			FROM social.friends WHERE since IS NOT NULL AND $1 IN (asker, asked) OR since IS NULL AND created_at > now() - $2::interval AND (asker = $1 AND NOT withdrawn OR asked = $1 AND declined_at IS NULL)
		UNION ALL SELECT other, 'blocked' FROM social.blocks WHERE account = $1`, who, open)
	out := make(map[string]Tie, len(all))
	for _, r := range all {
		// the last word is the block, and it comes last
		out[r.Other] = Tie(r.Tie)
	}
	return out, err
}

// Pending is a question that nobody has answered yet: since when, and until when it stands, in milliseconds.
type Pending struct {
	At    int64 `json:"at"`
	Until int64 `json:"until"`
}

// Waiting are those whom somebody has asked to be friends, or who asked them. A no isn't told: to whoever asked it looks the same.
func (s *Service) Waiting(ctx context.Context, who string) (map[string]Pending, error) {
	type row struct {
		Other string
		At    int64
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), `SELECT CASE WHEN asker = $1 THEN asked ELSE asker END, (extract(epoch FROM created_at) * 1000)::bigint FROM social.friends
		WHERE since IS NULL AND created_at > now() - $2::interval AND (asker = $1 AND NOT withdrawn OR asked = $1 AND declined_at IS NULL)`, who, open)
	out := make(map[string]Pending, len(all))
	for _, r := range all {
		out[r.Other] = Pending{r.At, r.At + open.Milliseconds()}
	}
	return out, err
}

func (s *Service) ids(ctx context.Context, sql string, args ...any) ([]string, error) {
	all, err := database.All[struct{ ID string }](ctx, s.db.Q(ctx), sql, args...)
	out := make([]string, len(all))
	for i, a := range all {
		out[i] = a.ID
	}
	return out, err
}

// Friends are those of somebody.
func (s *Service) Friends(ctx context.Context, who string) ([]string, error) {
	return s.ids(ctx, "SELECT CASE WHEN asker = $1 THEN asked ELSE asker END FROM social.friends WHERE (asker = $1 OR asked = $1) AND since IS NOT NULL", who)
}

// Apart is everybody whom somebody blocked, and who blocked them.
func (s *Service) Apart(ctx context.Context, who string) ([]string, error) {
	return s.ids(ctx, "SELECT CASE WHEN account = $1 THEN other ELSE account END FROM social.blocks WHERE account = $1 OR other = $1", who)
}

func (s *Service) blocked(ctx context.Context, who, other string) (is bool, err error) {
	err = s.db.Q(ctx).QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM social.blocks WHERE account = $1 AND other = $2)", who, other).Scan(&is)
	return
}

// pair has nobody else change anything between two, or about how many friends they have, until this is over.
func (s *Service) pair(ctx context.Context, a, b string) error {
	both := []string{a, b}
	slices.Sort(both)
	for _, id := range both {
		if err := s.db.Turn(ctx, "ties of "+id); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) other(ctx context.Context, me *accounts.Account, id string) (*accounts.Account, error) {
	a, err := s.who.Get(ctx, id)
	switch {
	case err != nil:
		return nil, err
	case a == nil:
		return nil, web.Refuse(http.StatusNotFound, "No such player")
	case a.ID == me.ID:
		return nil, web.Refuse(http.StatusUnprocessableEntity, "That is you")
	}
	return a, nil
}

// Befriend asks somebody to be a friend, or says yes to whoever has asked. now: they are friends from here on.
func (s *Service) Befriend(ctx context.Context, me *accounts.Account, id string) (now bool, err error) {
	a, err := s.other(ctx, me, id)
	if err != nil {
		return false, err
	}
	tell := false
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.pair(ctx, me.ID, id); err != nil {
			return err
		}
		if is, err := s.blocked(ctx, me.ID, id); err != nil {
			return err
		} else if is {
			return web.Refuse(http.StatusConflict, "You blocked %s. Unblock them first", a.Name)
		}
		friends, err := s.Friends(ctx, me.ID)
		if err != nil {
			return err
		}
		if slices.Contains(friends, id) {
			return web.Refuse(http.StatusConflict, "You are friends already")
		}
		theirs, err := s.Friends(ctx, id)
		if err != nil {
			return err
		}
		shunned, err := s.blocked(ctx, id, me.ID)
		if err != nil {
			return err
		}
		if len(friends) >= mostFriends {
			return web.Refuse(http.StatusConflict, "Nobody has more than %d friends here", mostFriends)
		}
		// they asked first, and that counts also after a no
		if !shunned && len(theirs) < mostFriends {
			t, err := s.db.Q(ctx).Exec(ctx, "UPDATE social.friends SET since = now(), declined_at = NULL, withdrawn = false WHERE asker = $1 AND asked = $2 AND NOT withdrawn AND created_at > now() - $3::interval", id, me.ID, open)
			if err != nil {
				return err
			}
			if now = t.RowsAffected() > 0; now {
				_, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM social.friends WHERE asker = $1 AND asked = $2", me.ID, id)
				return err
			}
		}
		if err := s.slow(ctx, "friends", me.ID, 20, time.Hour, "You ask a lot of people. Wait a while"); err != nil {
			return err
		}
		t, err := s.db.Q(ctx).Exec(ctx, `INSERT INTO social.friends AS f (asker, asked) VALUES ($1, $2) ON CONFLICT (asker, asked) DO UPDATE SET created_at = now(), declined_at = NULL, withdrawn = false
			WHERE f.declined_at < now() - $3::interval OR f.declined_at IS NULL AND f.created_at < now() - $4::interval`, me.ID, id, quiet, open)
		if err != nil {
			return err
		}
		if t.RowsAffected() == 0 {
			// they said no not long ago. It looks as if it was asked once more, and nobody hears of it
			if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE social.friends SET created_at = now(), withdrawn = false WHERE asker = $1 AND asked = $2 AND withdrawn", me.ID, id); err != nil {
				return err
			}
		}
		// whoever blocked them never hears of it, and a no isn't told either
		tell = t.RowsAffected() > 0 && !shunned
		return nil
	})
	if err != nil {
		return false, err
	}
	switch {
	case now:
		s.do.Changed(ctx, me.ID, id)
		s.do.Anew(ctx, me.ID, id)
		s.news(ctx, id, me.Name+" and you are friends now")
	case tell:
		s.do.Changed(ctx, me.ID, id)
		s.news(ctx, id, me.Name+" would like to be your friend. /friend "+me.Name+" says yes")
	default:
		s.do.Changed(ctx, me.ID)
	}
	return now, nil
}

// Unfriend ends a friendship, says no to whoever has asked, or takes back what one has asked oneself.
func (s *Service) Unfriend(ctx context.Context, me *accounts.Account, id string) error {
	err := s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.pair(ctx, me.ID, id); err != nil {
			return err
		}
		t, err := s.db.Q(ctx).Exec(ctx, "UPDATE social.friends SET declined_at = now() WHERE asker = $1 AND asked = $2 AND since IS NULL AND declined_at IS NULL AND NOT withdrawn AND created_at > now() - $3::interval", id, me.ID, open)
		if err != nil || t.RowsAffected() > 0 {
			return err
		}
		t, err = s.db.Q(ctx).Exec(ctx, "DELETE FROM social.friends WHERE asker = $1 AND asked = $2 AND declined_at IS NULL OR asker = $2 AND asked = $1 AND since IS NOT NULL", me.ID, id)
		if err != nil {
			return err
		}
		if t.RowsAffected() == 0 {
			// somebody who said no hides behind the same words as somebody who didn't answer, and their no stands
			if t, err = s.db.Q(ctx).Exec(ctx, "UPDATE social.friends SET withdrawn = true WHERE asker = $1 AND asked = $2 AND NOT withdrawn", me.ID, id); err != nil {
				return err
			}
			if t.RowsAffected() == 0 {
				return web.Refuse(http.StatusNotFound, "You are not friends")
			}
			return nil
		}
		return s.do.Parted(ctx, me.ID, id)
	})
	if err == nil {
		s.do.Changed(ctx, me.ID, id)
		s.do.Anew(ctx, me.ID, id)
	}
	return err
}

// Block keeps somebody away: they are friends no more, neither sees or hears the other, and nobody tells them.
func (s *Service) Block(ctx context.Context, me *accounts.Account, id string) error {
	a, err := s.other(ctx, me, id)
	if err != nil {
		return err
	}
	mates, err := s.do.Mates(ctx, me.ID)
	if err != nil {
		return err
	}
	if slices.Contains(mates, id) {
		return web.Refuse(http.StatusConflict, "You live with %s. One of you has to move out first", a.Name)
	}
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.pair(ctx, me.ID, id); err != nil {
			return err
		}
		var n int
		if err := s.db.Q(ctx).QueryRow(ctx, "SELECT count(*) FROM social.blocks WHERE account = $1", me.ID).Scan(&n); err != nil {
			return err
		}
		if n >= mostBlocks {
			return web.Refuse(http.StatusConflict, "You have blocked %d players already", n)
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO social.blocks (account, other) VALUES ($1, $2) ON CONFLICT DO NOTHING", me.ID, id); err != nil {
			return err
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM social.friends WHERE asker = $1 AND asked = $2 OR asker = $2 AND asked = $1", me.ID, id); err != nil {
			return err
		}
		return s.do.Parted(ctx, me.ID, id)
	})
	if err != nil {
		return err
	}
	s.do.Split(ctx, me.ID, id, true)
	s.do.Anew(ctx, me.ID, id)
	err = s.apartNow(ctx, me, id)
	s.do.Changed(ctx, me.ID, id)
	return err
}

// Unblock takes that back. Whether the other one blocked them as well they aren't told.
func (s *Service) Unblock(ctx context.Context, me *accounts.Account, id string) error {
	still := false
	err := s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.pair(ctx, me.ID, id); err != nil {
			return err
		}
		t, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM social.blocks WHERE account = $1 AND other = $2", me.ID, id)
		if err != nil {
			return err
		}
		if t.RowsAffected() == 0 {
			return web.Refuse(http.StatusNotFound, "You didn’t block them")
		}
		still, err = s.blocked(ctx, id, me.ID)
		return err
	})
	if err != nil {
		return err
	}
	if !still {
		s.do.Split(ctx, me.ID, id, false)
	}
	s.do.Changed(ctx, me.ID)
	return nil
}

// slow refuses whoever does something too often, in words of its own.
func (s *Service) slow(ctx context.Context, what, who string, most int, in time.Duration, say string) error {
	err := s.who.Slowly(ctx, what, who, most, in)
	if web.IsRefused(err) {
		return web.Refuse(http.StatusTooManyRequests, "%s", say)
	}
	return err
}

// ---------- a saved world ----------

// Save writes down who is friends with whom, and who blocked whom. What was said, reported and written down about it stays here.
func (s *Service) Save(ctx context.Context, w *saved.World) (err error) {
	if w.Friends, err = database.All[saved.Pair](ctx, s.db.Q(ctx), "SELECT asker, asked, (extract(epoch FROM since) * 1000)::bigint FROM social.friends WHERE since IS NOT NULL ORDER BY since, asker, asked"); err != nil {
		return err
	}
	w.Blocks, err = database.All[saved.Pair](ctx, s.db.Q(ctx), "SELECT account, other, (extract(epoch FROM created_at) * 1000)::bigint FROM social.blocks ORDER BY created_at, account, other")
	return err
}

func (s *Service) Load(ctx context.Context, w *saved.World) error {
	q := s.db.Q(ctx)
	for _, sql := range []string{"DELETE FROM social.friends", "DELETE FROM social.blocks", "DELETE FROM social.said", "DELETE FROM social.parties"} {
		if _, err := q.Exec(ctx, sql); err != nil {
			return err
		}
	}
	for _, p := range w.Friends {
		if _, err := q.Exec(ctx, "INSERT INTO social.friends (asker, asked, created_at, since) VALUES ($1, $2, $3, $3)", p.Of, p.To, saved.When(p.Created)); err != nil {
			return err
		}
	}
	for _, p := range w.Blocks {
		if _, err := q.Exec(ctx, "INSERT INTO social.blocks (account, other, created_at) VALUES ($1, $2, $3)", p.Of, p.To, saved.When(p.Created)); err != nil {
			return err
		}
	}
	return nil
}
