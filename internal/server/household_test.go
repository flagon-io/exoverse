package server

import (
	"bytes"
	"context"
	"encoding/json/v2"
	"maps"
	"net/http"
	"reflect"
	"slices"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/secret"
)

// Several players in one home.

type household struct {
	Owner, Name string
	Mine, Own   bool
	Place       int
	Kept        string
	People      []struct{ ID, Name string }
	Asked       []struct{ ID, Name string }
	Links       int
}

func (s *somebody) lives() (h household) {
	s.t.Helper()
	s.ask(http.StatusOK, "GET", "/api/household", nil, &h)
	return
}
func (h household) names() string {
	all := []string{}
	for _, p := range h.People {
		all = append(all, p.Name)
	}
	return strings.Join(all, ", ")
}
func (s *somebody) me() (me Me) {
	s.t.Helper()
	s.ask(http.StatusOK, "GET", "/api/me", nil, &me)
	return
}

// link is the code of one that leads into their home.
func (s *somebody) link() string {
	s.t.Helper()
	var made struct{ Links []struct{ URL string } }
	s.ask(http.StatusCreated, "POST", "/api/household/links", nil, &made)
	_, code, _ := strings.Cut(made.Links[0].URL, "/pair/")
	return code
}

// takeIn has somebody who is here already move in, by being asked.
func (s *somebody) takeIn(who *somebody) {
	s.t.Helper()
	s.ask(http.StatusNoContent, "PUT", "/api/household/asked/"+who.id, nil, nil)
	who.ask(http.StatusNoContent, "POST", "/api/household", map[string]string{"with": s.id}, nil)
}

// bring has them live in a house from a file, that nobody else gets to see inside.
func (s *somebody) bring(house int) (id string) {
	s.t.Helper()
	b := s.brings(formed(s.t, "Family house"))
	s.ask(http.StatusOK, "POST", "/api/settle", map[string]any{"at": along(house), "plan": b.ID, "quarters": 0}, nil)
	return b.ID
}

const said = "a boat full of bees"

func TestSomebodyNewComesByALinkIntoAHome(t *testing.T) {
	aside(t)
	p := start(t, conf(t)) // nobody gets in here without an invitation
	ada := p.enter("Ada")
	ada.ask(http.StatusUnprocessableEntity, "POST", "/api/household/links", nil, nil) // there is no home yet
	ada.ask(http.StatusNoContent, "GET", "/api/blueprints/home", nil, nil)            // and it says so, or a browser would take the starter for theirs
	ada.settle(0, 0)
	code := ada.link()
	if n := ada.lives().Links; n != 1 {
		t.Errorf("%d links are out", n)
	}

	// before anybody says yes it says whose home it is, and nothing about where
	nobody := &somebody{place: p}
	for range 2 {
		if got := strings.TrimSpace(nobody.ask(http.StatusOK, "POST", "/api/invitation", map[string]string{"code": code}, nil)); got != `{"home":"Ada"}` {
			t.Errorf("the link says %s", got)
		}
	}
	in := map[string]string{"name": "Ben", "email": "ben@example.com", "password": said, "invite": code}
	r := p.post("/api/signup", in)
	if r.StatusCode != http.StatusNoContent || len(r.Cookies()) != 1 {
		t.Fatalf("came in with %d", r.StatusCode)
	}
	ben := &somebody{place: p, cookie: r.Cookies()[0].Value}
	me := ben.me()
	ben.id = me.ID
	if me.Home == nil || me.Home.Plot != "house" || me.Household == nil || me.Household.Name != "Ada" || me.Household.Mine || me.Household.Place != 1 {
		t.Fatalf("they live at %+v, %+v", me.Home, me.Household)
	}
	if own := ada.me(); own.Home.At != me.Home.At || own.Household.Stands != me.Household.Stands {
		t.Errorf("one home is at %+v and at %+v", own.Home, me.Home)
	}
	if h := ada.lives(); h.names() != "Ada, Ben" || h.Links != 0 {
		t.Errorf("there live %+v", h)
	}
	// it worked once
	nobody.ask(http.StatusGone, "POST", "/api/invitation", map[string]string{"code": code}, nil)
	in["name"], in["email"] = "Cleo", "cleo@example.com"
	if r := p.post("/api/signup", in); r.StatusCode != http.StatusGone {
		t.Errorf("a link worked twice: %d", r.StatusCode)
	}
	// one that has run out is no good, and neither is one that was taken back
	late := ada.link()
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE accounts.pairings SET expires_at = now() - interval '1 minute' WHERE home IS NOT NULL"); err != nil {
		t.Fatal(err)
	}
	in["invite"] = late
	if r := p.post("/api/signup", in); r.StatusCode != http.StatusGone {
		t.Errorf("a late link let somebody in: %d", r.StatusCode)
	}
	dan := p.enter("Dan")
	dan.ask(http.StatusGone, "POST", "/api/household", map[string]string{"code": late}, nil)
	back := ada.link()
	ada.ask(http.StatusNoContent, "DELETE", "/api/household/links", nil, nil)
	dan.ask(http.StatusGone, "POST", "/api/household", map[string]string{"code": back}, nil)
	// an invitation into the world is none into a home
	var made struct{ Links []struct{ URL string } }
	ada.ask(http.StatusCreated, "POST", "/api/pairings", map[string]bool{"friend": true}, &made)
	_, friend, _ := strings.Cut(made.Links[0].URL, "/pair/")
	dan.ask(http.StatusGone, "POST", "/api/household", map[string]string{"code": friend}, nil)
	if got := strings.TrimSpace(nobody.ask(http.StatusOK, "POST", "/api/invitation", map[string]string{"code": friend}, nil)); got != `{"home":""}` {
		t.Errorf("the other link says %s", got)
	}
	// if whose link it is has moved in with somebody by now, nobody is let in, and no account is left over
	eve := p.enter("Eve")
	eve.settle(3, 0)
	in["invite"] = eve.link()
	ada.takeIn(eve)
	if r := p.post("/api/signup", in); r.StatusCode != http.StatusGone {
		t.Errorf("a link into nobody's home: %d", r.StatusCode)
	}
	dan.ask(http.StatusGone, "POST", "/api/household", map[string]string{"code": in["invite"]}, nil)
}

