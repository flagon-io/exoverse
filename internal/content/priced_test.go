package content_test

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"maps"
	"os"
	"testing"

	"github.com/flagon-io/exoverse/internal/content"
)

// What costs money in a home is counted twice, by the browser and by the server: priced.test.ts writes down some homes, and this tries
// them again.
func TestWhatCostsMoneyIsCountedAsInTheBrowser(t *testing.T) {
	raw, err := os.ReadFile("testdata/priced.json")
	if err != nil {
		t.Fatal(err)
	}
	var tries []struct {
		Name   string         `json:"name"`
		Layout jsontext.Value `json:"layout"`
		Count  map[string]int `json:"count"`
	}
	if err := json.Unmarshal(raw, &tries); err != nil {
		t.Fatal(err)
	}
	if len(tries) < 10 {
		t.Fatalf("only %d homes to try", len(tries))
	}
	for _, try := range tries {
		if string(try.Layout) == "null" {
			try.Layout = nil
		}
		got, err := content.CountPriced(planOf(t, try.Name), try.Layout)
		if err != nil {
			t.Fatal(err)
		}
		if !maps.Equal(got, try.Count) {
			t.Errorf("%s, layout %v: got %v, want %v", try.Name, try.Layout != nil, got, try.Count)
		}
	}
	if len(content.Earth().Priced) < 30 || content.Earth().Begun["fireplace"] == 0 {
		t.Error("the list of what costs money didn't arrive")
	}
}
