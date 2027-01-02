// Package story keeps how far everybody is: their quests, their goods, their gun and their lab. A client says what somebody did, and
// the rules here say what comes of it. They are the same ones as in src/rules/story/deeds.ts, and a test holds the two against each other.
package story

import (
	"cmp"
	"fmt"
	"maps"
	"math"
	"slices"
	"strings"

	"github.com/flagon-io/exoverse/internal/content"
)

type Load = content.Load

// Stood is where something is on the plan of the house, and how it is turned.
type Stood struct {
	Kind string  `json:"kind"`
	X    float64 `json:"x"`
	Y    float64 `json:"y"`
	Z    float64 `json:"z"`
	Turn float64 `json:"turn"`
}

// Placed is the hatch at home: where it lies on the plan of the house, or, up, on which wall it is. x and z are then on the wall, and y is the floor below.
type Placed struct {
	X    float64 `json:"x"`
	Y    float64 `json:"y"`
	Z    float64 `json:"z"`
	Turn float64 `json:"turn"`
	Up   bool    `json:"up,omitzero"`
}

// Story is how things are for one player.
type Story struct {
	Begun   bool              `json:"begun"`
	Done    []string          `json:"done"`
	At      map[string][]int  `json:"at"` // how far along each quest is, by its steps
	Kit     []string          `json:"kit"`
	Goods   Load              `json:"goods"` // what they carry about
	Tank    map[string]int    `json:"tank"`  // portals left in the gun, by what they are made with
	Stash   Load              `json:"stash"` // what lies in the bins at home
	Read    []string          `json:"read"`
	Drawers int               `json:"drawers"` // how many rows the wall of drawers has, beyond those that it came with
	Stamps  []string          `json:"stamps"`  // the Visitors' Bureaus they have been to
	Errands int               `json:"errands"`
	Cash    int               `json:"cash"`
	Rides   []string          `json:"rides"` // bought, and theirs for good
	Pets    []string          `json:"pets"`  // the animals that live with them
	Jetpack bool              `json:"jetpack"`
	Hour    Hour              `json:"hour"`
	Worn    map[string]Worn   `json:"worn"` // what the clerks have seen a lot of lately
	Orders  Day               `json:"orders"`
	Bowled  Day               `json:"bowled"` // the games that were paid for, by what they came to
	Season  Season            `json:"season"` // what they have found in the last one: see seasons.go
	Spied   Spied             `json:"spied"`  // where a Skulk was seen: see skulks.go
	Mine    Mine              `json:"mine"`
	Ring    int               `json:"ring"` // how much of the ring in the lab is closed
	Garden  Grounds           `json:"garden"`
	Basket  map[string]int    `json:"basket"` // handfuls of each crop in the kitchen
	Mother  Mother            `json:"mother"`
	Hatch   map[string]Placed `json:"hatch"`   // the way down to the lab in each of their homes, by its lot
	Ideas   []string          `json:"ideas"`   // what they have worked out from the pages of the notebook
	Taps    map[string]Tap    `json:"taps"`    // their lines to the thin spots around home
	Parcels []Parcel          `json:"parcels"` // from the Heap: on their way, or at the door
	Things  map[string]int    `json:"things"`  // still in their boxes
	Bag     map[string]int    `json:"bag"`     // from the shops on the earth, to be used later
	Decor   []Decor           `json:"decor"`   // and what stands at home
	Bought  []string          `json:"bought"`  // from the stores on Exo
	On      []string          `json:"on"`      // and what of it is on now
	Ship    *Ship             `json:"ship"`    // nothing for one that has never been anywhere: it stands at home
	Lore    map[string]int    `json:"lore"`    // what they have found out about everybody else, once they know that there is an everybody else
	Green   int64             `json:"green"`   // when they first opened a green door, in seconds, or 0
	Left    string            `json:"left"`    // what of theirs stands on the shelf Downstairs, for good
	Seat    string            `json:"seat"`    // what is written on the chair on Fallow: "map", "blank", or nothing for whoever has yet to be asked

	Seen  []string           `json:"been"`  // where they have been, apart from the Bureaus: see achievements.go
	Tally map[string]int     `json:"tally"` // how often they did what is only counted
	Won   map[string][]int64 `json:"won"`   // when each step of an achievement was reached, in seconds
	Title string             `json:"title"` // what they call themselves
}

