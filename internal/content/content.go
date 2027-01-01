// Package content holds the rules of the game as data: what there is to gather, to make and to do. They are written in TypeScript, in
// web/play/src/rules, and exported with "npm run content", so that every client and this server go by the same ones.
package content

import (
	_ "embed"
	"encoding/json/v2"
	"fmt"
	"regexp"
	"slices"
	"sync"
)

//go:embed content.json
var file []byte

// Load is an amount of goods, by their id.
type Load map[string]int

type Limits struct {
	Pockets int `json:"pockets"` // what somebody can carry
	Room    int `json:"room"`    // what fits into the storage at home
	Bins    int `json:"bins"`    // how much more each row of drawers holds
	Tank    int `json:"tank"`    // portals in the gun, of each fluid
	Stone   int `json:"stone"`   // the most that a single stone or plant has in it
	Drawers int `json:"drawers"` // how many more rows the wall of drawers in the lab can get
	Start   int `json:"start"`   // the money somebody begins with
	Hourly  int `json:"hourly"`  // the most that all work together pays in an hour
	Tired   int `json:"tired"`   // of how many of one good a clerk has seen enough
}

type Good struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Worth int    `json:"worth"`
	From  string `json:"from"`
}

type Part struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Say   string `json:"say"`
	Cost  Load   `json:"cost"`
	After string `json:"after"` // what has to be there first
	Hers  bool   `json:"hers"`  // Tilda makes it, and only while a quest asks for it
	Quest string `json:"quest"` // has to have come up before anybody would think of it
	Soon  bool   `json:"soon"`  // thought up, but not to be had yet
}

type Fluid struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Say   string `json:"say"`
	Needs string `json:"needs"` // the part that takes it
	Cost  Load   `json:"cost"`
	Makes int    `json:"makes"`
	Reach string `json:"reach"`
	Far   struct {
		Needs string `json:"needs"`
		Reach string `json:"reach"`
	} `json:"far"` // how far it goes with something more on the gun
	Soon bool `json:"soon"`
}

type Errand struct {
	Good string `json:"good"`
	Many int    `json:"many"`
	Why  string `json:"why"`
}

// Order is something that people order at a Bureau, about how many of it, and the quest that has to be behind somebody first.
type Order struct {
	Good  string `json:"good"`
	Many  int    `json:"many"`
	After string `json:"after"`
}

type Letter struct {
	ID    string   `json:"id"`
	From  string   `json:"from"`
	Title string   `json:"title"`
	Text  []string `json:"text"`
	After string   `json:"after"`
	Cash  int      `json:"cash"`
	Goods Load     `json:"goods"`
}

type Step struct {
	Say  string   `json:"say"`
	On   []string `json:"on"` // any of these counts
	Many int      `json:"many"`
	Then string   `json:"then"`
}

// Times is how often a step has to be done.
func (s Step) Times() int { return max(1, s.Many) }

type Pays struct {
	Cash   int            `json:"cash"`
	Goods  Load           `json:"goods"`
	Part   string         `json:"part"`
	Pack   bool           `json:"pack"`   // the jetpack
	Tank   map[string]int `json:"tank"`   // what doors run on
	Things []string       `json:"things"` // for home, in a box
}

// Item is for sale while a quest asks for it. Post is how much more it is by mail.
type Item struct {
	Name  string `json:"name"`
	Price int    `json:"price"`
	Post  int    `json:"post"`
}

type Quest struct {
	ID      string   `json:"id"`
	Name    string   `json:"name"`
	Chapter string   `json:"chapter"`
	Say     string   `json:"say"`
	Steps   []Step   `json:"steps"`
	After   []string `json:"after"`
	Until   []string `json:"until"` // whoever has any of these behind them doesn't come across it any more
	Soon    bool     `json:"soon"`
	Hush    bool     `json:"hush"` // nobody finds it anywhere before it has begun, and nothing waits for it
	Pays    Pays     `json:"pays"`
}

// Act is a chapter of the story. Side: nobody needs it for the end.
type Act struct {
	Name     string   `json:"name"`
	Side     bool     `json:"side,omitzero"`
	Episodes []string `json:"episodes"`
}

// Mine is the one on the moon: what is repaired there, one after the other, and what was in the crate to begin with.
type Mine struct {
	Left    int      `json:"left"`
	Repairs []Repair `json:"repairs"`
}

