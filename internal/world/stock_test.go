package world

import "testing"

func TestWorth(t *testing.T) {
	at := Tile{100, 200}
	for name, want := range map[string]bool{
		"tiles/104-196.json": true, "tiles/105-200.json": false, "sold/92-200.json": true, "sold/60-200.json": false, "found/92-200.json": true, "found/60-200.json": false,
		"terrain/14-25-50.png": false, "terrain/lidar-96-200.f32": true, "signals/100-200.json": true, "tiles/what.json": false,
	} {
		if got := worth(name, at); got != want {
			t.Errorf("%s: %v, want %v", name, got, want)
		}
	}
}

func TestVisited(t *testing.T) {
	if n := len(Visited()); n < 10 {
		t.Errorf("the story goes to %d landmarks; it went to ten at least", n)
	}
}
