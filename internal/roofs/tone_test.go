package roofs

import (
	"math"
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
)

func picture(side int, dot func(x, y int) [3]byte) *Picture {
	p := &Picture{Side: side}
	for i := range side * side {
		c := dot(i%side, i/side)
		p.Dots = append(p.Dots, c[:]...)
	}
	return p
}

func TestLooksAtTheSunnySideOfARoof(t *testing.T) {
	red, shade, tree, street := [3]byte{150, 90, 80}, [3]byte{95, 55, 50}, [3]byte{70, 110, 50}, [3]byte{240, 240, 240}
	q := [][]Point{geo.Rect(10, 10, 20, 20)}
	on := func(half [3]byte) *Picture {
		return picture(40, func(x, y int) [3]byte {
			switch {
			case x < 10 || y < 10 || x >= 30 || y >= 30:
				return street
			case y < 18:
				return half
			}
			return red
		})
	}
	want := ToneOf(150, 90, 80)
	for name, p := range map[string]*Picture{"pitched": on(shade), "under a tree": on(tree)} {
		got, ok := p.Look(q)
		if !ok || math.Hypot(got[0]-want[0], math.Hypot(got[1]-want[1], got[2]-want[2])) > 0.01 {
			t.Errorf("%s: %v %v", name, got, ok)
		}
	}
	if _, ok := picture(40, func(int, int) [3]byte { return tree }).Look(q); ok {
		t.Error("a wood is no roof")
	}
	if _, ok := picture(40, func(int, int) [3]byte { return [3]byte{20, 20, 28} }).Look(q); ok {
		t.Error("nobody sees anything in the shade")
	}
	if _, ok := on(red).Look([][]Point{geo.Rect(100, 100, 20, 20)}); ok {
		t.Error("there is no picture of that")
	}
}

func TestTheNearestColor(t *testing.T) {
	all := [][]Tone{{ToneOf(255, 255, 255)}, {ToneOf(160, 160, 160), ToneOf(90, 90, 90)}, {ToneOf(200, 120, 90)}}
	for _, c := range []struct {
		of   Tone
		want int
	}{{ToneOf(240, 240, 240), 0}, {ToneOf(120, 120, 120), 1}, {ToneOf(190, 125, 100), 2}, {ToneOf(20, 200, 20), -1}} {
		if got := Nearest(c.of, all, 0.2); got != c.want {
			t.Errorf("%v: %d, not %d", c.of, got, c.want)
		}
	}
}
