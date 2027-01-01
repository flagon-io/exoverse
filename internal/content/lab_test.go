package content

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"os"
	"slices"
	"testing"
)

// The same labs, and the same answers: labwork.test.ts writes them down.
func TestLab(t *testing.T) {
	raw, err := os.ReadFile("testdata/lab.json")
	if err != nil {
		t.Fatal(err)
	}
	var all []struct {
		Layout jsontext.Value `json:"layout"`
		Wrong  []Wrong        `json:"wrong"`
	}
	if err := json.Unmarshal(raw, &all); err != nil {
		t.Fatal(err)
	}
	if len(all) < 40 {
		t.Fatalf("only %d labs", len(all))
	}
	for n, l := range all {
		if err := Check("layout", l.Layout); err != nil {
			t.Fatalf("lab %d: %v", n, err)
		}
		got, err := LabWrongs(l.Layout)
		if err != nil {
			t.Fatalf("lab %d: %v", n, err)
		}
		if !slices.Equal(got, l.Wrong) {
			t.Errorf("lab %d: got %v, and the browser says %v", n, got, l.Wrong)
		}
	}
}
