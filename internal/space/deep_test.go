package space

import (
	"strings"
	"testing"
)

func TestDeepIDs(t *testing.T) {
	for _, id := range []string{"x4szvjk1-37", "x4szvjk1-37e1", "x4ujcghz-1b", "xbuhemhz00flogl7h-130b1"} {
		b, ok := madeBody(id)
		if !ok || b.ID != id || b.Name == "" {
			t.Errorf("%s: %+v", id, b)
		}
	}
	for _, id := range []string{
		"x4szvjk1-037", "x4szvjk1-", "x4szvjk1--1", "x4szvjk1-9999", "x4szvjk1-10000", "x4szvjk1-99999999999999999999", "x4szvjk1-37a", "x4szvjk1-37i",
		"x4szvjk1-37e2", "x4szvjk1-37b1", "x4szvjk1-37e11", "x4szvjk1-37 ", "x4szvjk1-37\n", "X4szvjk1-37", "x4SZVJK1-37", "x4szvjk137",
		// a whole galaxy is nothing to stand on
		"xbuhepdc00",
		"xzzzzzzz-0", "x0000000-0", "xzzzzzzz000000000-0", "xbuhepdczz", "xbuhepdc0", "xbuhepdc00b", "xbuhepdc00-1", "xandromeda", "xandromeda0000000-0",
		"x" + strings.Repeat("z", 4000) + "-1", "x-1", "x",
	} {
		if b, ok := madeBody(id); ok {
			t.Errorf("%q: %+v, want nothing", id, b)
		}
		if f, ok := FindOf(id + "/p0"); ok {
			t.Errorf("%q: %v, want nothing", id, f)
		}
	}
}

func BenchmarkDeep(b *testing.B) {
	for b.Loop() {
		madeBody("xbuhemhz00flogl7h-130b1")
	}
}
