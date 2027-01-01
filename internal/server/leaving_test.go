package server

import (
	"bytes"
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"net/http"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/social"
)

// signUp makes an account with a password, the way a browser does.
func (p *place) signUp(name string) *somebody {
	p.t.Helper()
	r := p.post("/api/signup", map[string]string{"name": name, "born": "1990-05-17", "email": strings.ToLower(name) + "@example.com", "password": said + " " + name[:1]})
	if r.StatusCode != http.StatusNoContent {
		p.t.Fatal(name, r.StatusCode)
	}
	s := &somebody{place: p, cookie: r.Cookies()[0].Value}
	s.id = s.me().ID
	return s
}

// signIn comes back with that password, and says what the page is told.
func (p *place) signIn(name string) (*somebody, string) {
	p.t.Helper()
	raw, _ := json.Marshal(map[string]string{"who": name, "password": said + " " + name[:1]})
	r, err := http.Post(p.url+"/api/signin", "application/json", bytes.NewReader(raw))
	if err != nil {
		p.t.Fatal(err)
	}
	defer r.Body.Close()
	var out struct {
		Say string `json:"say"`
	}
	if r.StatusCode == http.StatusOK {
		if err := json.UnmarshalRead(r.Body, &out); err != nil {
			p.t.Fatal(err)
		}
	} else if r.StatusCode != http.StatusNoContent {
		p.t.Fatal(name, r.StatusCode)
	}
	return &somebody{place: p, cookie: r.Cookies()[0].Value}, out.Say
}

// put writes something right into the database.
func (p *place) put(sql string, args ...any) {
	p.t.Helper()
	if _, err := p.app.db.Q(context.Background()).Exec(context.Background(), sql, args...); err != nil {
		p.t.Fatal(err)
	}
}

// where are the tables that have any of these words in them, in whatever column. Some have a column x, so the row has a longer name.
func (p *place) where(words ...string) (all []string) {
	p.t.Helper()
	ctx, q := context.Background(), p.app.db.Q(context.Background())
	tables, err := database.All[struct{ Name string }](ctx, q, "SELECT quote_ident(table_schema) || '.' || quote_ident(table_name) FROM information_schema.tables WHERE table_type = 'BASE TABLE' AND table_schema NOT IN ('pg_catalog', 'information_schema') ORDER BY 1")
	if err != nil || len(tables) < 20 {
		p.t.Fatal(len(tables), err)
	}
	for _, t := range tables {
		for _, w := range words {
			var n int
			if err := q.QueryRow(ctx, "SELECT count(*) FROM "+t.Name+" whole_row WHERE strpos(lower(whole_row::text), lower($1)) > 0", w).Scan(&n); err != nil {
				p.t.Fatal(t.Name, err)
			}
			if n > 0 && !slices.Contains(all, t.Name) {
				all = append(all, t.Name)
			}
		}
	}
	return all
}

// overdue is what a week later looks like.
func (p *place) overdue(who *somebody) {
	p.t.Helper()
	p.put("UPDATE accounts.accounts SET leaves_at = now() - interval '1 minute' WHERE id = $1 AND leaves_at IS NOT NULL", who.id)
	if err := p.app.who.Tidy(context.Background()); err != nil {
		p.t.Fatal(err)
	}
}

// fill has one do and own something of everything, and have to do with the other one in every way there is.
func (p *place) fill(ann, ben *somebody, idea string) {
	p.t.Helper()
	ann.befriend(ben)
	ann.ask(http.StatusNoContent, "PUT", "/api/keys/"+ben.id, nil, nil)
	ben.ask(http.StatusNoContent, "PUT", "/api/keys/"+ann.id, nil, nil)
	ann.ask(http.StatusCreated, "POST", "/api/layouts", map[string]any{"name": "The one of " + ann.me().Name, "data": map[string]any{"added": []any{}, "moved": map[string]any{}, "removed": []any{}}}, nil)
	ann.ask(http.StatusNoContent, "POST", "/api/ideas", map[string]any{"place": "yours", "idea": idea}, nil)
	p.put("INSERT INTO space.outposts (site, body, lat, lon, name, account, modules) VALUES ('site of ' || $1::text, 'moon', 1, 2, 'Base', $1::uuid, '[]')", ann.id)
	p.put("INSERT INTO space.finds (id, account) VALUES ('find of ' || $1::text, $1::uuid)", ann.id)
	p.put("INSERT INTO story.receipts (id, account, change, had, paid) VALUES ($1, $2, -5, 200, true)", secret.ID(), ann.id)
}

