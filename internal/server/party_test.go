package server

import (
	"net/http"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/social"
)

func (s *somebody) party() (out social.Party) {
	s.t.Helper()
	s.ask(http.StatusOK, "GET", "/api/party", nil, &out)
	return
}

// with is who is in their party, by name.
func (s *somebody) with() string {
	s.t.Helper()
	var all []string
	p := s.party()
	for _, m := range p.People {
		n := m.Name
		if m.ID == p.Lead {
			n += "!"
		}
		all = append(all, n)
	}
	return strings.Join(all, " ")
}

// invites has somebody in their party, who says yes.
func (s *somebody) invites(who *somebody) {
	s.t.Helper()
	s.calm()
	s.ask(http.StatusNoContent, "PUT", "/api/party/people/"+who.id, nil, nil)
	who.ask(http.StatusNoContent, "PUT", "/api/party/bids/"+s.party().ID, nil, nil)
}

func TestAParty(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ann, ben, cleo, dan := p.enter("Host"), p.enter("Ann"), p.enter("Ben"), p.enter("Cleo"), p.enter("Dan")
	host.settle(0, 0)
	ann.settle(2, 0)
	ben.settle(4, 0)
	cleo.settle(6, 0)
	if got := ann.party(); got.ID != "" || len(got.People)+len(got.Bids) > 0 {
		t.Errorf("out of nothing she is in %+v", got)
	}
	ann.ask(http.StatusNotFound, "DELETE", "/api/party", nil, nil)
	ann.types(http.StatusConflict, "party", "anybody?")
	ann.ask(http.StatusUnprocessableEntity, "PUT", "/api/party/people/"+ann.id, nil, nil)
	ann.ask(http.StatusNotFound, "PUT", "/api/party/people/nobody", nil, nil)
	ben.types(http.StatusNotFound, "", "/join")

	// she asks him, strangers as they are
	bt := ben.listen()
	ann.types(http.StatusOK, "", "/invite ben")
	waits(t, bt, "Ann asks you into a party")
	if got := ann.party(); len(got.People) != 1 || len(got.Asked) != 1 || got.Asked[0].Name != "Ben" {
		t.Errorf("she waits in %+v", got)
	}
	if got := ben.party(); got.ID != "" || len(got.Bids) != 1 || got.Bids[0].By.Name != "Ann" {
		t.Errorf("he is asked by %+v", got)
	}
	ben.types(http.StatusOK, "", "/join")
	if got := ben.with(); got != "Ann! Ben" {
		t.Errorf("they are %s", got)
	}
	ann.ask(http.StatusConflict, "PUT", "/api/party/people/"+ben.id, nil, nil)

	// each knows that the other plays, and nothing of where. Nobody else gets to know even that
	at, bat := ann.play(), ben.play()
	at.stand(t, 0)
	bat.stand(t, 0)
	soon(t, "they know where they are", func() bool { return ann.sees(ben).At != nil && ben.sees(ann).At != nil })
	raw := ben.ask(http.StatusOK, "GET", "/api/party", nil, nil)
	if got := ben.party().People; len(got) != 2 || got[0].At == nil || got[1].At == nil || strings.Count(raw, `"spot"`) != 1 {
		t.Errorf("he may know where he is himself, and hears %s", raw)
	}
	if s := ben.sees(ann); !s.Party || s.Home != nil || s.Tie != "" {
		t.Errorf("he sees %+v", s)
	}
	if s := cleo.sees(ann); s.Party || s.At != nil {
		t.Errorf("a stranger sees %+v", s)
	}

	// what they say to each other is for them
	ct := cleo.listen()
	ann.types(http.StatusOK, "party", "only us")
	waits(t, bt, "only us")
	ben.types(http.StatusOK, "", "/p and me")
	quiet(t, ct, "us")
	if got := ben.heard(); !slices.Equal(got, []string{"Ann party only us", "Ben party and me"}) {
		t.Errorf("he heard %q", got)
	}

	// anybody in it asks others, and whoever leads it can take them out again
	ben.ask(http.StatusNoContent, "PUT", "/api/party/people/"+cleo.id, nil, nil)
	cleo.ask(http.StatusNoContent, "PUT", "/api/party/bids/"+cleo.party().Bids[0].Party, nil, nil)
	if got := cleo.with(); got != "Ann! Ben Cleo" {
		t.Errorf("they are %s", got)
	}
	ben.ask(http.StatusForbidden, "DELETE", "/api/party/people/"+cleo.id, nil, nil)
	ann.ask(http.StatusNoContent, "DELETE", "/api/party/people/"+cleo.id, nil, nil)
	waits(t, ct, "You are out of the party")
	if got := cleo.with(); got != "" {
		t.Errorf("she is still with %s", got)
	}
	ben.ask(http.StatusNoContent, "PUT", "/api/party/people/"+dan.id, nil, nil)
	ann.ask(http.StatusNoContent, "DELETE", "/api/party/people/"+dan.id, nil, nil)
	if got := dan.party().Bids; len(got) > 0 {
		t.Errorf("what was taken back still stands: %+v", got)
	}
	ann.ask(http.StatusNotFound, "DELETE", "/api/party/people/"+dan.id, nil, nil)

	// saying no, and not being asked any more after ten minutes
	ann.ask(http.StatusNoContent, "PUT", "/api/party/people/"+cleo.id, nil, nil)
	cleo.ask(http.StatusNoContent, "DELETE", "/api/party/bids/"+ann.party().ID, nil, nil)
	cleo.types(http.StatusNotFound, "", "/join")
	ann.ask(http.StatusNoContent, "PUT", "/api/party/people/"+cleo.id, nil, nil)
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE social.bids SET created_at = now() - interval '11 minutes'"); err != nil {
		t.Fatal(err)
	}
	cleo.types(http.StatusNotFound, "", "/join")
	if got := ann.party().Asked; len(got) > 0 {
		t.Errorf("still asked: %+v", got)
	}

	// whoever goes into another one leaves the first, and whoever was there the longest leads on
	ann.invites(dan)
	host.invites(ann)
	if a, b := ann.with(), ben.with(); a != "Host! Ann" || b != "Ben! Dan" {
		t.Errorf("they are %s, and %s", a, b)
	}
	// two of whom one goes are no party any more
	dan.types(http.StatusOK, "", "/leave")
	if got := ben.with(); got != "" {
		t.Errorf("he is in a party with %s", got)
	}
	soon(t, "he doesn't know where she is any more", func() bool { return ben.sees(ann).At == nil })
}

