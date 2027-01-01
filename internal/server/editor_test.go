package server

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"maps"
	"math"
	"net/http"
	"net/http/httptest"
	"os"
	"slices"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/house"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/world"
)

// The Editor: many homes, one of which stands on one's land.

type draft struct {
	Form                       jsontext.Value
	By                         string
	Credit                     homes.Credit
	ID, Name                   string
	Revision                   int
	Off                        []string
	Home, Placed, Craft, Ahead bool
	Plan, On                   jsontext.Value
}
type version struct {
	N    int
	Note string
	Off  []string
}

func (s *somebody) begin(from, name string) (d draft) {
	s.t.Helper()
	s.ask(http.StatusCreated, "POST", "/api/drafts", map[string]string{"from": from, "name": name}, &d)
	return
}

// brings takes in a home from a file.
func (s *somebody) brings(form map[string]any) (d draft) {
	s.t.Helper()
	s.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"form": form, "begun": "new"}, &d)
	return
}
func (s *somebody) draft(id string) (d draft) {
	s.t.Helper()
	s.ask(http.StatusOK, "GET", "/api/drafts/"+id, nil, &d)
	return
}
func (s *somebody) makeHome(id string) {
	s.t.Helper()
	s.ask(http.StatusNoContent, "POST", "/api/drafts/"+id+"/home", map[string]int{"revision": s.draft(id).Revision}, nil)
}

// home is the id of the one they live in.
func (s *somebody) home() string {
	s.t.Helper()
	for _, b := range s.all() {
		if b.Home && b.Who != nil && *b.Who == s.id {
			return b.ID
		}
	}
	s.t.Fatal("they live nowhere")
	return ""
}
func (s *somebody) all() (all []world.Blueprint) {
	s.t.Helper()
	s.ask(http.StatusOK, "GET", "/api/blueprints", nil, &all)
	return
}

var nothing = map[string]any{"moved": map[string]any{}, "removed": []string{}, "added": []string{}}

const emptyLot = `{"name":"Lot","walls":[],"openings":[],"rooms":[],"things":[],"stairs":[],"plants":[],"solids":[],"fences":[],"decks":[],"roof":"flat","colors":{"wall":"#efe3c8","roof":"#6d4a3a","trim":"#fffaf0","door":"#5a3526"}}`

func TestADraftIsNobodyElsesBusiness(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada, ben, cleo := p.enter("Ada"), p.enter("Ben"), p.enter("Cleo")
	ada.settle(0, 0)
	cleo.settle(3, 0)
	ada.takeIn(ben)
	// one of each kind: brought, begun from a starter, built in the game
	brought := ada.brings(formed(t, "Family house"))
	var built draft
	ada.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"craft": jsontext.Value(emptyLot)}, &built)
	if !built.Craft || built.Placed || built.Home {
		t.Errorf("an empty lot is %+v", built)
	}
	ada.ask(http.StatusNoContent, "POST", "/api/drafts/"+brought.ID+"/versions", nil, nil)
	for _, id := range []string{brought.ID, ada.begin("starter:town", "Town").ID, built.ID} {
		// neither a stranger nor whoever lives with them
		for _, who := range []*somebody{ben, cleo} {
			who.ask(http.StatusNotFound, "GET", "/api/blueprints/"+id, nil, nil)
			who.ask(http.StatusNotFound, "GET", "/api/drafts/"+id, nil, nil)
			who.ask(http.StatusNotFound, "PUT", "/api/drafts/"+id, map[string]any{"revision": 1, "name": "Hers"}, nil)
			who.ask(http.StatusNotFound, "GET", "/api/drafts/"+id+"/home", nil, nil)
			who.ask(http.StatusNotFound, "POST", "/api/drafts/"+id+"/home", map[string]int{"revision": 1}, nil)
			who.ask(http.StatusNotFound, "GET", "/api/drafts/"+id+"/versions", nil, nil)
			who.ask(http.StatusNotFound, "POST", "/api/drafts/"+id+"/versions/1", map[string]int{"revision": 1}, nil)
			who.ask(http.StatusNotFound, "POST", "/api/drafts", map[string]string{"from": id}, nil)
			who.ask(http.StatusNotFound, "GET", "/api/layouts?home="+id, nil, nil)
			who.ask(http.StatusNotFound, "POST", "/api/layouts?home="+id, map[string]any{"name": "Hers", "data": nothing}, nil)
			if slices.ContainsFunc(who.all(), func(b world.Blueprint) bool { return b.ID == id }) {
				t.Error("somebody else has a draft of hers in their list")
			}
		}
	}
	// whoever lives there may furnish the home, and still can't work on it
	home := ada.home()
	ben.ask(http.StatusOK, "GET", "/api/layouts?home="+home, nil, nil)
	ben.ask(http.StatusNotFound, "PUT", "/api/drafts/"+home, map[string]any{"revision": 1, "name": "Ours"}, nil)
	cleo.ask(http.StatusNotFound, "GET", "/api/layouts?home="+home, nil, nil)
	for _, b := range cleo.all() {
		if b.ID == home && (b.Revision != 0 || b.At != nil || b.Size != [2]float64{}) {
			t.Errorf("a stranger is told %+v", b)
		}
	}
}

func TestTwoWindowsDontOverwriteADraft(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada := p.enter("Ada")
	d := ada.begin("starter:family", "First")
	if d.Revision != 1 || d.Name != "First" {
		t.Errorf("it begins as %+v", d)
	}
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+d.ID, map[string]any{"revision": 1, "name": "Second"}, nil)
	ada.ask(http.StatusConflict, "PUT", "/api/drafts/"+d.ID, map[string]any{"revision": 1, "name": "Third"}, nil)
	ada.ask(http.StatusBadRequest, "PUT", "/api/drafts/"+d.ID, map[string]any{"name": "Third"}, nil)
	if now := ada.draft(d.ID); now.Name != "Second" || now.Revision != 2 || !strings.Contains(string(now.Plan), `"Second"`) {
		t.Errorf("it is called %q, %d", now.Name, now.Revision)
	}
	var c draft
	ada.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"craft": jsontext.Value(emptyLot)}, &c)
	next := strings.Replace(emptyLot, `"Lot"`, `"Hut"`, 1)
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+c.ID, map[string]any{"revision": 1, "craft": jsontext.Value(next)}, nil)
	ada.ask(http.StatusConflict, "PUT", "/api/drafts/"+c.ID, map[string]any{"revision": 1, "craft": jsontext.Value(emptyLot)}, nil)
	if now := ada.draft(c.ID); now.Name != "Hut" {
		t.Errorf("the second window won: %q", now.Name)
	}
}

