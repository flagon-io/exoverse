package server

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"net/http"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/coder/websocket"

	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/geo"
)

// Nobody can tell from a username where somebody lives, unless they chose to say so. All of this looks at what goes over the line and into
// the answers, since anybody can read those, whatever the game makes of them.

// sight stands something famous at a spot, so that strangers can meet there. It is nothing but a name, and takes hardly any room.
func (p *place) sight(at geo.LatLon) {
	p.t.Helper()
	q := p.app.db.Q(p.t.Context())
	if _, err := q.Exec(p.t.Context(), "INSERT INTO world.models (id, body, faces, low, high, state) VALUES ('nothing', '', 0, '{0,0,0}', '{0,0,0}', 'in') ON CONFLICT DO NOTHING"); err != nil {
		p.t.Fatal(err)
	}
	if _, err := q.Exec(p.t.Context(), "INSERT INTO world.works (id, model, name, lat, lon) VALUES ($1, 'nothing', 'The Spot', $2, $3)", fmt.Sprintf("own-%v", at), at.Lat, at.Lon); err != nil {
		p.t.Fatal(err)
	}
	// it is known for a second what stands there, unless somebody has changed it
	if _, err := p.app.homes.Works(p.t.Context()); err != nil {
		p.t.Fatal(err)
	}
}

// meets has one at the corner of these tiles, where stand puts whoever plays.
func (p *place) meets(tiles ...int) {
	p.t.Helper()
	for _, e := range tiles {
		t, _ := geo.TileOf(sea).Step(e, 0)
		p.sight(t.Corner())
	}
}

// public is in front of what is famous in the tests, and on is anywhere on the tile of the map. road is in the middle of its street, and next to the
// houses.
var (
	public = on(900, 1100)
	road   = on(300, 600)
)

func on(x, z float64) geo.LatLon { return geo.TileOf(sea).Frame(0).ToEarth(geo.Point{x, z}) }

// page is somebody who plays, and everything they ever heard.
type page struct {
	*somebody
	line *line
	lie  *homes.Lie
	id   string
	sees map[string]map[string]any // by username
	near float64
	ids  map[string]string
	raw  []string
}

func (s *somebody) opens() *page {
	s.t.Helper()
	return s.opensAs(strings.Repeat(s.id, 2)[:40])
}
func (s *somebody) opensAs(key string) *page {
	s.t.Helper()
	l, err := s.app.homes.Lies(s.t.Context(), s.id)
	if err != nil || l == nil {
		s.t.Fatal("they have no home", err)
	}
	return &page{somebody: s, line: s.playAs(key), lie: l, sees: map[string]map[string]any{}, ids: map[string]string{}}
}

// spot is a place on earth the way their own page would say it.
func (p *page) spot(at geo.LatLon) map[string]any {
	t := geo.TileOf(at)
	e, so := p.lie.On.Steps(t)
	q := t.Frame(p.lie.Turn).ToPlan(at)
	return map[string]any{"e": e, "s": so, "x": q[0], "z": q[1]}
}

// says is a word about themselves, with more in it if there is any.
func (p *page) says(at geo.LatLon, more map[string]any) {
	p.t.Helper()
	w := map[string]any{"at": p.spot(at), "y": 0, "yaw": 0, "car": nil}
	for k, v := range more {
		w[k] = v
	}
	raw, err := json.Marshal(w)
	if err != nil {
		p.t.Fatal(err)
	}
	if err := p.line.Write(context.Background(), websocket.MessageText, raw); err != nil {
		p.t.Fatal(err)
	}
}

// ship is one at a spot, flying or not.
func (p *page) ship(at geo.LatLon, up bool) map[string]any {
	return map[string]any{"ship": map[string]any{"at": p.spot(at), "y": 300, "yaw": 0, "pitch": 0, "roll": 0, "power": 0, "up": up, "pace": []int{0, 0, 0}}}
}

var onTheMoon = map[string]any{"out": map[string]any{"on": "moon", "at": []int{1, 2, 3}, "turn": []int{0, 0, 0, 1}, "pace": []int{0, 0, 0}, "power": 0}}

