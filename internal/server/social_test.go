package server

import (
	"fmt"
	"net/http"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/social"
)

// Who has to do with whom, what they say, and who looks after it.

func (s *somebody) sees(who *somebody) Somebody {
	s.t.Helper()
	var all []Somebody
	s.ask(http.StatusOK, "GET", "/api/people", nil, &all)
	if i := slices.IndexFunc(all, func(p Somebody) bool { return p.ID == who.id }); i >= 0 {
		return all[i]
	}
	return Somebody{}
}

// finds is what they get for a username that they typed.
func (s *somebody) finds(name string) (one Somebody) {
	s.t.Helper()
	s.ask(http.StatusOK, "GET", "/api/people?name="+name, nil, &one)
	return
}
func (s *somebody) befriend(who *somebody) {
	s.t.Helper()
	s.ask(http.StatusOK, "PUT", "/api/friends/"+who.id, nil, nil)
	if got := who.ask(http.StatusOK, "PUT", "/api/friends/"+s.id, nil, nil); !strings.Contains(got, "true") {
		s.t.Fatalf("two who ask each other are no friends: %s", got)
	}
}

// types is a line in the chat, in any words, and what comes of it. The limit on them is not what most tests are about.
func (s *somebody) types(want int, to, text string) (out social.Answer) {
	s.t.Helper()
	s.calm()
	line := map[string]string{"to": to, "text": text}
	if want != http.StatusOK {
		return social.Answer{Say: []string{s.ask(want, "POST", "/api/chat", line, nil)}}
	}
	s.ask(want, "POST", "/api/chat", line, &out)
	return out
}

// outsideOnly is a home they have no key to: they get the walls and the roof, and nothing of what is in there.
func (s *somebody) outsideOnly(home string) {
	s.t.Helper()
	var plan struct {
		Name   string `json:"name"`
		Floors map[string]struct {
			Things []any `json:"things"`
			Stairs []any `json:"stairs"`
		} `json:"floors"`
	}
	s.ask(http.StatusOK, "GET", "/api/blueprints/"+home, nil, &plan)
	if plan.Name != "A home" || len(plan.Floors) == 0 {
		s.t.Errorf("they are told that it is %q, with %d floors", plan.Name, len(plan.Floors))
	}
	for name, f := range plan.Floors {
		if len(f.Things) > 0 || len(f.Stairs) > 0 {
			s.t.Errorf("%s: they are told of %d things and %d stairs inside", name, len(f.Things), len(f.Stairs))
		}
	}
}

// calm forgets how often they said something.
func (p *place) calm() {
	p.t.Helper()
	if _, err := p.app.db.Q(p.t.Context()).Exec(p.t.Context(), "DELETE FROM accounts.tries"); err != nil {
		p.t.Fatal(err)
	}
}
func (s *somebody) heard() (out []string) {
	s.t.Helper()
	var chat struct{ Said []social.Line }
	s.ask(http.StatusOK, "GET", "/api/chat", nil, &chat)
	for _, l := range chat.Said {
		out = append(out, l.Name+" "+l.To+" "+l.Text)
	}
	return
}
func (s *somebody) commands() (out []string) {
	s.t.Helper()
	var chat struct{ Commands []social.Command }
	s.ask(http.StatusOK, "GET", "/api/chat", nil, &chat)
	for _, c := range chat.Commands {
		out = append(out, c.Name)
	}
	return
}

// waits is for a line of news that has all of these in it.
func waits(t *testing.T, news chan string, parts ...string) string {
	t.Helper()
	late := time.After(10 * time.Second)
	all := ""
	for {
		select {
		case s := <-news:
			all += s
			for l := range strings.SplitSeq(s, "\n") {
				if !slices.ContainsFunc(parts, func(p string) bool { return !strings.Contains(l, p) }) {
					return l
				}
			}
		case <-late:
			t.Fatalf("never heard %q in\n%s", parts, all)
		}
	}
}

// quiet fails if any of this is in what a page heard so far.
func quiet(t *testing.T, news chan string, never string) {
	t.Helper()
	for end := time.After(300 * time.Millisecond); ; {
		select {
		case s := <-news:
			if strings.Contains(s, never) {
				t.Errorf("they heard %s", s)
			}
		case <-end:
			return
		}
	}
}