func TestAPartyIsNoWayAroundABlock(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ann, ben, cleo := p.enter("Host"), p.enter("Ann"), p.enter("Ben"), p.enter("Cleo")
	for i, who := range []*somebody{host, ann, ben, cleo} {
		who.settle(i*2, 0)
	}
	// he asks and never learns why there is no answer, and she never hears of it
	ann.ask(http.StatusNoContent, "PUT", "/api/blocks/"+ben.id, nil, nil)
	news := ann.listen()
	ben.ask(http.StatusNoContent, "PUT", "/api/party/people/"+ann.id, nil, nil)
	quiet(t, news, "party")
	if got := ann.party().Bids; len(got) > 0 {
		t.Errorf("she is asked: %+v", got)
	}
	if got := ben.party().Asked; len(got) != 1 {
		t.Errorf("he can tell: %+v", got)
	}
	ann.types(http.StatusNotFound, "", "/join")
	ann.ask(http.StatusConflict, "PUT", "/api/party/people/"+ben.id, nil, nil)
	// nor does a third one bring them together without her knowing
	ben.invites(cleo)
	cleo.ask(http.StatusNoContent, "PUT", "/api/party/people/"+ann.id, nil, nil)
	if got := ann.ask(http.StatusConflict, "PUT", "/api/party/bids/"+cleo.party().ID, nil, nil); !strings.Contains(got, "Ben is in it") {
		t.Errorf("she is told %s", got)
	}
	// whoever blocks somebody in their party is out of it, and nobody is asked any more by whoever has gone
	cleo.ask(http.StatusNoContent, "PUT", "/api/blocks/"+ben.id, nil, nil)
	if got := ann.party().Bids; len(got) > 0 {
		t.Errorf("still asked: %+v", got)
	}
	if got := cleo.with() + ben.with(); got != "" {
		t.Errorf("still together: %s", got)
	}
	// he blocked her, and she gets into the same party: neither hears or finds the other
	ann.ask(http.StatusNoContent, "DELETE", "/api/blocks/"+ben.id, nil, nil)
	host.invites(ben)
	host.invites(ann)
	a, b := ann.play(), ben.play()
	a.stand(t, 0)
	b.stand(t, 0)
	soon(t, "they know of each other", func() bool { return ann.sees(ben).At != nil })
	ben.ask(http.StatusNoContent, "PUT", "/api/blocks/"+ann.id, nil, nil)
	if got := ben.with(); got != "" {
		t.Errorf("he is still in it with %s", got)
	}
	if s := ann.sees(ben); s.At != nil || s.Party {
		t.Errorf("she still sees %+v", s)
	}
}

