package server

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"io"
	"net/http"
	"slices"
	"strings"
	"testing"

	docs "github.com/flagon-io/exoverse/docs/guide"
)

// architect is an AI that somebody let in.
type architect struct {
	*place
	token string
}

// says has it use a tool, and gives back what it hears, and whether that was a no.
func (a architect) says(tool string, args any) (text string, no bool) {
	a.t.Helper()
	raw, err := json.Marshal(map[string]any{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": map[string]any{"name": tool, "arguments": args}})
	if err != nil {
		a.t.Fatal(err)
	}
	r, _ := http.NewRequest("POST", a.url+"/mcp", strings.NewReader(string(raw)))
	r.Header.Set("Content-Type", "application/json")
	r.Header.Set("Accept", "application/json, text/event-stream")
	r.Header.Set("MCP-Protocol-Version", "2025-06-18")
	r.Header.Set("Authorization", "Bearer "+a.token)
	got, err := http.DefaultClient.Do(r)
	if err != nil {
		a.t.Fatal(err)
	}
	defer got.Body.Close()
	raw, _ = io.ReadAll(got.Body)
	var out struct {
		Result struct {
			IsError bool `json:"isError"`
			Content []struct{ Type, Text, Data string }
		} `json:"result"`
		Error jsontext.Value `json:"error"`
	}
	if err := json.Unmarshal(raw, &out, json.MatchCaseInsensitiveNames(true)); err != nil || out.Error != nil || len(out.Result.Content) == 0 {
		a.t.Fatalf("%s: %d %.300s %v", tool, got.StatusCode, raw, err)
	}
	for _, c := range out.Result.Content {
		text += c.Text
		if c.Type == "image" {
			text += "[picture of " + fmt.Sprint(len(c.Data) > 1000) + "]"
		}
	}
	return text, out.Result.IsError
}

// does is that when it has to work, and refused when it must not.
func (a architect) does(tool string, args, out any) string {
	a.t.Helper()
	text, no := a.says(tool, args)
	if no {
		a.t.Fatalf("%s: %s", tool, text)
	}
	if out != nil {
		if err := json.Unmarshal([]byte(text), out, json.MatchCaseInsensitiveNames(true)); err != nil {
			a.t.Fatalf("%s: %v in %s", tool, err, text)
		}
	}
	return text
}
func (a architect) refused(tool string, args any, why string) {
	a.t.Helper()
	if text, no := a.says(tool, args); !no || !strings.Contains(text, why) {
		a.t.Errorf("%s: %v %s, and not %q", tool, no, text, why)
	}
}

// cottage is the example in the guide, which has to be one that works.
func cottage(t *testing.T) (home map[string]any) {
	t.Helper()
	_, text, _ := strings.Cut(docs.HomeFile, "```json")
	text, _, _ = strings.Cut(text, "```")
	if err := json.Unmarshal([]byte(text), &home); err != nil {
		t.Fatal(err)
	}
	return home
}

type written struct {
	ID, Seen string
	Wrong    []string
	Rooms    []struct {
		Name string
		Wide float64
	}
	Unpaid string
	Fits   string `json:"does_not_fit"`
}
type offered struct {
	ID, Name, Say string
	Revision      int
	Home          bool
}

func (s *somebody) offered() (o offered) {
	s.t.Helper()
	s.ask(http.StatusOK, "GET", "/api/offer", nil, &o)
	return
}

func drafting(t *testing.T) (*place, *somebody, architect) {
	t.Helper()
	aside(t)
	p := connecting(t)
	p.enter("Host") // who never pays
	ada := p.enter("Ada")
	ada.settle(0, 0)
	return p, ada, architect{p, p.introduce("App", home).in(ada, "homes", "buy").Access}
}

func TestAnAppBuildsAHomeWhileItsPlayerPlays(t *testing.T) {
	p, ada, ai := drafting(t)
	was := ada.home()
	var now written
	ai.refused("save_home", map[string]any{"home": cottage(t)}, "Whose plan is it?")
	ai.does("save_home", map[string]any{"home": cottage(t), "own": true}, &now)
	if d := ada.draft(now.ID); d.By != "Ada" || !slices.Equal(d.Credit.With, []string{"App"}) {
		t.Errorf("it is built by %q, with %v", d.By, d.Credit.With)
	}
	if now.ID == "" || len(now.Wrong) > 0 || len(now.Rooms) != 2 || now.Unpaid != "" {
		t.Fatalf("it hears %+v", now)
	}
	if ada.home() != was || ada.offered().ID != "" {
		t.Error("something changed for her before it was ready")
	}

	// a part of it, by the names in it
	next := now
	ai.does("change_home", map[string]any{"id": now.ID, "seen": now.Seen, "changes": []any{
		map[string]any{"at": "/colors/wall", "set": "#335577"},
		map[string]any{"at": "/things/-", "set": map[string]any{"level": "main", "kind": "bed", "at": []int{28, 6}, "size": []float64{5, 6.8, 2}, "turn": 0, "part": "today"}},
	}}, &next)
	if next.Seen == now.Seen {
		t.Error("it is still the same")
	}
	ai.refused("change_home", map[string]any{"id": now.ID, "seen": now.Seen, "changes": []any{map[string]any{"at": "/name", "set": "Late"}}}, "just changed")
	if text := ai.does("get_home", map[string]any{"id": now.ID, "at": "/colors/wall"}, nil); !strings.Contains(text, "#335577") {
		t.Error(text)
	}
	// it sees it, and hears what is wrong
	for _, v := range []map[string]any{{"id": now.ID}, {"id": now.ID, "north_up": true}, {"id": now.ID, "level": "main"}, {"id": now.ID, "from": "front"}, {"id": now.ID, "from": "camera", "at": []int{18, 70}, "toward": []int{18, 10}}} {
		if text := ai.does("see_home", v, nil); !strings.Contains(text, "[picture of true]") {
			t.Errorf("%v: %s", v, text)
		}
	}
	ai.refused("see_home", map[string]any{"id": now.ID, "level": "attic"}, "main")
	broken := next
	ai.does("change_home", map[string]any{"id": now.ID, "seen": next.Seen, "changes": []any{map[string]any{"at": "/buildings/house/openings/front window/at", "set": 82}}}, &broken)
	if len(broken.Wrong) == 0 {
		t.Error("two openings in one place are fine with it")
	}
	ai.refused("ready", map[string]any{"id": now.ID, "say": "Look"}, "put right first")
	ai.does("change_home", map[string]any{"id": now.ID, "seen": broken.Seen, "changes": []any{map[string]any{"at": "/buildings/house/openings/front window/at", "set": 70}}}, &next)

	// she is asked, and it is her who puts it there
	ai.does("ready", map[string]any{"id": now.ID, "say": "A cottage in blue."}, nil)
	o := ada.offered()
	if o.ID != now.ID || o.Say != "A cottage in blue." || o.Home || ada.home() != was {
		t.Fatalf("she is asked %+v", o)
	}
	ada.ask(http.StatusNoContent, "DELETE", "/api/offer", nil, nil)
	if ada.offered().ID != "" {
		t.Error("she said later, and is asked again")
	}
	ai.does("ready", map[string]any{"id": now.ID, "say": "Again."}, nil)
	ada.ask(http.StatusNoContent, "POST", "/api/drafts/"+now.ID+"/home", map[string]int{"revision": ada.offered().Revision}, nil)
	if ada.home() != now.ID || ada.offered().ID != "" {
		t.Error("she said yes, and lives somewhere else")
	}

	// whoever comes for the home of somebody else finds nothing
	ben := p.enter("Ben")
	his := architect{p, p.introduce("App", home).in(ben, "homes", "buy").Access}
	for _, tool := range []string{"get_home", "see_home", "look_at_plot", "shop"} {
		his.refused(tool, map[string]any{"id": now.ID}, "")
	}
	his.refused("save_home", map[string]any{"id": now.ID, "seen": next.Seen, "home": cottage(t)}, "")
	his.refused("ready", map[string]any{"id": now.ID, "say": "Mine"}, "")
}

func TestNothingMovesAroundWhoeverLivesInIt(t *testing.T) {
	_, ada, ai := drafting(t)
	var now written
	ai.does("save_home", map[string]any{"home": cottage(t), "own": true}, &now)
	ai.does("ready", map[string]any{"id": now.ID, "say": "Done."}, nil)
	ada.ask(http.StatusNoContent, "POST", "/api/drafts/"+now.ID+"/home", map[string]int{"revision": ada.offered().Revision}, nil)
	ai.refused("ready", map[string]any{"id": now.ID, "say": "Still done."}, "Nothing about it has changed")

	inside := func() string { return ada.ask(http.StatusOK, "GET", "/api/layouts", nil, nil) }
	was := inside()
	var home struct {
		Seen string
		Home map[string]any
	}
	ai.does("get_home", map[string]any{"id": now.ID}, &home)
	home.Home["furniture"] = with("bed", "firepit")
	ai.does("save_home", map[string]any{"id": now.ID, "seen": home.Seen, "home": home.Home}, &now)
	if inside() != was {
		t.Error("her furniture moved while she was in there")
	}
	if !strings.Contains(now.Unpaid, "Fire pit") {
		t.Errorf("nobody told it what that costs: %+v", now)
	}
	ai.refused("ready", map[string]any{"id": now.ID, "say": "A fire."}, "Not paid for yet")
	home.Home["furniture"] = with("bed")
	ai.does("save_home", map[string]any{"id": now.ID, "seen": now.Seen, "home": home.Home}, &now)
	ai.does("ready", map[string]any{"id": now.ID, "say": "A bed."}, nil)
	o := ada.offered()
	if !o.Home {
		t.Errorf("she is asked %+v", o)
	}
	ada.ask(http.StatusNoContent, "POST", "/api/drafts/"+now.ID+"/home", map[string]int{"revision": o.Revision}, nil)
	if got := inside(); got == was || !strings.Contains(got, `"kind":"bed"`) {
		t.Errorf("the bed never came: %s", got)
	}
	// and how it was before is in the Editor
	if all := ada.ask(http.StatusOK, "GET", "/api/drafts/"+now.ID+"/versions", nil, nil); !strings.Contains(all, "Before your AI changed it") || !strings.Contains(all, "From your AI: A bed.") {
		t.Error(all)
	}
}

func TestAnAppBuysWithWhatItsPlayerHas(t *testing.T) {
	p, ada, ai := drafting(t)
	p.money(ada, 5000-p.money(ada, 0))
	// what costs money is not free because it was written into a new home
	house := cottage(t)
	house["things"] = append(house["things"].([]any), map[string]any{"level": "main", "kind": "hottub", "at": []int{-10, 13}, "size": []int{7, 7, 3}, "turn": 0, "part": "today"})
	var now written
	ai.does("save_home", map[string]any{"home": house, "own": true}, &now)
	if !strings.Contains(now.Unpaid, "Hot tub") {
		t.Fatalf("it is free: %+v", now)
	}
	ai.refused("ready", map[string]any{"id": now.ID, "say": "A tub."}, "Not paid for yet")
	ai.refused("buy_furniture", map[string]any{"own": map[string]int{"statue": 1}, "pay": 250_000}, "you have $5,000")
	ai.refused("buy_furniture", map[string]any{"own": map[string]int{"hottub": 1}, "pay": 1}, "$2,400")
	if got := ai.does("buy_furniture", map[string]any{"own": map[string]int{"hottub": 1}, "pay": 2400}, nil); !strings.Contains(got, `"money":2600`) {
		t.Error(got)
	}
	ai.does("ready", map[string]any{"id": now.ID, "say": "A tub."}, nil)
	if ada.offered().ID != now.ID {
		t.Error("she isn't asked")
	}
	// without the tick it can only look
	only := architect{p, p.introduce("App", home).in(ada, "homes").Access}
	if _, _, list := p.tools(only.token); strings.Contains(list, "buy_furniture") || !strings.Contains(list, "ready") {
		t.Error("she didn't allow it to buy")
	}
}

func TestThePlotNeverSaysWhereItIs(t *testing.T) {
	_, ada, ai := drafting(t)
	var plot struct {
		Home  string
		Lot   [][2]float64
		House [][2]float64
		Lives bool `json:"they_live_there"`
	}
	text := ai.does("look_at_plot", map[string]any{}, &plot)
	if plot.Home != ada.home() || !plot.Lives || len(plot.House) < 3 {
		t.Errorf("it hears %s", text)
	}
	for _, word := range []string{"lat", "lon", "tile", "address", "street\""} {
		if strings.Contains(text, `"`+word) {
			t.Errorf("it says %s: %s", word, text)
		}
	}
	if all := ai.does("my_homes", map[string]any{}, nil); strings.Contains(all, "lat") || strings.Contains(all, "tile") {
		t.Error(all)
	}
}

// A home whose walls nobody ever changed is only a plan. The game of the player takes it apart, and that is asked of it once.
func TestAPlanIsReadByTheGame(t *testing.T) {
	_, ada, ai := drafting(t)
	id := ada.home()
	read := make(chan string)
	go func() {
		text, _ := ai.says("get_home", map[string]any{"id": id, "at": "/name"})
		read <- text
	}()
	var waits []struct{ ID string }
	for range 100 {
		if ada.ask(http.StatusOK, "GET", "/api/unread", nil, &waits); len(waits) > 0 {
			break
		}
	}
	if len(waits) != 1 || waits[0].ID != id {
		t.Fatalf("the game hears of %+v", waits)
	}
	form := cottage(t)
	ada.ask(http.StatusNoContent, "PUT", "/api/unread/"+id, map[string]any{"revision": ada.draft(id).Revision, "form": form}, nil)
	if text := <-read; !strings.Contains(text, `"home":`) || strings.Contains(text, "only the game") {
		t.Error(text)
	}
	if ada.ask(http.StatusOK, "GET", "/api/unread", nil, &waits); len(waits) > 0 {
		t.Error("it is asked again")
	}
}