// Nobody is handed a list of who plays here. Whoever wants to be friends types a username, whether the other one is there or not.
func TestFriendsAreFoundByTheirUsername(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ann, ben := p.enter("Host"), p.enter("Ann"), p.enter("Ben")
	for _, who := range []*somebody{host, ann, ben} {
		var all []Somebody
		if who.ask(http.StatusOK, "GET", "/api/people", nil, &all); len(all) != 1 || all[0].ID != who.id {
			t.Errorf("without any friends the list has %d on it", len(all))
		}
	}
	if s := ben.finds("ann"); s.ID != ann.id || s.Tie != "" || s.At != nil || s.Home != nil {
		t.Errorf("her username finds %+v", s)
	}
	ben.ask(http.StatusNotFound, "POST", "/api/friends", map[string]string{"name": "Nobody"}, nil)
	ben.ask(http.StatusUnprocessableEntity, "POST", "/api/friends", map[string]string{"name": "Ben"}, nil)
	ben.ask(http.StatusOK, "POST", "/api/friends", map[string]string{"name": " @ann "}, nil)
	if ben.sees(ann).Tie != social.Asked || ann.sees(ben).Tie != social.Asks {
		t.Error("nobody was asked")
	}
	var now struct{ Friends bool }
	if ann.ask(http.StatusOK, "POST", "/api/friends", map[string]string{"name": "Ben"}, &now); !now.Friends || ben.sees(ann).Tie != social.Friend {
		t.Error("two who ask each other are no friends")
	}
	// standing next to somebody shows what they look like, and who they are
	var faces []Face
	if ben.ask(http.StatusOK, "GET", "/api/faces?who="+host.id+","+ann.id+",nonsense", nil, &faces); len(faces) != 2 || !faces[0].Host {
		t.Errorf("the faces are %+v", faces)
	}
	// whoever is blocked finds nobody, and can ask without learning why there is no answer
	host.ask(http.StatusNoContent, "PUT", "/api/blocks/"+ben.id, nil, nil)
	ben.ask(http.StatusNotFound, "GET", "/api/people?name=Host", nil, nil)
	if ben.ask(http.StatusOK, "GET", "/api/faces?who="+host.id, nil, &faces); len(faces) != 0 {
		t.Error("they still see the face of whoever blocked them")
	}
	ben.ask(http.StatusOK, "POST", "/api/friends", map[string]string{"name": "Host"}, nil)
	if host.sees(ben).Tie != social.Blocked || host.finds("Ben").Tie != social.Blocked {
		t.Error("whom one blocked can't be found again")
	}
}

func TestWhoSeesWhereSomebodyIs(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ann, ben, cleo := p.enter("Host"), p.enter("Ann"), p.enter("Ben"), p.enter("Cleo")
	host.settle(0, 0)
	ann.settle(2, 0)
	ben.settle(4, 0)
	cleo.settle(6, 0)
	at := ann.play()
	at.stand(t, 0)
	soon(t, "Ann is there", func() bool { s := ann.sees(ann); return s.At != nil && s.At.Spot != nil })

	knows := func(who *somebody, want bool) {
		t.Helper()
		s := who.sees(ann)
		if (s.At != nil && s.At.Spot != nil) != want || (s.Home != nil) != want {
			t.Errorf("they see her at %v and her home at %v, want %v", s.At, s.Home, want)
		}
		var on tile
		who.ask(http.StatusOK, "GET", "/api/world/0/0", nil, &on)
		if len(on.Held) == 0 {
			t.Error("no lot is taken")
		}
		if named := slices.ContainsFunc(on.Held, func(h struct {
			Plot, Name string
			Since      int64
		}) bool {
			return h.Name == "Ann"
		}); named != want {
			t.Errorf("the sign on her lot has her name: %v, want %v", named, want)
		}
	}
	// the host is an admin and no friend: that isn't theirs to know either
	knows(host, false)
	knows(ben, false)
	// asking is not enough, in neither direction
	ben.ask(http.StatusOK, "PUT", "/api/friends/"+ann.id, nil, nil)
	knows(ben, false)
	if ben.sees(ann).Tie != social.Asked || ann.sees(ben).Tie != social.Asks || ann.sees(ben).Home != nil {
		t.Error("the list doesn't say who asked whom")
	}
	// and nor is being friends: he is told that she plays, and no more
	ann.ask(http.StatusOK, "PUT", "/api/friends/"+ben.id, nil, nil)
	knows(ben, false)
	if s := ben.sees(ann); s.Tie != social.Friend || s.At == nil {
		t.Errorf("they are friends, and he sees %+v", s)
	}
	// it takes a key, which says nothing of where he lives himself
	ann.ask(http.StatusNoContent, "PUT", "/api/keys/"+ben.id, nil, nil)
	knows(ben, true)
	knows(cleo, false)
	if ann.sees(ben).Home != nil {
		t.Error("she gave him a key, and is told where he lives")
	}
	// somebody who lives with Ann is no friend of Ben: a key to the home doesn't tell him who else lives there
	ann.takeIn(cleo)
	if cleo.sees(ann).At == nil || ann.sees(cleo).Home == nil {
		t.Error("those who live together don't know where the other one is")
	}
	if s := ben.finds("Cleo"); s.Home != nil || s.With != "" {
		t.Errorf("a friend of a friend is shown: %+v", s)
	}
	// once they are friends it does
	ben.befriend(cleo)
	if s := ben.sees(cleo); s.Home == nil || s.With != ann.id {
		t.Errorf("whoever has a key doesn't see that a friend lives there too: %+v", s)
	}
	// and a friend who lives with somebody else doesn't give that home away
	host.befriend(cleo)
	if s := host.sees(cleo); s.Home != nil || s.With != "" || s.Tie != social.Friend {
		t.Errorf("the home of Ann is given away by who lives there: %+v", s)
	}
	ann.ask(http.StatusNoContent, "DELETE", "/api/keys/"+ben.id, nil, nil)
	knows(ben, false)
	if s := ben.sees(cleo); s.Home != nil || s.With != "" {
		t.Errorf("without a key he still knows where his other friend lives: %+v", s)
	}
	ann.ask(http.StatusNoContent, "PUT", "/api/keys/"+ben.id, nil, nil)
	knows(ben, true)
	// friends no more, and the key is gone as well
	ben.ask(http.StatusNoContent, "DELETE", "/api/friends/"+ann.id, nil, nil)
	knows(ben, false)
	ben.ask(http.StatusNotFound, "DELETE", "/api/friends/"+ann.id, nil, nil)
}

