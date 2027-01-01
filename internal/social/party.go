package social

import (
	"context"
	"net/http"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/accounts"
	players "github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// A party is a few who play together: they always see each other, whoever else is around, have a chat of their own, and know where the
// others are. Everybody is in one at most.

const (
	mostParty = 5
	stands    = 10 * time.Minute // an invitation
	away      = 30 * time.Minute // until somebody who doesn't play any more is out of it
)

// Member is somebody in a party, and Bid an invitation that waits for an answer.
type Member struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	// At is where they are while they play, for those in the party.
	At any `json:"at,omitzero"`
}
type Bid struct {
	Party string   `json:"party"`
	By    Member   `json:"by"`
	With  []string `json:"with"`
	At    int64    `json:"at"`
}

// Party is the one somebody is in, if any, and those they may come into.
type Party struct {
	ID     string   `json:"id,omitzero"`
	Lead   string   `json:"lead,omitzero"`
	People []Member `json:"people"`
	Asked  []Member `json:"asked"`
	Bids   []Bid    `json:"bids"`
	Most   int      `json:"most"`
}

// seats has nobody else change any party until this is over. That is rare and quick, and a player who changes from one to another
// would need the turn of both.
func (s *Service) seats(ctx context.Context) error { return s.db.Turn(ctx, "parties") }

type seat struct{ Party, Lead string }

func (s *Service) seat(ctx context.Context, who string) (seat, bool, error) {
	return database.One[seat](ctx, s.db.Q(ctx), "SELECT p.id, p.lead FROM social.members m JOIN social.parties p ON p.id = m.party WHERE m.account = $1", who)
}
func (s *Service) members(ctx context.Context, party string) ([]string, error) {
	return s.ids(ctx, "SELECT account FROM social.members WHERE party = $1 ORDER BY joined_at, account", party)
}
func (s *Service) asked(ctx context.Context, party string) ([]string, error) {
	return s.ids(ctx, "SELECT account FROM social.bids WHERE party = $1 AND created_at > now() - $2::interval ORDER BY created_at, account", party, stands)
}

// Fellows are those in somebody's party, without themselves and whoever they have nothing to do with.
func (s *Service) Fellows(ctx context.Context, who string) ([]string, error) {
	at, in, err := s.seat(ctx, who)
	if err != nil || !in {
		return nil, err
	}
	all, err := s.members(ctx, at.Party)
	if err != nil {
		return nil, err
	}
	apart, err := s.Apart(ctx, who)
	return slices.DeleteFunc(all, func(id string) bool { return id == who || slices.Contains(apart, id) }), err
}

// Seat is which party somebody is in, if any, and whether they lead it.
func (s *Service) Seat(ctx context.Context, who string) (players.Seat, error) {
	at, in, err := s.seat(ctx, who)
	return players.Seat{Party: at.Party, Lead: in && at.Lead == who}, err
}

// Party is what somebody sees of theirs.
func (s *Service) Party(ctx context.Context, who string) (*Party, error) {
	names := s.names(ctx, "somebody who left")
	named := func(ids []string) ([]Member, error) {
		out := make([]Member, len(ids))
		for i, id := range ids {
			n, err := names(id)
			if err != nil {
				return nil, err
			}
			out[i] = Member{ID: id, Name: n}
		}
		return out, nil
	}
	out := &Party{People: []Member{}, Asked: []Member{}, Bids: []Bid{}, Most: mostParty}
	at, in, err := s.seat(ctx, who)
	if err != nil {
		return nil, err
	}
	if in {
		people, err := s.members(ctx, at.Party)
		if err != nil {
			return nil, err
		}
		asked, err := s.asked(ctx, at.Party)
		if err != nil {
			return nil, err
		}
		// one who asked others and got no answer is in no party
		if len(people)+len(asked) > 1 {
			out.ID, out.Lead = at.Party, at.Lead
			if out.People, err = named(people); err != nil {
				return nil, err
			}
			if err := s.placed(ctx, who, out.People); err != nil {
				return nil, err
			}
			if out.Asked, err = named(asked); err != nil {
				return nil, err
			}
		}
	}
	bids, err := s.bids(ctx, who)
	if err != nil {
		return nil, err
	}
	for _, b := range bids {
		people, err := s.members(ctx, b.Party)
		if err != nil {
			return nil, err
		}
		with, err := named(people)
		if err != nil {
			return nil, err
		}
		by, err := names(b.By)
		if err != nil {
			return nil, err
		}
		one := Bid{Party: b.Party, By: Member{ID: b.By, Name: by}, With: []string{}, At: b.At}
		for _, m := range with {
			if m.ID != b.By {
				one.With = append(one.With, m.Name)
			}
		}
		out.Bids = append(out.Bids, one)
	}
	return out, nil
}

