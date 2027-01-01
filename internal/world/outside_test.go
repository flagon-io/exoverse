package world

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"math"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/geo"
)

// someHomes are plans to look at from outside: the starters, and whatever OUTSIDE_PLANS names, for trying it with others.
func someHomes(t *testing.T) map[string]jsontext.Value {
	t.Helper()
	files, _ := filepath.Glob("../../content/homes/starters/*.json")
	if more := os.Getenv("OUTSIDE_PLANS"); more != "" {
		own, _ := filepath.Glob(more)
		files = append(files, own...)
	}
	if len(files) < 4 {
		t.Fatal("where are the starters?")
	}
	all := map[string]jsontext.Value{}
	for _, f := range files {
		raw, err := os.ReadFile(f)
		if err != nil {
			t.Fatal(err)
		}
		all[strings.TrimSuffix(filepath.Base(f), ".json")] = raw
	}
	return all
}

func TestFromTheStreetNobodySeesTheRooms(t *testing.T) {
	for name, raw := range someHomes(t) {
		t.Run(name, func(t *testing.T) {
			var whole map[string]any
			if err := json.Unmarshal(raw, &whole); err != nil {
				t.Fatal(err)
			}
			// somebody's own words, wherever a plan has room for them
			whole["id"], whole["name"], whole["craft"] = "secret-street", "Secret house", map[string]any{"secret": 1}
			whole["house"].(map[string]any)["paint"] = []any{[]any{"main", []any{[]any{1, 1}, []any{2, 1}, []any{2, 2}}, "#5ec4e7"}}
			main := whole["floors"].(map[string]any)["main"].(map[string]any)
			at := middleOf(t, raw)
			main["devices"] = append(main["devices"].([]any), map[string]any{"id": "secret-camera", "kind": "camera", "name": "Secret", "room": "Secret", "at": []any{at[0], at[1]}, "y": 5, "turn": 0, "note": "secret"})
			main["solids"] = append(main["solids"].([]any), []any{[]any{[]any{at[0], at[1]}, []any{at[0] + 1, at[1]}, []any{at[0] + 1, at[1] + 1}}, 0, 3, "secret"})
			full, _ := json.Marshal(whole)
			got, err := outside(full)
			if err != nil {
				t.Fatal(err)
			}
			if dir := os.Getenv("OUTSIDE_TO"); dir != "" {
				_ = os.WriteFile(filepath.Join(dir, name+".outside.json"), got, 0o600)
				_ = os.WriteFile(filepath.Join(dir, name+".whole.json"), raw, 0o600)
			}
			if strings.Contains(strings.ToLower(string(got)), "secret") || strings.Contains(string(got), "5ec4e7") {
				t.Error("something from inside came along")
			}
			// it is a plan like any other, so a game can draw it
			if err := content.Check("blueprint", got); err != nil {
				t.Error("no plan:", err)
			}
			type floor struct{ Walls, Free, Things, Doors, Stairs lists }
			type plan struct {
				Floors map[string]floor
				House  struct {
					Flights lists
					Zones   map[string]lists
					Roofs   map[string]lists
				}
			}
			var before, after plan
			for from, to := range map[*plan]jsontext.Value{&before: raw, &after: got} {
				if err := json.Unmarshal(to, from, json.MatchCaseInsensitiveNames(true)); err != nil {
					t.Fatal(err)
				}
			}
			if len(after.House.Roofs) != len(before.House.Roofs) || len(after.House.Flights) > 0 {
				t.Error("the roofs are gone, or the stairs aren't")
			}
			for k, f := range after.Floors {
				was := before.Floors[k]
				rooms, seen := len(before.House.Zones[k]), len(f.Walls)+len(f.Free)
				t.Logf("%s: %d of %d walls, %d of %d doors, %d rooms as %d", k, seen, len(was.Walls)+len(was.Free), len(f.Doors), len(was.Doors), rooms, len(after.House.Zones[k]))
				if len(f.Things)+len(f.Stairs) > 0 {
					t.Error("furniture on", k)
				}
				if rooms > 0 && k != "base" && seen < 4 {
					t.Error("a house with no walls on", k)
				}
				if rooms > 3 && (seen >= len(was.Walls)+len(was.Free) || len(after.House.Zones[k]) >= rooms) {
					t.Error("one can tell its rooms on", k)
				}
				// and there is ground under all of it
				var a, b float64
				for _, z := range before.House.Zones[k] {
					a += math.Abs(geo.Area(as[[]Point](z[0])))
				}
				for _, z := range after.House.Zones[k] {
					b += math.Abs(geo.Area(as[[]Point](z[0])))
				}
				if b < a*0.97 {
					t.Errorf("%s has %.0f square feet of %.0f", k, b, a)
				}
			}
		})
	}
}

// middleOf is a spot in the largest room on the main floor.
func middleOf(t *testing.T, raw jsontext.Value) Point {
	t.Helper()
	var p struct {
		House struct {
			Zones map[string]lists `json:"zones"`
		} `json:"house"`
	}
	if err := json.Unmarshal(raw, &p); err != nil {
		t.Fatal(err)
	}
	var best []Point
	for _, z := range p.House.Zones["main"] {
		if q := as[[]Point](z[0]); best == nil || math.Abs(geo.Area(q)) > math.Abs(geo.Area(best)) {
			best = q
		}
	}
	return geo.Middle(best)
}
