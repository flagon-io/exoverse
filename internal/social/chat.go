package social

import (
	"context"
	"encoding/json/v2"
	"net/http"
	"slices"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// Whom a line is for. News are from the server itself, and nobody can say them.
const (
	near    = "near"
	friends = "friends"
	party   = "party"
	whisper = "whisper"
	news    = "news"
)

const (
	kept   = 24 * time.Hour
	most   = 240 // characters of one line
	recent = 60  // lines that a page starts with
)

// Line is something that was said. It is text and nothing else: whoever shows it must not read any markup in it.
type Line struct {
	ID   string `json:"id"`
	Who  string `json:"who"`
	Name string `json:"name"`
	// Admin: whoever said it looks after this world. The server says so and nobody else can, so a name alone fools nobody.
	Admin bool `json:"admin,omitzero"`
	// To is near, friends, party, whisper or news, and Whom the one who was whispered to.
	To    string `json:"to"`
	Whom  string `json:"whom,omitzero"`
	Whose string `json:"whose,omitzero"`
	Text  string `json:"text"`
	At    int64  `json:"at"`
}

// Answer is what comes of a line: it was said, or it was a command, with something to read or something for the browser to do.
type Answer struct {
	Said *Line    `json:"said,omitzero"`
	Say  []string `json:"say,omitzero"`
	Do   string   `json:"do,omitzero"`
	Who  string   `json:"who,omitzero"`
	On   *bool    `json:"on,omitzero"`
}

// clean is a line as it is kept: one line, without what can't be seen or turns the rest around. A joiner holds emoji together, so it stays.
func clean(text string) (string, error) {
	text = strings.Map(func(r rune) rune {
		if r != '\u200d' && (unicode.In(r, unicode.C, unicode.Zl, unicode.Zp) || r == utf8.RuneError) {
			return ' '
		}
		return r
	}, text)
	text = strings.Join(strings.Fields(text), " ")
	switch n := utf8.RuneCountInString(text); {
	case strings.Trim(text, " \u200d") == "":
		return "", web.Refuse(http.StatusBadRequest, "That was nothing")
	case n > most:
		return "", web.Refuse(http.StatusBadRequest, "That is too long. %d characters at most", most)
	}
	return text, nil
}

// news tells one player something, if a page of theirs is open.
func (s *Service) news(ctx context.Context, to, text string) {
	s.do.Say(ctx, []string{to}, Line{ID: secret.ID(), To: news, Text: text, At: time.Now().UnixMilli()})
}

// News is the same for the packages that this one stands on.
func (s *Service) News(ctx context.Context, to, text string) { s.news(ctx, to, text) }

// Talk is a line that somebody sent off: something to say, or a command.
func (s *Service) Talk(ctx context.Context, me *accounts.Account, to, whom, text string) (Answer, error) {
	text, err := clean(text)
	if err != nil {
		return Answer{}, err
	}
	if err := s.slow(ctx, "talk", me.ID, 8, 10*time.Second, "Not so fast. Wait a few seconds"); err != nil {
		return Answer{}, err
	}
	if err := s.slow(ctx, "chatter", me.ID, 40, 2*time.Minute, "That was a lot. Take a breath, and go on in a minute"); err != nil {
		return Answer{}, err
	}
	if strings.HasPrefix(text, "/") {
		return s.command(ctx, me, text[1:])
	}
	switch to {
	case near, friends, party:
		return s.say(ctx, me, to, nil, text)
	case whisper:
		a, err := s.other(ctx, me, whom)
		if err != nil {
			return Answer{}, err
		}
		return s.say(ctx, me, whisper, a, text)
	}
	return Answer{}, web.Refuse(http.StatusBadRequest, "Say it to near, friends, party or whisper")
}

// circle are those whom somebody shares things with: friends, and whoever lives with them.
func (s *Service) circle(ctx context.Context, who string) ([]string, error) {
	all, err := s.Friends(ctx, who)
	if err != nil {
		return nil, err
	}
	mates, err := s.do.Mates(ctx, who)
	for _, id := range mates {
		if id != who && !slices.Contains(all, id) {
			all = append(all, id)
		}
	}
	return all, err
}

func (s *Service) say(ctx context.Context, me *accounts.Account, to string, whom *accounts.Account, text string) (Answer, error) {
	if text == "" {
		return Answer{}, web.Refuse(http.StatusBadRequest, "Say what?")
	}
	l := Line{ID: secret.ID(), Who: me.ID, Name: me.Name, Admin: me.Runs(), To: to, Text: text, At: time.Now().UnixMilli()}
	var heard, notes []string
	var err error
	switch to {
	case near:
		// whoever is alone can talk to themselves
		if heard, err = s.do.Near(ctx, me.ID); err != nil {
			return Answer{}, err
		}
	case friends:
		if heard, err = s.circle(ctx, me.ID); err != nil {
			return Answer{}, err
		}
		if len(heard) == 0 {
			notes = []string{"Only you can read that: you have no friends here yet. /friend and a username asks somebody"}
		}
	case party:
		if heard, err = s.Fellows(ctx, me.ID); err != nil {
			return Answer{}, err
		}
		if len(heard) == 0 {
			return Answer{}, web.Refuse(http.StatusConflict, "You are in no party. /invite and a username begins one")
		}
	case whisper:
		if is, err := s.blocked(ctx, me.ID, whom.ID); err != nil {
			return Answer{}, err
		} else if is {
			return Answer{}, web.Refuse(http.StatusConflict, "You blocked %s. Unblock them first", whom.Name)
		}
		l.Whom, l.Whose, heard = whom.ID, whom.Name, []string{whom.ID}
		// only friends are told who is there and who isn't
		circle, err := s.circle(ctx, me.ID)
		if err != nil {
			return Answer{}, err
		}
		if slices.Contains(circle, whom.ID) && !s.do.Playing(whom.ID) {
			notes = []string{whom.Name + " isn’t playing. They will see it if they come by today"}
		}
	}
	// neither of two hears the other, whoever of them it was that blocked
	apart, err := s.Apart(ctx, me.ID)
	if err != nil {
		return Answer{}, err
	}
	heard = slices.DeleteFunc(heard, func(id string) bool { return slices.Contains(apart, id) })
	heard = append(heard, me.ID)
	var other *string
	if whom != nil {
		other = &whom.ID
	}
	if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO social.said (id, account, place, whom, words, heard) VALUES ($1, $2, $3, $4, $5, $6)", l.ID, me.ID, to, other, text, heard); err != nil {
		return Answer{}, err
	}
	s.do.Say(ctx, heard, l)
	return Answer{Said: &l, Say: notes}, nil
}

