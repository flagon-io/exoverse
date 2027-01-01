package story

import (
	"encoding/json/v2"
	"os"
	"reflect"
	"slices"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/content"
)

// What the browser makes of a few thousand deeds, sensible and not, has to be what comes of them here. "npm run content" records it.
func TestSameAsInTheBrowser(t *testing.T) {
	// the last evening is compared even while it is switched off
	evening := &content.Get().Evening
	defer func(was bool) { evening.On = was }(evening.On)
	evening.On = true
	raw, err := os.ReadFile("testdata/runs.json")
	if err != nil {
		t.Fatal(err)
	}
	var runs []struct {
		From  Story
		Steps []struct {
			Deed            Deed
			At              int64
			Story           *Story
			Finished, Begun []string
			Said            []string
			Got             Load
		}
	}
	if err := json.Unmarshal(raw, &runs, json.MatchCaseInsensitiveNames(true)); err != nil {
		t.Fatal(err)
	}
	for n, run := range runs {
		s := run.From
		for i, step := range run.Steps {
			out, ok := After(s, step.Deed, step.At)
			if ok != (step.Story != nil) {
				t.Fatalf("run %d, step %d: %+v worked here: %v", n, i, step.Deed, ok)
			}
			if !ok {
				continue
			}
			if want := *step.Story; !reflect.DeepEqual(out.Story, want) {
				t.Fatalf("run %d, step %d: %+v\n got %+v\nwant %+v", n, i, step.Deed, out.Story, want)
			}
			if got, want := ids(out.Finished)+"|"+ids(out.Begun)+"|"+strings.Join(out.Said, ","), strings.Join(step.Finished, ",")+"|"+strings.Join(step.Begun, ",")+"|"+strings.Join(step.Said, ","); got != want {
				t.Fatalf("run %d, step %d: %+v\n got %s\nwant %s", n, i, step.Deed, got, want)
			}
			if count(out.Got) != count(step.Got) {
				t.Fatalf("run %d, step %d: got %v, want %v", n, i, out.Got, step.Got)
			}
			s = out.Story
		}
	}
}
func ids(all []content.Quest) string {
	out := make([]string, len(all))
	for i, q := range all {
		out[i] = q.ID
	}
	return strings.Join(out, ",")
}

func TestDeedsThatMakeNoSense(t *testing.T) {
	for _, raw := range []string{
		`{"do":"sow","bed":"b","square":0,"crop":"l"}`, `{"do":"sow","bed":"b","square":0,"crop":"zz","q":1}`, `{"do":"sow","bed":"","square":0,"crop":"l","q":1}`,
		`{"do":"sow","bed":"b","square":576,"crop":"l","q":1}`, `{"do":"sow","bed":"b","square":0,"crop":"l","q":16}`, `{"do":"water","bed":"b","squares":[]}`,
		`{"do":"water","bed":"b"}`, `{"do":"water","bed":"b","square":1}`, `{"do":"pick","bed":"b"}`, `{"do":"pick","bed":"b","square":0,"q":1}`,
		`{"do":"pull","bed":"b","square":0}`, `{"do":"feed"}`, `{"do":"feed","crop":"rock"}`,
		`{}`, `{"do":"fly"}`, `{"do":"tell","what":"use:fridge","many":4}`, `{"do":"tell","what":"use:fridge"}`, `{"do":"cut","what":{"gold":1}}`,
		`{"do":"cut","what":{"rock":-1}}`, `{"do":"cut","what":{"rock":1.5}}`, `{"do":"cut"}`, `{"do":"make","part":"portalgun"}`, `{"do":"begin","kit":["portalgun"]}`,
		`{"do":"build","kind":"bench","x":1,"y":2,"z":3}`, `{"do":"build","kind":"bench","x":1,"y":2,"z":9e9,"turn":0}`, `{"do":"move","what":{"rock":1},"to":"mars"}`,
		`{"do":"shop"}`, `{"do":"shop","trade":"bar"}`, `{"do":"shop","trade":"moon","at":1,"what":"apple","many":1}`, `{"do":"shop","trade":"groceries","at":-1,"what":"apple","many":1}`,
		`{"do":"shop","trade":"groceries","at":1,"what":"apple","many":0}`, `{"do":"shop","trade":"groceries","at":1,"what":"gold","many":1}`, `{"do":"shop","trade":"groceries","at":1.5,"what":"apple","many":1}`,
		`{"do":"use"}`, `{"do":"use","what":"gold"}`, `{"do":"blue"}`, `{"do":"blue","to":"home"}`, `{"do":"blue","to":"0123456789ab","free":true}`,
	} {
		var d Deed
		if err := json.Unmarshal([]byte(raw), &d); err == nil {
			t.Errorf("%s was taken as %+v", raw, d)
		}
	}
}