// placed says of everybody in a party where they are, as somebody in it may know, and of themselves.
func (s *Service) placed(ctx context.Context, who string, all []Member) error {
	if len(all) < 2 {
		return nil
	}
	apart, err := s.Apart(ctx, who)
	if err != nil {
		return err
	}
	var of []string
	for _, m := range all {
		if !slices.Contains(apart, m.ID) {
			of = append(of, m.ID)
		}
	}
	here, err := s.do.Where(ctx, who, of)
	for i := range all {
		all[i].At = here[all[i].ID]
	}
	return err
}

type bid struct {
	Party, By string
	At        int64
}

// bids are the invitations of somebody that still stand, the newest first, without those of whoever they have nothing to do with.
func (s *Service) bids(ctx context.Context, who string) ([]bid, error) {
	apart, err := s.Apart(ctx, who)
	if err != nil {
		return nil, err
	}
	return database.All[bid](ctx, s.db.Q(ctx), `SELECT party, by, (extract(epoch FROM created_at) * 1000)::bigint FROM social.bids
		WHERE account = $1 AND by <> ALL($2) AND created_at > now() - $3::interval ORDER BY created_at DESC, party`, who, apart, stands)
}

// Ask has somebody come into one's party, or into a new one if one is in none. Everybody in it may ask.
func (s *Service) Ask(ctx context.Context, me *accounts.Account, id string) error {
	a, err := s.other(ctx, me, id)
	if err != nil {
		return err
	}
	var people []string
	tell := false
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.seats(ctx); err != nil {
			return err
		}
		if is, err := s.blocked(ctx, me.ID, id); err != nil {
			return err
		} else if is {
			return web.Refuse(http.StatusConflict, "You blocked %s. Unblock them first", a.Name)
		}
		at, in, err := s.seat(ctx, me.ID)
		if err != nil {
			return err
		}
		if in {
			if people, err = s.members(ctx, at.Party); err != nil {
				return err
			}
			if slices.Contains(people, id) {
				return web.Refuse(http.StatusConflict, "%s is in your party already", a.Name)
			}
			asked, err := s.asked(ctx, at.Party)
			if err != nil {
				return err
			}
			if !slices.Contains(asked, id) && len(people)+len(asked) >= mostParty {
				return web.Refuse(http.StatusConflict, "A party is %d at most, with those you asked", mostParty)
			}
		}
		if err := s.slow(ctx, "party", me.ID, 20, 10*time.Minute, "You ask a lot of people. Wait a while"); err != nil {
			return err
		}
		if !in {
			at.Party, people = secret.ID(), []string{me.ID}
			if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO social.parties (id, lead) VALUES ($1, $2)", at.Party, me.ID); err != nil {
				return err
			}
			if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO social.members (account, party) VALUES ($1, $2)", me.ID, at.Party); err != nil {
				return err
			}
		}
		shunned, err := s.blocked(ctx, id, me.ID)
		if err != nil {
			return err
		}
		// one that stands already isn't told again, unless it is from somebody they never hear from
		t, err := s.db.Q(ctx).Exec(ctx, `INSERT INTO social.bids AS b (party, account, by) VALUES ($1, $2, $3) ON CONFLICT (party, account) DO UPDATE SET by = $3, created_at = now()
			WHERE b.created_at < now() - $4::interval OR EXISTS (SELECT 1 FROM social.blocks x WHERE x.account = b.account AND x.other = b.by OR x.account = b.by AND x.other = b.account)`, at.Party, id, me.ID, stands)
		if err != nil {
			return err
		}
		tell = t.RowsAffected() > 0 && !shunned
		return nil
	})
	if err != nil {
		return err
	}
	s.do.Joined(ctx, people...)
	s.do.Anew(ctx, me.ID)
	if tell {
		s.do.Joined(ctx, id)
		s.news(ctx, id, me.Name+" asks you into a party. /join says yes, for ten minutes")
	}
	return nil
}