func TestHousematesShareTheHouseAndNotWhoseItIs(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada, ben, cleo := p.enter("Ada"), p.enter("Ben"), p.enter("Cleo")
	house := ada.bring(0)
	own := ben.bring(2)
	cleo.settle(4, 0)
	places := map[string]any{"house:places": map[string]any{"value": []string{"the pond"}, "at": 10}}
	ben.ask(http.StatusNoContent, "PUT", "/api/me/kept", places, nil)

	// asked, and refused at first
	ben.ask(http.StatusGone, "POST", "/api/household", map[string]string{"with": ada.id}, nil)
	ada.ask(http.StatusNoContent, "PUT", "/api/household/asked/"+ben.id, nil, nil)
	if all := ben.me().Asked; len(all) != 1 || all[0].Name != "Ada" {
		t.Errorf("they were asked by %+v", all)
	}
	if all := ada.lives().Asked; len(all) != 1 || all[0].Name != "Ben" {
		t.Errorf("asked were %+v", all)
	}
	ben.ask(http.StatusNoContent, "DELETE", "/api/household/asks/"+ada.id, nil, nil)
	ben.ask(http.StatusGone, "POST", "/api/household", map[string]string{"with": ada.id}, nil)
	ada.ask(http.StatusConflict, "PUT", "/api/household/asked/"+ben.id, nil, nil) // a no stands for a day
	ben.ask(http.StatusNoContent, "POST", "/api/household", map[string]string{"code": ada.link()}, nil)

	h := ben.lives()
	if h.names() != "Ada, Ben" || h.Mine || !h.Own || h.Kept == "" {
		t.Errorf("they live %+v", h)
	}
	// the same earth around the same house, and what is around it is told from there
	var one, two tile
	ada.ask(http.StatusOK, "GET", "/api/world/0/0", nil, &one)
	ben.ask(http.StatusOK, "GET", "/api/world/0/0", nil, &two)
	if len(one.Plots) == 0 || len(one.Plots) != len(two.Plots) || geo.Dist(one.Plots[0].Outline[0], two.Plots[0].Outline[0]) > 0.01 {
		t.Error("the same street lies differently for the two of them")
	}
	if !slices.ContainsFunc(two.Lots, func(l struct{ ID string }) bool { return l.ID == own }) {
		t.Errorf("their own house is gone: %+v", two.Lots)
	}
	if got := ben.me(); len(got.Kept["house:places"].Value) != 0 {
		t.Errorf("a pin from the old house came along: %s", got.Kept["house:places"].Value)
	}
	var theirs, ours map[string]any
	ada.ask(http.StatusOK, "GET", "/api/blueprints/home", nil, &theirs)
	ben.ask(http.StatusOK, "GET", "/api/blueprints/home", nil, &ours)
	if !reflect.DeepEqual(theirs, ours) || len(ours) == 0 {
		t.Error("they see two different houses")
	}

	// one furnishes it, the other goes on, and both see it
	none := map[string]any{"moved": map[string]any{}, "removed": []string{}, "added": []string{}}
	var l struct {
		ID string
		On bool
	}
	ben.ask(http.StatusCreated, "POST", "/api/layouts", map[string]any{"name": "Ours", "data": none}, &l)
	ben.ask(http.StatusNoContent, "PUT", "/api/house", map[string]string{"layout": l.ID}, nil)
	ada.ask(http.StatusOK, "PUT", "/api/layouts/"+l.ID, map[string]any{"revision": 1, "name": "Still ours"}, nil)
	ben.ask(http.StatusConflict, "PUT", "/api/layouts/"+l.ID, map[string]any{"revision": 1, "name": "Mine"}, nil)
	cleo.ask(http.StatusNotFound, "PUT", "/api/layouts/"+l.ID, map[string]any{"revision": 2, "name": "Hers"}, nil)
	for _, who := range []*somebody{ada, ben} {
		if got := who.ask(http.StatusOK, "GET", "/api/layouts", nil, nil); !strings.Contains(got, "Still ours") || !strings.Contains(got, `"on":true`) {
			t.Errorf("the house is furnished by %s", got)
		}
	}
	// a light that one of them turns on is on for the other, and for nobody else
	all, err := p.app.house.States(t.Context(), ada.id)
	if err != nil {
		t.Fatal(err)
	}
	light := slices.Sorted(maps.Keys(all))[slices.IndexFunc(slices.Sorted(maps.Keys(all)), func(id string) bool { return strings.HasPrefix(id, "light") })]
	heard, others := ada.listen(), cleo.listen()
	ben.ask(http.StatusNoContent, "POST", "/api/devices/"+light, map[string]any{"on": true, "level": 37}, nil)
	soon(t, "the other one hears of the light", func() bool {
		select {
		case s := <-heard:
			return strings.Contains(s, light) && strings.Contains(s, "37") && strings.Contains(s, `"states"`) && !strings.Contains(s, "hello")
		default:
			return false
		}
	})
	for len(others) > 0 {
		if s := <-others; strings.Contains(s, "37") {
			t.Errorf("a stranger heard %s", s)
		}
	}
	for who, want := range map[*somebody]bool{ada: true, ben: true, cleo: false} {
		now, err := p.app.house.States(t.Context(), who.id)
		if err != nil {
			t.Fatal(err)
		}
		if is := now[light]["level"] == float64(37); is != want {
			t.Errorf("for %s it is %v", who.me().Name, now[light])
		}
	}

	// what only the owner can do is refused, and says so
	for _, no := range []string{
		ben.ask(http.StatusForbidden, "POST", "/api/settle", map[string]any{"at": along(5), "plan": own, "quarters": 0}, nil),
		ben.ask(http.StatusForbidden, "POST", "/api/household/links", nil, nil),
		ben.ask(http.StatusForbidden, "PUT", "/api/household/asked/"+cleo.id, nil, nil),
		ben.ask(http.StatusForbidden, "DELETE", "/api/household/people/"+ada.id, nil, nil),
	} {
		if !strings.Contains(no, "Ada’s home") {
			t.Errorf("they heard %s", no)
		}
	}
	ben.ask(http.StatusForbidden, "DELETE", "/api/blueprints/"+house, nil, nil)
	ben.outsideOnly(house)
	var on tileHeld
	ben.ask(http.StatusOK, "GET", "/api/world/0/0", nil, &on)
	homes := 0
	for _, held := range on.Held {
		if held.Home {
			homes++
			ben.ask(http.StatusNotFound, "DELETE", "/api/claims/"+held.Plot, nil, nil)
		}
	}
	if homes != 1 {
		t.Errorf("they live on %d lots: %+v", homes, on.Held)
	}
	// their own house isn't theirs to lose by accident
	ben.ask(http.StatusUnprocessableEntity, "DELETE", "/api/claims/"+h.Kept, nil, nil)
	ben.ask(http.StatusUnprocessableEntity, "DELETE", "/api/blueprints/"+own, nil, nil)
	// nobody who has housemates goes and leaves them, and nobody moves in with a housemate
	cleo.ask(http.StatusNoContent, "PUT", "/api/household/asked/"+ada.id, nil, nil)
	ada.ask(http.StatusConflict, "POST", "/api/household", map[string]string{"with": cleo.id}, nil)
	ada.ask(http.StatusUnprocessableEntity, "DELETE", "/api/household/people/"+ada.id, nil, nil)

	// back in their own house, with what was around it, and without the lights of the other one
	ben.ask(http.StatusNoContent, "DELETE", "/api/household/people/"+ben.id, nil, nil)
	if me := ben.me(); me.Home == nil || !me.Household.Mine || !strings.Contains(string(me.Kept["house:places"].Value), "pond") {
		t.Errorf("back home they are %+v, %+v with %s", me.Home, me.Household, me.Kept["house:places"].Value)
	}
	if got := ben.ask(http.StatusOK, "GET", "/api/layouts", nil, nil); strings.Contains(got, "ours") {
		t.Errorf("they took along %s", got)
	}
	ben.settle(6, 0)
}