// Mine is how much of the moon mine somebody has repaired, and when its crate was last emptied.
type Mine struct {
	Built int   `json:"built"`
	At    int64 `json:"at"`
}

// Hour is what small jobs paid in the hour that is counted now, and when that began.
type Hour struct {
	Since int64 `json:"since"`
	Sum   int   `json:"sum"`
}

// Worn is how many of a good, and when that was.
type Worn [2]int64

// Day is which of its orders are done.
type Day struct {
	Day  int64 `json:"day"`
	Done []int `json:"done"`
}

// New is somebody's first morning. Nothing in it is nil, since clients count on that.
func New() Story {
	return Story{
		Cash: content.Get().Limits.Start,
		Done: []string{}, At: map[string][]int{}, Kit: []string{}, Read: []string{}, Stamps: []string{}, Rides: []string{}, Pets: []string{},
		Goods: Load{}, Tank: map[string]int{}, Stash: Load{}, Worn: map[string]Worn{}, Orders: Day{Done: []int{}}, Bowled: Day{Done: []int{}}, Season: Season{Spots: []string{}}, Spied: Spied{Spots: []string{}},
		Garden: Grounds{}, Basket: map[string]int{}, Mother: Mother{Given: []string{}}, Hatch: map[string]Placed{}, Ideas: []string{}, Taps: map[string]Tap{},
		Parcels: []Parcel{}, Things: map[string]int{}, Bag: map[string]int{}, Decor: []Decor{}, Bought: []string{}, On: []string{},
		Lore: map[string]int{}, Seen: []string{}, Tally: map[string]int{}, Won: map[string][]int64{},
	}
}

// hour is what small jobs have paid so far in the hour that is counted.
func (s Story) hour(now int64) Hour {
	if now < s.Hour.Since || now-s.Hour.Since >= 3600 {
		return Hour{Since: now}
	}
	return s.Hour
}

// Outcome is what comes of a deed.
type Outcome struct {
	Story    Story
	Finished []content.Quest
	Begun    []content.Quest
	Said     []string
	Got      Load // what fit into the pockets
}

// ---------- goods ----------

func plus(a, b Load, k int) Load {
	out := Load{}
	for _, g := range content.Get().Goods {
		if n := max(0, a[g.ID]+b[g.ID]*k); n > 0 {
			out[g.ID] = n
		}
	}
	return out
}
func count(l Load) (n int) {
	for _, g := range content.Get().Goods {
		n += l[g.ID]
	}
	return n
}
func covers(have, cost Load) bool {
	for g, n := range cost {
		if have[g] < n {
			return false
		}
	}
	return true
}

// fits is as much of something as there is room for, the rare things first.
func fits(what Load, room int) Load {
	goods := slices.Clone(content.Get().Goods)
	slices.SortStableFunc(goods, func(a, b content.Good) int { return cmp.Compare(b.Worth, a.Worth) })
	out := Load{}
	for _, g := range goods {
		if n := min(what[g.ID], max(0, room)); n > 0 {
			out[g.ID] = n
			room -= n
		}
	}
	return out
}

// ---------- what somebody has ----------

// Shut says whether the rest of the world is still out of reach: until Tilda has lent somebody the cutter.
func (s Story) Shut() bool { return !slices.Contains(s.Kit, "cutter") }

// Owned is everything one has at home, for whoever stands at the bench.
func (s Story) Owned() Load { return plus(s.Goods, s.Stash, 1) }

// Room is how much fits into the storage.
func (s Story) Room() int {
	l := content.Get().Limits
	return l.Room + l.Bins*s.Drawers
}

// spend uses something up: first what is in the pockets, then what is in the bins.
func (s Story) spend(cost Load) Story {
	left := Load{}
	for g, n := range cost {
		left[g] = max(0, n-s.Goods[g])
	}
	s.Goods, s.Stash = plus(s.Goods, cost, -1), plus(s.Stash, left, -1)
	return s
}