func TestSomebodyDeletesTheirAccount(t *testing.T) {
	aside(t)
	c := conf(t)
	c.Open, c.Admin = true, "host@example.com"
	var mail chan string
	c.SMTP, mail = letterbox(t)
	c.MailFrom = "Exoverse <noreply@example.com>"
	p := start(t, c)
	host := p.enter("Host")
	p.put("UPDATE accounts.accounts SET host = true WHERE id = $1", host.id)
	ann, ben, cleo := p.signUp("Ann"), p.signUp("Ben"), p.signUp("Cleo")
	house := ann.bring(0)
	ben.settle(2, 0)
	p.fill(ann, ben, "a tunnel of ann")
	cleo.settle(4, 0)
	p.fill(cleo, ben, "a tunnel of cleo")
	ann.types(http.StatusOK, "", "/w Ben a word from ann")
	ben.types(http.StatusOK, "", "/w Ann a word for ann")
	ben.types(http.StatusOK, "friends", "a word to all")
	ben.types(http.StatusOK, "", "/report Ann what she said")
	ann.types(http.StatusOK, "", "/report Ben what he said")
	phone, _ := p.signIn("Ann")
	app := p.introduce("App", home)
	token := app.in(ann)
	p.works(token.Access, true)
	link := ann.link()

	// not without the password, and nothing has happened then
	ann.ask(http.StatusForbidden, "POST", "/api/me/leave", map[string]string{"word": "Ann"}, nil)
	ann.ask(http.StatusForbidden, "POST", "/api/me/leave", map[string]string{"word": ""}, nil)
	p.works(token.Access, true)
	var out struct{ Until int64 }
	ann.ask(http.StatusOK, "POST", "/api/me/leave", map[string]string{"word": said + " A"}, &out)
	if in := time.Until(time.UnixMilli(out.Until)); in < 6*24*time.Hour || in > 8*24*time.Hour {
		t.Errorf("it goes in %v", in)
	}
	for l := ""; !strings.Contains(l, "will be deleted"); {
		select {
		case l = <-mail:
		case <-time.After(10 * time.Second):
			t.Fatal("no letter says so")
		}
	}
	// every way in has ended, and everything is still there
	ann.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
	phone.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
	soon(t, "the app is out", func() bool { status, _, _ := p.tools(token.Access); return status == http.StatusUnauthorized })
	cleo.ask(http.StatusGone, "POST", "/api/invitation", map[string]string{"code": link}, nil)
	if err := p.app.who.Tidy(context.Background()); err != nil {
		t.Fatal(err)
	}
	if ben.sees(ann).Tie != social.Friend {
		t.Error("they are friends no more, on the first day")
	}

	// whoever comes back keeps it
	back, say := p.signIn("Ann")
	if !strings.Contains(say, "stays") {
		t.Errorf("the page is told %q", say)
	}
	p.overdue(ann)
	back.ask(http.StatusOK, "GET", "/api/blueprints/"+house, nil, nil)
	if _, say = p.signIn("Ann"); say != "" {
		t.Errorf("and the next time %q", say)
	}

	// and then for good
	back.ask(http.StatusOK, "POST", "/api/me/leave", map[string]string{"word": said + " A"}, nil)
	p.overdue(ann)
	leftovers := []string{"social.reports"} // the one by Ben, until an admin has seen it
	soon(t, "nothing of her is left", func() bool {
		return slices.Equal(p.where(ann.id, "a tunnel of ann", "ann@example.com", house), leftovers)
	})
	if r := p.post("/api/signin", map[string]string{"who": "Ann", "password": said + " A"}); r.StatusCode != http.StatusUnauthorized {
		t.Error("she comes in", r.StatusCode)
	}
	var reports []social.Report
	host.ask(http.StatusOK, "GET", "/api/reports", nil, &reports)
	if len(reports) != 2 || reports[0].Whom != "somebody who left" || reports[0].Said[0].Text != "a word from ann" || reports[1].Who != "somebody who left" || reports[1].Whom != "Ben" {
		t.Fatalf("the host reads %+v", reports)
	}
	for _, r := range reports {
		host.ask(http.StatusNoContent, "DELETE", "/api/reports/"+r.ID, nil, nil)
	}
	if got := p.where(ann.id, "a word from ann"); len(got) > 0 {
		t.Errorf("after that she is still in %v", got)
	}

	// her lot and her name are free, and the others have all of theirs
	p.signUp("Ann").settle(0, 0)
	for _, l := range ben.heard() {
		if strings.Contains(l, "ann") {
			t.Errorf("he reads %q", l)
		}
	}
	if !slices.ContainsFunc(ben.heard(), func(l string) bool { return strings.Contains(l, "a word to all") }) {
		t.Error("his own words went with her")
	}
	if ben.sees(cleo).Tie != social.Friend || ben.me().Home == nil {
		t.Error("he lost something of his")
	}
	for _, table := range []string{"space.outposts", "space.finds", "story.receipts", "ideas.ideas", "house.layouts", "world.keys"} {
		if !slices.Contains(p.where(cleo.id), table) {
			t.Errorf("nothing of Cleo is left in %s", table)
		}
	}
}

