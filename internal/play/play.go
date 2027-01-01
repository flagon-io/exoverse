// Package play has everyone who plays, over one WebSocket each. A player hears of the others who are near and of nobody else, so that it
// makes no difference how many there are in the world. The world is cut into large squares, and what happens in one goes over the bus to
// the servers that have somebody in it or next to it. Nothing of it is kept.
package play

import (
	"context"
	"encoding/json/v2"
	"fmt"
	"log/slog"
	"slices"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/bus"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/telemetry"
	"github.com/flagon-io/exoverse/internal/web"
)

const (
	earshot  = 5  // tiles between two who still hear of each other: from the ground,
	inTheAir = 40 // and when one of them is in the air
	square   = 64 // tiles on a side; more than inTheAir, so that the squares around one's own are enough
	again    = 20 * time.Second
	gone     = 3 * again
	settled  = time.Second
	back     = 15 * time.Second // to come back to a line that broke
	present  = "present"
	between  = "between"
)

// where a player is: see src/rules/base/here.ts for what it all means. Most of it only matters to whoever draws it.
type where struct {
	At   spot        `json:"at"`
	Y    float64     `json:"y"`
	Yaw  float64     `json:"yaw"`
	Car  *[3]float64 `json:"car"`
	Kind string      `json:"kind,omitzero"`
	Ship *ship       `json:"ship,omitzero"`
	Out  *out        `json:"out,omitzero"`
	With string      `json:"with,omitzero"`
	// Holds is the gun in their hand, for whoever draws them.
	Holds string `json:"holds,omitzero"`
	Bowls *bowls `json:"bowls,omitzero"`
}

// bowls is a game of bowling, which is only passed on: what it pays is counted from its end, by story.
type bowls struct {
	At    int         `json:"at"`
	Lane  int         `json:"lane"`
	Rolls []int       `json:"rolls"`
	Up    int         `json:"up"`
	Ball  string      `json:"ball,omitzero"`
	Sent  *[4]float64 `json:"sent,omitzero"`
}
type ship struct {
	At    spot       `json:"at"`
	Y     float64    `json:"y"`
	Yaw   float64    `json:"yaw"`
	Pitch float64    `json:"pitch"`
	Roll  float64    `json:"roll"`
	Power float64    `json:"power"`
	Up    bool       `json:"up"`
	Pace  [3]float64 `json:"pace"`
	// Fuel is what it burns, from sunlight on. It is only for the eye: one can tell by the fire how far somebody has got.
	Fuel *int `json:"fuel,omitzero"`
}
type out struct {
	On    string     `json:"on"`
	At    [3]float64 `json:"at"`
	Turn  [4]float64 `json:"turn"`
	Pace  [3]float64 `json:"pace"`
	Power float64    `json:"power"`
	Fuel  *int       `json:"fuel,omitzero"`
	Site  *site      `json:"site,omitzero"`
}
type site struct {
	ID     string      `json:"id"`
	Lat    float64     `json:"lat"`
	Lon    float64     `json:"lon"`
	At     [3]float64  `json:"at"`
	Yaw    float64     `json:"yaw"`
	Aboard bool        `json:"aboard"`
	Craft  *[4]float64 `json:"craft"`
}

// hears says whether two players hear of each other. Off the earth there are so few that everybody does.
func hears(a, b *where) bool {
	if a.Out != nil || b.Out != nil {
		return a.Out != nil && b.Out != nil
	}
	e, so := geo.Tile{a.At.E, a.At.S}.Steps(geo.Tile{b.At.E, b.At.S})
	far := max(e, -e, so, -so)
	if (a.Ship != nil && a.Ship.Up) || (b.Ship != nil && b.Ship.Up) {
		return far <= inTheAir
	}
	return far <= earshot
}

type cell struct {
	out  bool
	x, z int
}

func (w *where) cell() cell {
	if w.Out != nil {
		return cell{out: true}
	}
	return cell{x: w.At.E / square, z: w.At.S / square}
}
func (c cell) subject() string {
	if c.out {
		return "play.out"
	}
	return fmt.Sprintf("play.at.%d.%d", c.x, c.z)
}