// Waiting is the mail in the box, the oldest first.
func (s Story) Waiting() (all []content.Letter) {
	if !s.Begun {
		return nil
	}
	for _, l := range content.Get().Letters {
		if !slices.Contains(s.Read, l.ID) && (l.After == "" || slices.Contains(s.Done, l.After)) {
			all = append(all, l)
		}
	}
	return all
}

// ---------- quests ----------

// Knows says whether they have seen who the Office belongs to, which is at the Layover.
func (s Story) Knows() bool {
	at := s.At["layover"]
	return s.Past("layover") || len(at) > 0 && at[0] > 0
}

// Past says whether a quest is behind somebody.
func (s Story) Past(id string) bool { return slices.Contains(s.Done, id) }

// digs says whether they may put the hatch down, and move it: from the moment Tilda gives them the lab.
func (s Story) digs() bool {
	return s.Past("bench") || slices.ContainsFunc(s.Open(), func(q content.Quest) bool { return q.ID == "bench" })
}

// Open is what there is to do now, in the order it is written down in, and an errand once there is nothing else.
func (s Story) Open() (all []content.Quest) {
	if !s.Begun {
		return nil
	}
	over := true
	for _, q := range content.Get().Quests {
		if q.Soon || s.Past(q.ID) {
			continue
		}
		// what can't be seen coming is only there once it has begun, and nothing waits for it
		if _, begun := s.At[q.ID]; !begun && (q.Hush || slices.ContainsFunc(q.Until, s.Past)) {
			continue
		}
		over = false
		if q.Hush || !slices.ContainsFunc(q.After, func(id string) bool { return !s.Past(id) }) {
			all = append(all, q)
		}
	}
	if over {
		q, _ := errand(s.Errands)
		return []content.Quest{q}
	}
	return all
}

// sudden is what begins without anybody having seen it coming: with its own first step, once it can.
func (s Story) sudden(what string) (all []content.Quest) {
	for _, q := range content.Get().Quests {
		if _, begun := s.At[q.ID]; !begun && q.Hush && !q.Soon && s.Begun && !s.Past(q.ID) && slices.Contains(q.Steps[0].On, what) && !slices.ContainsFunc(q.After, func(id string) bool { return !s.Past(id) }) {
			all = append(all, q)
		}
	}
	return all
}

// thought says whether anybody would think of making a part yet.
func (s Story) thought(p content.Part) bool {
	return p.Quest == "" || s.Past(p.Quest) || slices.ContainsFunc(s.Open(), func(q content.Quest) bool { return q.ID == p.Quest })
}

// StepOf is the step a quest is at, and how much of it is done. The step is -1 when there is none left.
func (s Story) StepOf(q content.Quest) (i, now int) {
	at := s.At[q.ID]
	for i, t := range q.Steps {
		n := 0
		if i < len(at) {
			n = at[i]
		}
		if n < t.Times() {
			return i, n
		}
	}
	return -1, 0
}

// settled is how long somebody has had their green before it takes them somewhere by itself, in seconds.
const settled = 86_400

// falls says whether the next green door may be the wrong one: once, and never on the first day.
func (s Story) falls(now int64) (content.Quest, bool) {
	all := content.Get().Quests
	i := slices.IndexFunc(all, func(q content.Quest) bool { return q.ID == "ward" })
	if i < 0 || all[i].Soon || !s.Begun || s.Past("ward") || s.Green <= 0 || now-s.Green < settled || !slices.Contains(s.Kit, "door") || s.Tank["green"] <= 0 {
		return content.Quest{}, false
	}
	if _, begun := s.At["ward"]; begun || slices.ContainsFunc(all[i].After, func(id string) bool { return !s.Past(id) }) {
		return content.Quest{}, false
	}
	return all[i], true
}