// under is in the basement of some gas station.
func under(id string) map[string]any {
	return map[string]any{"out": map[string]any{"on": "bureau", "at": []int{1, 2, 3}, "turn": []int{0, 0, 0, 1}, "pace": []int{0, 0, 0}, "power": 0, "site": map[string]any{"id": "bureau " + id, "lat": 0, "lon": 0, "at": []int{0, 0, 0}, "yaw": 0, "aboard": false, "craft": nil}}}
}

// Which Bureau somebody is in says what town they live in. Only whoever is down there as well hears of them.
func TestNobodyIsToldWhichBureauSomebodyIsIn(t *testing.T) {
	aside(t)
	c := casting(t)
	c.ann.says(along(0), under("0123456789ab"))
	c.stranger.says(along(1), under("ba9876543210"))
	c.friend.says(along(2), onTheMoon)
	c.fellow.says(road, nil)
	still()
	for _, p := range []*page{c.stranger, c.friend, c.fellow} {
		p.never("she is in a Bureau, and they aren't", c.ann)
		p.read()
		for from, raw := range p.told(c.ann) {
			if strings.Contains(string(raw), "0123456789ab") {
				t.Errorf("%s is told which one in %s: %s", p.nameOf(), from, raw)
			}
		}
	}
	c.stranger.says(along(1), under("0123456789ab"))
	still()
	c.ann.says(along(0), under("0123456789ab")) // a page says so several times a second
	c.stranger.hears("Ann", true)
	c.ann.hears("Stranger", true)
	c.ann.says(along(0), under("ffffffffffff"))
	c.stranger.hears("Ann", false)
}

// read takes in what has come so far.
func (p *page) read() {
	for {
		select {
		case m, ok := <-p.line.heard:
			if !ok {
				return
			}
			raw, _ := json.Marshal(m)
			p.raw = append(p.raw, string(raw))
			id, _ := m["id"].(string)
			switch m["kind"] {
			case "you":
				p.id = id
			case "here":
				name := m["name"].(string)
				p.ids[id] = name
				p.sees[name] = m["here"].(map[string]any)
			case "near":
				p.near = m["count"].(float64)
			case "gone":
				delete(p.sees, p.ids[id])
			}
		default:
			return
		}
	}
}

// hears waits until they hear of somebody, or no longer do.
func (p *page) hears(name string, want bool) map[string]any {
	p.t.Helper()
	soon(p.t, fmt.Sprintf("they hear of %s: %v", name, want), func() bool { p.read(); _, is := p.sees[name]; return is == want })
	return p.sees[name]
}

// never fails if they have heard of somebody at any time since the last look, by their name, their account or what they are called on the line.
func (p *page) never(what string, who *page) {
	p.t.Helper()
	p.read()
	who.read()
	for _, raw := range p.raw {
		if strings.Contains(raw, who.somebody.id) || who.id != "" && strings.Contains(raw, who.id) && !strings.Contains(raw, `"gone"`) {
			p.t.Errorf("%s: they heard %s", what, raw)
			return
		}
	}
}
func (p *page) forget() { p.read(); p.raw = nil }

// still is as long as it takes until whatever was said has come to everybody.
func still() { time.Sleep(400 * time.Millisecond) }

func TestAStrangerNeverHearsWhoIsAtHome(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	p.sight(public)
	host, ann, ben := p.enter("Host"), p.enter("Ann"), p.enter("Ben")
	host.settle(0, 0)
	ann.settle(2, 0)
	ben.settle(6, 0)
	a, b := ann.opens(), ben.opens()
	// in her house, and he stands on the street in front of it
	a.says(along(2), nil)
	b.says(road, nil)
	still()
	b.never("she is at home", a)
	a.never("and he is on the street", b)
	// what a page says of itself opens nothing: he says that he stands in a public place, or on her lot, or sits in her ship
	a.read()
	for _, say := range []struct {
		at   geo.LatLon
		more map[string]any
	}{{public, nil}, {along(2), nil}, {along(2), map[string]any{"with": a.id}}, {road, b.ship(road, true)}, {on(300, 300), b.ship(on(300, 300), true)}} {
		b.says(say.at, say.more)
		a.says(along(2), nil)
		still()
		b.never("he says what he likes", a)
	}
}

