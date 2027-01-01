package content_test

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"os"
	"slices"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/content"
)

// What a home lacks is said twice, by the browser and by the server: needs.test.ts writes down some homes, and this tries them again.
func TestWhatAHomeLacksIsTheSameAsInTheBrowser(t *testing.T) {
	raw, err := os.ReadFile("testdata/needs.json")
	if err != nil {
		t.Fatal(err)
	}
	var tries []struct {
		Name   string         `json:"name"`
		Drop   []string       `json:"drop"`
		Layout jsontext.Value `json:"layout"`
		Lacks  []string       `json:"lacks"`
	}
	if err := json.Unmarshal(raw, &tries); err != nil {
		t.Fatal(err)
	}
	if len(tries) < 40 {
		t.Fatalf("only %d homes to try", len(tries))
	}
	for _, try := range tries {
		var plan map[string]any
		if err := json.Unmarshal(planOf(t, try.Name), &plan); err != nil {
			t.Fatal(err)
		}
		for _, f := range plan["floors"].(map[string]any) {
			f := f.(map[string]any)
			f["things"] = slices.DeleteFunc(f["things"].([]any), func(o any) bool { return slices.Contains(try.Drop, o.([]any)[0].(string)) })
			f["devices"] = slices.DeleteFunc(f["devices"].([]any), func(o any) bool { return slices.Contains(try.Drop, o.(map[string]any)["kind"].(string)) })
		}
		if raw, err = json.Marshal(plan); err != nil {
			t.Fatal(err)
		}
		if string(try.Layout) == "null" {
			try.Layout = nil
		}
		all, err := content.Lacks(raw, try.Layout)
		if err != nil {
			t.Fatal(err)
		}
		got := []string{}
		for _, l := range all {
			got = append(got, l.ID)
			if !strings.Contains(l.Say, "“") {
				t.Errorf("%s: it doesn't name a quest", l.Say)
			}
		}
		if !slices.Equal(got, try.Lacks) {
			t.Errorf("%s without %v, layout %v: got %v, want %v", try.Name, try.Drop, try.Layout != nil, got, try.Lacks)
		}
	}
}