// around is every square that somebody in this one has to hear of.
func (c cell) around() (all []cell) {
	if c.out {
		return []cell{c}
	}
	const squares = geo.N / square // the earth is round
	for x := c.x - 1; x <= c.x+1; x++ {
		for z := c.z - 1; z <= c.z+1; z++ {
			all = append(all, cell{x: (x + squares) % squares, z: z})
		}
	}
	return all
}

// word is what the servers say to each other. Kind: here, gone, or ask, for whoever comes new to a square. N counts what somebody has
// said, since it can come by two ways.
type word struct {
	Kind string `json:"kind"`
	ID   string `json:"id,omitzero"`
	N    int    `json:"n,omitzero"`
	Who  string `json:"who,omitzero"`
	Name string `json:"name,omitzero"`
	Here *where `json:"here,omitzero"`
	// Party is the one they are in, if any, and Lead whether they lead it. Copy is which copy of a full place they are in, and Since from when on,
	// by the clock of their server: see copies.go. No page is told any of it.
	Party string `json:"party,omitzero"`
	Lead  bool   `json:"lead,omitzero"`
	Copy  int    `json:"copy,omitzero"`
	Since int64  `json:"since,omitzero"`
}

// told is what a client hears: see Told in src/rules/base/here.ts.
type told struct {
	Kind  string  `json:"kind"`
	ID    string  `json:"id,omitzero"`
	Who   *string `json:"who,omitzero"`
	Name  *string `json:"name,omitzero"`
	Here  *where  `json:"here,omitzero"`
	Count *int    `json:"count,omitzero"`
}

// somebody is anyone this server knows of, whichever one they hang on.
type somebody struct {
	word
	heard time.Time
	left  bool
}

// player is one who hangs on this server.
type player struct {
	id, who, name string
	say           func(told)
	// stop closes their line, and apart are those whom they are to have nothing to do with.
	stop  func()
	apart map[string]bool
	n     int
	at    *where
	frame Frame
	near  map[string]bool
	links []link
	// looked: who is near was looked up since they came.
	looked bool
	// party, lead and close are whom they belong to, and asked how often that was looked up. copy is where they are of a place that is full.
	party string
	lead  bool
	close map[string]bool
	asked int
	copy  int
	since int64
	// fades are those who went to another copy, and from when on they are seen no more.
	fades map[string]time.Time
	// off: their line broke, and they may still come back to it.
	off bool
	// when others last heard where they are, by the list of everybody
	shown time.Time
}

// At is where somebody is, for the list of everybody. Out: what they are close to, off the earth.
type At struct {
	spot `json:",inline"`
	Out  string `json:"out,omitzero"`
	// Apart: so close that one would see them, but in another copy of the place.
	Apart bool `json:"apart,omitzero"`
}
type presence struct {
	ID  string `json:"id"`
	Who string `json:"who"`
	// At is nothing for whoever left.
	At    *At    `json:"at"`
	Party string `json:"party,omitzero"`
	Copy  int    `json:"copy,omitzero"`
	heard time.Time
}

type Service struct {
	bus  bus.Bus
	who  *accounts.Client
	live *live.Teller
	// from says what somebody tells places from: nil without a home.
	from func(ctx context.Context, who string) (*Frame, error)
	log  *slog.Logger
	// Apart is whom somebody blocked, and who blocked them: neither hears of the other here.
	Apart func(ctx context.Context, who string) ([]string, error)
	// Ties is whom somebody belongs to.
	Ties func(ctx context.Context, who string) (Ties, error)
	// Most is how many can be around at once, or 0. Crowd is how many see each other in one place before there is another copy of it, or 0.
	Most, Crowd int

	mu   sync.Mutex
	mine map[string]*player
	// known is the same by what connects them to others: see links.
	known map[link]map[string]*player
	// fades are those who still see somebody that went to another copy.
	fades map[string]map[string]*player
	all   map[string]*somebody
	hears map[cell]func()
	here  map[string]presence
	// news: pages are about to be told that somebody came or went.
	news bool
	// sorts: the crowds are about to be looked at.
	sorts bool
	stamp int64
}