// near is who is close to somebody and hears them, and they those.
func (p *place) near(who *somebody) []string {
	p.t.Helper()
	all, err := p.app.play.Near(p.t.Context(), who.id)
	if err != nil {
		p.t.Fatal(err)
	}
	return all
}

// cast is Ann, and everybody there is to her: a stranger, a friend, a friend with a key, somebody from her party who is no friend, who lives
// with her, and whom she blocked.
type cast struct {
	*place
	ann, stranger, friend, keyed, fellow, mate, blocked *page
}

func (c *cast) others() []*page {
	return []*page{c.stranger, c.friend, c.keyed, c.fellow, c.mate, c.blocked}
}
func casting(t *testing.T) *cast {
	t.Helper()
	p := start(t, conf(t))
	p.sight(public)
	names := []string{"Ann", "Stranger", "Friend", "Keyed", "Fellow", "Mate", "Blocked"}
	all := make([]*somebody, len(names))
	p.enter("Host").settle(7, 0)
	for i, n := range names {
		all[i] = p.enter(n)
		if n != "Mate" {
			all[i].settle(i, 0)
		}
	}
	ann := all[0]
	ann.befriend(all[2])
	ann.befriend(all[3])
	ann.ask(http.StatusNoContent, "PUT", "/api/keys/"+all[3].id, nil, nil)
	ann.invites(all[4])
	ann.takeIn(all[5])
	ann.ask(http.StatusNoContent, "PUT", "/api/blocks/"+all[6].id, nil, nil)
	pages := make([]*page, len(all))
	for i, s := range all {
		pages[i] = s.opens()
	}
	return &cast{p, pages[0], pages[1], pages[2], pages[3], pages[4], pages[5], pages[6]}
}

func TestWhoHearsOfWhom(t *testing.T) {
	aside(t)
	c := casting(t)
	home, air := along(0), on(200, 300)
	all := []string{"Stranger", "Friend", "Keyed", "Fellow", "Mate"}
	theirs := []string{"Keyed", "Mate"}
	for _, is := range []struct {
		what      string
		her, they geo.LatLon
		how, more map[string]any
		hear      []string
	}{
		{"she is at home", home, road, nil, nil, theirs},
		{"she walks down the street", road, road, nil, nil, theirs},
		{"she is in front of a landmark", public, public, nil, nil, all},
		{"she is in front of a landmark, and they on the street", public, road, nil, nil, theirs},
		{"she is on the street, and they in front of a landmark", road, public, nil, nil, theirs},
		{"she flies over the houses", air, road, c.ann.ship(air, true), nil, theirs},
		{"they fly, and she is at home", home, air, nil, c.ann.ship(air, true), theirs},
		{"she is off the earth", home, home, onTheMoon, onTheMoon, all},
	} {
		// everybody is somewhere else for a moment, or what was before would count
		for _, p := range append(c.others(), c.ann) {
			p.says(on(300, 600+1200*12), nil)
		}
		still()
		for _, p := range c.others() {
			p.forget()
			more := is.more
			if more["ship"] != nil {
				more = p.ship(is.they, true)
			}
			p.says(is.they, more)
		}
		c.ann.says(is.her, is.how)
		for _, p := range c.others() {
			name := p.nameOf()
			if want := slices.Contains(is.hear, name); want {
				here := p.hears("Ann", true)
				if at := here["at"].(map[string]any); is.how["out"] != nil && (at["e"] != 0. || at["s"] != 0. || at["x"] != 0. || at["z"] != 0. || here["ship"] != nil) {
					t.Errorf("%s: %s is told where on the earth she was: %v", is.what, name, here)
				}
			}
		}
		still()
		for _, p := range c.others() {
			if !slices.Contains(is.hear, p.nameOf()) {
				p.never(is.what+", "+p.nameOf(), c.ann)
			}
		}
		if c.stranger.read(); is.they == road && c.stranger.near != 0 {
			t.Errorf("%s: a stranger is told that %v are near", is.what, c.stranger.near)
		}
	}
	// she gave keys away and has none herself: she hears of whoever lives with her, and of nobody else on the street
	c.ann.says(on(300, 600+1200*12), nil)
	still()
	c.ann.forget()
	for _, p := range c.others() {
		p.says(road, nil)
	}
	c.ann.says(road, nil)
	c.ann.hears("Mate", true)
	still()
	for _, p := range []*page{c.stranger, c.friend, c.keyed, c.fellow, c.blocked} {
		c.ann.never("on the street, "+p.nameOf(), p)
	}
	// on her own ground she hears of whoever she gave a key to
	c.keyed.says(home, nil)
	c.friend.says(home, nil)
	c.ann.says(home, nil)
	c.ann.hears("Keyed", true)
	still()
	c.ann.never("a friend without a key", c.friend)
}
func (p *page) nameOf() string {
	p.t.Helper()
	a, err := p.app.players.Get(p.t.Context(), p.somebody.id)
	if err != nil {
		p.t.Fatal(err)
	}
	return a.Name
}