// fenced brings a starter home with a fence, short enough to fit, and says what is drawn without it.
func (s *somebody) fenced() (with draft, without map[string]any) {
	s.t.Helper()
	form := formed(s.t, "Family house")
	form["site"].(map[string]any)["fences"] = [][][2]float64{{{-10, -20}, {10, -20}}}
	with = s.brings(form)
	if err := json.Unmarshal(with.Plan, &without); err != nil {
		s.t.Fatal(err)
	}
	without["site"].(map[string]any)["fences"] = []any{}
	return
}

func TestWhatIsTakenOffComesBack(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada := p.enter("Ada")
	b, without := ada.fenced()
	fences := func(path string) int {
		var plan struct{ Site struct{ Fences []any } }
		ada.ask(http.StatusOK, "GET", path, nil, &plan)
		return len(plan.Site.Fences)
	}
	ada.ask(http.StatusBadRequest, "PUT", "/api/drafts/"+b.ID, map[string]any{"revision": 1, "off": []string{"roof"}, "plan": without}, nil)
	other := maps.Clone(without)
	other["site"] = maps.Clone(without["site"].(map[string]any))
	other["site"].(map[string]any)["house"] = [][2]float64{{0, 0}, {20, 0}, {20, 20}}
	ada.ask(http.StatusUnprocessableEntity, "PUT", "/api/drafts/"+b.ID, map[string]any{"revision": 1, "off": []string{"fences"}, "plan": other}, nil)
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+b.ID, map[string]any{"revision": 1, "off": []string{"fences"}, "plan": without}, nil)
	if n := fences("/api/blueprints/" + b.ID); n != 0 {
		t.Errorf("%d fences are left", n)
	}
	if d := ada.draft(b.ID); !slices.Equal(d.Off, []string{"fences"}) || !strings.Contains(string(d.Plan), `"fences": [[`) && !strings.Contains(string(d.Plan), `"fences":[[`) {
		t.Errorf("all of it is no longer there: %v", d.Off)
	}
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+b.ID, map[string]any{"revision": 2, "off": []string{}}, nil)
	if n := fences("/api/blueprints/" + b.ID); n != 1 {
		t.Errorf("%d fences came back", n)
	}
	// of the home one lives in it waits until it is put on the land
	ada.ask(http.StatusOK, "POST", "/api/settle", map[string]any{"at": along(0), "plan": b.ID, "quarters": 0}, nil)
	stands := ada.me().Household.Stands
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+b.ID, map[string]any{"revision": 3, "off": []string{"fences"}, "plan": without}, nil)
	if n := fences("/api/blueprints/home"); n != 1 || !ada.draft(b.ID).Ahead || ada.me().Household.Stands != stands {
		t.Errorf("it stands there at once, with %d fences", n)
	}
	at := ada.me().Home.At
	ada.makeHome(b.ID)
	if n := fences("/api/blueprints/home"); n != 0 || ada.draft(b.ID).Ahead {
		t.Errorf("it stands there with %d fences", n)
	}
	if me := ada.me(); me.Home.At != at || me.Household.Stands == stands {
		t.Error("the house moved, or nobody hears that it was changed")
	}
	// taken back before it was put there, nothing waits any more
	r := ada.draft(b.ID).Revision
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+b.ID, map[string]any{"revision": r, "off": []string{}}, nil)
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+b.ID, map[string]any{"revision": r + 1, "off": []string{"fences"}, "plan": without}, nil)
	if ada.draft(b.ID).Ahead {
		t.Error("something waits that is there already")
	}
}