// Blue goes to the gates that have stamped somebody, from wherever they are, and to no other. It costs nothing.
func TestBlueOnlyReachesGatesThatKnowThem(t *testing.T) {
	const known, other = "0123456789ab", "ba9876543210"
	s := New()
	s.Begun, s.Tank = true, map[string]int{"charge": 1}
	for _, c := range []struct {
		kit    []string
		stamps []string
		to     string
		opens  bool
	}{
		{[]string{"cutter", "portalgun"}, []string{known}, known, true},
		{[]string{"cutter", "portalgun"}, []string{known}, other, false},
		{[]string{"cutter", "portalgun"}, nil, known, false},
		{[]string{"cutter", "door"}, []string{known}, known, false},
	} {
		s.Kit, s.Stamps = c.kit, c.stamps
		out, ok := After(s, Deed{Do: "blue", To: c.to}, 0)
		if ok != c.opens {
			t.Errorf("%+v: opened %v", c, ok)
		}
		if ok && (out.Story.Tank["charge"] != 1 || out.Story.Cash != s.Cash || len(out.Said) > 0) {
			t.Errorf("it was not free: %+v", out)
		}
	}
	s.Kit = []string{"cutter", "portalgun"}
	if _, ok := After(s, Deed{Do: "portal", To: "sun"}, 0); ok {
		t.Error("a portal to anywhere without a nozzle")
	}
}

// A deed must not write into the story it started from: another request may be reading it.
func TestLeavesTheOldStoryAlone(t *testing.T) {
	s := New()
	s.Begun = true
	s.Done = append(make([]string, 0, 8), "up")
	s.At = map[string][]int{"dishes": {1}}
	before, _ := json.Marshal(s, json.Deterministic(true))
	for range 2 {
		if _, ok := After(s, Deed{Do: "tell", Tell: "dish", Many: 1}, 0); !ok {
			t.Fatal("a dish did not count")
		}
	}
	if now, _ := json.Marshal(s, json.Deterministic(true)); string(now) != string(before) {
		t.Fatalf("was %s, is %s", before, now)
	}
}

// The whole main line, by what a player can do and nothing else: whoever plays it is never anywhere that they couldn't have got to by
// then, or a step here would be refused and the end would be another one.
func TestTheMainLineCanBePlayedToItsEnd(t *testing.T) {
	raw, err := os.ReadFile("testdata/mainline.json")
	if err != nil {
		t.Fatal(err)
	}
	var run struct {
		Fill   Load
		Played []struct {
			Fill bool
			Deed Deed
			At   int64
		}
		Story Story
	}
	if err := json.Unmarshal(raw, &run, json.MatchCaseInsensitiveNames(true)); err != nil {
		t.Fatal(err)
	}
	s := New()
	for _, p := range run.Played {
		if p.Fill {
			s.Stash = run.Fill
		}
		if out, ok := After(s, p.Deed, p.At); ok {
			s = out.Story
		}
	}
	if want := run.Story; !reflect.DeepEqual(s, want) {
		t.Fatalf("got %+v\nwant %+v", s, want)
	}
	for _, q := range content.Get().Quests {
		if !q.Soon && !slices.Contains(s.Done, q.ID) {
			t.Errorf("%s was never done", q.ID)
		}
	}
}

func TestNothingHappensWhereNobodyCouldHaveBeen(t *testing.T) {
	census := New()
	census.Begun, census.Kit = true, []string{"cutter", "portalgun", "starter"}
	for _, q := range content.Get().Quests {
		if q.ID == "census" {
			break
		}
		census.Done = append(census.Done, q.ID)
	}
	for _, c := range []struct {
		part string
		ok   bool
	}{{"blade", false}, {"burner", true}, {"door", true}} {
		s := census
		s.Kit = append(slices.Clone(s.Kit), c.part)
		if _, ok := After(s, Deed{Do: "tell", Tell: "land:pluto", Many: 1}, 0); ok != c.ok {
			t.Errorf("with the %s somebody can be on Pluto: %v", c.part, ok)
		}
		if _, ok := After(s, Deed{Do: "fly", At: Berth{On: "pluto", Site: "pluto"}}, 0); ok != (c.part == "burner") {
			t.Errorf("with the %s their ship can be there: %v", c.part, ok)
		}
	}
}