func TestOnlyThoseWhoSeeEachOtherTalk(t *testing.T) {
	aside(t)
	c := casting(t)
	stand := func(at geo.LatLon) {
		for _, p := range append(c.others(), c.ann) {
			p.says(at, nil)
		}
		still()
	}
	stand(road)
	c.ann.types(http.StatusOK, "near", "on the street")
	if got := strings.Join(c.ann.types(http.StatusOK, "", "/who").Say, "; "); !strings.Contains(got, "Near you: Mate") || strings.Contains(got, "Near you: Mate,") {
		t.Errorf("on the street she is told %q", got)
	}
	if got := strings.Join(c.stranger.types(http.StatusOK, "", "/who").Say, "; "); !strings.Contains(got, "Nobody is near") {
		t.Errorf("a stranger on the street is told %q", got)
	}
	stand(public)
	c.ann.types(http.StatusOK, "near", "at the Spot")
	for _, p := range c.others() {
		got := strings.Join(p.heard(), "; ")
		name := p.nameOf()
		if street := strings.Contains(got, "on the street"); street != (name == "Mate") {
			t.Errorf("%s heard her on the street: %v", name, street)
		}
		if spot := strings.Contains(got, "at the Spot"); spot != (name != "Blocked") {
			t.Errorf("%s heard her at the Spot: %v", name, spot)
		}
	}
}

func TestAKeyIsTakenBackWhileBothPlay(t *testing.T) {
	aside(t)
	c := casting(t)
	c.keyed.says(road, nil)
	c.ann.says(along(0), nil)
	c.keyed.hears("Ann", true)
	c.ann.ask(http.StatusNoContent, "DELETE", "/api/keys/"+c.keyed.somebody.id, nil, nil)
	c.keyed.hears("Ann", false)
	c.keyed.forget()
	for i := range 4 {
		c.ann.says(on(130+float64(i)*3, 520), nil)
		c.keyed.says(on(300+float64(i), 600), nil)
	}
	still()
	c.keyed.never("the key is taken back", c.ann)
	// and with a new one they hear of her again, without having to move
	c.ann.ask(http.StatusNoContent, "PUT", "/api/keys/"+c.keyed.somebody.id, nil, nil)
	c.keyed.hears("Ann", true)
	// friends no more: that takes the key as well
	c.keyed.ask(http.StatusNoContent, "DELETE", "/api/friends/"+c.ann.somebody.id, nil, nil)
	c.keyed.hears("Ann", false)
}

