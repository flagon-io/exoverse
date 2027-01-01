package play

import (
	"encoding/json/v2"
	"math"
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
)

const everything = `{"at":{"e":3,"s":-2,"x":100.5,"z":20},"y":1.5,"yaw":0.4,"car":[6,15,5],"kind":"van","ship":{"at":{"e":3,"s":-2,"x":90,"z":10},"y":400,"yaw":-1,"pitch":0.1,"roll":0.2,"power":0.5,"up":true,"pace":[0,3,-100],"fuel":0},"out":{"on":"moon","at":[1,2,3],"turn":[0,0,0,1],"pace":[4,5,6],"power":1,"fuel":3,"site":{"id":"a","lat":1,"lon":2,"at":[1,2,3],"yaw":1,"aboard":false,"craft":[1,2,3,4]}},"with":"x"}`

func TestNothingOfAPlaceGetsLostOnTheWay(t *testing.T) {
	var w where
	if err := json.Unmarshal([]byte(everything), &w, json.RejectUnknownMembers(true)); err != nil {
		t.Fatal(err)
	}
	f := Frame{geo.Tile{27000, 31000}, 0, 0}
	raw, err := json.Marshal(f.heard(f.told(&w)))
	if err != nil {
		t.Fatal(err)
	}
	if string(raw) != everything {
		t.Errorf("it is\n%s\nand was\n%s", raw, everything)
	}
}

func TestTwoWhoseHomesLieDifferentlyMeanTheSamePlace(t *testing.T) {
	a := geo.TileOf(geo.LatLon{Lat: 10.001, Lon: -30.002})
	b, _ := a.Step(4, 1)
	one, two := Frame{a, 0, 100}, Frame{b, 90, 700}
	w := where{At: spot{4, 1, 100, 30}, Ship: &ship{At: spot{4, 1, 100, 30}, Y: 1000, Up: true, Pace: [3]float64{0, 1, -50}}}
	got := two.heard(one.told(&w))
	// their plan is turned a quarter clockwise: what lies east for one is south, on the plan of the other
	if got.At != (spot{0, 0, -30, 100}) {
		t.Errorf("they are at %+v", got.At)
	}
	if got.Ship.Y != 400 {
		t.Errorf("the ship is at %v feet", got.Ship.Y)
	}
	if got.Ship.Pace != [3]float64{50, 1, 0} {
		t.Errorf("it flies %v", got.Ship.Pace)
	}
	// the way the nose points is the way it flies
	if x, z := -math.Sin(got.Ship.Yaw), -math.Cos(got.Ship.Yaw); math.Abs(x-1) > 1e-4 || math.Abs(z) > 1e-4 {
		t.Errorf("and looks to %v, %v", x, z)
	}
	if w.At.X != 100 || w.Ship.Y != 1000 {
		t.Error("what was said has changed")
	}
}

func TestTheWorldGoesOnBehindTheDateLine(t *testing.T) {
	near := func(e int) *where { return &where{At: spot{e, 500, 0, 0}} }
	if !close(near(geo.N-1), near(1), false) || close(near(geo.N-1), near(9), false) {
		t.Error("two next to each other on both sides of it")
	}
	found := false
	for _, c := range near(geo.N - 1).cell().around() {
		found = found || c == near(1).cell()
	}
	if !found {
		t.Error("nobody listens over there")
	}
}