func TestSomebodySaysNoToAFriend(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ann, ben := p.enter("Ann"), p.enter("Ben")
	ben.ask(http.StatusUnprocessableEntity, "PUT", "/api/friends/"+ben.id, nil, nil)
	ben.ask(http.StatusNotFound, "PUT", "/api/friends/nobody", nil, nil)
	news := ann.listen()
	ben.ask(http.StatusOK, "PUT", "/api/friends/"+ann.id, nil, nil)
	waits(t, news, "Ben would like to be your friend")
	ann.ask(http.StatusNoContent, "DELETE", "/api/friends/"+ben.id, nil, nil)
	// he isn't told, and asking again is silent for a day
	if ben.sees(ann).Tie != social.Asked || ann.sees(ben).Tie != "" {
		t.Error("a no is told, or not kept")
	}
	ben.ask(http.StatusOK, "PUT", "/api/friends/"+ann.id, nil, nil)
	quiet(t, news, "would like")
	if ann.sees(ben).Tie != "" {
		t.Error("asked again at once")
	}
	if got := ann.ask(http.StatusOK, "PUT", "/api/friends/"+ben.id, nil, nil); !strings.Contains(got, "true") {
		t.Error("she can't change her mind")
	}
	ben.ask(http.StatusConflict, "PUT", "/api/friends/"+ann.id, nil, nil)
}

func TestAskingToBeFriendsCanBeTakenBackAndRunsOut(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ann, ben := p.enter("Ann"), p.enter("Ben")
	ask := func(from, to *somebody) { from.ask(http.StatusOK, "PUT", "/api/friends/"+to.id, nil, nil) }
	back := func(from, to *somebody, want int) { from.ask(want, "DELETE", "/api/friends/"+to.id, nil, nil) }
	days := func(n int) {
		if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE social.friends SET created_at = created_at - make_interval(days => $1)", n); err != nil {
			t.Fatal(err)
		}
	}
	tie := func(when string, his, hers social.Tie) {
		t.Helper()
		if a, b := ben.sees(ann), ann.sees(ben); a.Tie != his || b.Tie != hers || (a.Asked != nil) != (his != "") || (b.Asked != nil) != (hers != "") {
			t.Errorf("%s he sees %q (%v), and she %q (%v)", when, a.Tie, a.Asked, b.Tie, b.Asked)
		}
	}
	news := ann.listen()
	ask(ben, ann)
	waits(t, news, "would like to be your friend")
	tie("asked,", social.Asked, social.Asks)
	if a := ben.sees(ann).Asked; time.Duration(a.Until-a.At)*time.Millisecond != 14*24*time.Hour {
		t.Errorf("it stands until %+v", a)
	}
	back(ben, ann, http.StatusNoContent)
	tie("taken back,", "", "")
	back(ben, ann, http.StatusNotFound)

	// after a no he can take it back just the same. It doesn't get him around the no, and doesn't tell him of it
	ask(ben, ann)
	waits(t, news, "would like to be your friend")
	back(ann, ben, http.StatusNoContent)
	tie("after a no", social.Asked, "")
	back(ben, ann, http.StatusNoContent)
	tie("after a no, taken back,", "", "")
	ask(ben, ann)
	quiet(t, news, "would like")
	tie("asked again after a no,", social.Asked, "")
	back(ben, ann, http.StatusNoContent)
	// what was taken back is no yes either
	ask(ann, ben)
	tie("she asks", social.Asks, social.Asked)
	back(ann, ben, http.StatusNoContent)

	// two weeks without an answer, and it is as if nobody had asked
	cleo := p.enter("Cleo")
	ask(cleo, ann)
	waits(t, news, "Cleo would like")
	days(13)
	if cleo.sees(ann).Tie != social.Asked {
		t.Error("it ran out early")
	}
	days(2)
	if cleo.sees(ann).Tie != "" || ann.sees(cleo).Tie != "" {
		t.Error("it never runs out")
	}
	ask(ann, cleo)
	if cleo.sees(ann).Tie != social.Asks {
		t.Error("a question that ran out still counts as a yes")
	}
	back(ann, cleo, http.StatusNoContent)
	ask(cleo, ann)
	waits(t, news, "Cleo would like")
	days(15)
	if err := p.app.social.Tidy(t.Context()); err != nil {
		t.Fatal(err)
	}
	var left int
	if err := p.app.db.Q(t.Context()).QueryRow(t.Context(), "SELECT count(*) FROM social.friends").Scan(&left); err != nil || left != 0 {
		t.Errorf("%d are left, %v", left, err)
	}
}

