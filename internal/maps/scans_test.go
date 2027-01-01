package maps

import (
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
)

func TestKnowsWhenASurveyWasFlown(t *testing.T) {
	for name, want := range map[string]int{"USGS_LPC_UT_Wasatch_L4_2013_LAS_2016": 2013, "WA_KingCo_1_2021": 2021, "CA_SanFrancisco_1_B23": 2023, "NY_NewYorkCity": 0, "IA_FullState": 0} {
		if got := flownIn(name); got != want {
			t.Errorf("%s: %d", name, got)
		}
	}
}

func TestFindsTheNewestSurveyOverATile(t *testing.T) {
	raw := []byte(`{"features":[
{"properties":{"name":"Old_2010","url":"https://x.test/Old_2010/ept.json"},"geometry":{"type":"MultiPolygon","coordinates":[[[[-69,38],[-68,38],[-68,39],[-69,39],[-69,38]]]]}},
{"properties":{"name":"New_2020","url":"https://x.test/New_2020/ept.json"},"geometry":{"type":"MultiPolygon","coordinates":[[[[-60,38],[-59,38],[-59,39],[-60,38]]],[[[-68.6,38.2],[-68.1,38.2],[-68.1,38.8],[-68.6,38.8],[-68.6,38.2]]]]}},
{"properties":{"name":"Elsewhere_2024","url":"https://x.test/Elsewhere_2024/ept.json"},"geometry":{"type":"MultiPolygon","coordinates":[[[[-60,38],[-59,38],[-59,39],[-60,38]]]]}},
{"properties":{"name":"Strange_2025","url":"file:///etc/ept.json"},"geometry":{"type":"MultiPolygon","coordinates":[[[[-69,38],[-68,38],[-68,39],[-69,39],[-69,38]]]]}}]}`)
	all, err := readFlights(raw)
	if err != nil || len(all) != 3 {
		t.Fatal(len(all), err)
	}
	m := New(Config{Dir: t.TempDir(), Flights: "none"}, nil)
	if err := m.saveJSON(m.flightsFile(), map[string]any{"when": today(), "all": all}); err != nil {
		t.Fatal(err)
	}
	over, err := m.flightsOver(geo.TileOf(LatLon{Lat: 38.5, Lon: -68.25})) // at sea
	if err != nil || len(over) != 2 || over[0].Name != "New_2020" || over[1].Name != "Old_2010" {
		t.Error(over, err)
	}
	if _, err := readFlights([]byte(`{"features":[]}`)); err == nil {
		t.Error("an empty list was taken for one")
	}
}

func TestStopsAtSoManyScansADay(t *testing.T) {
	var s scans
	if !s.spend(scanDay-1, scanDay) || s.spend(2, scanDay) || !s.spend(1, scanDay) {
		t.Error("it doesn't count")
	}
	s.day--
	if !s.spend(scanDay, scanDay) {
		t.Error("tomorrow is another day")
	}
}

// What is asked for has to lie under the tile, or the roofs of one street stand in another.
func TestTheWebMapGoesThereAndBack(t *testing.T) {
	at := LatLon{Lat: 38.5, Lon: -68.25}
	x, y := onWeb(at)
	if x > -7.59e6 || x < -7.6e6 || y < 4.64e6 || y > 4.66e6 {
		t.Error(x, y)
	}
	if back := offWeb(x, y); geo.Dist(Point{back.Lat, back.Lon}, Point{at.Lat, at.Lon}) > 1e-9 {
		t.Error(back)
	}
}