// Join says yes: to the last invitation, or to that into this party. Whoever is in another one leaves it.
func (s *Service) Join(ctx context.Context, me *accounts.Account, party string) error {
	var old left
	var people []string
	err := s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.seats(ctx); err != nil {
			return err
		}
		bids, err := s.bids(ctx, me.ID)
		if err != nil {
			return err
		}
		i := slices.IndexFunc(bids, func(b bid) bool { return party == "" || b.Party == party })
		if i < 0 {
			return web.Refuse(http.StatusNotFound, "Nobody is asking you right now. An invitation stands for ten minutes")
		}
		party = bids[i].Party
		if people, err = s.members(ctx, party); err != nil {
			return err
		}
		if len(people) >= mostParty {
			return web.Refuse(http.StatusConflict, "That party is full")
		}
		names := s.names(ctx, "somebody")
		for _, id := range people {
			if is, err := s.blocked(ctx, me.ID, id); err != nil {
				return err
			} else if is {
				n, err := names(id)
				if err != nil {
					return err
				}
				return web.Refuse(http.StatusConflict, "%s is in it, and you blocked them", n)
			}
		}
		if old, err = s.out(ctx, me.ID); err != nil {
			return err
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO social.members (account, party) VALUES ($1, $2)", me.ID, party); err != nil {
			return err
		}
		_, err = s.db.Q(ctx).Exec(ctx, "DELETE FROM social.bids WHERE party = $1 AND account = $2", party, me.ID)
		return err
	})
	if err != nil {
		return err
	}
	s.parted(ctx, me, old, " left the party")
	all := append(people, me.ID)
	s.do.Joined(ctx, all...)
	s.do.Anew(ctx, all...)
	for _, id := range people {
		s.news(ctx, id, me.Name+" is in your party now")
	}
	return nil
}

// Decline says no. Whoever asked isn't told.
func (s *Service) Decline(ctx context.Context, me *accounts.Account, party string) error {
	t, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM social.bids WHERE party = $1 AND account = $2", party, me.ID)
	if err != nil {
		return err
	}
	if t.RowsAffected() == 0 {
		return web.Refuse(http.StatusNotFound, "That invitation is gone")
	}
	s.do.Joined(ctx, me.ID)
	return nil
}

// left are those somebody leaves behind in a party, and those who aren't asked into it any more: what one asked goes with them.
type left struct{ rest, unasked []string }

// out takes somebody out of their party. What is left of a party of two is none. Ask for the turn first.
func (s *Service) out(ctx context.Context, who string) (l left, err error) {
	at, in, err := s.seat(ctx, who)
	if err != nil || !in {
		return l, err
	}
	q := s.db.Q(ctx)
	if _, err = q.Exec(ctx, "DELETE FROM social.members WHERE account = $1", who); err != nil {
		return l, err
	}
	if l.unasked, err = s.ids(ctx, "DELETE FROM social.bids WHERE party = $1 AND by = $2 RETURNING account", at.Party, who); err != nil {
		return l, err
	}
	if l.rest, err = s.members(ctx, at.Party); err != nil {
		return l, err
	}
	asked, err := s.asked(ctx, at.Party)
	if err != nil {
		return l, err
	}
	switch {
	case len(l.rest) == 0, len(l.rest)+len(asked) == 1:
		l.unasked = append(l.unasked, asked...)
		_, err = q.Exec(ctx, "DELETE FROM social.parties WHERE id = $1", at.Party)
	case at.Lead == who:
		// whoever has been there the longest
		_, err = q.Exec(ctx, "UPDATE social.parties SET lead = $2 WHERE id = $1", at.Party, l.rest[0])
	}
	return l, err
}

// parted tells those who are left behind, once it is done.
func (s *Service) parted(ctx context.Context, who *accounts.Account, l left, how string) {
	if all := slices.Concat(l.rest, l.unasked); len(all) > 0 {
		s.do.Joined(ctx, all...)
	}
	if len(l.rest) > 0 {
		s.do.Anew(ctx, l.rest...)
	}
	for _, id := range l.rest {
		s.news(ctx, id, who.Name+how)
	}
}