func TestAPartyHasRoomForFive(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host := p.enter("Host")
	var all []*somebody
	for _, n := range []string{"Ann", "Ben", "Cleo", "Dan"} {
		who := p.enter(n)
		host.invites(who)
		all = append(all, who)
	}
	late := p.enter("Late")
	host.ask(http.StatusConflict, "PUT", "/api/party/people/"+late.id, nil, nil)
	// one goes and is asked again while somebody else has taken the place
	all[0].types(http.StatusOK, "", "/leave")
	host.invites(late)
	host.ask(http.StatusConflict, "PUT", "/api/party/people/"+all[0].id, nil, nil)

	// whoever goes for good is out, and so is whoever hasn't played for a while
	dan := all[3]
	host.ask(http.StatusNoContent, "DELETE", "/api/people/"+dan.id, nil, nil)
	if got := host.with(); strings.Contains(got, "Dan") {
		t.Errorf("they are %s", got)
	}
	host.settle(0, 0)
	host.play().stand(t, 0)
	if err := p.app.social.Tidy(t.Context()); err != nil {
		t.Fatal(err)
	}
	if got := host.party().People; len(got) != 4 {
		t.Errorf("there are %d, and nobody has been away for long", len(got))
	}
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE social.members SET away_at = now() - interval '31 minutes' WHERE account <> $1", host.id); err != nil {
		t.Fatal(err)
	}
	if err := p.app.social.Tidy(t.Context()); err != nil {
		t.Fatal(err)
	}
	if got := host.with(); got != "" {
		t.Errorf("still there: %s", got)
	}
	// a new world of the same people begins without any
	host.invites(late)
	var n int
	if err := p.app.db.Q(t.Context()).QueryRow(t.Context(), "SELECT count(*) FROM social.parties").Scan(&n); err != nil || n != 1 {
		t.Errorf("%d parties %v", n, err)
	}
}

// The place is full, and the two are on two servers: a party brings them together, and only them.
func TestAPartyFindsItselfInAFullPlaceAcrossServers(t *testing.T) {
	aside(t)
	c := conf(t)
	c.Open, c.Crowd = true, 2
	x, y := c, c
	cluster(t, &x, &y)
	one, two := alone(t, x), alone(t, y)
	one.meets(0)
	host, ann, ben, cleo := one.enter("Host"), one.enter("Ann"), one.enter("Ben"), one.enter("Cleo")
	all := []*somebody{host, ann, ben, cleo}
	for i, who := range all {
		who.settle(i, 0)
	}
	lines := []*line{host.play(), ann.at(two).play(), ben.play(), cleo.at(two).play()}
	for _, l := range lines {
		l.stand(t, 0)
		time.Sleep(50 * time.Millisecond)
	}
	// two and two
	near := func(who *somebody) []string {
		a, b := one.near(who), two.near(who)
		if !slices.Equal(a, b) {
			return []string{"they don't agree"}
		}
		return a
	}
	soon(t, "the place is there twice", func() bool {
		return !slices.ContainsFunc(all, func(who *somebody) bool { return len(near(who)) != 1 || near(who)[0] == "they don't agree" })
	})
	with := host
	for _, who := range all[1:] {
		if near(host)[0] != who.id {
			with = who
			break
		}
	}
	if s := host.sees(with); s.At != nil {
		t.Error("a stranger is told where somebody is")
	}
	host.befriend(with)
	soon(t, "friends find each other, as there is room", func() bool { return slices.Contains(near(host), with.id) })
	host.ask(http.StatusNoContent, "DELETE", "/api/friends/"+with.id, nil, nil)
	for _, who := range all[1:] {
		host.invites(who)
	}
	soon(t, "all four are together", func() bool {
		return !slices.ContainsFunc(all, func(who *somebody) bool { return len(near(who)) != 3 })
	})
	if s := host.sees(with); s.At == nil || s.At.Apart {
		t.Errorf("he sees them at %+v", s.At)
	}
}