func TestNobodyIsFollowedHomeFromALandmark(t *testing.T) {
	aside(t)
	c := casting(t)
	for _, p := range append(c.others(), c.ann) {
		p.says(public, nil)
	}
	lose := []*page{c.stranger, c.friend, c.fellow}
	for _, p := range lose {
		p.hears("Ann", true)
		p.forget()
	}
	// down the street and into her house, a few feet at a time
	for z := 1100.0; z >= 520; z -= 20 {
		c.ann.says(on(900-(1100-z), z), nil)
		time.Sleep(20 * time.Millisecond)
	}
	for _, p := range lose {
		p.hears("Ann", false)
		last, gone := "", false
		for _, raw := range p.raw {
			if strings.Contains(raw, c.ann.somebody.id) {
				last = raw
				if gone {
					t.Errorf("%s heard of her after she was gone: %s", p.nameOf(), raw)
				}
			}
			gone = gone || strings.Contains(raw, `"gone"`) && strings.Contains(raw, c.ann.id)
		}
		// the last they know of is in front of the Spot
		var m struct {
			Here struct{ At struct{ X, Z float64 } } `json:"here"`
		}
		if last != "" {
			if err := json.Unmarshal([]byte(last), &m, json.MatchCaseInsensitiveNames(true)); err != nil {
				t.Fatal(err)
			}
			at := geo.TileOf(sea).Frame(0).ToPlan(geo.TileOf(sea).Frame(p.lie.Turn).ToEarth(geo.Point{m.Here.At.X, m.Here.At.Z}))
			if geo.Dist(at, geo.Point{900, 1100}) > 90 {
				t.Errorf("%s saw her go as far as %v", p.nameOf(), at)
			}
		}
	}
	c.keyed.hears("Ann", true)
	c.mate.hears("Ann", true)
	// whoever comes back to a line that broke hears nothing of where she went
	for _, p := range lose {
		_ = p.line.CloseNow()
		again := p.somebody.opens()
		again.says(public, nil)
		c.ann.says(along(0), nil)
		still()
		again.never("on a new line", c.ann)
	}
}

func TestAShipSaysNothingOfWhereItBelongs(t *testing.T) {
	aside(t)
	c := casting(t)
	home := along(0)
	for _, p := range c.others() {
		p.says(public, nil)
	}
	// it stands at home, and she in front of the Spot
	c.ann.says(public, c.ann.ship(home, false))
	if here := c.stranger.hears("Ann", true); here["ship"] != nil {
		t.Errorf("a stranger is told where her ship stands: %v", here)
	}
	if here := c.friend.hears("Ann", true); here["ship"] != nil {
		t.Errorf("so is a friend: %v", here)
	}
	if here := c.keyed.hears("Ann", true); here["ship"] == nil {
		t.Error("whoever has a key may see it")
	}
	// it is called, and comes to her from there
	c.ann.says(public, c.ann.ship(on(300, 700), true))
	still()
	if here := c.stranger.hears("Ann", true); here["ship"] != nil {
		t.Errorf("a stranger sees where it comes from: %v", here)
	}
	// it is here. They get in, and see where she goes as long as they sit in it
	c.ann.says(public, c.ann.ship(public, true))
	soon(t, "the ship is here", func() bool { c.stranger.read(); return c.stranger.sees["Ann"]["ship"] != nil })
	with := map[string]any{"with": c.stranger.ids["?"]}
	for id, name := range c.stranger.ids {
		if name == "Ann" {
			with["with"] = id
		}
	}
	c.stranger.says(public, with)
	c.ann.hears("Stranger", true)
	soon(t, "she knows who rides with her", func() bool { c.ann.read(); return c.ann.sees["Stranger"]["with"] != nil })
	for _, at := range []geo.LatLon{on(800, 900), on(500, 700), home} {
		c.ann.says(at, c.ann.ship(at, true))
		c.stranger.says(at, with)
		still()
	}
	c.stranger.hears("Ann", true)
	c.friend.hears("Ann", false)
	// she lands at home and gets out, and that was it, however often they say that they still sit in there
	c.ann.says(home, c.ann.ship(home, false))
	c.stranger.hears("Ann", false)
	c.stranger.forget()
	c.ann.says(home, c.ann.ship(home, true))
	for range 3 {
		c.stranger.says(home, with)
		c.ann.says(home, c.ann.ship(home, true))
		still()
	}
	c.stranger.never("in a ship that they left", c.ann)
}

// A lot wins over whatever is public around it, and what is public is known by the server alone.
func TestWhereStrangersCanMeet(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ann := p.enter("Host"), p.enter("Ann")
	host.settle(0, 0)
	ann.settle(4, 0)
	p.sight(on(590, 500)) // right in front of her
	at := func(where geo.LatLon) bool {
		t.Helper()
		tile := geo.TileOf(where)
		m, err := p.app.homes.Meeting(t.Context(), tile)
		if err != nil {
			t.Fatal(err)
		}
		if !m.Known {
			t.Error("nobody knows what is there")
		}
		_, is := m.Public(tile.Frame(0).ToPlan(where))
		return is
	}
	if at(along(4)) {
		t.Error("her house is public")
	}
	if at(on(590, 490)) {
		t.Error("her garden is public")
	}
	if at(road) {
		t.Error("the street is public")
	}
	for _, id := range []string{"eiffel", "harbour", "christ"} {
		l := landmark(t, id)
		if !at(l.at) {
			t.Errorf("nobody meets at %s", l.name)
		}
		if at(geo.LatLon{Lat: l.at.Lat + 0.02, Lon: l.at.Lon}) {
			t.Errorf("a mile off %s", l.name)
		}
	}
}

