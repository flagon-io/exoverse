package craft

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"math"
	"os"
	"reflect"
	"testing"

	share "github.com/flagon-io/exoverse/content"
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
		if a, ok := a.(float64); ok && math.Abs(a-b) < 1e-9 {
			return ""
		}
	}
	if !reflect.DeepEqual(a, b) {
		return fmt.Sprintf("%s: %v, want %v", at, a, b)
	}
	return ""
}

// CRAFTS can name another file of the same kind, for houses that don't belong in the repository.
func TestTheSameHousesAsTheClient(t *testing.T) {
	name := os.Getenv("CRAFTS")
	if name == "" {
		name = "testdata/crafts.json"
	}
	raw, err := os.ReadFile(name)
	if err != nil {
		t.Fatal(err)
	}
	var all []struct {
		Craft jsontext.Value
		Plan  any
	}
	if err := json.Unmarshal(raw, &all, json.MatchCaseInsensitiveNames(true)); err != nil {
		t.Fatal(err)
	}
	for i, one := range all {
		c, err := Read(one.Craft)
		if err != nil {
			t.Fatal(i, err)
		}
		c.On(share.Starter)
		plan, err := c.Compile()
		if err != nil {
			t.Fatal(i, err)
		}
		var got any
		_ = json.Unmarshal(plan, &got)
		if d := differs(fmt.Sprint(i), got, one.Plan); d != "" {
			t.Error(d)
		}
		if err := content.Check("blueprint", plan); err != nil {
			t.Errorf("%d is no blueprint: %v", i, err)
		}
	}
}