func TestAnotherHomeOnTheSameLand(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada, ben := p.enter("Ada"), p.enter("Ben")
	ada.ask(http.StatusCreated, "POST", "/api/layouts", map[string]any{"name": "Before there was a home", "data": nothing}, nil)
	ada.settle(1, 1)
	ada.takeIn(ben)
	first := ada.home()
	if got := ada.ask(http.StatusOK, "GET", "/api/layouts", nil, nil); !strings.Contains(got, "Before there") {
		t.Errorf("what was made before is gone: %s", got)
	}
	// what the story gave them: money, how far they are, and what they carry. All of it has to be the same afterwards
	ctx := t.Context()
	if _, _, err := p.app.story.Pay(ctx, secret.ID(), ada.id, 1234); err != nil {
		t.Fatal(err)
	}
	kept := func(at world.Where) accounts.Kept {
		where, _ := json.Marshal(at)
		in := func(v string) accounts.Thing { return accounts.Thing{Value: jsontext.Value(v), At: 10} }
		return accounts.Kept{
			"house:places": in(`[{"name":"The bench","at":` + string(where) + `}]`),
			"house:garden": in(`{"seed":"t","plan":{"bed":{"3":["x"]}},"laid":[{"id":"bed","at":` + string(where) + `,"turn":30,"w":4,"d":8}]}`),
			"house:walker": in(`{"x":1}`),
			"house:things": in(`["lamp"]`),
		}
	}
	mid := ada.me().Home.At
	far := world.Where{E: mid.E, S: mid.S, X: mid.X + 90, Z: mid.Z + 60}
	for _, who := range []*somebody{ada, ben} {
		if err := p.app.who.Keep(ctx, who.id, kept(far)); err != nil {
			t.Fatal(err)
		}
	}
	type stand struct {
		story, kept string
		lots        int
		on          geo.LatLon
		turn        float64
	}
	// where the bench is on earth, whatever home it is told from
	told := func(who *somebody) stand {
		t.Helper()
		var s stand
		row := p.app.db.Q(ctx).QueryRow(ctx, "SELECT to_jsonb(s)::text FROM story.stories s WHERE account = $1", ada.id)
		if err := row.Scan(&s.story); err != nil {
			t.Fatal(err)
		}
		k := who.me().Kept
		s.kept = string(k["house:things"].Value)
		s.lots, _ = p.app.world.LotsOf(ctx, ada.id)
		var places []struct {
			At world.Where `json:"at"`
		}
		var garden struct {
			Laid []struct {
				At   world.Where `json:"at"`
				Turn float64     `json:"turn"`
			} `json:"laid"`
			Plan map[string]any `json:"plan"`
		}
		if err := json.Unmarshal(k["house:places"].Value, &places); err != nil || len(places) != 1 {
			t.Fatalf("the place is gone: %v, %s", err, k["house:places"].Value)
		}
		if err := json.Unmarshal(k["house:garden"].Value, &garden); err != nil || len(garden.Laid) != 1 || len(garden.Plan) != 1 {
			t.Fatalf("the bed is gone: %v, %s", err, k["house:garden"].Value)
		}
		a := must(p.app.world.StandsAt(ctx, ada.id))
		tile, _ := geo.TileOf(geo.LatLon{Lat: a.Lat, Lon: a.Lon}).Step(places[0].At.E, places[0].At.S)
		s.on = tile.Frame(a.Turn).ToEarth(geo.Point{places[0].At.X, places[0].At.Z})
		s.turn = math.Mod(garden.Laid[0].Turn-a.Turn+720, 360)
		return s
	}
	alike := func(what string, a, b stand) {
		t.Helper()
		if a.story != b.story || a.kept != b.kept || a.lots != b.lots {
			t.Errorf("%s: they had %+v and have %+v", what, a, b)
		}
		o := geo.Anchor{Lat: a.on.Lat, Lon: a.on.Lon}
		if d := geo.Dist(o.ToPlan(b.on), geo.Point{}); d > 0.2 || math.Abs(a.turn-b.turn) > 0.01 {
			t.Errorf("%s: the bench is %.2f feet from where it was, and the bed is turned from %.1f to %.1f", what, d, a.turn, b.turn)
		}
	}
	before, theirs := told(ada), told(ben)
	stands := ada.me().Household.Stands
	spot := *must(p.app.world.StandsAt(ctx, ada.id))

	// furniture belongs to its home
	var l struct{ ID string }
	ada.ask(http.StatusCreated, "POST", "/api/layouts", map[string]any{"name": "Old sofa", "data": nothing}, &l)
	ada.ask(http.StatusNoContent, "PUT", "/api/house", map[string]string{"layout": l.ID}, nil)
	town := ada.begin("starter:narrow", "Narrow one")
	ada.ask(http.StatusCreated, "POST", "/api/layouts?home="+town.ID, map[string]any{"name": "New sofa", "data": nothing}, nil)

	// only whoever it belongs to can put another one there, and with what they have seen
	own := ben.begin("starter:town", "Ben’s")
	ben.ask(http.StatusForbidden, "POST", "/api/drafts/"+own.ID+"/home", map[string]int{"revision": 1}, nil)
	ada.ask(http.StatusConflict, "POST", "/api/drafts/"+town.ID+"/home", map[string]int{"revision": 9}, nil)
	var c struct {
		Lot, Was, Will []geo.Point
		Had, More      [][]geo.Point
		Why            string
	}
	ada.ask(http.StatusOK, "GET", "/api/drafts/"+town.ID+"/home", nil, &c)
	if c.Why != "" || len(c.Will) < 4 || len(c.Was) < 4 || len(c.Lot) < 3 || len(c.Had) != 1 || len(c.More) != 1 {
		t.Fatalf("it would stand like %+v", c)
	}
	ada.makeHome(town.ID)
	if ada.home() != town.ID || ada.me().Household.Stands == stands || ben.me().Household.Stands != ada.me().Household.Stands {
		t.Error("they live where they did")
	}
	alike("in the new one", before, told(ada))
	alike("and whoever lives with them", theirs, told(ben))
	if _, ok := ada.me().Kept["house:walker"]; ok {
		t.Error("they come to where they stood in the old house")
	}
	if got := ben.ask(http.StatusOK, "GET", "/api/layouts", nil, nil); !strings.Contains(got, "New sofa") || strings.Contains(got, "Old sofa") {
		t.Errorf("in the new home there is %s", got)
	}
	// the old one is a draft again, and going back is the same thing once more
	old := ada.draft(first)
	if old.Home || old.Placed {
		t.Errorf("the old one is %+v", old)
	}
	ada.makeHome(first)
	alike("back in the old one", before, told(ada))
	if now := *must(p.app.world.StandsAt(ctx, ada.id)); geo.Dist(spot.ToPlan(geo.LatLon{Lat: now.Lat, Lon: now.Lon}), geo.Point{}) > 0.05 || math.Abs(now.Turn-spot.Turn) > 0.01 {
		t.Errorf("it stands elsewhere than before: %+v, %+v", spot.Anchor, now.Anchor)
	}
	if got := ada.ask(http.StatusOK, "GET", "/api/layouts", nil, nil); !strings.Contains(got, "Old sofa") || !strings.Contains(got, `"on":true`) {
		t.Errorf("the furniture is %s", got)
	}
	for range 3 {
		ada.makeHome(town.ID)
		ada.makeHome(first)
	}
	alike("after a lot of moving", before, told(ada))
	if n := len(slices.DeleteFunc(ada.all(), func(b world.Blueprint) bool { return b.Who == nil || *b.Who != ada.id })); n != 2 {
		t.Errorf("they have %d homes", n)
	}
	ada.ask(http.StatusUnprocessableEntity, "DELETE", "/api/blueprints/"+first, nil, nil)
	ada.ask(http.StatusNoContent, "DELETE", "/api/blueprints/"+town.ID, nil, nil)
	ada.ask(http.StatusNotFound, "GET", "/api/layouts?home="+town.ID, nil, nil)
}

