package story

import (
	"encoding/json/v2"
	"errors"
	"fmt"
	"maps"
	"math"
	"regexp"
	"slices"
	"strings"
	"unicode/utf16"

	"github.com/flagon-io/exoverse/internal/content"
)

// Deed is one thing somebody did. Which of the fields count depends on Do.
type Deed struct {
	Do      string
	Tell    string // tell: what happened
	Many    int    // tell: and how often
	What    Load   // cut, move
	Mend    string // mend: which part of the mine
	Fit     string // fit: which part of the ring
	To      string // move: stash or goods; portal: how far; blue: which gate, by the number on its stamp
	Letter  string // read
	Part    string // make
	Fluid   string // brew
	By      string // earn: what kind of work
	Cash    int    // earn, pay
	Ware    string // buy
	Item    string // fetch
	Ordered string // mail
	Trade   string // shop: what kind of one
	Shop    int    // shop: which one
	Pet     string
	Thing   string    // get, wear: something from the stores on Exo; shop, use: something from a shop on the earth
	On      bool      // wear
	Day     int64     // order: of which day
	N       int       // order: which one of that day; take: which one of the things that stand at home
	Stood             // chalk, hatch, put
	Home    string    // hatch: in which home, by its lot
	Up      bool      // hatch: on a wall
	Bed     string    // sow, water, pull, pick
	Square  int       // sow, pull, pick
	Squares []int     // water
	Quart   int       // sow, pull: which quarters
	Crop    string    // sow, feed
	Pages   [2]string // pin
	Tap     string    // tap: which kind
	Spot    string    // tap: and where
	Learn   string    // learn: whom they have met, where they have been, what they have read
	At      Berth     // fly, park, call
	Rolls   []int     // bowl: how many pins fell to each ball
}

// hatches is how many homes the way down is remembered for, and homeID what names one: its lot.
const hatches = 40

var homeID = regexp.MustCompile(`^[\w .:-]{1,80}$`)

