package world

import (
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

func TestWallsLeaveRoom(t *testing.T) {
	all := []land.Barrier{{Kind: "wall", Line: []Point{{0, 0}, {100, 0}}}, {Kind: "fence", Line: []Point{{0, 80}, {100, 80}}}, {Kind: "wall", Outline: []Point{{45, -5}, {55, -5}, {55, 5}, {45, 5}}}}
	left := clearOf(all, func(p Point) bool { return geo.Dist(p, Point{50, 0}) < 20 })
	if len(left) != 3 {
		t.Fatalf("%d are left, want the two ends of the wall and the fence", len(left))
	}
	for _, b := range left[:2] {
		for _, p := range b.Line {
			if geo.Dist(p, Point{50, 0}) < 20 {
				t.Errorf("a wall still stands at %v", p)
			}
		}
	}
}

func TestSameGround(t *testing.T) {
	lot := func(x float64) []Point { return []Point{{x, 0}, {x + 60, 0}, {x + 60, 100}, {x, 100}} }
	if !same(lot(0), lot(12)) || same(lot(0), lot(60)) {
		t.Error("a lot that moved a little is the same, and the one next door is not")
	}
}