// Thing is something from the shop on the computer.
type Thing struct {
	Name  string `json:"name"`
	Price int    `json:"price"`
	Given bool   `json:"given"` // not for sale: it comes out of the story
}

// Pet is an animal from a shop for pets.
type Pet struct {
	Name  string `json:"name"`
	Price int    `json:"price"`
}

// Post is how many seconds a parcel takes, how many are on their way at once, and how much one can own and put up.
type Post struct {
	Takes   int64 `json:"takes"`
	Parcels int   `json:"parcels"`
	Owned   int   `json:"owned"`
	Up      int   `json:"up"`
}

// Boutiques are the stores on Exo: how many things each has out on a day, how many seconds after midnight it still sells yesterday's, and
// of which slots one can have more than one thing on.
type Boutiques struct {
	Stores []string        `json:"stores"`
	Out    int             `json:"out"`
	Grace  int64           `json:"grace"`
	Slots  map[string]bool `json:"slots"`
	// Here is what an ordinary shop on the earth has as well, and for how much.
	Here  map[string]int `json:"here"`
	Wares []Boutique     `json:"wares"`
}

// Seasons are the days on which the world is dressed for something: what a find pays, how many of them count on a day, by how many hours the
// clocks on earth differ from Greenwich at most, and each season by itself.
type Seasons struct {
	Pays int      `json:"pays"`
	Day  int      `json:"day"`
	Lags []int    `json:"lags"`
	All  []Season `json:"all"`
}

// Season goes from one day to another, by month and day. After so many finds there is something to keep.
type Season struct {
	ID    string `json:"id"`
	From  [2]int `json:"from"`
	To    [2]int `json:"to"`
	Gifts []struct {
		Many int    `json:"many"`
		What string `json:"what"`
	} `json:"gifts"`
}

// Stock is what the shops on the earth have: what each trade has on any day and what by turns, how many things are out at once, how much
// fits into somebody's bag, how many of something they can take at once, and how many numbers there are for shops.
type Stock struct {
	Out      int                `json:"out"`
	Bag      int                `json:"bag"`
	AtOnce   int                `json:"atonce"`
	Shops    int                `json:"shops"`
	Trades   []Trading          `json:"trades"`
	Articles map[string]Article `json:"articles"`
}

type Trading struct {
	Trade  string   `json:"trade"`
	Always []string `json:"always"`
	Some   []string `json:"some"`
}

// Article is one thing from a shop. Kind says where it goes: now, bag, home or wear. Is what it is called there, for the last two.
type Article struct {
	Price int    `json:"price"`
	Kind  string `json:"kind"`
	Keeps bool   `json:"keeps"` // using it doesn't use it up, and one is enough
	Is    string `json:"is"`
}

// Calling is how long a ship takes that comes by itself, by how good its engine is: between worlds by the farther one of the two, on the
// earth by the way, and across any other world always the same.
type Calling struct {
	Leagues []string            `json:"leagues"` // the closest first
	Of      map[string]string   `json:"of"`      // which one a body is in
	Times   map[string][4]int64 `json:"times"`   // 0: out of reach
	Land    struct {
		Least float64    `json:"least"`
		Each  float64    `json:"each"`
		Share [4]float64 `json:"share"`
	} `json:"land"`
	Across   [4]int64 `json:"across"`
	Homeward int64    `json:"homeward"` // back to the earth from where the engine doesn't reach
	Aloft    int64    `json:"aloft"`    // after so many seconds without a word it counts as parked
	Rises    int64    `json:"rises"`
	Sinks    int64    `json:"sinks"`
	Docks    []string `json:"docks"`   // what it can wait outside of
	Engines  []string `json:"engines"` // each better than the one before
	// how far one gets: which ring each league lies in, by the engine that goes there; the parts for a door of one's own, by the ring after
	// the first; and what the story takes one along to
	Rings   map[string]int `json:"rings"`
	Doors   []string       `json:"doors"`
	Carried []string       `json:"carried"`
	Far     map[string]int `json:"far"` // the first trips that lead to no place in particular
}

// Boutique is something from one of them, for dollars or else for goods.
type Boutique struct {
	ID    string `json:"id"`
	Store string `json:"store"`
	Slot  string `json:"slot"`
	Price int    `json:"price"`
	Cost  Load   `json:"cost"`
}

