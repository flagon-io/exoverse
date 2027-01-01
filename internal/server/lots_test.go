package server

import (
	"bytes"
	"encoding/json/v2"
	"net/http"
	"slices"
	"strings"
	"sync"
	"testing"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/world"
)

// lots are the lots of somebody, by their ids.
func (p *place) lots(who *somebody) (all string) {
	p.t.Helper()
	if err := p.app.db.Q(p.t.Context()).QueryRow(p.t.Context(), "SELECT coalesce(string_agg(plot, ' ' ORDER BY plot), '') FROM world.claims WHERE account = $1", who.id).Scan(&all); err != nil {
		p.t.Fatal(err)
	}
	return all
}

// aged has somebody live on their lot for longer than a day.
func (p *place) aged(who *somebody) {
	p.t.Helper()
	if _, err := p.app.db.Q(p.t.Context()).Exec(p.t.Context(), "UPDATE world.claims SET created_at = created_at - interval '25 hours' WHERE account = $1", who.id); err != nil {
		p.t.Fatal(err)
	}
}

// money changes what somebody has, and says how much it was.
func (p *place) money(who *somebody, change int) int {
	p.t.Helper()
	had, ok, err := p.app.story.Pay(p.t.Context(), secret.ID(), who.id, change)
	if err != nil || !ok {
		p.t.Fatalf("no money moved: %d, %v", had, err)
	}
	return had
}

type tried struct {
	Why   string
	Terms struct {
		Price  int
		Leaves bool
	}
}

func (s *somebody) tries(house int, plan string) (out tried) {
	s.t.Helper()
	s.ask(http.StatusOK, "POST", "/api/settle/try", map[string]any{"at": along(house), "plan": plan, "quarters": 0}, &out)
	return
}

// moves has somebody move with the house they live in, for what they are told it costs.
func (s *somebody) moves(house int) int {
	s.t.Helper()
	home := s.home()
	price := s.tries(house, home).Terms.Price
	s.ask(http.StatusOK, "POST", "/api/settle", map[string]any{"at": along(house), "plan": home, "quarters": 0, "price": price}, nil)
	return price
}

// plotAt is the lot of a house on the street, and what is said about it to somebody.
func (s *somebody) plotAt(house int) (id string, held bool, name string) {
	s.t.Helper()
	var on tile
	s.ask(http.StatusOK, "GET", "/api/world/0/0", nil, &on)
	at := geo.TileOf(sea).Frame(0).ToPlan(along(house))
	a, err := s.app.world.StandsAt(s.t.Context(), s.id)
	if err != nil || a == nil {
		s.t.Fatal(a, err)
	}
	at = geo.Turned(0, 0, a.Turn, at) // the map is turned like the home of whoever looks at it
	for _, l := range on.Plots {
		if !geo.Inside(l.Outline, at) {
			continue
		}
		for _, h := range on.Held {
			if h.Plot == l.ID {
				return l.ID, true, h.Name
			}
		}
		return l.ID, false, ""
	}
	s.t.Fatal("there is no lot")
	return
}

