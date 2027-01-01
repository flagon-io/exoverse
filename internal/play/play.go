// Package play has everyone who plays, over one WebSocket each. A player hears of the others who are near and of nobody else, so that it
// makes no difference how many there are in the world. The world is cut into large squares, and what happens in one goes over the bus to
// the servers that have somebody in it or next to it. Nothing of it is kept.
package play

import (
	"cmp"
	"context"
	"encoding/json/v2"
	"fmt"
	"log/slog"
	"slices"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/bus"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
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
	// On is what ground they are on, and Berth what their ship is on: see hears.go.
	On    lies `json:"on,omitzero"`
	Berth lies `json:"berth,omitzero"`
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
	// sees are those whose home they may know, and yards the ground of those homes. stale: that couldn't be looked up.
	sees  map[string]bool
	holds []link
	yards []homes.Yard
	stale bool
	// pass is the last time they were counted among those who may hear of something.
	pass int
	// on is the ground they are on, and berth what their ship is on.
	on, berth lies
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
	// Ship is which one they are under way in, by its pilot.
	Ship  string `json:"ship,omitzero"`
	On    lies   `json:"on,omitzero"`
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
	// Meeting is where on a tile strangers can meet. Without it, nowhere on the earth.
	Meeting func(ctx context.Context, t geo.Tile) (*homes.Meeting, error)
	// Most is how many can be around at once, or 0. Crowd is how many see each other in one place before there is another copy of it, or 0.
	Most, Crowd int

	mu   sync.Mutex
	mine map[string]*player
	// known is the same by what connects them to others: see links.
	known map[link]map[string]*player
	all   map[string]*somebody
	// heardBy are those who hear of somebody right now, so that none of them is left out when that is over.
	heardBy map[string]map[string]*player
	listens map[cell]func()
	ground  map[geo.Tile]*patch
	asking  chan struct{}
	// turns counts how often it changed who belongs to whom. round: everybody is looked up again, and more: once more after that.
	turns, passes int
	round, more   bool
	here          map[string]presence
	// home is who was at home at the last mark, by account, and marked is when that was.
	home   map[string]bool
	marked time.Time
	// news: pages are about to be told that somebody came or went.
	news bool
	// sorts: the crowds are about to be looked at.
	sorts bool
	stamp int64
}