// told is what they get to know of somebody from every list there is, as the server wrote it.
func (p *page) told(who *page) map[string]jsontext.Value {
	p.t.Helper()
	out := map[string]jsontext.Value{}
	pick := func(from string, all []jsontext.Value) {
		for _, raw := range all {
			var one struct {
				ID string `json:"id"`
			}
			if json.Unmarshal(raw, &one) == nil && one.ID == who.somebody.id {
				out[from] = raw
			}
		}
	}
	var all []jsontext.Value
	p.ask(http.StatusOK, "GET", "/api/people", nil, &all)
	pick("people", all)
	want := http.StatusOK
	if p.nameOf() == "Blocked" {
		want = http.StatusNotFound
	}
	var one jsontext.Value
	raw := p.ask(want, "GET", "/api/people?name="+who.nameOf(), nil, nil)
	if want == http.StatusOK {
		one = jsontext.Value(raw)
		pick("name", []jsontext.Value{one})
	}
	var party struct {
		People []jsontext.Value `json:"people"`
	}
	p.ask(http.StatusOK, "GET", "/api/party", nil, &party)
	pick("party", party.People)
	return out
}

func TestWhatTheListsSayOfSomebody(t *testing.T) {
	aside(t)
	c := casting(t)
	tower := landmark(t, "harbour")
	knows := []string{"Keyed", "Mate"}
	hears := []string{"Friend", "Fellow"}
	type at struct {
		Spot  *homes.Where
		Out   string
		Place string
		Home  bool
	}
	for _, is := range []struct {
		what string
		at   geo.LatLon
		how  map[string]any
		// mark: it has been looked who is at home since
		mark bool
		want at // without a spot, for a friend and the party
		spot bool
	}{
		{"she has just come home", along(0), nil, false, at{}, false},
		{"she is at home", along(0), nil, true, at{Home: true}, false},
		{"she has just left", road, nil, false, at{Home: true}, false},
		{"she walks down the street", road, nil, true, at{}, false},
		{"she visits somebody", along(2), nil, true, at{}, false},
		{"she is at a landmark", tower.at, nil, true, at{Place: tower.name}, true},
		{"she is in a Visitors' Bureau", along(0), under("0123456789ab"), true, at{Out: "bureau"}, false},
		{"she flies over the houses", on(200, 300), c.ann.ship(on(200, 300), true), true, at{}, false},
		{"she is off the earth", along(0), onTheMoon, true, at{Out: "moon"}, false},
	} {
		c.ann.says(is.at, is.how)
		still()
		if is.at == tower.at { // what is there is asked of the map first
			c.ann.says(is.at, is.how)
			still()
		}
		if is.mark {
			c.mark()
		}
		for _, p := range c.others() {
			name := p.nameOf()
			all := p.told(c.ann)
			for from, raw := range all {
				var s struct {
					At   *at
					Home jsontext.Value
					With string
					Heir string
				}
				if err := json.Unmarshal(raw, &s, json.MatchCaseInsensitiveNames(true)); err != nil {
					t.Fatal(err)
				}
				where := fmt.Sprintf("%s, %s in %s: %s", is.what, name, from, raw)
				known := slices.Contains(knows, name)
				if home := len(s.Home) > 0 && s.Home.Kind() == '{'; from != "party" && home != known {
					t.Errorf("her home: %s", where)
				}
				if s.Heir != "" || s.With != "" {
					t.Errorf("who lives with whom: %s", where)
				}
				switch {
				case known:
					if s.At == nil || (s.At.Spot != nil) != (is.how["out"] == nil) {
						t.Errorf("they may know where she is: %s", where)
					}
				case slices.Contains(hears, name):
					if s.At == nil {
						t.Errorf("they aren't told that she plays: %s", where)
						continue
					}
					if (s.At.Spot != nil) != is.spot {
						t.Errorf("a spot: %s", where)
					}
					s.At.Spot = nil
					if *s.At != is.want {
						t.Errorf("want %+v: %s", is.want, where)
					}
				case s.At != nil:
					t.Errorf("a stranger: %s", where)
				}
			}
			if _, in := all["party"]; in != (name == "Fellow") {
				t.Errorf("%s has her in a party: %v", name, in)
			}
			if _, in := all["people"]; in != (name != "Stranger") && name != "Blocked" {
				t.Errorf("%s has her in the list: %v", name, in)
			}
		}
	}
	// the street itself: whose the lot is, and since when
	for _, p := range c.others() {
		name := p.nameOf()
		for _, e := range []int{-1, 0, 1} {
			raw := p.ask(http.StatusOK, "GET", fmt.Sprintf("/api/world/%d/0", e), nil, nil)
			if strings.Contains(raw, c.ann.somebody.id) && !slices.Contains(knows, name) {
				t.Errorf("%s is told by the street that she lives there", name)
			}
			var on tile
			if err := json.Unmarshal([]byte(raw), &on, json.MatchCaseInsensitiveNames(true)); err != nil {
				t.Fatal(err)
			}
			for _, h := range on.Held {
				if h.Name == "" && h.Since != 0 {
					t.Errorf("%s is told since when a lot is somebody's: %+v", name, h)
				}
			}
		}
	}
	// nor does her own page say when she came, but for the month
	var who struct{ Since int64 }
	c.stranger.ask(http.StatusOK, "GET", "/api/players/Ann", nil, &who)
	if came := time.UnixMilli(who.Since).UTC(); came.Day() != 1 || came.Hour()+came.Minute()+came.Second() > 0 {
		t.Errorf("she came at %v", came)
	}
}