// Heard are the last lines that somebody got to hear, the oldest first, without those of whoever they have nothing to do with any more.
func (s *Service) Heard(ctx context.Context, who string) ([]Line, error) {
	apart, err := s.Apart(ctx, who)
	if err != nil {
		return nil, err
	}
	type row struct {
		ID, Account, Place string
		Whom               *string
		Words              string
		At                 int64
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), `SELECT id, account, place, whom, words, (extract(epoch FROM created_at) * 1000)::bigint FROM social.said
		WHERE heard @> ARRAY[$1::uuid] AND account <> ALL($2) AND created_at > now() - $3::interval ORDER BY id DESC LIMIT $4`, who, apart, kept, recent)
	if err != nil {
		return nil, err
	}
	names := s.names(ctx, "somebody")
	// as they are now: whoever is no admin any more doesn't look like one in what they said before
	runs := map[string]bool{}
	out := make([]Line, 0, len(all))
	for _, r := range slices.Backward(all) {
		l := Line{ID: r.ID, Who: r.Account, To: r.Place, Text: r.Words, At: r.At}
		if r.Whom != nil {
			l.Whom = *r.Whom
			if l.Whose, err = names(l.Whom); err != nil {
				return nil, err
			}
		}
		if l.Name, err = names(l.Who); err != nil {
			return nil, err
		}
		is, ok := runs[l.Who]
		if !ok {
			a, err := s.who.Get(ctx, l.Who)
			if err != nil {
				return nil, err
			}
			is = a != nil && a.Runs()
			runs[l.Who] = is
		}
		l.Admin = is
		out = append(out, l)
	}
	return out, nil
}