type tileHeld struct {
	Held []struct {
		Plot string
		Home bool
	}
}

// listen is what the page of somebody hears, from now on.
func (s *somebody) listen() chan string {
	s.t.Helper()
	r, _ := http.NewRequestWithContext(s.t.Context(), "GET", s.url+"/api/stream", nil)
	r.Header.Set("Cookie", "house="+s.cookie)
	stream, err := http.DefaultClient.Do(r)
	if err != nil {
		s.t.Fatal(err)
	}
	s.t.Cleanup(func() { _ = stream.Body.Close() })
	news, hello := make(chan string, 200), make(chan struct{})
	go func() {
		buf := make([]byte, 1<<16)
		first := true
		for {
			n, err := stream.Body.Read(buf)
			// the last words can come together with the end
			if n > 0 {
				news <- string(buf[:n])
				if first {
					close(hello)
					first = false
				}
			}
			if err != nil {
				return
			}
		}
	}()
	<-hello
	return news
}

func TestHousematesComeAlongOrStayWithoutTheOwner(t *testing.T) {
	aside(t)
	c := conf(t)
	p := start(t, c)
	host := p.enter("Host")
	host.settle(7, 0)
	ada, ben, cleo := p.enter("Ada"), p.enter("Ben"), p.enter("Cleo")
	ada.bring(0)
	own := ben.bring(2)
	ada.takeIn(ben)
	ada.takeIn(cleo)
	if _, _, err := p.app.story.Pay(t.Context(), secret.ID(), ben.id, 11_111); err != nil {
		t.Fatal(err)
	}
	money, _, err := p.app.story.Pay(t.Context(), secret.ID(), ben.id, 0)
	if err != nil {
		t.Fatal(err)
	}

	// the owner moves, and everybody comes along
	before := ben.me()
	ada.settle(4, 0)
	after := ben.me()
	if after.Household.Stands == before.Household.Stands || after.Household.Stands != ada.me().Household.Stands || after.Household.Name != "Ada" {
		t.Errorf("they lived %+v and live %+v", before.Household, after.Household)
	}
	host.ask(http.StatusOK, "POST", "/api/settle/try", map[string]any{"at": along(0), "plan": "starter", "quarters": 0}, nil)

	// shown out: whoever has a house is back in it, and whoever has none is asked where they live
	link := ada.link()
	ada.ask(http.StatusNoContent, "DELETE", "/api/household/people/"+cleo.id, nil, nil)
	if me := cleo.me(); me.Home != nil || me.Household != nil {
		t.Errorf("they still live at %+v", me.Home)
	}
	cleo.ask(http.StatusGone, "POST", "/api/household", map[string]string{"code": link}, nil) // and doesn't come back by another way
	cleo.ask(http.StatusNotFound, "GET", "/api/world/0/0", nil, nil)
	ada.ask(http.StatusNotFound, "DELETE", "/api/household/people/"+cleo.id, nil, nil)
	ada.takeIn(cleo)

	// the owner goes for good: the home is that of whoever has lived there longest
	none := map[string]any{"moved": map[string]any{}, "removed": []string{}, "added": []string{}}
	var l struct{ ID string }
	ada.ask(http.StatusCreated, "POST", "/api/layouts", map[string]any{"name": "Ours", "data": none}, &l)
	ada.ask(http.StatusNoContent, "PUT", "/api/house", map[string]string{"layout": l.ID}, nil)
	ben.ask(http.StatusCreated, "POST", "/api/layouts", map[string]any{"name": "Next", "data": none}, nil)
	var all []Somebody
	host.ask(http.StatusOK, "GET", "/api/people", nil, &all)
	for _, s := range all {
		if s.ID == ada.id && s.Heir != ben.id || s.ID == cleo.id && s.With != ada.id {
			t.Errorf("the list says %+v", s)
		}
	}
	// where somebody lives is for those who live there, whoever runs the server
	// and so is where she has put her hatch, once Tilda has given her the lab
	put := map[string]any{"id": "bundle-hatch", "deeds": []any{map[string]any{"do": "hatch", "home": ada.me().Home.Plot, "x": 4, "y": 0.1, "z": -9, "turn": 90}}}
	ada.ask(http.StatusOK, "POST", "/api/me/story", put, nil)
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), `UPDATE story.stories SET story = story || '{"begun": true, "kit": ["cutter"], "done": ["up", "dishes", "plant", "laundry", "trash", "mail", "dryer", "wifi", "hum", "leaves", "blower", "yard"]}' WHERE account = $1`, ada.id); err != nil {
		t.Fatal(err)
	}
	put["id"] = "bundle-hatch-2"
	ada.ask(http.StatusOK, "POST", "/api/me/story", put, nil)
	for who, sees := range map[*somebody]bool{cleo: true, host: false} {
		var list []Somebody
		who.ask(http.StatusOK, "GET", "/api/people", nil, &list)
		for _, s := range list {
			if s.ID == ada.id && (s.Home != nil) != sees {
				t.Errorf("one of them is told that Ada lives at %+v", s.Home)
			}
			if s.ID == ada.id && sees && (s.Home.Hatch == nil || s.Home.Hatch.X != 4 || s.Home.Hatch.Turn != 90) {
				t.Errorf("her hatch is at %+v", s.Home.Hatch)
			}
		}
	}
	before = cleo.me()
	host.ask(http.StatusNoContent, "DELETE", "/api/people/"+ada.id, nil, nil)
	if h := cleo.lives(); h.names() != "Ben, Cleo" || h.Owner != ben.id || !ben.lives().Mine {
		t.Errorf("there live %+v", h)
	}
	if now := cleo.me(); now.Home == nil || now.Home.At != before.Home.At || now.Household.Stands != before.Household.Stands {
		t.Errorf("the house has moved from %+v to %+v", before.Home, now.Home)
	}
	if got := cleo.ask(http.StatusOK, "GET", "/api/layouts", nil, nil); !strings.Contains(got, "Ours") || !strings.Contains(got, "Next") || !strings.Contains(got, `"on":true`) {
		t.Errorf("the furniture is %s", got)
	}
	if left, _, err := p.app.story.Pay(t.Context(), secret.ID(), ben.id, 0); err != nil || left != money {
		t.Errorf("they had $%d and have $%d, %v", money, left, err)
	}
	// nobody has two lots: the house they had before is in their Editor, and the lot under it is free
	if n, err := p.app.world.LotsOf(t.Context(), ben.id); err != nil || n != 1 {
		t.Errorf("they have %d lots, %v", n, err)
	}
	if d := ben.draft(own); d.Home || d.Placed {
		t.Errorf("the house they had before is %+v", d)
	}
	p.enter("Dan").settle(2, 0)
	// a housemate goes for good, and nothing else changes
	host.ask(http.StatusNoContent, "DELETE", "/api/people/"+cleo.id, nil, nil)
	if h := ben.lives(); h.names() != "Ben" {
		t.Errorf("there live %+v", h)
	}
	ben.settle(1, 0)
}
func must[V any](v V, err error) V {
	if err != nil {
		panic(err)
	}
	return v
}