type famous struct {
	name string
	at   geo.LatLon
}

func landmark(t *testing.T, id string) famous {
	t.Helper()
	all := content.Earth().Landmarks
	l := all[slices.IndexFunc(all, func(l content.Landmark) bool { return l.ID == id })]
	return famous{l.Name, geo.LatLon{Lat: l.Lat, Lon: l.Lon}}
}

// A party is together for an evening, and nobody in it learns where the others went after it: not by a spot, and not by how long it took.
func TestAPartyIsNotToldWhereSomebodyLives(t *testing.T) {
	aside(t)
	c := casting(t)
	tower := landmark(t, "harbour")
	ann := func() string {
		t.Helper()
		return string(c.fellow.told(c.ann)["party"])
	}
	c.ann.says(tower.at, nil)
	c.fellow.says(tower.at, nil)
	c.fellow.hears("Ann", true)
	soon(t, "they meet at the landmark", func() bool { got := ann(); return strings.Contains(got, `"spot"`) && strings.Contains(got, tower.name) })
	c.mark()
	c.fellow.forget()
	// she goes home, and for the others she is playing, somewhere, whatever it is that she passes
	for _, at := range []geo.LatLon{road, on(150, 600), along(0)} {
		c.ann.says(at, nil)
		c.fellow.hears("Ann", false)
		soon(t, "the landmark is behind her", func() bool { return !strings.Contains(ann(), tower.name) })
		if got := ann(); !strings.Contains(got, `"at":{}`) {
			t.Errorf("on the way home the party reads %s", got)
		}
	}
	still()
	c.mark()
	if got := ann(); !strings.Contains(got, `"at":{"home":true}`) {
		t.Errorf("at home the party reads %s", got)
	}
	// somebody of the party comes to the very house, and is none the wiser
	c.fellow.says(along(0), nil)
	still()
	c.fellow.never("in front of her, in one party", c.ann)
	if got := ann(); !strings.Contains(got, `"at":{"home":true}`) {
		t.Errorf("next to her the party reads %s", got)
	}
	// out of the party, out of everything
	c.fellow.ask(http.StatusNoContent, "DELETE", "/api/party", nil, nil)
	if s := c.fellow.finds("Ann"); s.At != nil || s.Party {
		t.Errorf("they left, and are told %+v", s)
	}
}
