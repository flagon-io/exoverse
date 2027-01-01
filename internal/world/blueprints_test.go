package world

import (
	"strings"
	"testing"

	share "github.com/flagon-io/exoverse/content"
)

func TestReadGround(t *testing.T) {
	for _, h := range share.Starters {
		if _, err := read(h.Plan); err != nil {
			t.Errorf("a starter: %v", err)
		}
	}
	plan := func(floor, steps string) string {
		return `{"site":{"house":[[0,0],[30,0],[30,20],[0,20]]},"house":{"levels":{},"flights":[],"zones":{"base":[],"main":[[[[0,0],[30,0],[30,20]],` + floor + `,40]],"up":[]},"steps":[` + steps + `]}}`
	}
	for name, c := range map[string]struct {
		raw  string
		fine bool
	}{
		"a house":                       {plan("1", ""), true},
		"a flat on the third floor":     {plan("21", ""), false},
		"a house on stilts, with steps": {plan("9", `[[[0,20],[4,20],[4,34],[0,34]],"N",14,0,9]`), true},
	} {
		_, err := read([]byte(c.raw))
		if (err == nil) != c.fine {
			t.Errorf("%s: %v", name, err)
		}
		if err != nil && !strings.Contains(err.Error(), "apartment") {
			t.Errorf("%s is refused with %q", name, err)
		}
	}
}