func TestAHomeThatDoesntFitStaysADraft(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada := p.enter("Ada")
	wide := formed(t, "Family house")
	wide["site"].(map[string]any)["house"] = [][2]float64{{-150, -120}, {150, -120}, {150, 120}, {-150, 120}}
	big := ada.brings(wide)
	ada.ask(http.StatusConflict, "GET", "/api/drafts/"+big.ID+"/home", nil, nil) // there is no land yet
	ada.settle(0, 0)
	home := ada.home()
	var fits map[string]struct {
		Why        string
		Will, Land []geo.Point
	}
	ada.ask(http.StatusOK, "GET", "/api/drafts/fits", nil, &fits)
	// the lot is told on the plan of the home as well: whoever draws a fence has nothing else to go by
	var plan struct{ Site struct{ House []geo.Point } }
	ada.ask(http.StatusOK, "GET", "/api/blueprints/"+home, nil, &plan)
	if land := fits[home].Land; len(land) < 3 || !geo.Inside(land, geo.Middle(plan.Site.House)) {
		t.Errorf("the house at %v is not on its own land: %v", plan.Site.House, land)
	}
	// and nobody else hears of either
	bea := p.enter("Bea")
	bea.ask(http.StatusConflict, "GET", "/api/drafts/fits", nil, nil)
	bea.settle(2, 0)
	var hers map[string]any
	bea.ask(http.StatusOK, "GET", "/api/drafts/fits", nil, &hers)
	if hers[home] != nil || hers[big.ID] != nil {
		t.Errorf("somebody else is told %v", hers)
	}
	if fits[home].Why != "" || !strings.Contains(fits[big.ID].Why, "300 feet wide") {
		t.Errorf("it says %+v", fits)
	}
	ada.ask(http.StatusConflict, "POST", "/api/drafts/"+big.ID+"/home", map[string]int{"revision": 1}, nil)
	if ada.home() != home {
		t.Error("they live in it all the same")
	}
}

func TestVersionsOfAHome(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada := p.enter("Ada")
	ada.settle(0, 0)
	b, without := ada.fenced()
	at := "/api/drafts/" + b.ID
	list := func() (all []version) { ada.ask(http.StatusOK, "GET", at+"/versions", nil, &all); return }
	var l struct{ ID string }
	ada.ask(http.StatusCreated, "POST", "/api/layouts?home="+b.ID, map[string]any{"name": "Bare", "data": map[string]any{"moved": map[string]any{}, "removed": []string{"main.sofa.1"}, "added": []string{}}}, &l)
	ada.ask(http.StatusNoContent, "PUT", "/api/house?home="+b.ID, map[string]string{"layout": l.ID}, nil)
	ada.ask(http.StatusNoContent, "POST", at+"/versions", nil, nil)
	ada.ask(http.StatusNoContent, "POST", at+"/versions", nil, nil) // the same again is no other one
	if all := list(); len(all) != 1 {
		t.Fatalf("there are %+v", all)
	}
	ada.ask(http.StatusOK, "PUT", at, map[string]any{"revision": 1, "off": []string{"fences"}, "plan": without}, nil)
	ada.ask(http.StatusOK, "PUT", at, map[string]any{"revision": 2, "name": "Cabin"}, nil)
	ada.ask(http.StatusNoContent, "PUT", "/api/house?home="+b.ID, map[string]any{"layout": nil}, nil)
	ada.ask(http.StatusConflict, "POST", at+"/versions/1", map[string]int{"revision": 1}, nil)
	ada.ask(http.StatusNotFound, "POST", at+"/versions/7", map[string]int{"revision": 3}, nil)
	if len(list()) != 1 || ada.draft(b.ID).Revision != 3 {
		t.Error("what was refused changed something")
	}
	var now draft
	ada.ask(http.StatusOK, "POST", at+"/versions/1", map[string]int{"revision": 3}, &now)
	if len(now.Off) != 0 || now.Name != "Cabin" || now.Revision <= 3 {
		t.Errorf("it went back to %+v", now)
	}
	var on []struct {
		On   bool
		Data struct{ Removed []string }
	}
	ada.ask(http.StatusOK, "GET", "/api/layouts?home="+b.ID, nil, &on)
	if i := slices.IndexFunc(on, func(l struct {
		On   bool
		Data struct{ Removed []string }
	}) bool {
		return l.On
	}); i < 0 || len(on[i].Data.Removed) != 1 {
		t.Errorf("the furniture is %+v", on)
	}
	// and what there was before that is a version too
	all := list()
	if len(all) != 2 || !slices.Equal(all[0].Off, []string{"fences"}) {
		t.Fatalf("there are %+v", all)
	}
	ada.ask(http.StatusOK, "POST", at+"/versions/2", map[string]int{"revision": now.Revision}, &now)
	if !slices.Equal(now.Off, []string{"fences"}) {
		t.Errorf("it is without %v", now.Off)
	}
	// they are never too many
	for i := range 25 {
		r := ada.draft(b.ID).Revision
		e := map[string]any{"revision": r, "off": []string{}}
		if i%2 == 1 {
			e = map[string]any{"revision": r, "off": []string{"fences"}, "plan": without}
		}
		ada.ask(http.StatusOK, "PUT", at, e, nil)
		ada.ask(http.StatusNoContent, "POST", at+"/versions", nil, nil)
	}
	if n := len(list()); n != 20 {
		t.Errorf("there are %d", n)
	}
	// the one that stood on the land is kept by itself
	home := ada.home()
	ada.makeHome(b.ID)
	var was []version
	ada.ask(http.StatusOK, "GET", "/api/drafts/"+home+"/versions", nil, &was)
	if len(was) != 1 || was[0].Note != "Stood on your land" {
		t.Errorf("of the old one there is %+v", was)
	}
	// a copy has the furniture of the first, and is another home
	c := ada.begin(b.ID, "Cabin two")
	if c.Home || c.ID == b.ID || c.Name != "Cabin two" {
		t.Errorf("the copy is %+v", c)
	}
	if got := ada.ask(http.StatusOK, "GET", "/api/layouts?home="+c.ID, nil, nil); !strings.Contains(got, "main.sofa.1") {
		t.Errorf("the copy is furnished with %s", got)
	}

	// all of it is in a saved world
	host := p.enter("Host")
	if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE accounts.accounts SET host = (id = $1)", host.id); err != nil {
		t.Fatal(err)
	}
	if inParts {
		unsaved(host)
		return
	}
	save := func() (out map[string]any) {
		host.ask(http.StatusOK, "GET", "/api/save", nil, &out)
		delete(out, "saved")
		return
	}
	before := save()
	host.ask(http.StatusNoContent, "PUT", "/api/save", before, nil)
	a, _ := json.Marshal(before, json.Deterministic(true))
	z, _ := json.Marshal(save(), json.Deterministic(true))
	if string(a) != string(z) {
		t.Error("the saved world is another one after it was loaded")
	}
	if len(list()) == 0 || ada.home() != b.ID {
		t.Error("the homes are gone")
	}
}

