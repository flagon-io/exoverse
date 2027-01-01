package world

import (
	"encoding/json/v2"
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

func TestWhereCarsGetToAHome(t *testing.T) {
	house := [][]Point{geo.Rect(0, 0, 40, 30)}
	street := []land.Road{
		{Kind: "walk", Line: []Point{{-200, 50}, {200, 50}}, Width: 5},
		{Kind: "street", Line: []Point{{-200, 70}, {200, 70}}, Width: 30},
	}
	// a driveway that somebody drew is that one, and the garage says no more
	own := geo.Rect(2, 30, 20, 25)
	if drawn, doors := drives(own, nil, [][]float64{{4, 30, 20, 30, 7}}, house); len(drawn) != 1 || len(doors) != 0 {
		t.Errorf("drawn: %v and %v", drawn, doors)
	}
	// it goes on to the street as wide as its file says, and the walk to the door is for nobody's car
	var walks []walk
	if err := json.Unmarshal([]byte(`[{"path": [[12, 50], [12, 58]], "width": 16, "from": "drive", "to": "street"}, {"path": [[30, 30], [30, 48]], "width": 4, "from": {"door": "Front door"}, "to": "street"}]`), &walks); err != nil {
		t.Fatal(err)
	}
	_, ends := drives(own, walks, nil, house)
	if len(ends) != 1 {
		t.Fatalf("it ends in %v", ends)
	}
	if q := ends[0].toStreet(street); !geo.Inside(q, Point{4.5, 55}) || !geo.Inside(q, Point{19.5, 55}) || geo.Inside(q, Point{3.5, 55}) || geo.Inside(q, Point{20.5, 55}) {
		t.Errorf("over the sidewalk it is %v", q)
	}
	// without one it is straight out, whichever way the door was written down
	for _, span := range [][]float64{{4, 30, 20, 30, 7}, {20, 30, 4, 30, 7}} {
		_, doors := drives(nil, nil, [][]float64{span}, house)
		if len(doors) != 1 {
			t.Fatalf("%v has %v", span, doors)
		}
		q := doors[0].toStreet(street)
		if !geo.Inside(q, Point{12, 55}) || geo.Inside(q, Point{12, 25}) || geo.Inside(q, Point{12, 75}) || geo.Inside(q, Point{30, 55}) {
			t.Errorf("%v leads to %v", span, q)
		}
	}
	// at the back there is no street
	_, doors := drives(nil, nil, [][]float64{{4, 0, 20, 0, 7}}, house)
	if q := doors[0].toStreet(street); q != nil {
		t.Errorf("out of the back it leads to %v", q)
	}
}