func TestBlockedPeopleHaveNothingToDoWithEachOther(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	p.meets(0)
	ann, ben := p.enter("Ann"), p.enter("Ben")
	ann.settle(0, 0)
	ben.settle(2, 0)
	ann.befriend(ben)
	ann.ask(http.StatusNoContent, "PUT", "/api/keys/"+ben.id, nil, nil)
	a, b := ann.play(), ben.play()
	a.stand(t, 0)
	b.stand(t, 0)
	is := func(kind, of string) func(map[string]any) bool {
		return func(m map[string]any) bool {
			return m["kind"] == kind && (m["name"] == of || of == "")
		}
	}
	a.hear(t, "Ben", is("here", "Ben"))
	b.hear(t, "Ann", is("here", "Ann"))
	ben.types(http.StatusOK, "near", "hello over there")
	if got := ann.heard(); !slices.Equal(got, []string{"Ben near hello over there"}) {
		t.Errorf("Ann heard %q", got)
	}

	ann.types(http.StatusOK, "near", "/block Ben")
	a.hear(t, "that Ben is gone", is("gone", ""))
	b.hear(t, "that Ann is gone", is("gone", ""))
	if s := ben.sees(ann); s.Tie != "" || s.At != nil || s.Home != nil {
		t.Errorf("Ben still sees %+v", s)
	}
	if ann.sees(ben).Tie != social.Blocked {
		t.Error("Ann can't find whom she blocked")
	}
	if got := ann.heard(); len(got) > 0 {
		t.Errorf("what he said is still there: %q", got)
	}
	var keys struct{ Mine, Given []struct{ ID string } }
	ben.ask(http.StatusOK, "GET", "/api/keys", nil, &keys)
	if len(keys.Mine) > 0 {
		t.Error("the key is still on his ring")
	}
	// nothing he does comes through, and nothing tells him why
	news := ann.listen()
	if got := ben.types(http.StatusOK, "", "/whisper Ann are you there?"); got.Said == nil || len(got.Say) > 0 {
		t.Errorf("he is told %+v", got)
	}
	ben.types(http.StatusOK, "near", "anybody?")
	ben.ask(http.StatusOK, "PUT", "/api/friends/"+ann.id, nil, nil)
	quiet(t, news, "said")
	if got := ann.heard(); len(got) > 0 || ann.sees(ben).Tie != social.Blocked {
		t.Errorf("Ann hears %q from somebody she blocked", got)
	}
	// she can't whisper to him either, nor be friends, until she takes it back. A second line of his doesn't get around it
	ann.types(http.StatusConflict, "", "/w Ben hm")
	ann.ask(http.StatusConflict, "PUT", "/api/friends/"+ben.id, nil, nil)
	b2 := ben.play()
	b2.stand(t, 0)
	for end, over := time.After(300*time.Millisecond), false; !over; {
		select {
		case m := <-b2.heard:
			if m["name"] == "Ann" {
				t.Error("a new line shows him Ann")
			}
		case <-end:
			over = true
		}
	}
	ann.types(http.StatusOK, "", "/unblock ben")
	a.stand(t, 0)
	b.stand(t, 0)
	b.hear(t, "Ann again", is("here", "Ann"))
	ann.ask(http.StatusNotFound, "DELETE", "/api/blocks/"+ben.id, nil, nil)
	// whoever lives together can't
	ann.takeIn(ben)
	ann.ask(http.StatusConflict, "PUT", "/api/blocks/"+ben.id, nil, nil)
}

