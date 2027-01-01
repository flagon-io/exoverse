package form

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"math"
	"os"
	"reflect"
	"slices"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/content"
)

func differs(at string, a, b any) string {
	switch b := b.(type) {
	case map[string]any:
		a, _ := a.(map[string]any)
		for k := range a {
			if _, ok := b[k]; !ok {
				return fmt.Sprintf("%s.%s: want none", at, k)
			}
		}
		for k := range b {
			if d := differs(at+"."+k, a[k], b[k]); d != "" {
				return d
			}
		}
		return ""
	case []any:
		a, _ := a.([]any)
		if len(a) != len(b) {
			return fmt.Sprintf("%s: %d things, want %d", at, len(a), len(b))
		}
		for i := range a {
			if d := differs(fmt.Sprintf("%s[%d]", at, i), a[i], b[i]); d != "" {
				return d
			}
		}
		return ""
	case float64:
		// both round to a ten thousandth of a foot, and may do so to either side
		if a, ok := a.(float64); ok && math.Abs(a-b) < 1.5e-4 {
			return ""
		}
	}
	if !reflect.DeepEqual(a, b) {
		return fmt.Sprintf("%s: %v, want %v", at, a, b)
	}
	return ""
}

// forming.test.ts writes these down: the starters, a crooked house, what is built in the game from parts, and a few that are half done.
func TestTheSameHomesAsTheClient(t *testing.T) { same(t, "testdata/forms.json", 20) }

// And roofs.test.ts these: whatever comes out when parts of houses, storeys and kinds of roofs are thrown together.
func TestTheSameRoofsAsTheClient(t *testing.T) { same(t, "testdata/roofs.json", 20) }

// And outer.test.ts these: homes with a 3D model around them.
func TestTheSameModelsAsTheClient(t *testing.T) { same(t, "../hull/testdata/homes.json", 2) }

func same(t *testing.T, file string, least int) {
	t.Helper()
	raw, err := os.ReadFile(file)
	if err != nil {
		t.Fatal(err)
	}
	var all []struct {
		Form     jsontext.Value `json:"form"`
		Plan     any            `json:"plan"`
		Problems []Problem      `json:"problems"`
	}
	if err := json.Unmarshal(raw, &all); err != nil {
		t.Fatal(err)
	}
	if len(all) < least {
		t.Fatal("only", len(all))
	}
	for i, one := range all {
		f, err := Read(one.Form)
		if err != nil {
			t.Fatal(i, err)
		}
		plan, problems, err := f.Compile()
		if err != nil {
			t.Fatal(i, err)
		}
		var got any
		_ = json.Unmarshal(plan, &got)
		if d := differs(fmt.Sprint(i), got, one.Plan); d != "" {
			t.Error(d)
		}
		if len(problems) != len(one.Problems) || len(problems) > 0 && !reflect.DeepEqual(problems, one.Problems) {
			t.Errorf("%d: wrong with it: %v, want %v", i, problems, one.Problems)
		}
		if err := content.Check("blueprint", plan); err != nil {
			t.Errorf("%d is no blueprint: %v", i, err)
		}
	}
}