func NewService(b bus.Bus, who *accounts.Client, l *live.Teller, from func(ctx context.Context, who string) (*Frame, error), log *slog.Logger) *Service {
	return &Service{bus: b, who: who, live: l, from: from, log: log, mine: map[string]*player{}, known: map[link]map[string]*player{}, fades: map[string]map[string]*player{}, all: map[string]*somebody{}, hears: map[cell]func(){}, here: map[string]presence{}}
}

// Start listens for who is here, and says again now and then where those are that hang on this server.
func (s *Service) Start(ctx context.Context) error {
	stop, err := s.bus.Subscribe(present, func(_ context.Context, raw []byte) {
		var p presence
		if json.Unmarshal(raw, &p) != nil {
			return
		}
		s.mu.Lock()
		defer s.mu.Unlock()
		if p.heard = time.Now(); p.At == nil {
			delete(s.here, p.ID)
		} else {
			s.here[p.ID] = p
		}
	})
	if err != nil {
		return err
	}
	deaf, err := s.bus.Subscribe(between, s.between)
	if err != nil {
		stop()
		return err
	}
	go func() {
		defer stop()
		defer deaf()
		t := time.NewTicker(again)
		defer t.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-t.C:
				s.sweep()
			}
		}
	}()
	return nil
}

// Present is where everybody is who plays right now, by account, as somebody tells places. Whoever has two pages open is where the last word came from.
func (s *Service) Present(f Frame, who string) map[string]At {
	s.mu.Lock()
	defer s.mu.Unlock()
	last, out := s.last(), map[string]At{}
	me, here := last[who]
	for id, p := range last {
		out[id] = At{f.fromMap(p.At.spot), p.At.Out, here && !same(me, p) && me.At.ground().beside(p.At.ground())}
	}
	return out
}

// last is where everybody is, by account.
func (s *Service) last() map[string]presence {
	last := map[string]presence{}
	for _, p := range s.here {
		if time.Since(p.heard) < gone && p.heard.After(last[p.Who].heard) {
			last[p.Who] = p
		}
	}
	return last
}

// same says whether two see each other who are close: they are in the same copy of the place, or in one party.
func same(a, b presence) bool { return a.Copy == b.Copy || a.Party != "" && a.Party == b.Party }
func (a *At) ground() ground {
	if a.Out != "" {
		return ground{out: true}
	}
	return ground{e: a.E, s: a.S}
}

func (s *Service) publish(ctx context.Context, subject string, v any) {
	raw, err := json.Marshal(v)
	if err == nil {
		err = s.bus.Publish(ctx, subject, raw)
	}
	if err != nil {
		s.log.Warn("the others don't hear of it", "error", web.Kind(err)) // the subject has a place in it
	}
}
func (p *player) word(kind string) word {
	return word{kind, p.id, p.n, p.who, p.name, p.at, p.party, p.lead, p.copy, p.since}
}

// about has the pages look again who is there. When many come at once, after a new start for example, once is enough for all of them.
func (s *Service) about() {
	if s.news {
		return
	}
	s.news = true
	time.AfterFunc(settled, func() {
		s.mu.Lock()
		s.news = false
		s.mu.Unlock()
		s.live.Changed(context.Background(), live.About)
	})
}