func TestWhatIsSaidIsHeardByWhoeverItIsFor(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	p.meets(0, 3)
	ann, ben, cleo, dan := p.enter("Ann"), p.enter("Ben"), p.enter("Cleo"), p.enter("Dan")
	ann.settle(0, 0)
	ben.settle(1, 0)
	cleo.settle(2, 0)
	ann.types(http.StatusOK, "near", "nobody hears me")
	ann.types(http.StatusOK, "friends", "I have none")
	a, b, c := ann.play(), ben.play(), cleo.play()
	a.stand(t, 0)
	b.stand(t, 0)
	c.stand(t, 3) // in sight, and out of earshot
	soon(t, "everybody is there", func() bool {
		return p.app.play.Playing(ann.id) && p.app.play.Playing(ben.id) && p.app.play.Playing(cleo.id)
	})
	ann.befriend(cleo)
	at, bt, ct, dt := ann.listen(), ben.listen(), cleo.listen(), dan.listen()

	// it is text, whatever it looks like, and on one line
	const odd = `<b onclick="x()">hi</b> & <img src=x>`
	ann.types(http.StatusOK, "near", odd+"\n\u202ethere\x00")
	if got := ben.heard(); !slices.Equal(got, []string{"Ann near " + odd + " there"}) {
		t.Errorf("Ben heard %q", got)
	}
	waits(t, bt, `"kind":"said"`, "Ann")
	waits(t, at, `"kind":"said"`, "Ann")
	ann.types(http.StatusOK, "friends", "for friends")
	waits(t, ct, "for friends")
	ben.types(http.StatusOK, "", "/w ANN for you alone")
	waits(t, at, "for you alone")
	ann.types(http.StatusOK, "", "/r and back")
	waits(t, bt, "and back")
	quiet(t, bt, "for friends")
	quiet(t, ct, "alone")
	quiet(t, dt, "said")
	if got := cleo.heard(); !slices.Equal(got, []string{"Ann friends for friends"}) {
		t.Errorf("Cleo heard %q", got)
	}
	if got := dan.heard(); len(got) > 0 {
		t.Errorf("Dan heard %q", got)
	}
	// who isn't there is only told about friends
	if got := ann.types(http.StatusOK, "", "/w Dan psst"); len(got.Say) > 0 {
		t.Errorf("a stranger learns %q", got.Say)
	}
	ann.befriend(dan)
	if got := ann.types(http.StatusOK, "", "/w Dan psst"); len(got.Say) != 1 {
		t.Error("nobody says that a friend isn't playing")
	}
	if got := strings.Join(ann.types(http.StatusOK, "", "/who").Say, "; "); got != "Friends who play: Cleo; Near you: Ben" {
		t.Errorf("there are %s", got)
	}

	ann.types(http.StatusBadRequest, "near", " \n\u200b ")
	ann.types(http.StatusBadRequest, "near", strings.Repeat("é", 241))
	ann.types(http.StatusOK, "near", strings.Repeat("é", 240))
	ann.types(http.StatusBadRequest, "everybody", "hello world")
	// and not too often, commands included
	p.calm()
	for i := range 8 {
		ann.ask(http.StatusOK, "POST", "/api/chat", map[string]string{"to": "near", "text": fmt.Sprint("line ", i)}, nil)
	}
	if got := ann.ask(http.StatusTooManyRequests, "POST", "/api/chat", map[string]string{"to": "near", "text": "/help"}, nil); !strings.Contains(got, "Not so fast") {
		t.Errorf("she is told %s", got)
	}
	// whoever is alone talks to themselves, and is told so among friends
	eve := p.enter("Eve")
	if got := eve.types(http.StatusOK, "near", "hello me"); got.Said == nil || len(got.Say) > 0 {
		t.Errorf("alone she gets %+v", got)
	}
	if got := eve.types(http.StatusOK, "friends", "anybody?"); got.Said == nil || len(got.Say) != 1 {
		t.Errorf("without friends she gets %+v", got)
	}
	// a day later it is gone
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE social.said SET created_at = now() - interval '25 hours'"); err != nil {
		t.Fatal(err)
	}
	if got := ben.heard(); len(got) > 0 {
		t.Errorf("a day later there is %q", got)
	}
	if err := p.app.social.Tidy(t.Context()); err != nil {
		t.Error(err)
	}
}