func TestWhoeverMovesLetsGoOfTheirLot(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ada, ben := p.enter("Host"), p.enter("Ada"), p.enter("Ben")
	host.settle(7, 0)
	ada.bring(0)
	ben.settle(1, 0)
	first := p.lots(ada)
	at := func(who *somebody) *world.Anchor {
		t.Helper()
		a, err := p.app.world.StandsAt(t.Context(), who.id)
		if err != nil || a == nil {
			t.Fatal(a, err)
		}
		return a
	}
	stood := at(ada).Anchor

	// on the first day one can still think it over
	if is := ada.tries(3, ada.home()); is.Why != "" || is.Terms.Price != 0 || !is.Terms.Leaves {
		t.Errorf("on the first day it says %+v", is)
	}
	if is := ada.tries(0, ada.home()); is.Terms.Price != 0 || is.Terms.Leaves {
		t.Errorf("where they live it says %+v", is)
	}
	if price := ada.moves(3); price != 0 || p.lots(ada) == first {
		t.Errorf("they moved for $%d and have %q", price, p.lots(ada))
	}
	// the day is that of the first one, so it ends
	p.aged(ada)
	p.money(ada, -200)
	is := ada.tries(0, ada.home())
	if is.Why != "" || is.Terms.Price <= 0 || !is.Terms.Leaves {
		t.Fatalf("after a day it says %+v", is)
	}
	second, home := p.lots(ada), ada.home()
	wish := map[string]any{"at": along(0), "plan": home, "quarters": 0}
	if said := ada.ask(http.StatusConflict, "POST", "/api/settle", wish, nil); !strings.Contains(said, "$") {
		t.Errorf("nobody told them what it costs, and they hear %s", said)
	}
	wish["price"] = is.Terms.Price
	ada.ask(http.StatusPaymentRequired, "POST", "/api/settle", wish, nil)
	if p.lots(ada) != second || ada.home() != home || at(ada).Anchor == stood {
		t.Error("they couldn't pay, and something moved")
	}

	// back on the lot they had, which nobody took: the house stands where it stood
	p.money(ada, 50_000)
	ada.moves(0)
	if left := p.money(ada, 0); left != 50_000-is.Terms.Price || p.lots(ada) != first {
		t.Errorf("they have $%d and %q", left, p.lots(ada))
	}
	if now := at(ada).Anchor; geo.Dist(now.ToPlan(geo.LatLon{Lat: stood.Lat, Lon: stood.Lon}), geo.Point{}) > 0.1 {
		t.Errorf("it stood at %v and stands at %v", stood, now)
	}

	// with another house: the one that stood there is in the Editor, with its furniture
	ada.ask(http.StatusCreated, "POST", "/api/layouts", map[string]any{"name": "Ours", "data": nothing}, nil)
	next := ada.begin("starter:town", "Next")
	p.aged(ada)
	price := ada.tries(4, next.ID).Terms.Price
	ada.ask(http.StatusOK, "POST", "/api/settle", map[string]any{"at": along(4), "plan": next.ID, "quarters": 0, "price": price}, nil)
	if d := ada.draft(home); d.Home || d.Placed || ada.home() != next.ID {
		t.Errorf("the old one is %+v", d)
	}
	if got := ada.ask(http.StatusOK, "GET", "/api/layouts?home="+home, nil, nil); !strings.Contains(got, "Ours") {
		t.Errorf("in the old one there is %s", got)
	}

	// the lot is free, and says nothing about who lived there
	for _, who := range []*somebody{ben, host} {
		if id, held, name := who.plotAt(0); held || name != "" || id != first {
			t.Errorf("the lot %q is still somebody's: %v %q", id, held, name)
		}
		all := who.ask(http.StatusOK, "GET", "/api/world/0/0", nil, nil) + who.ask(http.StatusOK, "POST", "/api/settle/street", along(0), nil)
		for _, sign := range []string{ada.id, "Ada", home} {
			if i := strings.Index(all, sign); i >= 0 {
				t.Errorf("the map says %q: …%s", sign, all[max(0, i-200):i+80])
			}
		}
	}
	// somebody else takes it, and then there is no way back
	p.aged(ben)
	p.money(ben, 50_000)
	ben.moves(0)
	if p.lots(ben) != first {
		t.Fatalf("they have %q", p.lots(ben))
	}
	if is := ada.tries(0, home); !strings.Contains(is.Why, "somebody") || strings.Contains(is.Why, "Ben") {
		t.Errorf("they hear %q", is.Why)
	}
	was := p.lots(ada)
	ada.ask(http.StatusConflict, "POST", "/api/settle", map[string]any{"at": along(0), "plan": home, "quarters": 0, "price": 1_000_000}, nil)
	if p.lots(ada) != was || ada.home() != next.ID {
		t.Error("they were refused, and something moved")
	}
}

// Of those who want one lot at the same moment one gets it, and nobody else loses anything.
func TestTwoWantOneLot(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	all := []*somebody{p.enter("Ada"), p.enter("Ben"), p.enter("Cleo"), p.enter("Dan")}
	for i, who := range all {
		who.settle(i, 0)
		p.aged(who)
		p.money(who, 100_000)
	}
	for _, house := range []int{5, 6} {
		was, money := map[string]string{}, map[string]int{}
		for _, who := range all {
			was[who.id], money[who.id] = p.lots(who), p.money(who, 0)
		}
		got := make([]int, len(all))
		var wait sync.WaitGroup
		for i, who := range all {
			raw, err := json.Marshal(map[string]any{"at": along(house), "plan": who.home(), "quarters": 0, "price": 100_000})
			if err != nil {
				t.Fatal(err)
			}
			q, err := http.NewRequest("POST", p.url+"/api/settle", bytes.NewReader(raw))
			if err != nil {
				t.Fatal(err)
			}
			q.Header.Set("Content-Type", "application/json")
			q.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: who.cookie})
			wait.Go(func() {
				if r, err := http.DefaultClient.Do(q); err == nil {
					_ = r.Body.Close()
					got[i] = r.StatusCode
				}
			})
		}
		wait.Wait()
		in := 0
		for i, who := range all {
			lot, left := p.lots(who), p.money(who, 0)
			if got[i] == http.StatusOK {
				if in++; lot == was[who.id] || left >= money[who.id] {
					t.Errorf("whoever got it has %q and $%d of %d", lot, left, money[who.id])
				}
				p.aged(who)
			} else if got[i] != http.StatusConflict || lot != was[who.id] || left != money[who.id] {
				t.Errorf("whoever didn't had %q and $%d, and has %q and $%d: %d", was[who.id], money[who.id], lot, left, got[i])
			}
		}
		if in != 1 {
			t.Errorf("%d of them got it: %v", in, got)
		}
	}
}