// names looks up what somebody is called, each of them once.
func (s *Service) names(ctx context.Context, gone string) func(id string) (string, error) {
	known := map[string]string{}
	return func(id string) (string, error) {
		if n, ok := known[id]; ok {
			return n, nil
		}
		a, err := s.who.Get(ctx, id)
		if err != nil {
			return "", err
		}
		known[id] = gone
		if a != nil {
			known[id] = a.Name
		}
		return known[id], nil
	}
}

// ---------- reports ----------

// Quote is one of the last things that somebody said to whoever reports them.
type Quote struct {
	To   string `json:"to"`
	Text string `json:"text"`
	At   int64  `json:"at"`
}

// Report is what somebody has to say about somebody else, for those who look after this world.
type Report struct {
	ID string `json:"id"`
	// Who reports whom, by name. Of is the id of the one it is about.
	Who  string `json:"who"`
	Whom string `json:"whom"`
	Of   string `json:"of"`
	// Home is the home of theirs that it is about, if it is about one.
	Home string  `json:"home,omitzero"`
	Why  string  `json:"why"`
	Said []Quote `json:"said"`
	At   int64   `json:"at"`
	// Closed is when somebody was done with it, if anybody was.
	Closed int64 `json:"closed,omitzero"`
}

// ReportHome is about the home on a lot. Whose it is isn't told to whoever reports it.
func (s *Service) ReportHome(ctx context.Context, me *accounts.Account, at geo.LatLon, why string) error {
	l, err := s.do.LivedOn(ctx, at)
	if err != nil {
		return err
	}
	if l.Who == me.ID {
		return web.Refuse(http.StatusUnprocessableEntity, "That is your own home")
	}
	return s.report(ctx, me, l.Who, l.Home, why)
}

// Report is about a player, with the last that was heard from them.
func (s *Service) Report(ctx context.Context, me *accounts.Account, id, why string) error {
	return s.report(ctx, me, id, "", why)
}

func (s *Service) report(ctx context.Context, me *accounts.Account, id, home, why string) error {
	a, err := s.other(ctx, me, id)
	if err != nil {
		return err
	}
	if strings.TrimSpace(why) == "" {
		return web.Refuse(http.StatusBadRequest, "Say why, in a few words")
	}
	if why, err = clean(why); err != nil {
		return err
	}
	if err := s.slow(ctx, "report", me.ID, 10, time.Hour, "That is enough for now. They will read what you sent"); err != nil {
		return err
	}
	quotes, about := []Quote{}, a.Name
	if home != "" {
		about = "the home of " + a.Name
	} else {
		quotes, err = database.All[Quote](ctx, s.db.Q(ctx), `SELECT place, words, (extract(epoch FROM created_at) * 1000)::bigint FROM social.said
			WHERE account = $1 AND heard @> ARRAY[$2::uuid] ORDER BY id DESC LIMIT 10`, id, me.ID)
		if err != nil {
			return err
		}
		slices.Reverse(quotes)
		if quotes == nil {
			quotes = []Quote{}
		}
	}
	raw, err := json.Marshal(quotes)
	if err != nil {
		return err
	}
	if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO social.reports (id, account, whom, home, why, said) VALUES ($1, $2, $3, nullif($4, '')::uuid, $5, $6::text::jsonb)", secret.ID(), me.ID, id, home, why, string(raw)); err != nil {
		return err
	}
	all, err := s.who.All(ctx)
	if err != nil {
		return err
	}
	for i := range all {
		if all[i].Runs() {
			s.news(ctx, all[i].ID, me.Name+" reported "+about+". /reports shows what is open")
		}
	}
	return nil
}

// Reports are those that nobody has looked into yet, the oldest first.
func (s *Service) Reports(ctx context.Context) ([]Report, error) {
	return s.reports(ctx, "closed_at IS NULL ORDER BY id LIMIT 100")
}