func TestAHomeHoldsOnlySoMany(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada := p.enter("Ada")
	ada.settle(0, 0)
	for i := range 7 {
		if err := p.app.world.MoveInWith(context.Background(), p.enter("Mate "+string(rune('A'+i))).id, ada.id); err != nil {
			t.Fatal(err)
		}
	}
	ada.ask(http.StatusConflict, "POST", "/api/household/links", nil, nil)
	late := p.enter("Late")
	ada.ask(http.StatusNoContent, "PUT", "/api/household/asked/"+late.id, nil, nil)
	late.ask(http.StatusConflict, "POST", "/api/household", map[string]string{"with": ada.id}, nil)
	// a no because it is full is not the last word
	if len(late.me().Asked) != 1 {
		t.Error("the question is gone")
	}
}

func TestHousematesAreInASavedWorld(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ben := p.enter("Host"), p.enter("Ben")
	host.settle(0, 0)
	ben.settle(2, 0)
	if inParts {
		unsaved(host)
		return
	}
	save := func() (out map[string]any) {
		host.ask(http.StatusOK, "GET", "/api/save", nil, &out)
		delete(out, "saved")
		return
	}
	old := save()
	ben.ask(http.StatusNoContent, "PUT", "/api/me/kept", map[string]any{"house:places": map[string]any{"value": []string{"the pond"}, "at": 10}}, nil)
	host.takeIn(ben)
	with := save()
	// one in which everybody lives by themselves
	host.ask(http.StatusNoContent, "PUT", "/api/save", old, nil)
	if h := ben.lives(); !h.Mine || h.names() != "Ben" {
		t.Errorf("in the old world they live %+v", h)
	}
	host.ask(http.StatusNoContent, "PUT", "/api/save", with, nil)
	if h := ben.lives(); h.Mine || h.names() != "Host, Ben" || !h.Own {
		t.Errorf("in the new one they live %+v", h)
	}
	ben.ask(http.StatusNoContent, "DELETE", "/api/household/people/"+ben.id, nil, nil)
	if got := ben.me(); !strings.Contains(string(got.Kept["house:places"].Value), "pond") {
		t.Error("what they left at their own house is gone")
	}
	// nobody lives with somebody who has no home
	with["housemates"].([]any)[0].(map[string]any)["owner"] = "nobody"
	host.ask(http.StatusUnprocessableEntity, "PUT", "/api/save", with, nil)
}