func TestAdminsAreMadeAndTheHostStays(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ann, ben := p.enter("Host"), p.enter("Ann"), p.enter("Ben")
	if !host.me().Admin || !host.me().God || ann.me().Admin || ann.me().God {
		t.Fatal("the host is the only one at first")
	}
	// of all this somebody who is no admin does nothing, and isn't even shown it
	for _, c := range []string{"god on", "op Ann", "deop Host", "kick Ben", "ban Ben forever", "unban Ben", "reports", "log", "episode done 1", "chapter done 1", "story Ben"} {
		if got := ann.types(http.StatusForbidden, "", "/"+c); !strings.Contains(got.Say[0], "Only admins") {
			t.Errorf("/%s: %s", c, got.Say[0])
		}
		if name, _, _ := strings.Cut(c, " "); slices.Contains(ann.commands(), name) || !slices.Contains(host.commands(), name) {
			t.Errorf("who may use /%s?", name)
		}
	}
	for _, path := range []string{"/api/log", "/api/reports"} {
		ann.ask(http.StatusForbidden, "GET", path, nil, nil)
	}
	ann.ask(http.StatusForbidden, "DELETE", "/api/reports/x", nil, nil)
	if got := ann.types(http.StatusNotFound, "", "/dance"); !strings.Contains(got.Say[0], "There is no /dance") {
		t.Error(got.Say)
	}
	if strings.Contains(strings.Join(ann.types(http.StatusOK, "", "/help").Say, "\n"), "/op") {
		t.Error("/help tells of what she can't do")
	}
	// and some words of other games are answered, with nothing that gives them away
	if got := ann.types(http.StatusOK, "", "/XYZZY"); got.Say[0] != "Nothing happens" || got.Said != nil {
		t.Errorf("/xyzzy: %+v", got)
	}
	if strings.Contains(strings.Join(ann.types(http.StatusOK, "", "/help").Say, "\n"), "xyzzy") || slices.Contains(ann.commands(), "xyzzy") {
		t.Error("/help tells of /xyzzy")
	}

	news := ann.listen()
	host.types(http.StatusOK, "", "/op Ann")
	waits(t, news, "Host made you an admin")
	// what they say has it from the server that they are one, and what somebody else says never does
	said := func(who *somebody) bool {
		t.Helper()
		got := who.types(http.StatusOK, "near", "I am an admin")
		return got.Said != nil && got.Said.Admin
	}
	if !said(host) || !said(ann) || said(ben) {
		t.Error("the chat doesn't say who is an admin")
	}
	var chat struct{ Said []social.Line }
	ann.ask(http.StatusOK, "GET", "/api/chat", nil, &chat)
	if len(chat.Said) == 0 || slices.ContainsFunc(chat.Said, func(l social.Line) bool { return l.Admin != (l.Name != "Ben") }) {
		t.Errorf("and read again it says %+v", chat.Said)
	}
	if !ann.me().Admin || !ann.me().God || ann.me().Host || !ben.finds("Ann").Admin {
		t.Error("she is no admin")
	}
	ann.types(http.StatusForbidden, "", "/deop Host")
	ann.types(http.StatusForbidden, "", "/kick Host")
	ann.types(http.StatusForbidden, "", "/ban Host forever")
	host.types(http.StatusForbidden, "", "/ban Ann forever")
	host.types(http.StatusUnprocessableEntity, "", "/deop Host")
	if got := ann.types(http.StatusOK, "", "/god on"); got.Do != "god" || got.On == nil || !*got.On {
		t.Errorf("the browser is told %+v", got)
	}
	ann.types(http.StatusOK, "", "/op Ben")
	// what the host alone does stays theirs
	ann.ask(http.StatusForbidden, "GET", "/api/save", nil, nil)
	ben.types(http.StatusOK, "", "/deop Ann")
	ann.types(http.StatusForbidden, "", "/deop Ben")

	var log []struct{ Who, Did, Whom, Note string }
	host.ask(http.StatusOK, "GET", "/api/log", nil, &log)
	var got []string
	for _, l := range slices.Backward(log) {
		got = append(got, strings.TrimSpace(l.Who+" "+l.Did+" "+l.Whom+" "+l.Note))
	}
	if want := []string{"Host op Ann", "Ann god  on", "Ann op Ben", "Ben deop Ann"}; !slices.Equal(got, want) {
		t.Errorf("the log says %q, want %q", got, want)
	}
	// it only grows, whoever asks the database
	for _, sql := range []string{"DELETE FROM accounts.log", "UPDATE accounts.log SET who = 'x'", "TRUNCATE accounts.log"} {
		if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), sql); err == nil {
			t.Errorf("%s went through", sql)
		}
	}
	// nor does a saved world clear it, or make somebody an admin
	if inParts {
		unsaved(host)
		return
	}
	var world map[string]any
	host.ask(http.StatusOK, "GET", "/api/save", nil, &world)
	host.ask(http.StatusNoContent, "PUT", "/api/save", world, nil)
	var after []any
	host.ask(http.StatusOK, "GET", "/api/log", nil, &after)
	if len(after) != len(log)+1 {
		t.Errorf("%d lines are left of %d", len(after), len(log))
	}
	if !ben.me().Admin || ann.me().Admin {
		t.Error("loading a world changed who is an admin")
	}
}