// UnmarshalJSON takes a deed as clients send it, and nothing that has more or less in it than it should.
func (d *Deed) UnmarshalJSON(raw []byte) error {
	var head struct {
		Do string `json:"do"`
	}
	if err := json.Unmarshal(raw, &head); err != nil {
		return err
	}
	strict := func(into any) error { return json.Unmarshal(raw, into, json.RejectUnknownMembers(true)) }
	rules := content.Get()
	known := func(ok bool, what string) error {
		if ok {
			return nil
		}
		return fmt.Errorf("there is no such %s", what)
	}
	load := func(l Load) error {
		if l == nil {
			return errors.New("what is missing")
		}
		for g, n := range l {
			if _, ok := rules.Good(g); !ok || n < 0 || n > 2000 {
				return fmt.Errorf("not an amount of anything: %q", g)
			}
		}
		return nil
	}
	*d = Deed{Do: head.Do}
	switch head.Do {
	case "award", "begin", "over", "errand", "door", "launch", "empty", "drain", "dial", "unpack", "recall", "drawers", "shelf":
		return strict(&struct {
			Do string `json:"do"`
		}{})
	case "tell":
		var in struct {
			Do   string `json:"do"`
			What string `json:"what"`
			Many int    `json:"many"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Tell, d.Many = in.What, in.Many
		if len(in.What) > 60 || in.Many < 1 || in.Many > 3 {
			return errors.New("tell: something short, once to three times")
		}
	case "fly", "park", "call":
		var in struct {
			Do string `json:"do"`
			At *Berth `json:"at"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		if in.At == nil || !in.At.sane() {
			return errors.New("no place for a ship")
		}
		d.At = *in.At
	case "fit":
		var in struct {
			Do   string `json:"do"`
			What string `json:"what"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Fit = in.What
		return known(slices.ContainsFunc(rules.Ring, func(r content.Segment) bool { return r.ID == in.What }), "part of the ring")
	case "mend":
		var in struct {
			Do   string `json:"do"`
			What string `json:"what"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Mend = in.What
		return known(slices.ContainsFunc(rules.Mine.Repairs, func(m content.Repair) bool { return m.ID == in.What }), "thing to repair")
	case "cut":
		var in struct {
			Do   string `json:"do"`
			What Load   `json:"what"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.What = in.What
		return load(in.What)
	case "move":
		var in struct {
			Do   string `json:"do"`
			To   string `json:"to"`
			What Load   `json:"what"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.What, d.To = in.What, in.To
		if in.To != "stash" && in.To != "goods" {
			return errors.New("move: to stash or goods")
		}
		return load(in.What)
	case "read":
		var in struct {
			Do     string `json:"do"`
			Letter string `json:"letter"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Letter = in.Letter
	case "make":
		var in struct {
			Do   string `json:"do"`
			Part string `json:"part"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Part = in.Part
		_, ok := rules.Part(in.Part)
		return known(ok, "part")
	case "brew":
		var in struct {
			Do    string `json:"do"`
			Fluid string `json:"fluid"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Fluid = in.Fluid
		_, ok := rules.Fluid(in.Fluid)
		return known(ok, "fluid")
	case "portal":
		var in struct {
			Do string `json:"do"`
			To string `json:"to"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.To = in.To
		return known(slices.Contains(rules.Reaches, in.To), "place")
	case "blue":
		var in struct {
			Do string `json:"do"`
			To string `json:"to"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.To = in.To
		return known(stamp.MatchString("stamp:"+in.To), "gate")
	case "chalk":
		var in struct {
			Do   string   `json:"do"`
			X    *float64 `json:"x"`
			Y    *float64 `json:"y"`
			Z    *float64 `json:"z"`
			Turn *float64 `json:"turn"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		for _, n := range []*float64{in.X, in.Y, in.Z, in.Turn} {
			if n == nil || *n < -2000 || *n > 2000 {
				return errors.New("chalk: where the door is drawn is missing or too far away")
			}
		}
		d.Stood = Stood{X: *in.X, Y: *in.Y, Z: *in.Z, Turn: *in.Turn}
	case "hatch":
		var in struct {
			Do   string   `json:"do"`
			Home string   `json:"home"`
			X    *float64 `json:"x"`
			Y    *float64 `json:"y"`
			Z    *float64 `json:"z"`
			Turn *float64 `json:"turn"`
			Up   *bool    `json:"up"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		if in.Up != nil && !*in.Up {
			return errors.New("hatch: up is true, or it isn't there")
		}
		for _, n := range []*float64{in.X, in.Y, in.Z, in.Turn} {
			if n == nil || *n < -2000 || *n > 2000 || n == in.Y && math.Abs(*n) > 40 {
				return errors.New("hatch: where it goes is missing or too far away")
			}
		}
		if !homeID.MatchString(in.Home) {
			return errors.New("hatch: in which home?")
		}
		d.Home, d.Up, d.Stood = in.Home, in.Up != nil, Stood{X: *in.X, Y: *in.Y, Z: *in.Z, Turn: *in.Turn}
	case "find":
		var in struct {
			Do     string `json:"do"`
			Season string `json:"season"`
			Spot   string `json:"spot"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Thing, d.Spot = in.Season, in.Spot
		if !foundAt.MatchString(in.Spot) {
			return errors.New("find: where")
		}
		return known(slices.ContainsFunc(rules.Seasons.All, func(s content.Season) bool { return s.ID == in.Season }), "season")
	case "spy":
		var in struct {
			Do   string `json:"do"`
			Spot string `json:"spot"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Spot = in.Spot
		if !foundAt.MatchString(in.Spot) {
			return errors.New("spy: where")
		}
		return nil
	case "bowl":
		var in struct {
			Do    string `json:"do"`
			Rolls []int  `json:"rolls"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		if d.Rolls = in.Rolls; len(in.Rolls) > 21 || slices.ContainsFunc(in.Rolls, func(n int) bool { return n < 0 || n > pins }) {
			return errors.New("bowl: at most 21 balls, at ten pins")
		}
	case "earn":
		var in struct {
			Do   string `json:"do"`
			By   string `json:"by"`
			Cash int    `json:"cash"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.By, d.Cash = in.By, in.Cash
		if in.Cash < 1 || in.Cash > 10_000 {
			return errors.New("earn: some dollars")
		}
		_, ok := rules.Work[in.By]
		return known(ok, "work")
	case "pay":
		var in struct {
			Do   string `json:"do"`
			Cash int    `json:"cash"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		if d.Cash = in.Cash; in.Cash < 1 || in.Cash > 1_000_000 {
			return errors.New("pay: some dollars")
		}
	case "buy":
		var in struct {
			Do   string `json:"do"`
			Ware string `json:"ware"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Ware = in.Ware
		_, ok := rules.Wares[in.Ware]
		return known(ok, "thing for sale")
	case "fetch":
		var in struct {
			Do   string `json:"do"`
			Item string `json:"item"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Item = in.Item
		_, ok := rules.Items[in.Item]
		return known(ok, "thing in a shop")
	case "mail":
		var in struct {
			Do   string `json:"do"`
			What string `json:"what"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Ordered = in.What
		_, thing := rules.Shelf[in.What]
		_, item := rules.Items[in.What]
		return known(thing || item, "thing in the Heap")
	case "put":
		var in struct {
			Do   string   `json:"do"`
			What string   `json:"what"`
			X    *float64 `json:"x"`
			Y    *float64 `json:"y"`
			Z    *float64 `json:"z"`
			Turn *float64 `json:"turn"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		for _, v := range []*float64{in.X, in.Y, in.Z, in.Turn} {
			if v == nil || *v < -2000 || *v > 2000 {
				return errors.New("put: where")
			}
		}
		d.Stood = Stood{Kind: in.What, X: *in.X, Y: *in.Y, Z: *in.Z, Turn: *in.Turn}
		_, thing := rules.Shelf[in.What]
		b, ok := rules.Boutique(in.What)
		return known(thing || ok && b.Slot == content.Home, "thing in the Heap")
	case "adopt":
		var in struct {
			Do  string `json:"do"`
			Pet string `json:"pet"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Pet = in.Pet
		_, ok := rules.Pets[in.Pet]
		return known(ok, "pet")
	case "get":
		var in struct {
			Do   string `json:"do"`
			What string `json:"what"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Thing = in.What
		_, ok := rules.Boutique(in.What)
		return known(ok, "thing on Exo")
	case "gear":
		var in struct {
			Do   string `json:"do"`
			What string `json:"what"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Thing = in.What
		_, ok := rules.Boutiques.Here[in.What]
		return known(ok, "thing in a shop")
	case "shop":
		var in struct {
			Do    string `json:"do"`
			Trade string `json:"trade"`
			At    *int   `json:"at"`
			What  string `json:"what"`
			Many  int    `json:"many"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		if in.At == nil || *in.At < 0 || *in.At >= rules.Stock.Shops || in.Many < 1 || in.Many > rules.Stock.AtOnce {
			return errors.New("shop: which one, and how many")
		}
		d.Trade, d.Shop, d.Thing, d.Many = in.Trade, *in.At, in.What, in.Many
		_, ok := rules.Stock.Articles[in.What]
		return known(ok && slices.ContainsFunc(rules.Stock.Trades, func(t content.Trading) bool { return t.Trade == in.Trade }), "thing in a shop")
	case "use":
		var in struct {
			Do   string `json:"do"`
			What string `json:"what"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Thing = in.What
		_, ok := rules.Stock.Articles[in.What]
		return known(ok, "thing in a bag")
	case "wear":
		var in struct {
			Do   string `json:"do"`
			What string `json:"what"`
			On   *bool  `json:"on"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		if in.On == nil {
			return errors.New("wear: on or off")
		}
		d.Thing, d.On = in.What, *in.On
		_, ok := rules.Boutique(in.What)
		return known(ok, "thing on Exo")
	case "take":
		var in struct {
			Do string `json:"do"`
			N  *int   `json:"n"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		if in.N == nil || *in.N < 0 || *in.N > 1000 {
			return errors.New("take: which one")
		}
		d.N = *in.N
		return nil
	case "title":
		var in struct {
			Do   string  `json:"do"`
			What *string `json:"what"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		if in.What == nil || len(*in.What) > 60 {
			return errors.New("title: which one, or an empty one")
		}
		d.Thing = *in.What
	case "leave":
		var in struct {
			Do   string `json:"do"`
			What string `json:"what"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Thing = in.What
		_, thing := rules.Shelf[in.What]
		_, ok := rules.Boutique(in.What)
		return known(in.What == mug || thing || ok, "thing to leave")
	case "sell":
		var in struct {
			Do   string `json:"do"`
			What Load   `json:"what"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.What = in.What
		return load(in.What)
	case "order":
		var in struct {
			Do  string `json:"do"`
			Day *int64 `json:"day"`
			N   *int64 `json:"n"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		if in.Day == nil || in.N == nil || *in.Day < 0 || *in.Day > 1_000_000 || *in.N < 0 || *in.N > 2 {
			return errors.New("order: which one, and of which day")
		}
		d.Day, d.N = *in.Day, int(*in.N)
	case "sow", "pull", "pick", "water":
		// each has a bed, and some more or less besides
		var in struct {
			Do      string  `json:"do"`
			Bed     string  `json:"bed"`
			Square  *int    `json:"square"`
			Squares []int   `json:"squares"`
			Crop    *string `json:"crop"`
			Q       *int    `json:"q"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		if n := len(utf16.Encode([]rune(in.Bed))); n < 1 || n > 120 {
			return fmt.Errorf("%s: in which bed", in.Do)
		}
		if (in.Square != nil) == (in.Do == "water") || (in.Squares != nil) != (in.Do == "water") || (in.Crop != nil) != (in.Do == "sow") || (in.Q != nil) != (in.Do == "sow" || in.Do == "pull") {
			return fmt.Errorf("%s: something is missing, or too much", in.Do)
		}
		d.Bed = in.Bed
		if in.Square != nil {
			d.Square, in.Squares = *in.Square, []int{*in.Square}
		} else {
			d.Squares = in.Squares
		}
		if len(in.Squares) < 1 || len(in.Squares) > 64 || slices.ContainsFunc(in.Squares, func(i int) bool { return i < 0 || i > 575 }) {
			return fmt.Errorf("%s: there is no such square", in.Do)
		}
		if in.Q != nil {
			if d.Quart = *in.Q; d.Quart < 1 || d.Quart > whole {
				return fmt.Errorf("%s: a square has four quarters", in.Do)
			}
		}
		if in.Crop != nil {
			d.Crop = *in.Crop
			_, ok := rules.Crop(d.Crop)
			return known(ok, "crop")
		}
	case "pin":
		var in struct {
			Do string `json:"do"`
			A  string `json:"a"`
			B  string `json:"b"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Pages = [2]string{in.A, in.B}
		_, a := rules.Page(in.A)
		_, b := rules.Page(in.B)
		return known(a && b, "page")
	case "learn":
		var in struct {
			Do   string `json:"do"`
			What string `json:"what"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Learn = in.What
		return known(rules.Lore[in.What] > 0, "thing to find out")
	case "home":
		var in struct {
			Do   string `json:"do"`
			What string `json:"what"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Thing = in.What
		_, part := rules.Evening.Hours[in.What]
		return known(part, "part of an evening")
	case "tap":
		var in struct {
			Do   string `json:"do"`
			Kind string `json:"kind"`
			Spot string `json:"spot"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Tap, d.Spot = in.Kind, in.Spot
		if !spotID.MatchString(in.Spot) {
			return errors.New("tap: on which spot")
		}
		_, ok := rules.Tap(in.Kind)
		return known(ok, "kind of thin spot")
	case "feed":
		var in struct {
			Do   string `json:"do"`
			Crop string `json:"crop"`
		}
		if err := strict(&in); err != nil {
			return err
		}
		d.Crop = in.Crop
		_, ok := rules.Crop(in.Crop)
		return known(ok, "crop")
	default:
		return fmt.Errorf("nobody can do that: %q", head.Do)
	}
	return nil
}

// stamp is the first time in a Visitors' Bureau, with its number.
var stamp = regexp.MustCompile(`^stamp:[0-9a-f]{12}$`)

// spotID is the number of a thin spot.
var spotID = regexp.MustCompile(`^[0-9a-f]{12}$`)

// After is how things are after a deed, or nothing where it can't be done. now: in seconds.
func After(s Story, d Deed, now int64) (*Outcome, bool) {
	out, ok := after(s, d, now)
	if !ok {
		return nil, false
	}
	// whoever has already made what is asked for, or worked it out, doesn't have to do so again
	for {
		what := out.Story.already()
		if what == "" {
			return out, true
		}
		out.say(what, 1)
	}
}

// already is something that a quest asks for and somebody has.
func (s Story) already() string {
	for _, q := range s.Open() {
		i, _ := s.StepOf(q)
		if i < 0 {
			continue
		}
		for _, on := range q.Steps[i].On {
			if on == "gun:take" && slices.Contains(s.Kit, "portalgun") {
				return on
			}
			if part, is := strings.CutPrefix(on, "made:"); is && slices.Contains(s.Kit, part) {
				return on
			}
			if on == "hatch:place" && len(s.Hatch) > 0 {
				return on
			}
			if on == "mother:shelf" && s.Mother.Here || on == "store" && count(s.Goods) == 0 && count(s.Stash) > 0 || on == "take" && count(s.Goods) > 0 || on == "sold" && s.Tally["sold"] > 0 {
				return on
			}
			if idea, is := strings.CutPrefix(on, "idea:"); is && slices.Contains(s.Ideas, idea) {
				return on
			}
		}
	}
	return ""
}

func after(s Story, d Deed, now int64) (*Outcome, bool) {
	r := content.Get()
	out := &Outcome{Story: s, Got: Load{}}
	switch d.Do {
	case "begin":
		if s.Begun {
			return nil, false
		}
		out.Story.Begun = true
	case "over":
		out.Story = New()
	case "tell":
		// nobody has seen Pluto who couldn't have got there
		if r.IsEarned(d.Tell) || !s.reached(d.Tell) {
			return nil, false
		}
		// what is on the shelf already can only be shown by whoever has put it there
		if d.Tell == "below:shelf" && s.Left == "" {
			return nil, false
		}
		if d.Tell == "ward:fall" {
			q, ok := s.falls(now)
			if !ok {
				return nil, false
			}
			out.Story.At = maps.Clone(s.At)
			out.Story.At[q.ID] = []int{}
			out.say(d.Tell, 1)
			out.Begun = append(out.Begun, q)
			break
		}
		// somebody has heard what a quest is about, and that is how it begins: see src/rules/people/voices.ts
		if id, ok := strings.CutPrefix(d.Tell, "hear:"); ok {
			if _, begun := s.At[id]; begun || strings.HasPrefix(id, "errand") || !slices.ContainsFunc(s.Open(), func(q content.Quest) bool { return q.ID == id }) {
				return nil, false
			}
			out.Story.At = maps.Clone(s.At)
			out.Story.At[id] = []int{}
			break
		}
		before, what, many, anew := s.At, d.Tell, d.Many, false
		if stamp.MatchString(d.Tell) {
			id := strings.TrimPrefix(d.Tell, "stamp:")
			if anew = !slices.Contains(s.Stamps, id) && len(s.Stamps) < 500; anew {
				out.Story.Stamps = append(slices.Clone(s.Stamps), id)
			}
			what, many = "stamp", 1
		}
		// apart from that, nothing that is said to happen changes the story without moving a quest
		out.say(what, many)
		if d.Tell == "notebook" && !same(before, out.Story.At) {
			out.think()
		}
		// where somebody has been is kept, whether or not a quest has asked for it
		if s.marks(d.Tell) {
			anew = true
			out.Story.Seen = append(slices.Clone(s.Seen), d.Tell)
		}
		if !anew && same(before, out.Story.At) && len(out.Finished) == 0 {
			return nil, false
		}
		// the blue one gets a charge out of the gun, or the spare from the trolley when there is none in it
		if d.Tell == "ward:blue" && s.Tank["charge"] > 0 {
			out.Story.Tank = with(out.Story.Tank, "charge", s.Tank["charge"]-1)
		}
		// what one says about the chair is kept, and is said once
		if seat, ok := strings.CutPrefix(d.Tell, "chair:"); ok && (seat == "map" || seat == "blank") {
			out.Story.Seat = seat
		}
	case "cut":
		if s.Shut() || count(d.What) > r.Limits.Stone {
			return nil, false
		}
		out.Got = fits(d.What, r.Limits.Pockets-count(s.Goods))
		if count(out.Got) == 0 {
			return nil, false
		}
		out.Story.Goods = plus(s.Goods, out.Got, 1)
		for _, g := range r.Goods {
			if n := out.Got[g.ID]; n > 0 {
				out.say("cut:"+g.ID, n)
			}
		}
	case "move":
		from, to, room := s.Goods, s.Stash, s.Room()
		if d.To == "goods" {
			from, to, room = s.Stash, s.Goods, r.Limits.Pockets
		}
		there := Load{}
		for g, n := range d.What {
			there[g] = min(n, from[g])
		}
		some := fits(there, room-count(to))
		if count(some) == 0 {
			return nil, false
		}
		from, to = plus(from, some, -1), plus(to, some, 1)
		if d.To == "goods" {
			out.Story.Stash, out.Story.Goods = from, to
			out.say("take", 1)
		} else {
			out.Story.Goods, out.Story.Stash = from, to
			out.say("store", 1)
		}
	case "read":
		i := slices.IndexFunc(s.Waiting(), func(l content.Letter) bool { return l.ID == d.Letter })
		if i < 0 {
			return nil, false
		}
		out.Story.Read = append(slices.Clone(s.Read), d.Letter)
		out.Story.Goods = plus(s.Goods, s.Waiting()[i].Goods, 1)
		out.Story.Cash += s.Waiting()[i].Cash
		out.say("mail", 1)
	case "make":
		p, ok := r.Part(d.Part)
		if !ok || s.Shut() || slices.Contains(s.Kit, p.ID) || (p.After != "" && !slices.Contains(s.Kit, p.After)) || p.Soon || !s.thought(p) || !covers(s.Owned(), p.Cost) || (p.Hers && !s.Wants("made:"+p.ID)) {
			return nil, false
		}
		out.Story.Kit = append(slices.Clone(s.Kit), p.ID)
		out.Story = out.Story.spend(p.Cost)
		out.say("made", 1)
		out.say("made:"+p.ID, 1)
	case "brew":
		f, ok := r.Fluid(d.Fluid)
		has := s.Tank[f.ID]
		if !ok || f.Soon || !slices.Contains(s.Kit, f.Needs) || !covers(s.Owned(), f.Cost) || has+f.Makes > r.Limits.Tank {
			return nil, false
		}
		out.Story = s.spend(f.Cost)
		out.Story.Tank = with(s.Tank, f.ID, has+f.Makes)
		out.count("brewed", f.Makes)
		out.say("brew:"+f.ID, 1)
	case "portal":
		i := slices.IndexFunc(r.Fluids, func(f content.Fluid) bool {
			return r.Goes(f, s.Kit, d.To) && s.Tank[f.ID] > 0
		})
		if i < 0 {
			return nil, false
		}
		id := r.Fluids[i].ID
		out.Story.Tank = with(s.Tank, id, s.Tank[id]-1)
		if s.Green == 0 && id == "green" {
			out.Story.Green = now
		}
		out.count("opened", 1)
		out.say("opened", 1)
	case "blue":
		// it only makes one end. The other one is a gate that knows them, and nothing is used up
		if !slices.Contains(s.Kit, "portalgun") || !slices.Contains(s.Stamps, d.To) {
			return nil, false
		}
		out.count("opened", 1)
		out.say("blue", 1)
	case "drawers":
		if !s.digs() || s.Drawers >= r.Limits.Drawers || !covers(s.Owned(), r.Drawers) {
			return nil, false
		}
		out.Story = s.spend(r.Drawers)
		out.Story.Drawers++
	case "shelf":
		if s.Mother.Here || !s.Wants("mother:shelf") {
			return nil, false
		}
		out.Story.Mother.Here = true
		out.say("mother:shelf", 1)
	case "chalk":
		if !slices.Contains(s.Kit, "chalk") {
			return nil, false
		}
		out.Story.Chalk = &Drawn{X: d.X, Y: d.Y, Z: d.Z, Turn: d.Turn}
		out.count("drawn", 1)
		out.say("drawn", 1)
	case "hatch":
		// it goes wherever they like, and as often as they like
		if !s.digs() {
			return nil, false
		}
		if _, has := s.Hatch[d.Home]; !has && len(s.Hatch) >= hatches {
			return nil, false
		}
		at := maps.Clone(s.Hatch)
		at[d.Home] = Placed{X: d.X, Y: d.Y, Z: d.Z, Turn: d.Turn, Up: d.Up}
		out.Story.Hatch = at
		out.say("hatch:place", 1)
	case "door":
		// until one's own ship runs nobody can press a charge, so the Office pays; and the first time is on the house whenever it comes
		next, ok := s, true
		if s.Past("ship") {
			next, ok = s.burn()
		}
		if !ok && !s.Wants("capital") {
			return nil, false
		}
		out.Story = next
		out.count("doors", 1)
		out.say("door", 1)
	case "launch":
		// nothing is used up by it: the ship runs on the best that it has
		if !s.Past("ship") {
			return nil, false
		}
		out.count("launched", 1)
		out.say("launch", 1)
	case "fly", "park", "call", "recall":
		var ok bool
		if (d.Do == "fly" || d.Do == "park") && !s.sails(d.At.On) {
			return nil, false
		}
		switch d.Do {
		case "fly":
			out.Story, ok = s.fly(d.At, now)
		case "park":
			out.Story, ok = s.park(d.At, now)
		case "call":
			out.Story, ok = s.summon(d.At, now)
		default:
			out.Story, ok = s.recall(now)
		}
		if !ok {
			return nil, false
		}
		if d.Do == "call" {
			out.count("called", 1)
		}
	case "mend":
		next, ok := s.mend(d.Mend, now)
		if !ok {
			return nil, false
		}
		out.Story = next
		out.say("mine:"+d.Mend, 1)
	case "fit":
		next, ok := s.fit(d.Fit)
		if !ok {
			return nil, false
		}
		out.Story = next
		out.say("ring:"+d.Fit, 1)
	case "dial":
		next, ok := s.dial()
		if !ok {
			return nil, false
		}
		out.Story = next
		out.say("ring:dial", 1)
	case "empty":
		next, ok := s.empty(now)
		if !ok {
			return nil, false
		}
		out.Story = next
		out.count("emptied", 1)
		out.say("mine:empty", 1)
	case "sow", "water", "pick":
		do, told := s.sow, "grow:sown"
		switch d.Do {
		case "water":
			do, told = s.water, "grow:wet"
		case "pick":
			do, told = s.pick, "grow:picked"
		}
		next, leaves, ok := do(d, now)
		if !ok {
			return nil, false
		}
		if out.Story = next; leaves {
			out.say(told, 1)
		}
	case "pull":
		next, ok := s.pull(d)
		if !ok {
			return nil, false
		}
		out.Story = next
	case "feed":
		next, told, ok := s.feed(d.Crop, now)
		if !ok {
			return nil, false
		}
		out.Story = next
		out.count("fed", 1)
		out.say(told, 1)
	case "learn":
		had := s.Lore[d.Learn]
		// what plays by itself does so once, also before there is anybody else
		if !s.Knows() && !strings.HasPrefix(d.Learn, "moment/") || had >= r.Lore[d.Learn] {
			return nil, false
		}
		// whoever tells a comic waits with each chapter until one is far enough along
		if chapters := r.Tellers[d.Learn]; had < len(chapters) && !s.Past(chapters[had]) {
			return nil, false
		}
		out.Story.Lore = maps.Clone(s.Lore)
		if out.Story.Lore == nil {
			out.Story.Lore = map[string]int{}
		}
		out.Story.Lore[d.Learn]++
	case "home":
		if !s.due(d.Thing) {
			return nil, false
		}
		out.Story.Evening = append(slices.Clone(s.Evening), d.Thing)
	case "pin":
		id, ok := s.idea(d.Pages)
		if !ok {
			return nil, false
		}
		out.Story.Ideas = append(slices.Clone(s.Ideas), id)
		out.think()
	case "tap":
		next, ok := s.tap(d.Tap, d.Spot, now)
		if !ok {
			return nil, false
		}
		out.Story = next
		out.say("tap:"+d.Tap, 1)
	case "drain":
		next, got, ok := s.drain(now)
		if !ok {
			return nil, false
		}
		out.Story, out.Got = next, got
		out.count("drained", count(got))
		out.say("drained", 1)
	case "errand":
		q, needs := errand(s.Errands)
		if !slices.ContainsFunc(s.Open(), func(o content.Quest) bool { return o.ID == q.ID }) || !covers(s.Owned(), needs) {
			return nil, false
		}
		out.Story = s.spend(needs)
		out.say("errand", 1)
	case "earn":
		hour := s.hour(now)
		if d.Cash > r.Work[d.By] || hour.Sum+d.Cash > r.Limits.Hourly {
			return nil, false
		}
		hour.Sum += d.Cash
		out.Story.Cash, out.Story.Hour = s.Cash+d.Cash, hour
		out.count("earned", d.Cash)
	case "pay":
		if s.Cash < d.Cash {
			return nil, false
		}
		out.Story.Cash -= d.Cash
	case "buy":
		price, ok := r.Wares[d.Ware]
		if !ok || !s.forSale(d.Ware) || s.Cash < price {
			return nil, false
		}
		out.Story.Cash -= price
		if _, part := r.Part(d.Ware); part {
			out.Story.Kit = append(slices.Clone(s.Kit), d.Ware)
		} else {
			out.Story.Rides = append(slices.Clone(s.Rides), d.Ware)
		}
	case "fetch":
		item, ok := r.Items[d.Item]
		if !ok || !s.Wants("bought:"+d.Item) || s.Cash < item.Price {
			return nil, false
		}
		out.Story.Cash -= item.Price
		out.say("bought:"+d.Item, 1)
	case "mail":
		next, ok := s.mail(d.Ordered, now)
		if !ok {
			return nil, false
		}
		out.Story = next
	case "unpack":
		next, what, ok := s.unpack(now)
		if !ok {
			return nil, false
		}
		out.Story = next
		out.count("unpacked", 1)
		if _, ok := r.Items[what]; ok {
			out.say("bought:"+what, 1)
		}
	case "put":
		next, ok := s.putUp(Decor{d.Kind, d.X, d.Y, d.Z, d.Turn})
		if !ok {
			return nil, false
		}
		out.Story = next
	case "adopt":
		price := r.Pets[d.Pet].Price
		if slices.Contains(s.Pets, d.Pet) || s.Cash < price {
			return nil, false
		}
		out.Story.Cash -= price
		out.Story.Pets = append(slices.Clone(s.Pets), d.Pet)
	case "take":
		next, ok := s.takeDown(d.N)
		if !ok {
			return nil, false
		}
		out.Story = next
	case "shop":
		next, ok := s.shop(d.Trade, d.Shop, d.Thing, d.Many, now)
		if !ok {
			return nil, false
		}
		out.Story = next
	case "use":
		if s.Bag[d.Thing] < 1 {
			return nil, false
		}
		out.Story.Bag = some(s.Bag, d.Thing, -1)
		out.count("used", 1)
	case "get", "gear", "wear":
		var (
			next Story
			ok   bool
		)
		switch d.Do {
		case "get":
			next, ok = s.get(d.Thing, now)
		case "gear":
			next, ok = s.gear(d.Thing)
		default:
			next, ok = s.wear(d.Thing, d.On)
		}
		if !ok {
			return nil, false
		}
		out.Story = next
	case "leave":
		next, ok := s.leave(d.Thing)
		if !ok || !s.Wants("leave") {
			return nil, false
		}
		out.Story = next
		out.say("leave", 1)
	case "sell":
		if s.Shut() || count(d.What) == 0 || !covers(s.Goods, d.What) {
			return nil, false
		}
		out.Story.Worn = maps.Clone(s.Worn)
		for _, g := range r.Goods {
			if n := d.What[g.ID]; n > 0 {
				out.Story.Cash += s.Offer(g, n, now)
				out.Story.Worn[g.ID] = Worn{int64(min(r.Limits.Tired, s.tired(g.ID, now)+n)), now}
			}
		}
		out.Story.Goods = plus(s.Goods, d.What, -1)
		out.count("sold", count(d.What))
		out.say("sold", 1)
	case "order":
		day := now / 86_400
		all := s.Board(now)
		i := slices.IndexFunc(all, func(o Order) bool { return o.N == d.N })
		if s.Shut() || d.Day != day || i < 0 || all[i].Done || s.Goods[all[i].Good] < all[i].Many {
			return nil, false
		}
		o := all[i]
		done := Day{Day: day, Done: []int{}}
		if s.Orders.Day == day {
			done.Done = slices.Clone(s.Orders.Done)
		}
		done.Done = append(done.Done, d.N)
		out.Story.Goods, out.Story.Cash, out.Story.Orders = plus(s.Goods, Load{o.Good: o.Many}, -1), s.Cash+o.Pays, done
		// an order is a sale as well, only a better one
		out.count("orders", 1)
		out.count("sold", o.Many)
		out.say("order", 1)
		out.say("sold", 1)
	case "find":
		next, ok := s.find(d.Thing, d.Spot, now)
		if !ok {
			return nil, false
		}
		out.Story = next
	case "spy":
		next, ok := s.spy(d.Spot, now)
		if !ok {
			return nil, false
		}
		out.Story = next
	case "bowl":
		total, ok := totalOf(d.Rolls)
		if !ok {
			return nil, false
		}
		games := Day{Day: now / 86_400}
		if s.Bowled.Day == games.Day {
			games.Done = slices.Clone(s.Bowled.Done)
		}
		// only so many a day are paid for, and the rest is for the honor
		if len(games.Done) < paidGames {
			games.Done = append(games.Done, total)
			out.Story.Cash, out.Story.Bowled = s.Cash+paysFor(total), games
		}
		out.count("games", 1)
		if best := out.Story.Tally["best"]; total > best {
			out.count("best", total-best)
		}
		if total == 0 {
			out.count("gutter", 1)
		}
	case "award":
		next, ok := s.award(now)
		if !ok {
			return nil, false
		}
		out.Story = next
	case "title":
		if s.Title == d.Thing || d.Thing != "" && !slices.Contains(s.titles(), d.Thing) {
			return nil, false
		}
		out.Story.Title = d.Thing
	default:
		return nil, false
	}
	return out, true
}

func with(all map[string]int, id string, n int) map[string]int {
	out := make(map[string]int, len(all)+1)
	maps.Copy(out, all)
	out[id] = n
	return out
}
func same(a, b map[string][]int) bool {
	if len(a) != len(b) {
		return false
	}
	for k, v := range a {
		if w, ok := b[k]; !ok || !slices.Equal(v, w) {
			return false
		}
	}
	return true
}