func TestWhoeverRunsAWorldStays(t *testing.T) {
	aside(t)
	c := conf(t)
	c.Open, c.Admin = true, "ada@example.com"
	p := start(t, c)
	ada, guest := p.signUp("Ada"), p.enter("Guest")
	ada.settle(0, 0)
	ada.takeIn(guest)
	word := map[string]string{"word": said + " A"}
	p.put("UPDATE accounts.logins SET confirmed_at = now() WHERE account = $1", ada.id)
	if got := ada.ask(http.StatusForbidden, "POST", "/api/me/leave", word, nil); !strings.Contains(got, "run this world") {
		t.Error("it says", got)
	}
	// also if somebody has written it into the database
	p.put("UPDATE accounts.accounts SET host = true, leaves_at = now() - interval '1 day' WHERE id = $1", ada.id)
	if err := p.app.who.Tidy(context.Background()); err != nil {
		t.Fatal(err)
	}
	ada.ask(http.StatusForbidden, "POST", "/api/me/leave", word, nil)

	// somebody who never had a password says their name, and it is over at once
	guest.ask(http.StatusForbidden, "POST", "/api/me/leave", map[string]string{"word": "Ada"}, nil)
	var out struct{ Until int64 }
	guest.ask(http.StatusOK, "POST", "/api/me/leave", map[string]string{"word": "guest"}, &out)
	if out.Until != 0 {
		t.Error("there is no way back in, but it says there is")
	}
	guest.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
	soon(t, "nothing of the guest is left", func() bool { return len(p.where(guest.id)) == 0 })
	if got := ada.lives().names(); got != "Ada" {
		t.Errorf("there live %s", got)
	}
}

func TestAHomeStaysWithThoseWhoLiveInIt(t *testing.T) {
	aside(t)
	c := conf(t)
	c.Open = true
	p := start(t, c)
	p.enter("Host")
	ann, ben := p.signUp("Ann"), p.signUp("Ben")
	house := ann.bring(0)
	ann.takeIn(ben)
	ann.ask(http.StatusOK, "POST", "/api/me/leave", map[string]string{"word": said + " A"}, nil)
	p.overdue(ann)
	soon(t, "nothing of her is left", func() bool { return len(p.where(ann.id)) == 0 })
	ben.ask(http.StatusOK, "GET", "/api/blueprints/"+house, nil, nil)
	if l := ben.lives(); !l.Mine || l.names() != "Ben" {
		t.Errorf("he lives %+v", l)
	}
}