func TestKickedAndBanned(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	p.meets(0)
	host, ann, ben := p.enter("Host"), p.enter("Ann"), p.enter("Ben")
	ann.settle(0, 0)
	ben.settle(1, 0)
	a, b := ann.play(), ben.play()
	a.stand(t, 0)
	b.stand(t, 0)
	b.hear(t, "Ann", func(m map[string]any) bool { return m["name"] == "Ann" })
	news := ann.listen()
	host.types(http.StatusOK, "", "/kick Ann take a break")
	waits(t, news, `"kind":"out"`)
	ends := func(l *line) {
		t.Helper()
		late := time.After(10 * time.Second)
		for {
			select {
			case _, ok := <-l.heard:
				if !ok {
					return
				}
			case <-late:
				t.Fatal("their line stays open")
			}
		}
	}
	ends(a)
	ann.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
	// they may come right back
	again := func() (*somebody, error) {
		c, err := p.app.who.Enter(t.Context(), ann.id, "Test")
		return &somebody{p, c, ann.id}, err
	}
	ann, err := again()
	if err != nil {
		t.Fatal(err)
	}
	host.types(http.StatusBadRequest, "", "/ban Ann")
	host.types(http.StatusBadRequest, "", "/ban Ann soon")
	host.types(http.StatusBadRequest, "", "/ban Ann -3d")
	host.types(http.StatusOK, "", "/ban Ann 2h bees in the pool")
	banned := func(who *somebody) bool {
		var all []struct {
			ID     string `json:"id"`
			Banned bool   `json:"banned"`
		}
		all = append(all, struct {
			ID     string `json:"id"`
			Banned bool   `json:"banned"`
		}{})
		who.ask(http.StatusOK, "GET", "/api/people?name=Ann", nil, &all[0])
		return slices.ContainsFunc(all, func(p struct {
			ID     string `json:"id"`
			Banned bool   `json:"banned"`
		}) bool {
			return p.ID == ann.id && p.Banned
		})
	}
	if !banned(host) || banned(ben) {
		t.Error("that somebody is banned is for admins to know, and for nobody else")
	}
	ann.ask(http.StatusUnauthorized, "GET", "/api/me", nil, nil)
	if _, err := again(); err == nil || !strings.Contains(err.Error(), "bees in the pool") || !strings.Contains(err.Error(), "until") {
		t.Errorf("at the door they hear %v", err)
	}
	host.types(http.StatusOK, "", "/unban Ann")
	host.types(http.StatusConflict, "", "/unban Ann")
	if _, err := again(); err != nil {
		t.Error(err)
	}
	// one that is over lets them in by itself
	host.types(http.StatusOK, "", "/ban Ann forever")
	if _, err := again(); err == nil {
		t.Error("banned for good, and in")
	}
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE accounts.bans SET until = now() - interval '1 second'"); err != nil {
		t.Fatal(err)
	}
	if _, err := again(); err != nil {
		t.Error(err)
	}
}

func TestAReportHasWhatWasHeard(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ann, ben, cleo := p.enter("Host"), p.enter("Ann"), p.enter("Ben"), p.enter("Cleo")
	ben.types(http.StatusOK, "", "/w Ann your roof is ugly")
	ben.types(http.StatusOK, "", "/w Cleo a secret")
	ann.types(http.StatusBadRequest, "", "/report Ben")
	news := host.listen()
	ann.types(http.StatusOK, "", "/report Ben rude about my roof")
	waits(t, news, "Ann reported Ben")
	cleo.ask(http.StatusForbidden, "GET", "/api/reports", nil, nil)
	var all []social.Report
	host.ask(http.StatusOK, "GET", "/api/reports", nil, &all)
	if len(all) != 1 || all[0].Who != "Ann" || all[0].Whom != "Ben" || all[0].Of != ben.id || len(all[0].Said) != 1 || all[0].Said[0].Text != "your roof is ugly" {
		t.Fatalf("the host reads %+v", all)
	}
	host.ask(http.StatusNoContent, "DELETE", "/api/reports/"+all[0].ID, nil, nil)
	host.ask(http.StatusNotFound, "DELETE", "/api/reports/"+all[0].ID, nil, nil)
	if got := host.types(http.StatusOK, "", "/reports"); got.Say[0] != "Nothing is open" {
		t.Error(got.Say)
	}
}