func TestACopyToTakeApartKeepsTheHomeItIsOf(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada := p.enter("Ada")
	ada.settle(0, 0)
	first := ada.home()
	var c draft
	ada.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"craft": jsontext.Value(strings.Replace(emptyLot, `{`, `{"base":"home",`, 1))}, &c)
	if len(c.On) == 0 {
		t.Fatal("it doesn’t know what it is a copy of")
	}
	ada.makeHome(ada.begin("starter:narrow", "").ID)
	if now := ada.draft(c.ID); string(now.On) != string(c.On) {
		t.Error("it is a copy of another home since they moved")
	}
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+c.ID, map[string]any{"revision": 1, "craft": jsontext.Value(strings.Replace(emptyLot, `{`, `{"base":"home",`, 1))}, nil)
	ada.ask(http.StatusConflict, "DELETE", "/api/blueprints/"+first, nil, nil)
	ada.ask(http.StatusNoContent, "DELETE", "/api/blueprints/"+c.ID, nil, nil)
	ada.ask(http.StatusNoContent, "DELETE", "/api/blueprints/"+first, nil, nil)
}

// formed is a starter home in the form that can be edited, as the browser makes it.
// A home goes from one server to another in one file, and what was moved, taken out and added in it comes along.
func TestAFileBringsItsFurniture(t *testing.T) {
	aside(t)
	ada := start(t, conf(t)).enter("Ada")
	chair := map[string]any{"key": "new.chair", "kind": "chair", "layer": "main", "x": 9.0, "y": 1.0, "z": 9.0, "turn": 0.0, "w": 2.0, "d": 2.0, "h": 3.0}
	file := formed(t, "Family house")
	file["furniture"] = map[string]any{"moved": map[string]any{}, "removed": []any{"main.sofa.1"}, "added": []any{chair}}
	d := ada.brings(file)
	var all []house.Layout
	ada.ask(http.StatusOK, "GET", "/api/layouts?home="+d.ID, nil, &all)
	if len(all) != 1 || !all[0].On || !strings.Contains(string(all[0].Data), "new.chair") || !strings.Contains(string(all[0].Data), "main.sofa.1") {
		t.Errorf("it came with %+v", all)
	}
	var raw map[string]jsontext.Value
	ada.ask(http.StatusOK, "GET", "/api/drafts/"+d.ID, nil, &raw)
	if strings.Contains(string(raw["form"]), "furniture") || !strings.Contains(string(raw["form"]), "exoverse-home") {
		t.Error("its furniture is in the form as well")
	}
	// there is only one way for it to come in, and only for what there is
	ada.ask(http.StatusBadRequest, "PUT", "/api/drafts/"+d.ID, map[string]any{"revision": ada.draft(d.ID).Revision, "form": file}, nil)
	before := len(ada.all())
	chair["kind"] = "throne of bees"
	ada.ask(http.StatusBadRequest, "POST", "/api/drafts", map[string]any{"form": file, "begun": "new"}, nil)
	file["furniture"] = map[string]any{"added": "a lot"}
	ada.ask(http.StatusBadRequest, "POST", "/api/drafts", map[string]any{"form": file, "begun": "new"}, nil)
	if len(ada.all()) != before {
		t.Error("a file that was refused left a home behind")
	}
}

func formed(t *testing.T, name string) map[string]any {
	raw, err := os.ReadFile("../form/testdata/forms.json")
	if err != nil {
		t.Fatal(err)
	}
	var all []struct {
		Form map[string]any `json:"form"`
	}
	if err := json.Unmarshal(raw, &all); err != nil {
		t.Fatal(err)
	}
	for _, one := range all {
		if one.Form["name"] == name {
			return one.Form
		}
	}
	t.Fatal("there is no", name)
	return nil
}

func TestAGarageHasToFitAsWell(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada := p.enter("Ada")
	ada.settle(0, 0)
	b := ada.begin("starter:bungalow", "Mine")
	f := formed(t, "Bungalow")
	garage := func(at float64) map[string]any {
		return map[string]any{
			"id": "garage", "at": []float64{at, 0}, "turn": 0, "usual": map[string]any{"sill": 2.8, "head": 6.8, "door": 6.8},
			"levels":  []any{map[string]any{"id": "garage", "floor": 0.3, "height": 8}},
			"corners": map[string]any{"a": []float64{0, 0}, "b": []float64{12, 0}, "c": []float64{12, 12}, "d": []float64{0, 12}},
			"walls":   []any{map[string]any{"id": "around", "level": "garage", "path": []string{"a", "b", "c", "d", "a"}, "thick": 0.5}},
			"lines":   []any{}, "openings": []any{}, "stairs": []any{}, "roofs": []any{},
			"rooms": []any{map[string]any{"id": "r", "level": "garage", "at": []float64{6, 6}}},
		}
	}
	house := f["buildings"].([]any)[0]
	why := func(at float64) string {
		t.Helper()
		f["buildings"] = []any{house, garage(at)}
		var d draft
		ada.ask(http.StatusOK, "GET", "/api/drafts/"+b.ID, nil, &d)
		ada.ask(http.StatusOK, "PUT", "/api/drafts/"+b.ID, map[string]any{"revision": d.Revision, "form": f}, nil)
		var fits map[string]struct{ Why string }
		ada.ask(http.StatusOK, "GET", "/api/drafts/fits", nil, &fits)
		return fits[b.ID].Why
	}
	if s := why(400); !strings.Contains(s, "another building of it sticks out by") {
		t.Errorf("a garage 400 feet away: %q", s)
	}
	if s := why(30); strings.Contains(s, "another building") {
		t.Errorf("a garage beside the house: %q", s)
	}
}