func TestAFileOfEverythingThereIsAboutSomebody(t *testing.T) {
	aside(t)
	c := conf(t)
	c.Open = true
	p := start(t, c)
	host := p.enter("Host")
	ann, ben := p.signUp("Ann"), p.signUp("Ben")
	ann.bring(0)
	ben.settle(2, 0)
	p.fill(ann, ben, "a tunnel of ann")
	host.settle(4, 0)
	p.fill(host, ben, "a tunnel of the host")
	ann.types(http.StatusOK, "", "/w Ben a word from ann")
	ben.types(http.StatusOK, "", "/w Ann a word from ben")
	ben.types(http.StatusOK, "", "/report Ann ben tells on her")
	ann.types(http.StatusOK, "", "/report Ben ann tells on him")
	app := p.introduce("My app", home)
	token := app.in(ann)
	ann.link()

	var all struct {
		Account struct {
			Username, Email string
			Browsers        []struct{ Name string }
		}
		People struct {
			Friends  []struct{ Username string }
			Written  []struct{ Whom, Text string } `json:"written_in_the_last_day"`
			Reported []struct{ Whom, Why string }
		}
		Apps  struct{ Connected []struct{ Name string } }
		Homes struct {
			Land []struct{ Lot string }
			Keys []string `json:"has_keys_of"`
			Gave []string `json:"gave_their_keys_to"`
		}
		Ideas struct{ Sent []struct{ Idea string } }
		Space struct {
			Outposts []struct{ Name string }
			Finds    []struct{ ID string }
		}
		Story struct {
			Now      jsontext.Value
			Payments []struct{ Change int }
		}
		Houses []struct {
			Name      string
			Lived     bool           `json:"lives_in_it"`
			At        jsontext.Value `json:"stands_at"`
			File      jsontext.Value
			Furniture []struct{ Name string }
		}
	}
	raw := ann.ask(http.StatusOK, "GET", "/api/me/data", nil, &all)
	if all.Account.Username != "Ann" || all.Account.Email != "ann@example.com" || len(all.Account.Browsers) != 1 {
		t.Errorf("the account is %+v", all.Account)
	}
	if f := all.People; len(f.Friends) != 1 || f.Friends[0].Username != "Ben" || len(f.Written) != 1 || f.Written[0].Whom != "Ben" || f.Written[0].Text != "a word from ann" || len(f.Reported) != 1 || f.Reported[0].Why != "ann tells on him" {
		t.Errorf("the people are %+v", f)
	}
	if len(all.Apps.Connected) != 1 || all.Apps.Connected[0].Name != "My app" || len(all.Homes.Land) == 0 || len(all.Homes.Keys) != 1 || len(all.Homes.Gave) != 1 || len(all.Ideas.Sent) != 1 || len(all.Space.Outposts) != 1 || len(all.Space.Finds) != 1 || len(all.Story.Payments) != 1 || all.Story.Now == nil {
		t.Errorf("something is missing: %+v", all)
	}
	if h := all.Houses; len(h) != 1 || !h[0].Lived || h[0].At.Kind() != '{' || len(h[0].Furniture) != 1 {
		t.Fatalf("the houses are %+v", h)
	}
	// the file of a home can be brought to any world, as it is
	ben.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"form": all.Houses[0].File, "begun": "new"}, nil)

	// nothing that lets anybody in, and nothing of the others
	hashes, err := database.All[struct{ Hash string }](context.Background(), p.app.db.Q(context.Background()), `SELECT hash FROM accounts.sessions UNION ALL SELECT password FROM accounts.logins UNION ALL SELECT hash FROM accounts.pairings
		UNION ALL SELECT hash FROM accounts.letters UNION ALL SELECT hash FROM agent.tokens`)
	if err != nil || len(hashes) < 8 {
		t.Fatal(len(hashes), err)
	}
	never := []string{"argon2", ann.cookie, ben.cookie, token.Access, token.Refresh, ben.id, host.id, "ben@example.com", "a word from ben", "ben tells on her", "a tunnel of the host"}
	for _, h := range hashes {
		never = append(never, h.Hash)
	}
	for _, n := range never {
		if strings.Contains(raw, n) {
			t.Errorf("it has %q in it", n)
		}
	}
	(&somebody{place: p}).ask(http.StatusUnauthorized, "GET", "/api/me/data", nil, nil)
	// an app that she let in gets none of it
	r, _ := http.NewRequest("GET", p.url+"/api/me/data", nil)
	r.Header.Set("Authorization", "Bearer "+token.Access)
	if got, err := http.DefaultClient.Do(r); err != nil || got.StatusCode != http.StatusUnauthorized {
		t.Error("an app gets", got.StatusCode, err)
	}
}