func TestAKeyOpensAHome(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ann, ben := p.enter("Host"), p.enter("Ann"), p.enter("Ben")
	home := ann.bring(0)
	ben.settle(2, 0)
	host.settle(4, 0)
	sees := func(who *somebody, want bool) {
		t.Helper()
		var plan struct {
			Name   string `json:"name"`
			Floors map[string]struct {
				Things []any `json:"things"`
			} `json:"floors"`
		}
		who.ask(http.StatusOK, "GET", "/api/blueprints/"+home, nil, &plan)
		if in := len(plan.Floors["main"].Things) > 0; in != want || (plan.Name == "A home") == want {
			t.Errorf("they are told what is inside: %v, want %v; it is called %s", in, want, plan.Name)
		}
		var on struct {
			Lots []struct {
				ID   string `json:"id"`
				Shut bool   `json:"shut"`
			} `json:"lots"`
		}
		who.ask(http.StatusOK, "GET", "/api/world/0/0", nil, &on)
		// from the street everybody sees the house that was built there
		if i := slices.IndexFunc(on.Lots, func(l struct {
			ID   string `json:"id"`
			Shut bool   `json:"shut"`
		}) bool {
			return l.ID == home
		}); i < 0 || on.Lots[i].Shut == want {
			t.Errorf("open to them: want %v, and the street says %+v", want, on.Lots)
		}
	}
	sees(ben, false)
	ann.ask(http.StatusForbidden, "PUT", "/api/keys/"+ben.id, nil, nil)
	ann.befriend(ben)
	sees(ben, false) // a friend isn't told what is inside, nor whose it is
	ann.ask(http.StatusNoContent, "PUT", "/api/keys/"+ben.id, nil, nil)
	sees(ben, true)
	sees(host, true) // whoever runs this world needs none
	var keys struct{ Mine, Given []struct{ ID, Name string } }
	ben.ask(http.StatusOK, "GET", "/api/keys", nil, &keys)
	if len(keys.Mine) != 1 || keys.Mine[0].Name != "Ann" || len(keys.Given) > 0 {
		t.Errorf("on his ring there is %+v", keys)
	}
	ann.ask(http.StatusOK, "GET", "/api/keys", nil, &keys)
	if len(keys.Given) != 1 || keys.Given[0].Name != "Ben" {
		t.Errorf("she gave %+v", keys)
	}
	// with a saved world it comes back, and so do friends and who was blocked
	host.ask(http.StatusNoContent, "PUT", "/api/blocks/"+ben.id, nil, nil)
	if !inParts {
		var with map[string]any
		host.ask(http.StatusOK, "GET", "/api/save", nil, &with)
		ann.ask(http.StatusNoContent, "DELETE", "/api/keys/"+ben.id, nil, nil)
		sees(ben, false)
		ann.ask(http.StatusNoContent, "DELETE", "/api/friends/"+ben.id, nil, nil)
		host.ask(http.StatusNoContent, "DELETE", "/api/blocks/"+ben.id, nil, nil)
		host.ask(http.StatusNoContent, "PUT", "/api/save", with, nil)
	}
	sees(ben, true)
	if ann.sees(ben).Tie != social.Friend || host.sees(ben).Tie != social.Blocked {
		t.Error("the saved world forgot who is friends")
	}
	// dropped from his own ring, and gone with the friendship
	ben.ask(http.StatusNoContent, "DELETE", "/api/keyring/"+ann.id, nil, nil)
	sees(ben, false)
	ann.ask(http.StatusNoContent, "PUT", "/api/keys/"+ben.id, nil, nil)
	ben.ask(http.StatusNoContent, "DELETE", "/api/friends/"+ann.id, nil, nil)
	sees(ben, false)
	ben.ask(http.StatusOK, "GET", "/api/keys", nil, &keys)
	if len(keys.Mine) > 0 {
		t.Error("a key without a friend")
	}
}

func TestAdminsMoveAStoryAndWhatItGivesComesAlong(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ann := p.enter("Host"), p.enter("Ann")
	type story struct {
		Story struct {
			Done []string
			Kit  []string
			Cash int
		}
	}
	of := func(who *somebody) (s story) {
		t.Helper()
		who.ask(http.StatusOK, "GET", "/api/me/story", nil, &s)
		return s
	}
	was, news := of(ann), ann.listen()
	if got := host.types(http.StatusOK, "", "/chapter Ann done 1"); !strings.Contains(got.Say[0], "Ann is past “Home”") {
		t.Error(got.Say)
	}
	waits(t, news, "Host moved your story")
	now := of(ann)
	if len(now.Story.Done) == 0 || now.Story.Cash <= was.Story.Cash {
		t.Errorf("it gave %+v", now.Story)
	}
	if len(of(host).Story.Done) != 0 {
		t.Error("it moved the story of the host as well")
	}
	if got := host.types(http.StatusOK, "", "/story Ann"); !strings.Contains(got.Say[0], "Ann is at 7.") {
		t.Error(got.Say)
	}
	host.types(http.StatusOK, "", "/chapter Ann undo home")
	if left := of(ann); len(left.Story.Done) != 0 || left.Story.Cash != was.Story.Cash {
		t.Errorf("it left %+v", left.Story)
	}
	host.types(http.StatusNotFound, "", "/episode Ann start 700")
	host.types(http.StatusBadRequest, "", "/episode Ann dance 7")
	if got := strings.Join(host.types(http.StatusOK, "", "/log").Say, "\n"); !strings.Contains(got, "Ann") {
		t.Error("the log has nothing of it")
	}
	// the same from the page of the story, for oneself
	to := map[string]string{"do": "start", "kind": "episode", "which": "12"}
	host.ask(http.StatusOK, "POST", "/api/me/story/jump", to, nil)
	ann.ask(http.StatusForbidden, "POST", "/api/me/story/jump", to, nil)
}