// Leave ends it for oneself.
func (s *Service) Leave(ctx context.Context, me *accounts.Account) error {
	var behind left
	err := s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.seats(ctx); err != nil {
			return err
		}
		if _, in, err := s.seat(ctx, me.ID); err != nil {
			return err
		} else if !in {
			return web.Refuse(http.StatusNotFound, "You are in no party")
		}
		var err error
		behind, err = s.out(ctx, me.ID)
		return err
	})
	if err != nil {
		return err
	}
	s.parted(ctx, me, behind, " left the party")
	s.do.Joined(ctx, me.ID)
	s.do.Anew(ctx, me.ID)
	return nil
}

// Drop takes somebody out of the party that one leads, or takes back that they were asked, which everybody in it may.
func (s *Service) Drop(ctx context.Context, me *accounts.Account, id string) error {
	a, err := s.other(ctx, me, id)
	if err != nil {
		return err
	}
	var rest []string
	var behind left
	member := false
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.seats(ctx); err != nil {
			return err
		}
		at, in, err := s.seat(ctx, me.ID)
		if err != nil {
			return err
		}
		if !in {
			return web.Refuse(http.StatusNotFound, "You are in no party")
		}
		if rest, err = s.members(ctx, at.Party); err != nil {
			return err
		}
		if member = slices.Contains(rest, id); !member {
			t, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM social.bids WHERE party = $1 AND account = $2", at.Party, id)
			if err == nil && t.RowsAffected() == 0 {
				err = web.Refuse(http.StatusNotFound, "%s isn’t in your party", a.Name)
			}
			return err
		}
		if at.Lead != me.ID {
			return web.Refuse(http.StatusForbidden, "Only whoever leads the party can do that")
		}
		behind, err = s.out(ctx, id)
		return err
	})
	if err != nil {
		return err
	}
	if !member {
		s.do.Joined(ctx, append(rest, id)...)
		return nil
	}
	s.parted(ctx, a, behind, " is out of the party")
	s.do.Joined(ctx, id)
	s.do.Anew(ctx, id)
	s.news(ctx, id, "You are out of the party")
	return nil
}

// apartNow takes whoever has just blocked somebody out of the party they are both in.
func (s *Service) apartNow(ctx context.Context, me *accounts.Account, id string) error {
	var behind left
	err := s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.seats(ctx); err != nil {
			return err
		}
		mine, in, err := s.seat(ctx, me.ID)
		if err != nil || !in {
			return err
		}
		if theirs, _, err := s.seat(ctx, id); err != nil || theirs.Party != mine.Party {
			return err
		}
		behind, err = s.out(ctx, me.ID)
		return err
	})
	if err == nil {
		s.parted(ctx, me, behind, " left the party")
		s.do.Anew(ctx, me.ID)
	}
	return err
}

// tidyParties takes those out who have long stopped playing, so that nobody is told for good where somebody is they once met.
func (s *Service) tidyParties(ctx context.Context) error {
	all, err := s.ids(ctx, "SELECT account FROM social.members")
	if err != nil {
		return err
	}
	here := slices.DeleteFunc(all, func(id string) bool { return !s.do.Playing(id) })
	q := s.db.Q(ctx)
	if _, err := q.Exec(ctx, "UPDATE social.members SET away_at = CASE WHEN account = ANY($1) THEN NULL ELSE coalesce(away_at, now()) END", here); err != nil {
		return err
	}
	gone, err := s.ids(ctx, "SELECT account FROM social.members WHERE away_at < now() - $1::interval", away)
	if err != nil {
		return err
	}
	for _, id := range gone {
		a, err := s.who.Get(ctx, id)
		if err != nil {
			return err
		}
		if a == nil {
			a = &accounts.Account{ID: id, Name: "Somebody"}
		}
		if err := s.Leave(ctx, a); err != nil && !web.IsRefused(err) {
			return err
		}
	}
	return s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.seats(ctx); err != nil {
			return err
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM social.bids WHERE created_at < now() - $1::interval", stands); err != nil {
			return err
		}
		// whoever asked others and never got an answer
		_, err := s.db.Q(ctx).Exec(ctx, `DELETE FROM social.parties p WHERE (SELECT count(*) FROM social.members WHERE party = p.id) + (SELECT count(*) FROM social.bids WHERE party = p.id) < 2`)
		return err
	})
}