func TestAHomeIsBuiltAnew(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada, ben := p.enter("Ada"), p.enter("Ben")
	ada.settle(0, 0)
	type shown struct {
		Name string
		Form jsontext.Value
		Site struct {
			Fences []any
			House  [][2]float64
		}
		Craft jsontext.Value
	}
	look := func(id string) (d shown) { ada.ask(http.StatusOK, "GET", "/api/blueprints/"+id, nil, &d); return }
	type editing struct {
		draft
		Form map[string]any
	}
	open := func(id string) (d editing) { ada.ask(http.StatusOK, "GET", "/api/drafts/"+id, nil, &d); return }
	building := func(f map[string]any) map[string]any { return f["buildings"].([]any)[0].(map[string]any) }
	put := func(status int, id string, e map[string]any) {
		t.Helper()
		e["revision"] = open(id).Revision
		ada.ask(status, "PUT", "/api/drafts/"+id, e, nil)
	}

	b := ada.begin("starter:bungalow", "Mine")
	if open(b.ID).Form != nil {
		t.Error("it has a form before anybody changed a wall")
	}
	f := formed(t, "Bungalow")
	put(http.StatusOK, b.ID, map[string]any{"form": f})
	if d, s := open(b.ID), look(b.ID); d.Form == nil || d.Name != "Bungalow" || strings.Contains(string(d.Plan), `"form"`) || s.Form != nil {
		t.Errorf("the form is kept where it doesn't belong, or not at all: %q", d.Name)
	}
	put(http.StatusOK, b.ID, map[string]any{"name": "Mine"})
	if d := open(b.ID); d.Form["name"] != "Mine" {
		t.Errorf("the form still says %v", d.Form["name"])
	}
	// what it was before is there, and one can go back to it
	var all []version
	ada.ask(http.StatusOK, "GET", "/api/drafts/"+b.ID+"/versions", nil, &all)
	if len(all) != 1 || all[0].Note != "Before its walls were changed" {
		t.Fatalf("there are %+v", all)
	}
	ada.ask(http.StatusOK, "POST", "/api/drafts/"+b.ID+"/versions/1", map[string]int{"revision": open(b.ID).Revision}, nil)
	if open(b.ID).Form != nil {
		t.Error("it didn't go back")
	}
	ada.ask(http.StatusOK, "POST", "/api/drafts/"+b.ID+"/versions/2", map[string]int{"revision": open(b.ID).Revision}, nil)
	if open(b.ID).Form == nil {
		t.Error("the form is lost")
	}

	// with something taken off, all of it stays in the form
	fenced := formed(t, "Bungalow")
	fenced["site"].(map[string]any)["fences"] = []any{[]any{[]any{-24, -18}, []any{24, -18}}}
	put(http.StatusOK, b.ID, map[string]any{"form": fenced})
	bare := map[string]any{}
	_ = json.Unmarshal(open(b.ID).Plan, &bare)
	bare["site"].(map[string]any)["fences"] = []any{}
	put(http.StatusBadRequest, b.ID, map[string]any{"form": fenced, "off": []string{"fences"}})
	put(http.StatusOK, b.ID, map[string]any{"form": fenced, "off": []string{"fences"}, "plan": bare})
	put(http.StatusOK, b.ID, map[string]any{"form": fenced, "plan": bare}) // it stays off
	if d, s := open(b.ID), look(b.ID); !slices.Equal(d.Off, []string{"fences"}) || d.Form == nil || len(s.Site.Fences) != 0 {
		t.Errorf("off is %v, and %d fences stand", d.Off, len(s.Site.Fences))
	}
	ada.ask(http.StatusNoContent, "POST", "/api/drafts/"+b.ID+"/versions", nil, nil)
	put(http.StatusOK, b.ID, map[string]any{"off": []string{}})
	if len(look(b.ID).Site.Fences) != 1 {
		t.Error("the fence didn't come back")
	}

	// nobody lives where something is wrong, and what is changed about the house on the land waits
	broken := formed(t, "Bungalow")
	building(broken)["rooms"] = append(building(broken)["rooms"].([]any), map[string]any{"id": "nowhere", "level": "main", "at": []any{90, 90}})
	put(http.StatusOK, b.ID, map[string]any{"form": broken})
	if why := ada.ask(http.StatusUnprocessableEntity, "POST", "/api/drafts/"+b.ID+"/home", map[string]int{"revision": open(b.ID).Revision}, nil); !strings.Contains(why, "nowhere") {
		t.Errorf("it says %s", why)
	}
	put(http.StatusOK, b.ID, map[string]any{"form": f})
	ada.makeHome(b.ID)
	stands := look(b.ID).Site.House
	wider := formed(t, "Bungalow")
	for _, c := range building(wider)["corners"].(map[string]any) {
		if c := c.([]any); c[0] == 22.0 {
			c[0] = 24.0
		}
	}
	put(http.StatusOK, b.ID, map[string]any{"form": wider})
	if d := open(b.ID); !d.Ahead || !slices.Equal(look(b.ID).Site.House, stands) || !strings.Contains(string(d.Plan), "24") {
		t.Error("it stands there before it was put there")
	}
	ada.makeHome(b.ID)
	if now := look(b.ID).Site.House; slices.Equal(now, stands) || open(b.ID).Ahead || open(b.ID).Form == nil {
		t.Errorf("it is still %v", now)
	}

	// what was built with the first tools goes the same way, and is somebody's own from then on
	var c, d draft
	ada.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"craft": jsontext.Value(emptyLot)}, &c)
	put(http.StatusOK, c.ID, map[string]any{"form": f})
	if now := open(c.ID); now.Craft || now.Form == nil {
		t.Error("it is still built with the first tools")
	}
	put(http.StatusUnprocessableEntity, c.ID, map[string]any{"craft": jsontext.Value(emptyLot)})
	ada.ask(http.StatusOK, "POST", "/api/drafts/"+c.ID+"/versions/1", map[string]int{"revision": open(c.ID).Revision}, nil)
	if !open(c.ID).Craft {
		t.Error("what it was is gone")
	}
	// a file in the form is a home as well, and a broken one none
	ada.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"form": f, "name": "From a file", "begun": "new"}, &d)
	if now := open(d.ID); now.Name != "From a file" || now.Form["name"] != "From a file" {
		t.Errorf("it is called %s", now.Name)
	}
	bad := formed(t, "Bungalow")
	building(bad)["walls"].([]any)[0].(map[string]any)["path"] = []any{"a", "nowhere"}
	ada.ask(http.StatusBadRequest, "POST", "/api/drafts", map[string]any{"form": bad, "begun": "new"}, nil)
	bad = formed(t, "Bungalow")
	bad["street"] = "a street"
	ada.ask(http.StatusBadRequest, "POST", "/api/drafts", map[string]any{"form": bad, "begun": "new"}, nil)
	ben.ask(http.StatusNotFound, "GET", "/api/drafts/"+d.ID, nil, nil)
	ben.ask(http.StatusNotFound, "PUT", "/api/drafts/"+d.ID, map[string]any{"revision": 2, "form": f}, nil)
	ben.ask(http.StatusNotFound, "GET", "/api/blueprints/"+d.ID, nil, nil)
	// a stranger isn't told the inside of the house she has built
	if ben.outsideOnly(b.ID); slices.ContainsFunc(ben.all(), func(o world.Blueprint) bool { return o.ID == b.ID }) {
		t.Error("a stranger is told of it")
	}
	// an admin walks in without a key, but not into a draft, and only as long as they are one
	ada.types(http.StatusOK, "", "/op "+ben.me().Name)
	ben.ask(http.StatusOK, "GET", "/api/blueprints/"+b.ID, nil, nil)
	ben.ask(http.StatusNotFound, "GET", "/api/blueprints/"+d.ID, nil, nil)
	ada.types(http.StatusOK, "", "/deop "+ben.me().Name)
	ben.outsideOnly(b.ID)
}