func TestAHomeSaysWhoBuiltIt(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ada, ben := p.enter("Host"), p.enter("Ada"), p.enter("Ben")
	host.settle(7, 0)
	brought := ada.bring(0)
	by := func(who *somebody, id string) string {
		t.Helper()
		all := who.all()
		i := slices.IndexFunc(all, func(b world.Blueprint) bool { return b.ID == id })
		if i < 0 {
			t.Fatalf("they have no %s", id)
		}
		return all[i].By
	}
	starter := ada.begin("starter:bungalow", "Mine")
	copied := ada.begin(brought, "Once more")
	if a, b, c := by(ada, brought), by(ada, starter.ID), by(ada, copied.ID); a != "Ada" || b != "" || c != "Ada" {
		t.Errorf("built by %q, %q and %q", a, b, c)
	}
	// a starter is that of whoever changes its walls, and not of whoever only calls it something else
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+starter.ID, map[string]any{"revision": 1, "name": "Still nobody’s"}, nil)
	if got := by(ada, starter.ID); got != "" {
		t.Errorf("it has a name, and is built by %q", got)
	}
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+starter.ID, map[string]any{"revision": ada.draft(starter.ID).Revision, "form": formed(t, "Bungalow")}, nil)
	if got := by(ada, starter.ID); got != "Ada" {
		t.Errorf("its walls are other ones, and it is built by %q", got)
	}
	// it goes along when they move, and whoever lives there is told, and whoever has a key and looks at the lot
	ada.moves(3)
	ada.takeIn(ben)
	if got := by(ada, brought); got != "Ada" || ben.me().Household.Made.By != "Ada" {
		t.Errorf("after moving it is built by %q, and for who lives there by %q", got, ben.me().Household.Made.By)
	}
	about := func(who *somebody) (out struct{ Made homes.Made }) {
		t.Helper()
		m := geo.TileOf(sea).Frame(0).ToPlan(along(3))
		a, err := p.app.world.StandsAt(t.Context(), who.id)
		if err != nil || a == nil {
			t.Fatal(a, err)
		}
		m = geo.Turned(0, 0, a.Turn, m)
		if said := who.ask(http.StatusOK, "POST", "/api/claims/about", map[string]any{"e": 0, "s": 0, "x": m[0], "z": m[1]}, &out); out.Made.By == "" && strings.Contains(said, "Ada") {
			t.Errorf("they hear %s", said)
		}
		return
	}
	if got := about(ada).Made.By; got != "Ada" {
		t.Errorf("of their own lot they hear %q", got)
	}
	if got := about(host).Made.By; got != "" {
		t.Errorf("a stranger hears %q", got)
	}
	host.befriend(ada)
	if got := about(host).Made.By; got != "" {
		t.Errorf("a friend without a key hears %q", got)
	}
	ada.ask(http.StatusNoContent, "PUT", "/api/keys/"+host.id, nil, nil)
	if got := about(host).Made.By; got != "Ada" {
		t.Errorf("a friend with a key hears %q", got)
	}
	// once they are gone for good it is nobody's work any more, whoever has it now
	host.ask(http.StatusNoContent, "DELETE", "/api/people/"+ada.id, nil, nil)
	if got := by(ben, brought); got != "" || ben.me().Household.Made.By != "" {
		t.Errorf("they are gone, and it is built by %q", got)
	}
}

func TestNothingComesInWithoutCredit(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ada := p.enter("Host"), p.enter("Ada")
	host.settle(7, 0)
	file := func(credit any) map[string]any {
		f := formed(t, "Bungalow")
		if credit != nil {
			f["credit"] = credit
		}
		return map[string]any{"form": f}
	}
	castle := homes.Credit{What: "A castle", By: "Carla", At: "https://example.com/castle", License: "CC BY-SA 4.0", Changed: "Smaller"}
	for name, c := range map[string]any{
		"none": nil, "no license": homes.Credit{By: "Ada"}, "no page": homes.Credit{What: "A castle", By: "Carla", License: "CC BY 4.0"},
		"not for money": homes.Credit{What: "A castle", By: "Carla", At: castle.At, License: "CC BY-NC 4.0"},
		"no address":    homes.Credit{What: "A castle", By: "Carla", At: "javascript:alert(1)", License: "CC BY 4.0"},
	} {
		if said := ada.ask(http.StatusUnprocessableEntity, "POST", "/api/drafts", file(c), nil); !strings.Contains(said, "credit.") {
			t.Errorf("%s: they hear %s", name, said)
		}
	}
	var d draft
	ada.ask(http.StatusCreated, "POST", "/api/drafts", file(castle), &d)
	if d = ada.draft(d.ID); d.Credit.What != castle.What || d.Credit.Changed != castle.Changed || d.By != "Ada" || strings.Contains(string(d.Form), "Carla") {
		t.Errorf("it came in as %+v, by %q", d.Credit, d.By)
	}
	// the author stays, whoever copies it and whatever is changed
	again := ada.begin(d.ID, "Mine now")
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+again.ID, map[string]any{"revision": ada.draft(again.ID).Revision, "form": formed(t, "Bungalow")}, nil)
	if got := ada.draft(again.ID).Credit; got.By != "Carla" || got.License != castle.License {
		t.Errorf("a copy is by %+v", got)
	}
}