func TestWhatIsNoHome(t *testing.T) {
	const good = `{"format":"exoverse-home","version":1,"name":"Hut","units":"ft","things":[],"devices":[],"decks":[],"steps":[],"posts":[],"rails":[],"solids":[],"site":{"plants":[],"fences":[],"gates":[],"solids":[]},"start":{"at":[0,40],"turn":0},"buildings":[{"id":"house","at":[0,0],"turn":0,"usual":{"sill":2.8,"head":6.8,"door":6.8},"levels":[{"id":"main","floor":1,"height":9}],"corners":{"a":[0,0],"b":[20,0],"c":[20,16]},"walls":[{"id":"w","level":"main","path":["a","b","c","a"],"thick":0.5}],"lines":[],"openings":[],"rooms":[{"id":"r","level":"main","at":[18,4]}],"stairs":[],"roofs":[]}]}`
	if _, err := Read([]byte(good)); err != nil {
		t.Fatal(err)
	}
	for _, c := range [][3]string{
		{`["a","b","c","a"]`, `["a","b","z"]`, "the corner z"},
		{`"rooms":[{"id":"r","level":"main"`, `"rooms":[{"id":"r","level":"attic"`, "no such level"},
		{`"rooms":[{"id":"r"`, `"rooms":[{"id":"w"`, "two things"},
		{`"openings":[]`, `"openings":[{"id":"o","wall":"x","at":3,"width":3,"kind":"door"}]`, "no such wall"},
		{`"things":[]`, `"things":[{"level":"attic","kind":"sofa","at":[1,1],"size":[1,1,1],"turn":0,"part":"today"}]`, "no such level"},
		{`"fences":[]`, `"fences":[],"walks":[{"id":"walk 1","path":[[0,0],[0,9]],"width":4,"made":"brick","from":{"door":"Barn"}}]`, "no such door"},
		{`"fences":[]`, `"fences":[],"walks":[{"id":"walk 1","path":[[0,0],[0,9]],"width":4,"made":"brick","to":{"gate":0}}]`, "no such gate"},
		{`"fences":[]`, `"fences":[],"walks":[{"id":"walk 1","path":[[0,0],[0,9]],"width":400,"made":"brick"}]`, "walks"},
		{`"stairs":[]`, `"stairs":[{"id":"s","level":"main","to":"main","at":[9,9],"turn":0,"length":9,"width":3,"steps":9,"bend":{"to":"up","after":3}}]`, "bend"},
		{`"stairs":[]`, `"stairs":[{"id":"s","level":"main","to":"main","at":[9,9],"turn":0,"length":9,"width":3,"steps":9,"bend":{"to":"left","after":0}}]`, "bend"},
		{`"units":"ft"`, `"units":"ft","lat":12`, "lat"}, // no place is in it
		{`"exoverse-home"`, `"house-blueprint"`, "not a home"},
		{`"format":"exoverse-home",`, ``, "not a home"},
	} {
		_, err := Read([]byte(strings.Replace(good, c[0], c[1], 1)))
		if err == nil || !strings.Contains(err.Error(), c[2]) {
			t.Errorf("%s: %v", c[1], err)
		}
	}
}

// What a wall wears outside is in the drawing for an AI, and on the side that the format says: at the left of its line.
func TestStoneBoardsAndFramesAreSeen(t *testing.T) {
	f := &Form{}
	f.Colors = map[string]any{"trim": "#fffffe"}
	all, err := f.Seen(jsontext.Value(`{"house":{
		"facings":[["main",[30,24],[0,24],4.5,0.8,"#8d7461"]],
		"trims":[["main",[[0,24.3],[30,24.3],[30,24.5],[0,24.5]],10,11,"brick"]]}}`))
	if err != nil {
		t.Fatal(err)
	}
	stone := slices.IndexFunc(all, func(s Seen) bool { return s.Color == "#8d7461" })
	if stone < 0 || all[stone].Kind != "board" {
		t.Fatal("the stone is missing")
	}
	for _, p := range all[stone].Around {
		if p[2] <= 24.3 || p[2] > 24.7 || p[1] < 0.8 || p[1] > 4.5 {
			t.Errorf("the stone is at %v, and not on the front of the wall", p)
		}
	}
	if !slices.ContainsFunc(all, func(s Seen) bool { return s.Color == bricky && s.Kind == "board" }) {
		t.Error("the board is missing")
	}
	window := Seen{Around: upright(Point{10, 24}, Point{14, 24}, [2]float64{3, 3}, [2]float64{7, 7}), Kind: "glass", Level: "main"}
	named := map[string]string{"main": "main"}
	if got := holes([]Seen{window}, named, Point{30, 24}, Point{0, 24}, "main"); len(got) != 1 || got[0].from != 16 || got[0].to != 20 {
		t.Errorf("the window in the wall is at %v, and not from 16 to 20", got)
	}
	if len(holes([]Seen{window}, named, Point{30, 60}, Point{0, 60}, "main")) != 0 || len(holes([]Seen{window}, named, Point{30, 24}, Point{0, 24}, "up")) != 0 {
		t.Error("a window of another wall or floor is in this one")
	}
}