func NewService(b bus.Bus, who *accounts.Client, l *live.Teller, from func(ctx context.Context, who string) (*Frame, error), log *slog.Logger) *Service {
	return &Service{bus: b, who: who, live: l, from: from, log: log, mine: map[string]*player{}, known: map[link]map[string]*player{}, all: map[string]*somebody{}, heardBy: map[string]map[string]*player{}, listens: map[cell]func(){}, ground: map[geo.Tile]*patch{}, asking: make(chan struct{}, asks), here: map[string]presence{}, marked: time.Now().Truncate(marks)}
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
	still, err := s.bus.Subscribe(live.Subject, s.changed)
	if err != nil {
		stop()
		deaf()
		return err
	}
	go func() {
		defer stop()
		defer deaf()
		defer still()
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

// Whereabouts is where somebody is, as somebody else may know it. With nothing in it all that is known is that they play.
type Whereabouts struct {
	// Spot is for whoever may know where they live, and at a landmark for everybody who gets to know anything.
	Spot *homes.Where `json:"spot,omitzero"`
	// Out is what they are close to, off the earth.
	Out string `json:"out,omitzero"`
	// Place is the landmark they are at, or `visitors` for a Visitors' Bureau.
	Place string `json:"place,omitzero"`
	// Home: they are at home, or were at the last mark.
	Home bool `json:"home,omitzero"`
	// Apart: so close that one would see them, but in another copy of the place.
	Apart bool `json:"apart,omitzero"`
}

// visitors is the place that every Visitors' Bureau is, since which one it is would say what town somebody lives in.
const visitors = "visitors"

// Present is where everybody is who plays right now, by account, as somebody may know it who knows the home of these. Whoever has two pages open is
// where the last word came from. Nobody has a spot for whoever has no place of their own to tell it from.
func (s *Service) Present(f *Frame, who string, knows []string) map[string]Whereabouts {
	s.mu.Lock()
	defer s.mu.Unlock()
	last, out := s.last(), map[string]Whereabouts{}
	me, here := last[who]
	for id, p := range last {
		w := Whereabouts{Out: p.At.Out, Apart: here && !same(me, p) && me.At.ground().beside(p.At.ground())}
		if w.Out == "" {
			known := slices.Contains(knows, id)
			if w.Place = p.On.Place; w.Place == "" && p.On.Public {
				w.Place = visitors
			}
			w.Home = w.Place == "" && (known && p.On.Lives || !known && s.home[id])
			if f != nil && (known || p.On.Place != "") {
				at := homes.Where(f.fromMap(p.At.spot))
				w.Spot = &at
			}
		}
		out[id] = w
	}
	return out
}

// marks is how often it is looked who is at home, for whoever may not know where that is. Would they hear of it at once, then the time it takes
// somebody from a landmark to their door said how far off it is.
const marks = 10 * time.Minute

// Mark looks who is at home.
func (s *Service) Mark() {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.mark()
}
func (s *Service) mark() {
	s.home = map[string]bool{}
	for id, p := range s.last() {
		if p.On.Lives {
			s.home[id] = true
		}
	}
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

// same says whether no crowd is between two who are close: they are in the same copy of the place, in one party or ship, or where there are
// no copies.
func same(a, b presence) bool {
	return a.Copy == b.Copy || !a.On.Public || !b.On.Public || a.Ship != "" && a.Ship == b.Ship || a.Party != "" && a.Party == b.Party
}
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
	return word{kind, p.id, p.n, p.who, p.name, p.at, p.party, p.lead, p.copy, p.since, p.on, p.berth}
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
		s.deafen(was)
		p.on, p.berth = was.on, was.berth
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
	if at.Out != nil {
		// where they were on the earth is nothing to tell, and nobody out there needs it
		at.At, at.Y, at.Yaw, at.Car, at.Ship = spot{}, 0, 0, nil, nil
	}
	if at.With != "" && !s.rides(p, was, at) {
		at.With = ""
	}
	on := p.on
	p.at = at
	other := s.lay(p)
	s.put(p, at)
	came := p.on.Public && !on.Public || was == nil || !was.ground().beside(at.ground())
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
	other = other || spot.E != old.E || spot.S != old.S || spot.Out != old.Out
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
	pr := presence{ID: p.id, Who: p.who, At: spotOf(p.at), Party: p.party, Copy: p.copy, On: p.on}
	if p.at.With != "" || p.at.flies() {
		pr.Ship = cmp.Or(p.at.With, p.id)
	}
	return pr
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
	s.deafen(p)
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
		if s.listens[c] != nil {
			continue
		}
		stop, err := s.bus.Subscribe(c.subject(), func(_ context.Context, raw []byte) { s.heard(c, raw) })
		if err != nil {
			s.log.Warn("can't hear a part of the world", "error", web.Kind(err))
			continue
		}
		s.listens[c] = stop
		s.publish(context.Background(), c.subject(), word{Kind: "ask"})
		fresh = append(fresh, c)
	}
	if len(fresh) > 0 {
		// it takes a moment until the other servers know that this one listens, and what they say until then never gets here
		time.AfterFunc(settled, func() {
			s.mu.Lock()
			defer s.mu.Unlock()
			for _, c := range fresh {
				if s.listens[c] != nil {
					s.publish(context.Background(), c.subject(), word{Kind: "ask"})
				}
			}
		})
	}
	for c, stop := range s.listens {
		if want[c] {
			continue
		}
		stop()
		delete(s.listens, c)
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
	if s.listens[c] == nil {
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
	// those who ride with them hear of each other only as long as the ship is under way
	if old != nil && old.Here.flies() != w.Here.flies() {
		for _, p := range s.known[link{ship: w.ID}] {
			for id, other := range s.all {
				if id != p.id && other.Here.With == w.ID {
					s.meet(p, other, false)
				}
			}
		}
	}
	// who is near whoever hasn't gone anywhere they hear from those
	if p := s.mine[w.ID]; p != nil && p.at != nil && (!p.looked || old == nil || old.Copy != w.Copy || old.Party != w.Party || old.On != w.On || old.Here.reach() != w.Here.reach()) {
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
	// sees is somebody whose home they may know, and home whose ground they are on.
	sees, home string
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
		if p.on.Home != "" {
			now = append(now, link{home: p.on.Home})
		}
		now = append(now, p.holds...)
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
// them, may know their home, or is on the same ground, and whoever was so until now.
func (s *Service) within(was, o *somebody) []*player {
	var all []*player
	s.passes++
	this := func(p *player) {
		if p.id != o.ID && p.pass != s.passes {
			p.pass = s.passes
			all = append(all, p)
		}
	}
	these := func(l map[string]*player) {
		for _, p := range l {
			this(p)
		}
	}
	add := func(o *somebody) {
		for _, c := range o.Here.cell().around() {
			these(s.known[link{cell: c, copy: o.Copy}])
		}
		if p := s.mine[o.Here.With]; p != nil {
			this(p)
		}
		if o.Here.With != "" {
			these(s.known[link{ship: o.Here.With}])
		}
		if o.Party != "" {
			these(s.known[link{party: o.Party}])
		}
		if o.On.Home != "" {
			these(s.known[link{home: o.On.Home}])
		}
	}
	add(o)
	if was != nil && (was.Here.cell() != o.Here.cell() || was.Here.With != o.Here.With || was.Copy != o.Copy || was.Party != o.Party) {
		add(was)
	}
	these(s.known[link{ship: o.ID}])
	these(s.known[link{sees: o.Who}])
	these(s.heardBy[o.ID])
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
	if !s.hears(p, &o.word) {
		s.part(p, o.ID)
		if p.at.With == o.ID {
			// the ship came down where they may not know of the pilot, so they are on their own
			at := *p.at
			at.With = ""
			p.at = &at
			s.tell(p)
		}
		return
	}
	known := p.near[o.ID]
	if o.Copy == p.copy || !p.on.Public || !o.On.Public || s.aboard(p, &o.word) || p.party != "" && o.Party == p.party {
		delete(p.fades, o.ID)
	} else if !s.fading(p, o.ID) {
		s.part(p, o.ID)
		return
	}
	if !known || moved {
		p.say(told{Kind: "here", ID: o.ID, Who: &o.Who, Name: &o.Name, Here: s.tells(p, &o.word)})
	}
	if !known {
		p.near[o.ID] = true
		if s.heardBy[o.ID] == nil {
			s.heardBy[o.ID] = map[string]*player{}
		}
		s.heardBy[o.ID][p.id] = p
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

// deafen is for somebody who goes: nobody tells them anything any more.
func (s *Service) deafen(p *player) {
	for id := range p.near {
		s.unheard(p, id)
	}
}
func (s *Service) unheard(p *player, id string) {
	if delete(s.heardBy[id], p.id); len(s.heardBy[id]) == 0 {
		delete(s.heardBy, id)
	}
}
func (p *player) count() { n := len(p.near); p.say(told{Kind: "near", Count: &n}) }
func (s *Service) part(p *player, id string) {
	delete(p.fades, id)
	if p.near[id] {
		delete(p.near, id)
		s.unheard(p, id)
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
		if p.stale {
			go s.again(p)
		}
		if p.at != nil && !p.off {
			s.look(p) // what is public there may have changed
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
	if now := time.Now().Truncate(marks); now != s.marked {
		s.marked = now
		s.mark()
	}
	s.tidy()
	s.sort()
}