// Home is where things go that stand somewhere, and are never on or off.
const Home = "home"

// Segment is something that is missing of the ring in the lab, and what closes the gap.
type Segment struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Say  string `json:"say"`
	Cost Load   `json:"cost"`
}

// Repair is one step of it. From then on one more of what it fills the crate with is there every so many seconds, up to what it holds.
type Repair struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Say   string `json:"say"`
	Cost  Load   `json:"cost"`
	Fills string `json:"fills"` // metal or charge
	Every int64  `json:"every"`
	Holds int    `json:"holds"`
}

// Garden is how things grow: how long water lasts in seconds, how much of ten grows without any, how many plantings one can have in the
// ground, and how many handfuls of a crop in the kitchen.
type Garden struct {
	Wet      int64  `json:"wet"`
	Thirsty  int64  `json:"thirsty"`
	Ground   int    `json:"ground"`
	Handfuls int    `json:"handfuls"`
	Inside   Inside `json:"inside"`
	Crops    []Crop `json:"crops"`
}

// Inside is the bed behind a black door, and how many times as fast things grow in it.
type Inside struct {
	Bed  string `json:"bed"`
	Fast int64  `json:"fast"`
}

// Crop is something to sow, by its letter: how many of it stand in a square foot, and how many days it takes in a real garden.
type Crop struct {
	Letter string  `json:"letter"`
	Name   string  `json:"name"`
	Each   int     `json:"each"`
	Look   string  `json:"look"`
	High   float64 `json:"high"`
	Days   int64   `json:"days"`
	Herb   bool    `json:"herb"` // leaves one can eat
}

// Mother is what the jar in the lab wants, one after the other, and how long a meal lasts her in seconds.
type Mother struct {
	Wants []string `json:"wants"`
	Meal  int64    `json:"meal"`
}

// Notebook is what people have noticed, each page after some quest, and which two of them make an idea.
type Notebook struct {
	Pages []Page `json:"pages"`
	Ideas []Idea `json:"ideas"`
}
type Page struct {
	ID     string `json:"id"`
	Who    string `json:"who"`
	Says   string `json:"says"`
	Thinks string `json:"thinks"`
	After  string `json:"after"`
	Read   string `json:"read"` // what one has to have read for it, as in Lore
}
type Idea struct {
	ID   string    `json:"id"`
	Of   [2]string `json:"of"`
	Name string    `json:"name"`
	Say  string    `json:"say"`
}

// Tap is a line home from one kind of thin spot: what it brings, and how much of it at each level.
type Tap struct {
	ID     string  `json:"id"`
	Name   string  `json:"name"`
	Gives  string  `json:"gives"`
	Levels []Level `json:"levels"`
}
type Level struct {
	Cost  Load  `json:"cost"`
	Every int64 `json:"every"`
	Holds int   `json:"holds"`
}

// Evening says what has to have happened before each part of the last evening, which quest comes before all of it, and how many places it takes.
type Evening struct {
	On     bool               `json:"on"` // or none of it is there yet
	Hours  map[string]*string `json:"hours"`
	After  string             `json:"after"`
	Enough int                `json:"enough"`
}

// Achievements is the list, everything that is written down when somebody has been there, how a capital is written down, how many of those are
// kept, and which parts one is handed and does not make.
type Achievements struct {
	List    []Achievement `json:"list"`
	Marks   []string      `json:"marks"`
	Capital string        `json:"capital"`
	Been    int           `json:"been"`
	Given   []string      `json:"given"`
}

// Achievement is one of them: what counts, all of it together, how much of that each step takes, and what there is for it, if anything.
type Achievement struct {
	ID    string    `json:"id"`
	Of    []string  `json:"of"`
	Steps []int     `json:"steps"`
	Pays  []*Reward `json:"pays"`
}

// Record is one of the numbers on a player's page, and what counts for it.
type Record struct {
	ID string   `json:"id"`
	Of []string `json:"of"`
}
type Reward struct {
	Cash   int      `json:"cash"`
	Things []string `json:"things"` // for home, in a box
	Title  string   `json:"title"`  // what somebody may call themselves
}