// join lets somebody in who hangs on this server. Nobody hears of them before they say where they are. key is what the page calls itself:
// one whose line broke is the same player when it comes back with it, so that nobody sees them twice, and whoever rides with them stays seated.
func (s *Service) join(who, name, key string, f Frame, apart []string, t Ties, say func(told), stop func()) *player {
	id := secret.Passing() // others draw somebody without looks by its first letters
	if key != "" {
		id = secret.Hash(who + " " + key)[:24]
	}
	// it counts on from there also on another server
	p := &player{id: id, who: who, name: name, frame: f, say: say, stop: stop, apart: map[string]bool{}, near: map[string]bool{}, fades: map[string]time.Time{}, n: int(time.Now().UnixMilli())}
	p.tie(t)
	for _, o := range apart {
		p.apart[o] = true
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if was := s.mine[id]; was != nil {
		p.copy, p.since = was.copy, was.since
		at := was.at
		s.put(was, nil)
		for id := range was.fades {
			s.clear(was, id)
		}
		s.put(p, at)
	}
	s.mine[p.id] = p
	say(told{Kind: "near", Count: new(int)})
	return p
}

// move says where they are now.
func (s *Service) move(p *player, at *where) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.mine[p.id] != p {
		return
	}
	was := p.at
	p.n++
	at = p.frame.told(at)
	// whoever rides with somebody hears of them wherever they go, so they have to be there when they get in
	if at.With != "" && (was == nil || was.With != at.With) {
		if o := s.all[at.With]; o == nil || o.left || p.apart[o.Who] || !hears(at, o.Here) {
			at.With = ""
		}
	}
	s.put(p, at)
	came := was == nil || !was.ground().beside(at.ground())
	moved := false
	if came || was.ground() != at.ground() || was.With != at.With {
		moved = s.place(p, came)
		s.put(p, at)
	}
	now := at.cell()
	if was == nil || was.cell() != now {
		s.listen()
		if was != nil {
			s.publish(context.Background(), was.cell().subject(), p.word("here")) // for those who were near there
		}
	}
	s.publish(context.Background(), now.subject(), p.word("here"))
	spot, old := spotOf(at), &At{}
	if was != nil {
		old = spotOf(was)
	}
	other := spot.E != old.E || spot.S != old.S || spot.Out != old.Out
	if fresh := !s.isHere(p.who); fresh || other || moved || time.Since(p.shown) > 2*time.Second {
		s.show(p)
		if fresh {
			pr := p.presence()
			pr.heard = p.shown
			s.here[p.id] = pr // before the bus brings it, so that this is said once
			s.about()
		}
	}
}

// show says where somebody is for the list of everybody.
func (s *Service) show(p *player) {
	p.shown = time.Now()
	s.publish(context.Background(), present, p.presence())
}
func (p *player) presence() presence {
	return presence{ID: p.id, Who: p.who, At: spotOf(p.at), Party: p.party, Copy: p.copy}
}
func spotOf(w *where) *At {
	at := &At{spot: w.At}
	if w.Out != nil {
		at.Out = w.Out.On
	}
	return at
}
func (s *Service) isHere(who string) bool {
	for _, p := range s.here {
		if p.Who == who {
			return true
		}
	}
	return false
}

// broke is for a line that ended without a word: they get a while to come back before the others hear that they are gone.
func (s *Service) broke(p *player) {
	s.mu.Lock()
	defer s.mu.Unlock()
	p.off = true
	time.AfterFunc(back, func() { s.leave(p) })
}
func (s *Service) leave(p *player) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.mine[p.id] != p {
		return
	}
	delete(s.mine, p.id)
	if p.at == nil {
		return
	}
	here := p.at
	s.put(p, nil)
	p.at = here
	for id := range p.fades {
		s.clear(p, id)
	}
	// they came back to another server
	if o := s.all[p.id]; o != nil && o.N > p.n {
		s.listen()
		return
	}
	p.n++
	s.publish(context.Background(), p.at.cell().subject(), p.word("gone"))
	delete(s.here, p.id)
	s.publish(context.Background(), present, presence{ID: p.id, Who: p.who})
	s.about()
	s.forget(p.id)
	s.listen()
}