// A home without the things that the story asks for is taken, and its owner is told what they are.
func TestWhoeverBringsAHomeHearsWhatIsMissing(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada := p.enter("Ada")
	ada.settle(0, 0)
	raw, err := os.ReadFile("../form/testdata/forms.json")
	if err != nil {
		t.Fatal(err)
	}
	var all []struct {
		Form map[string]any `json:"form"`
	}
	if err := json.Unmarshal(raw, &all); err != nil {
		t.Fatal(err)
	}
	type answer struct {
		Missing []string `json:"missing"`
	}
	stops := func(a answer) (n int) {
		for _, m := range a.Missing {
			if strings.Contains(m, "the story stops at") {
				n++
			}
		}
		return n
	}
	var whole, bare answer
	form := all[0].Form
	ada.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"form": form, "begun": "new"}, &whole)
	form["things"], form["devices"], form["name"] = []any{}, []any{}, "Bare"
	ada.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"form": form, "begun": "new"}, &bare)
	if stops(whole) != 0 || stops(bare) == 0 {
		t.Errorf("with everything: %v, with nothing: %v", whole.Missing, bare.Missing)
	}
}

// A house that stands closer to the street than a new one would is left there, whichever way somebody puts it back.
func TestAHomeOnTheStreetStaysThere(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada := p.enter("Ada")
	ada.settle(0, 0)
	f := formed(t, "Bungalow")
	mine := ada.begin("starter:bungalow", "Mine")
	change := func(form map[string]any) {
		t.Helper()
		ada.ask(http.StatusOK, "PUT", "/api/drafts/"+mine.ID, map[string]any{"revision": ada.draft(mine.ID).Revision, "form": form}, nil)
		ada.makeHome(mine.ID)
	}
	change(f)
	q := p.app.db.Q(t.Context())
	stands := func() (tile string, at world.Spot, house []geo.Point) {
		t.Helper()
		var raw []byte
		if err := q.QueryRow(t.Context(), "SELECT tile, x, z, turn, data->'site'->'house' FROM world.blueprints WHERE id = $1", mine.ID).Scan(&tile, &at.X, &at.Z, &at.Turn, &raw); err != nil {
			t.Fatal(err)
		}
		if err := json.Unmarshal(raw, &house); err != nil {
			t.Fatal(err)
		}
		return
	}
	// its front is moved onto the street, which runs along 600
	_, at, house := stands()
	front := 0.0
	for _, c := range house {
		front = max(front, at.Put(c)[1])
	}
	if _, err := q.Exec(t.Context(), "UPDATE world.blueprints SET z = z + $2 WHERE id = $1", mine.ID, 591-front); err != nil {
		t.Fatal(err)
	}
	tile, at, _ := stands()
	still := func(what string) {
		t.Helper()
		if on, now, _ := stands(); on != tile || now != at {
			t.Errorf("%s: it stood at %+v and now at %+v", what, at, now)
		}
	}
	type answer struct {
		Why     string
		Outline []geo.Point
	}
	same := func(what string) {
		t.Helper()
		wish := map[string]any{"at": along(0), "plan": mine.ID, "quarters": 0}
		var tried answer
		ada.ask(http.StatusOK, "POST", "/api/settle/try", wish, &tried)
		_, _, house := stands()
		if tried.Why != "" || len(tried.Outline) == 0 {
			t.Fatalf("%s: it says %+v", what, tried)
		}
		from := geo.Anchor{Lat: along(0).Lat, Lon: along(0).Lon}
		if c := from.ToPlan(geo.TileOf(along(0)).Frame(0).ToEarth(at.Put(house[0]))); geo.Dist(c, tried.Outline[0]) > 0.2 {
			t.Errorf("%s: the picture has it at %v, and it stands at %v", what, tried.Outline[0], c)
		}
		var fits map[string]answer
		ada.ask(http.StatusOK, "POST", "/api/settle/fits", along(0), &fits)
		if !slices.Equal(fits[mine.ID].Outline, tried.Outline) {
			t.Errorf("%s: on the list it stands at %v", what, fits[mine.ID].Outline)
		}
		ada.ask(http.StatusOK, "POST", "/api/settle", wish, nil)
		still(what)
	}
	same("as it was")
	// a shed is built behind it
	f["buildings"] = []any{f["buildings"].([]any)[0], map[string]any{
		"id": "shed", "at": []float64{-5, -40}, "turn": 0, "usual": map[string]any{"sill": 2.8, "head": 6.8, "door": 6.8},
		"levels":  []any{map[string]any{"id": "shed", "floor": 0.3, "height": 8}},
		"corners": map[string]any{"a": []float64{0, 0}, "b": []float64{10, 0}, "c": []float64{10, 8}, "d": []float64{0, 8}},
		"walls":   []any{map[string]any{"id": "around", "level": "shed", "path": []string{"a", "b", "c", "d", "a"}, "thick": 0.5}},
		"lines":   []any{}, "openings": []any{}, "stairs": []any{}, "roofs": []any{},
		"rooms": []any{map[string]any{"id": "r", "level": "shed", "at": []float64{5, 4}}},
	}}
	change(f)
	still("with a shed")
	same("with a shed, moved")
	// and what was swapped for another one comes back to its spot, by either way
	ada.makeHome(ada.begin("starter:bungalow", "Other").ID)
	ada.makeHome(mine.ID)
	still("after another one")
	ada.ask(http.StatusOK, "POST", "/api/settle", map[string]any{"at": along(0), "plan": "starter:narrow", "quarters": 0}, nil)
	ada.ask(http.StatusOK, "POST", "/api/settle", map[string]any{"at": along(0), "plan": mine.ID, "quarters": 0}, nil)
	still("moved back")
	// but not if it has grown farther over the line in the meantime
	ada.makeHome(ada.begin("starter:bungalow", "One more").ID)
	f["buildings"].([]any)[1].(map[string]any)["at"] = []float64{-5, 40}
	ada.ask(http.StatusOK, "PUT", "/api/drafts/"+mine.ID, map[string]any{"revision": ada.draft(mine.ID).Revision, "form": f}, nil)
	var grown struct{ Will []geo.Point }
	ada.ask(http.StatusOK, "GET", "/api/drafts/"+mine.ID+"/home", nil, &grown)
	if m := geo.Middle(grown.Will); m[1] > 20 {
		t.Errorf("with a shed on the street it still goes back there: %v", m)
	}
}