// Rules is all of it, in the order it was written down, which counts in a few places.
type Rules struct {
	Version int      `json:"version"`
	Limits  Limits   `json:"limits"`
	Earned  string   `json:"earned"`
	Goods   []Good   `json:"goods"`
	Parts   []Part   `json:"parts"`
	Drawers Load     `json:"drawers"` // what another row in the wall of drawers costs
	Reaches []string `json:"reaches"`
	Fluids  []Fluid  `json:"fluids"`
	Errands []Errand `json:"errands"`
	Letters []Letter `json:"letters"`
	Quests  []Quest  `json:"quests"`
	// Acts are the chapters of the story with their episodes, in order. A quest is in the one that its chapter names.
	Acts []Act `json:"acts"`
	// Achievements are what one can do apart from the story, and what is written down for it.
	Achievements Achievements `json:"achievements"`
	// Records are the numbers by which players are compared.
	Records []Record `json:"records"`
	// Needs is what the story looks for in somebody's home: see Lacks.
	Needs []Need `json:"needs"`
	// Lore is what there is to find out about everybody else, and how often it counts.
	Lore map[string]int `json:"lore"`
	// Tellers are who tells a comic, as in Lore, and the quest that has to be behind one for each of its chapters.
	Tellers map[string][]string `json:"tellers"`
	// Evening is the last one of all, which nobody is told about before it is there.
	Evening  Evening   `json:"evening"`
	Orders   []Order   `json:"orders"`
	Mine     Mine      `json:"mine"`
	Ring     []Segment `json:"ring"`
	Garden   Garden    `json:"garden"`
	Mother   Mother    `json:"mother"`
	Notebook Notebook  `json:"notebook"`
	Taps     []Tap     `json:"taps"`

	Work  map[string]int `json:"work"`  // the most that a single piece of each kind pays
	Wares map[string]int `json:"wares"` // what one can buy once and then has, and its price

	Items map[string]Item `json:"items"` // what a quest needs from a shop

	Shelf map[string]Thing `json:"shelf"` // what the shop on the computer has
	Post  Post             `json:"post"`
	Pets  map[string]Pet   `json:"pets"`

	Boutiques Boutiques `json:"boutiques"`
	Seasons   Seasons   `json:"seasons"`
	Stock     Stock     `json:"stock"`
	Calling   Calling   `json:"calling"`

	earned *regexp.Regexp
}

// IsEarned says whether something only counts when the rules themselves say that it happened.
func (r *Rules) IsEarned(what string) bool { return r.earned.MatchString(what) }

func (r *Rules) Good(id string) (Good, bool) {
	return find(r.Goods, func(g Good) bool { return g.ID == id })
}
func (r *Rules) Part(id string) (Part, bool) {
	return find(r.Parts, func(p Part) bool { return p.ID == id })
}
func (r *Rules) Crop(letter string) (Crop, bool) {
	return find(r.Garden.Crops, func(c Crop) bool { return c.Letter == letter })
}
func (r *Rules) Page(id string) (Page, bool) {
	return find(r.Notebook.Pages, func(p Page) bool { return p.ID == id })
}
func (r *Rules) Tap(id string) (Tap, bool) {
	return find(r.Taps, func(t Tap) bool { return t.ID == id })
}
func (r *Rules) Boutique(id string) (Boutique, bool) {
	return find(r.Boutiques.Wares, func(b Boutique) bool { return b.ID == id })
}

// Goes says whether a color opens a portal that far, with what is on the gun.
func (r *Rules) Goes(f Fluid, kit []string, to string) bool {
	best := f.Reach
	if f.Far.Needs != "" && slices.Contains(kit, f.Far.Needs) {
		best = f.Far.Reach
	}
	far := slices.Index(r.Reaches, to)
	return far >= 0 && best != "" && slices.Contains(kit, f.Needs) && slices.Index(r.Reaches, best) >= far
}

func (r *Rules) Fluid(id string) (Fluid, bool) {
	return find(r.Fluids, func(f Fluid) bool { return f.ID == id })
}

func find[T any](all []T, is func(T) bool) (T, bool) {
	for _, one := range all {
		if is(one) {
			return one, true
		}
	}
	var none T
	return none, false
}

// Get reads the rules that are built into this program.
var Get = sync.OnceValue(func() *Rules {
	r := &Rules{}
	if err := json.Unmarshal(file, r); err != nil {
		panic(fmt.Sprintf("content: %v", err)) // built in, so a test finds it before anybody else does
	}
	r.earned = regexp.MustCompile(r.Earned)
	return r
})