// listen hears of the squares that somebody here is in or next to, and of no others.
func (s *Service) listen() {
	want := map[cell]bool{}
	for _, p := range s.mine {
		if p.at != nil {
			for _, c := range p.at.cell().around() {
				want[c] = true
			}
		}
	}
	var fresh []cell
	for c := range want {
		if s.hears[c] != nil {
			continue
		}
		stop, err := s.bus.Subscribe(c.subject(), func(_ context.Context, raw []byte) { s.heard(c, raw) })
		if err != nil {
			s.log.Warn("can't hear a part of the world", "error", web.Kind(err))
			continue
		}
		s.hears[c] = stop
		s.publish(context.Background(), c.subject(), word{Kind: "ask"})
		fresh = append(fresh, c)
	}
	if len(fresh) > 0 {
		// it takes a moment until the other servers know that this one listens, and what they say until then never gets here
		time.AfterFunc(settled, func() {
			s.mu.Lock()
			defer s.mu.Unlock()
			for _, c := range fresh {
				if s.hears[c] != nil {
					s.publish(context.Background(), c.subject(), word{Kind: "ask"})
				}
			}
		})
	}
	for c, stop := range s.hears {
		if want[c] {
			continue
		}
		stop()
		delete(s.hears, c)
		for id, o := range s.all {
			if s.mine[id] == nil && o.Here.cell() == c {
				s.forget(id)
			}
		}
	}
}