// A lot belongs to the tile that its middle is on, and whoever stands at its edge may be on the next one.
func TestALotAcrossTheEdgeOfATileIsClaimedAsWell(t *testing.T) {
	aside(t)
	c := conf(t)
	edge, _ := geo.TileOf(sea).Sides(0)
	first := edge[0] - 56 // a house whose lot goes over the edge, and whose middle doesn't
	c.Sources.Overpass = flat(t, first-220, first-110, first, first+110) + "/map"
	at := func(x float64) geo.LatLon { return geo.TileOf(sea).Frame(0).ToEarth(geo.Point{x, 520}) }
	// only lots that somebody measured go over an edge: the others are worked out tile by tile
	lines := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		all := []any{}
		for _, x := range []float64{first - 220, first - 110, first, first + 110} {
			ring := [][2]float64{}
			for _, q := range append(geo.Rect(x-30, 446, 110, 136), geo.Point{x - 30, 446}) {
				e := geo.TileOf(sea).Frame(0).ToEarth(q)
				ring = append(ring, [2]float64{e.Lon, e.Lat})
			}
			all = append(all, map[string]any{"geometry": map[string]any{"rings": []any{ring}}})
		}
		_ = json.MarshalWrite(w, map[string]any{"features": all})
	}))
	t.Cleanup(lines.Close)
	c.Sources.Parcels = lines.URL
	p := start(t, c)
	ada, ben := p.enter("Ada"), p.enter("Ben")
	over := at(edge[0] + 12)
	if geo.TileOf(over) == geo.TileOf(sea) {
		t.Fatal("that isn't on the next tile")
	}
	move := func(who *somebody, want int, to geo.LatLon) {
		t.Helper()
		who.ask(want, "POST", "/api/settle", map[string]any{"at": to, "plan": "starter:narrow", "quarters": 0}, nil)
	}
	lots := func(who *somebody) (tiles []string) {
		t.Helper()
		rows, err := p.app.db.Q(t.Context()).Query(t.Context(), "SELECT tile FROM world.claims WHERE account = $1", who.id)
		if err != nil {
			t.Fatal(err)
		}
		defer rows.Close()
		for rows.Next() {
			var one string
			if err := rows.Scan(&one); err != nil {
				t.Fatal(err)
			}
			tiles = append(tiles, one)
		}
		return
	}
	move(ada, http.StatusOK, over)
	if got := lots(ada); !slices.Equal(got, []string{geo.TileOf(sea).String()}) {
		t.Fatalf("she moved in, and has the lots %v", got)
	}
	// nobody else gets on it, from either side of the edge
	for _, spot := range []geo.LatLon{over, at(first + 25)} {
		move(ben, http.StatusConflict, spot)
	}
	// the same place once more keeps it, and moving away gives it back
	move(ada, http.StatusOK, over)
	if got := lots(ada); len(got) != 1 {
		t.Errorf("after moving in twice she has %v", got)
	}
	move(ada, http.StatusOK, at(first-195))
	if got := lots(ada); len(got) != 1 {
		t.Errorf("after moving away she has %v", got)
	}
	move(ben, http.StatusOK, over)
	if got := lots(ben); len(got) != 1 {
		t.Errorf("he moved in after her, and has %v", got)
	}
}