// Wants says whether something is what a quest is waiting for right now.
func (s Story) Wants(what string) bool {
	return slices.ContainsFunc(s.Open(), func(q content.Quest) bool {
		i, _ := s.StepOf(q)
		return i >= 0 && slices.Contains(q.Steps[i].On, what)
	})
}

// dice is the same as in src/rules/base/rough.ts, so that the same number is the same errand everywhere.
func dice(seed int) func() float64 {
	a := uint32(int32(seed)) ^ 0x9e3779b9
	return func() float64 {
		a += 0x6d2b79f5
		t := (a ^ a>>15) * (1 | a)
		t = (t + (t^t>>7)*(61|t)) ^ t
		return float64(t^t>>14) / (1 << 32)
	}
}
func round(f float64) int { return int(math.Floor(f + 0.5)) }

// errand is what the clerk wants next, once the story has nothing left to ask, and what that takes.
func errand(n int) (content.Quest, Load) {
	r := content.Get()
	roll := dice(n*77 + 5)
	roll()
	e := r.Errands[int(roll()*float64(len(r.Errands)))]
	g, _ := r.Good(e.Good)
	more := round(float64(e.Many) * (1 + math.Min(2, float64(n)*0.08)))
	what := fmt.Sprintf("%d %s", more, strings.ToLower(g.Name))
	return content.Quest{
		ID: fmt.Sprintf("errand%d", n), Chapter: "Errands for the clerk", Name: what, Say: e.Why + ".",
		Steps: []content.Step{{Say: "Bring " + what + " to the workbench in your lab", On: []string{"errand"}}},
		Pays:  content.Pays{Cash: round(float64(more*g.Worth)*2.2) + 80},
	}, Load{e.Good: more}
}

// close puts a quest behind somebody, with all that it pays.
func (s Story) close(q content.Quest) Story {
	s.At = maps.Clone(s.At)
	delete(s.At, q.ID)
	if strings.HasPrefix(q.ID, "errand") {
		s.Errands++
	} else {
		s.Done = append(slices.Clone(s.Done), q.ID)
	}
	s.Cash += q.Pays.Cash
	if len(q.Pays.Goods) > 0 {
		s.Goods = plus(s.Goods, q.Pays.Goods, 1)
	}
	for f, n := range q.Pays.Tank {
		s.Tank = with(s.Tank, f, min(content.Get().Limits.Tank, s.Tank[f]+n))
	}
	for _, t := range q.Pays.Things {
		s.Things = some(s.Things, t, 1)
	}
	s.Jetpack = s.Jetpack || q.Pays.Pack
	if p := q.Pays.Part; p != "" && !slices.Contains(s.Kit, p) {
		s.Kit = append(slices.Clone(s.Kit), p)
	}
	return s
}

// say is that something happened, and how the story goes on by it.
func (o *Outcome) say(what string, many int) {
	s := o.Story
	before := s.Open()
	at := make(map[string][]int, len(s.At))
	maps.Copy(at, s.At)
	moved := false
	var finished []content.Quest
	for _, q := range slices.Concat(before, s.sudden(what)) {
		i, _ := s.StepOf(q)
		if i < 0 || !slices.Contains(q.Steps[i].On, what) {
			continue
		}
		step := q.Steps[i]
		now := slices.Clone(at[q.ID])
		for n := len(now); n <= i; n++ {
			if n < i {
				now = append(now, q.Steps[n].Times())
			} else {
				now = append(now, 0)
			}
		}
		now[i] = min(step.Times(), now[i]+many)
		at[q.ID] = now
		moved = true
		if now[i] < step.Times() {
			continue
		}
		if step.Then != "" {
			o.Said = append(o.Said, step.Then)
		}
		if i == len(q.Steps)-1 {
			finished = append(finished, q)
		}
	}
	if !moved {
		return
	}
	s.At = at
	for _, q := range finished {
		s = s.close(q)
	}
	o.Story = s
	o.Finished = append(o.Finished, finished...)
	for _, q := range s.Open() {
		if !slices.ContainsFunc(before, func(b content.Quest) bool { return b.ID == q.ID }) {
			o.Begun = append(o.Begun, q)
		}
	}
}