// heard is a word that was said in a square, by anybody, those here included.
func (s *Service) heard(c cell, raw []byte) {
	var w word
	if json.Unmarshal(raw, &w) != nil {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.hears[c] == nil {
		return // said just before the last one here left: nobody would ever forget it again
	}
	if w.Kind == "ask" {
		for _, p := range s.mine {
			if p.at != nil && p.at.cell() == c {
				s.publish(context.Background(), c.subject(), p.word("here"))
			}
		}
		return
	}
	o := s.all[w.ID]
	if o != nil && w.N <= o.N {
		o.heard = time.Now()
		return
	}
	if w.Kind == "gone" {
		s.forget(w.ID)
		// what was said before may still come by another way
		w.Here = &where{}
		s.all[w.ID] = &somebody{word: w, heard: time.Now(), left: true}
		return
	}
	if w.Here == nil {
		return
	}
	if o != nil && !o.left && o.Copy != w.Copy {
		s.sortSoon() // whoever they were with may follow
	}
	old := o
	if old != nil && old.left {
		old = nil
	}
	o = &somebody{word: w, heard: time.Now()}
	s.all[w.ID] = o
	for _, p := range s.within(old, o) {
		// a party stays together, and so does whoever is in one ship
		if p.at != nil && p.copy != w.Copy && (w.Party != "" && w.Party == p.party || p.at.With == w.ID) && s.place(p, false) {
			s.tell(p)
		}
		s.meet(p, o, true)
	}
	// who is near whoever hasn't gone anywhere they hear from those
	if p := s.mine[w.ID]; p != nil && p.at != nil && (!p.looked || old == nil || old.Copy != w.Copy || old.Party != w.Party || old.Here.reach() != w.Here.reach()) {
		p.looked = true
		for id, other := range s.all {
			if id != w.ID {
				s.meet(p, other, false)
			}
		}
	}
}

// link is what somebody has in common with others who are to hear of them: a square in one copy of it, a party, or a ship, by its pilot.
type link struct {
	cell        cell
	copy        int
	party, ship string
}

// put has somebody of this server stand somewhere else, or nowhere. It has to be said again when their copy or their party has changed.
func (s *Service) put(p *player, at *where) {
	p.at = at
	var now []link
	if at != nil {
		now = append(now, link{cell: at.cell(), copy: p.copy})
		if p.party != "" {
			now = append(now, link{party: p.party})
		}
		if at.With != "" {
			now = append(now, link{ship: at.With})
		}
	}
	if slices.Equal(now, p.links) {
		return
	}
	for _, l := range p.links {
		if delete(s.known[l], p.id); len(s.known[l]) == 0 {
			delete(s.known, l)
		}
	}
	for _, l := range now {
		if s.known[l] == nil {
			s.known[l] = map[string]*player{}
		}
		s.known[l][p.id] = p
	}
	p.links = now
}

// within are those of this server who can have to do with somebody: whoever is near in the same copy, in one party, or in one ship with
// them, and whoever was so until now. Somebody can be in it twice, which does no harm.
func (s *Service) within(was, o *somebody) []*player {
	var all []*player
	these := func(l map[string]*player) {
		for _, p := range l {
			if p.id != o.ID {
				all = append(all, p)
			}
		}
	}
	add := func(o *somebody) {
		for _, c := range o.Here.cell().around() {
			these(s.known[link{cell: c, copy: o.Copy}])
		}
		if p := s.mine[o.Here.With]; p != nil {
			all = append(all, p)
		}
		if o.Party != "" {
			these(s.known[link{party: o.Party}])
		}
	}
	add(o)
	if was != nil && (was.Here.cell() != o.Here.cell() || was.Here.With != o.Here.With || was.Copy != o.Copy || was.Party != o.Party) {
		add(was)
	}
	these(s.known[link{ship: o.ID}])
	// they are in another copy now, and still seen for a moment
	these(s.fades[o.ID])
	return all
}

// reach is all that decides whom somebody hears of.
type reach struct {
	on   ground
	up   bool
	with string
}

func (w *where) reach() reach { return reach{w.ground(), w.Ship != nil && w.Ship.Up, w.With} }

// meet tells one player of another if they are close, or that they no longer are. moved: whether it was the other one who did.
func (s *Service) meet(p *player, o *somebody, moved bool) {
	if p.at == nil || o.left {
		return
	}
	// whoever rides along hears of the pilot wherever they go
	aboard := p.at.With == o.ID || o.Here.With == p.id
	if p.apart[o.Who] || !aboard && !hears(p.at, o.Here) {
		s.part(p, o.ID)
		return
	}
	known := p.near[o.ID]
	if aboard || o.Copy == p.copy || p.party != "" && o.Party == p.party {
		s.clear(p, o.ID)
	} else if !s.fading(p, o.ID) {
		s.part(p, o.ID)
		return
	}
	if !known || moved {
		p.say(told{Kind: "here", ID: o.ID, Who: &o.Who, Name: &o.Name, Here: p.frame.heard(o.Here)})
	}
	if !known {
		p.near[o.ID] = true
		p.count()
	}
}

// fading says whether somebody who is in another copy is still seen: for a moment, if they were before.
func (s *Service) fading(p *player, id string) bool {
	if !p.near[id] {
		return false
	}
	until, is := p.fades[id]
	if !is {
		p.fades[id] = time.Now().Add(lingers)
		if s.fades[id] == nil {
			s.fades[id] = map[string]*player{}
		}
		s.fades[id][p.id] = p
		time.AfterFunc(lingers, func() {
			s.mu.Lock()
			defer s.mu.Unlock()
			if o := s.all[id]; o != nil && s.mine[p.id] == p {
				s.meet(p, o, false)
			}
		})
		return true
	}
	return time.Now().Before(until)
}
func (s *Service) clear(p *player, id string) {
	if _, is := p.fades[id]; !is {
		return
	}
	delete(p.fades, id)
	if delete(s.fades[id], p.id); len(s.fades[id]) == 0 {
		delete(s.fades, id)
	}
}
func (p *player) count() { n := len(p.near); p.say(told{Kind: "near", Count: &n}) }
func (s *Service) part(p *player, id string) {
	s.clear(p, id)
	if p.near[id] {
		delete(p.near, id)
		p.say(told{Kind: "gone", ID: id})
		p.count()
	}
}
func (s *Service) forget(id string) {
	delete(s.all, id)
	for _, p := range s.mine {
		s.part(p, id)
	}
}

// sweep says again where everybody here is, and drops whoever has not been heard of, because their server is gone.
func (s *Service) sweep() {
	s.mu.Lock()
	defer s.mu.Unlock()
	if len(s.mine) > 0 { // or a server where nobody is would have something to report
		defer telemetry.Beat("sweep")()
	}
	for _, p := range s.mine {
		if p.at != nil && !p.off {
			s.publish(context.Background(), p.at.cell().subject(), p.word("here"))
			s.publish(context.Background(), present, p.presence())
		}
	}
	for id, o := range s.all {
		if time.Since(o.heard) > gone {
			s.forget(id)
		}
	}
	for id, p := range s.here {
		if time.Since(p.heard) > gone {
			delete(s.here, id)
		}
	}
	s.sort()
}