// ReportsAbout is everything that was reported about somebody, the newest first, whether anybody has looked into it or not.
func (s *Service) ReportsAbout(ctx context.Context, whom string) ([]Report, error) {
	return s.reports(ctx, "whom = $1 ORDER BY id DESC LIMIT 100", whom)
}

func (s *Service) reports(ctx context.Context, which string, by ...any) ([]Report, error) {
	type row struct {
		ID              string
		Account, Home   *string
		Whom, Why, Said string
		At, Closed      int64
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), "SELECT id, account, home, whom, why, said::text, (extract(epoch FROM created_at) * 1000)::bigint, coalesce((extract(epoch FROM closed_at) * 1000)::bigint, 0) FROM social.reports WHERE "+which, by...)
	if err != nil {
		return nil, err
	}
	const gone = "somebody who left"
	names := s.names(ctx, gone)
	out := make([]Report, len(all))
	for i, r := range all {
		out[i] = Report{ID: r.ID, Of: r.Whom, Why: r.Why, At: r.At, Closed: r.Closed}
		if r.Home != nil {
			out[i].Home = *r.Home
		}
		if err := json.Unmarshal([]byte(r.Said), &out[i].Said); err != nil {
			return nil, err
		}
		out[i].Who = gone
		if r.Account != nil {
			if out[i].Who, err = names(*r.Account); err != nil {
				return nil, err
			}
		}
		if out[i].Whom, err = names(r.Whom); err != nil {
			return nil, err
		}
	}
	return out, nil
}

// Settle puts a report away. It stays in the database, with who did it, unless one of the two has gone for good.
func (s *Service) Settle(ctx context.Context, me *accounts.Account, id string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		r, ok, err := database.One[struct {
			Account *string
			Whom    string
		}](ctx, s.db.Q(ctx), "UPDATE social.reports SET closed_at = now(), closed_by = $2 WHERE id = $1 AND closed_at IS NULL RETURNING account, whom", id, me.ID)
		if err != nil {
			return err
		}
		if !ok {
			return web.Refuse(http.StatusNotFound, "There is no such report")
		}
		whom, err := s.who.Get(ctx, r.Whom)
		if err != nil {
			return err
		}
		if whom == nil || r.Account == nil {
			if _, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM social.reports WHERE id = $1", id); err != nil {
				return err
			}
		}
		return s.who.Note(ctx, me, "settle", whom, "a report")
	})
}

// ---------- shutting out ----------

// Kick signs somebody out of every browser, and closes the lines of those that are open. Ban keeps them out as well, and Unban lets them
// in again.
func (s *Service) Kick(ctx context.Context, by *accounts.Account, id, why string) error {
	if err := s.who.Kick(ctx, by, id, why); err != nil {
		return err
	}
	s.do.Out(ctx, id)
	return nil
}
func (s *Service) Ban(ctx context.Context, by *accounts.Account, id, why string, long time.Duration) error {
	if err := s.who.Ban(ctx, by, id, why, long); err != nil {
		return err
	}
	s.do.Out(ctx, id)
	s.do.Changed(ctx, by.ID)
	return nil
}

// Renew has somebody choose a new password before they do anything else, and RenewAll everybody. Whoever that is, is signed out.
func (s *Service) Renew(ctx context.Context, by *accounts.Account, id string) error {
	if err := s.who.Renew(ctx, by, id); err != nil {
		return err
	}
	s.do.Out(ctx, id)
	return nil
}
func (s *Service) RenewAll(ctx context.Context, by *accounts.Account) (int, error) {
	all, err := s.who.RenewAll(ctx, by)
	for _, id := range all {
		s.do.Out(ctx, id)
	}
	return len(all), err
}
func (s *Service) Unban(ctx context.Context, by, whom *accounts.Account) error {
	if err := s.who.Unban(ctx, by, whom); err != nil {
		return err
	}
	s.do.Changed(ctx, by.ID)
	return nil
}