// The home fills up between the look whether there is room and moving in. They are in the world all the same, and are told.
func TestAHomeThatFillsUpAtThatVeryMoment(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada := p.enter("Ada")
	ada.settle(0, 0)
	for i := range 6 {
		if err := p.app.world.MoveInWith(t.Context(), p.enter("Mate "+string(rune('A'+i))).id, ada.id); err != nil {
			t.Fatal(err)
		}
	}
	code, last := ada.link(), p.enter("Quick")
	for _, sql := range []string{
		"CREATE FUNCTION public.quick() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN INSERT INTO world.housemates (account, owner, aside) VALUES ('" + last.id + "', '" + ada.id + "', '{}'); RETURN NEW; END $$",
		"CREATE TRIGGER quick AFTER INSERT ON accounts.owed FOR EACH ROW WHEN (NEW.what = 'join') EXECUTE FUNCTION public.quick()",
	} {
		if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), sql); err != nil {
			t.Fatal(err)
		}
	}
	raw, _ := json.Marshal(map[string]string{"name": "Ben", "email": "ben@example.com", "password": said, "invite": code})
	r, err := http.Post(p.url+"/api/signup", "application/json", bytes.NewReader(raw))
	if err != nil {
		t.Fatal(err)
	}
	defer r.Body.Close()
	var out struct {
		Say string `json:"say"`
	}
	if err := json.UnmarshalRead(r.Body, &out); r.StatusCode != http.StatusOK || err != nil || len(r.Cookies()) != 1 {
		t.Fatalf("came in with %d, %v", r.StatusCode, err)
	}
	if !strings.HasPrefix(out.Say, "That home is full") || !strings.Contains(out.Say, "account") {
		t.Errorf("they are told %q", out.Say)
	}
	ben := &somebody{place: p, cookie: r.Cookies()[0].Value}
	if me := ben.me(); me.Name != "Ben" || me.Household != nil {
		t.Errorf("they are %q, and live with %+v", me.Name, me.Household)
	}
	if h := ada.lives(); strings.Contains(h.names(), "Ben") {
		t.Errorf("there live %s", h.names())
	}
}
