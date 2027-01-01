package content_test

import (
	"encoding/json/v2"
	"os"
	"testing"

	"github.com/flagon-io/exoverse/internal/form"
)

// planOf is one of the homes in content/homes, as a plan. The starters are plans; a home that somebody adds is a form.
func planOf(t *testing.T, name string) []byte {
	t.Helper()
	raw, err := os.ReadFile("../../content/homes/" + name + ".json")
	if err != nil {
		t.Fatal(err)
	}
	var is struct {
		Format string `json:"format"`
	}
	if err := json.Unmarshal(raw, &is); err != nil {
		t.Fatal(err)
	}
	if is.Format != "exoverse-home" {
		return raw
	}
	f, err := form.Read(raw)
	if err != nil {
		t.Fatal(err)
	}
	plan, wrong, err := f.Compile()
	if err != nil || len(wrong) > 0 {
		t.Fatal(name, wrong, err)
	}
	return plan
}
