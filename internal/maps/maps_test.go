package maps

import (
	"bytes"
	"context"
	"encoding/json/v2"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"io/fs"
	"log/slog"
	"math"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"

	share "github.com/flagon-io/exoverse/content"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

// somewhere at sea, so that no home is given away
var sea = geo.TileOf(LatLon{Lat: 10.001, Lon: -30.002})

// overpass answers every question with what it is told to, and remembers them.
type overpass struct {
	sync.Mutex
	asked  []string
	answer func(question string) string
}

func ask(t *testing.T, answer func(string) string) (*overpass, *Maps) {
	t.Helper()
	o := &overpass{answer: answer}
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		o.Lock()
		defer o.Unlock()
		q := r.FormValue("data")
		o.asked = append(o.asked, q)
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(o.answer(q)))
	}))
	t.Cleanup(s.Close)
	return o, New(Config{Dir: t.TempDir(), Overpass: s.URL}, slog.New(slog.DiscardHandler))
}

func TestTrafficLightsAreAskedForOnce(t *testing.T) {
	at := sea.Frame(0).ToEarth(Point{300, 300})
	o, m := ask(t, func(string) string {
		return fmt.Sprintf(`{"elements":[{"type":"node","id":1,"lat":%v,"lon":%v,"tags":{"highway":"stop","stop":"all","note":"whatever","note":"twice"}},{"type":"node","id":2,"lat":%v,"lon":%v,"tags":{"highway":"traffic_signals"}}]}`, at.Lat, at.Lon, at.Lat, at.Lon)
	})
	for range 2 {
		all, known := m.Signals(context.Background(), sea)
		if !known || len(all) != 2 || all[0].Tags["stop"] != "all" || all[0].Tags["note"] != "" || all[1].Tags["highway"] != "traffic_signals" {
			t.Errorf("%v, %v", all, known)
		}
	}
	if o.times() != 1 {
		t.Errorf("asked %d times", o.times())
	}
	if _, down := ask(t, func(string) string { return `busy` }); down != nil {
		if all, known := down.Signals(context.Background(), sea); known || all != nil {
			t.Errorf("%v, %v while there is no map", all, known)
		}
	}
}
func (o *overpass) times() int { o.Lock(); defer o.Unlock(); return len(o.asked) }

// building is a house on a tile, as Overpass tells of it.
func building(id int, on Tile, x, z float64) string {
	a := on.Frame(0)
	at := []LatLon{}
	for _, p := range append(geo.Rect(x, z, 40, 28), Point{x, z}) {
		at = append(at, a.ToEarth(p))
	}
	raw, _ := json.Marshal(map[string]any{"type": "way", "id": id, "tags": map[string]string{"building": "house"}, "geometry": at})
	return string(raw)
}

type Point = geo.Point

func TestTheMapIsAskedForWholeBlocksAndNeverTwice(t *testing.T) {
	o, m := ask(t, func(string) string { return `{"elements":[` + building(1, sea, 400, 400) + `]}` })
	var all sync.WaitGroup
	for range 4 {
		all.Go(func() {
			if got, err := m.Elements(context.Background(), sea); err != nil || len(got) != 1 {
				t.Errorf("got %d things and %v", len(got), err)
			}
		})
	}
	all.Wait()
	if _, err := m.Elements(context.Background(), sea); err != nil || o.times() != 1 {
		t.Errorf("asked %d times, %v", o.times(), err)
	}
	// nor by a server that starts anew
	if got, err := New(m.cfg, m.log).Elements(context.Background(), sea); err != nil || len(got) != 1 || o.times() != 1 {
		t.Errorf("the next server got %d things, asking %d times, %v", len(got), o.times(), err)
	}
}

func TestABlockThatIsTooMuchIsAskedForByTheTile(t *testing.T) {
	n := 0
	o, m := ask(t, func(string) string {
		if n++; n == 1 {
			return `{"elements":[` + building(2, sea, 0, 0) + `],"remark":"runtime error: out of memory"}`
		}
		return `{"elements":[]}`
	})
	if got, err := m.Elements(context.Background(), sea); err != nil || len(got) != 0 || o.times() != 2 {
		t.Errorf("kept half an answer: %d things after %d questions, %v", len(got), o.times(), err)
	}
}

func TestAMapServiceThatFailsIsLeftAloneForAWhile(t *testing.T) {
	o, m := ask(t, func(string) string { return `"nonsense"` })
	if _, err := m.Elements(context.Background(), sea); err == nil {
		t.Error("nonsense was taken for a map")
	}
	before := o.times()
	if _, err := m.Elements(context.Background(), sea); err == nil || o.times() != before {
		t.Errorf("asked again at once: %d, then %d times, %v", before, o.times(), err)
	}
}

func TestSky(t *testing.T) {
	for code, want := range map[int]string{0: "clear", 3: "cloudy", 45: "fog", 61: "rain", 63: "rain", 65: "rain", 71: "snow", 75: "snow", 80: "rain", 95: "rain"} {
		if got := readSky(code).Sky; got != want {
			t.Errorf("%d is %s, want %s", code, got, want)
		}
	}
	if a, b := readSky(55).Hard, readSky(61).Hard; !(a > 0 && a < b) {
		t.Errorf("a drizzle falls as hard as rain: %v, %v", a, b)
	}
	if a, b, c := readSky(61).Hard, readSky(63).Hard, readSky(65).Hard; !(a < b && b < c) {
		t.Errorf("a drizzle and a downpour: %v %v %v", a, b, c)
	}
}

func TestWeatherNeverTellsWhereSomebodyIs(t *testing.T) {
	var asked []string
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		asked = append(asked, r.FormValue("latitude")+" "+r.FormValue("longitude"))
		_, _ = w.Write([]byte(`{"current":{"temperature_2m":50,"weather_code":61,"cloud_cover":80,"wind_speed_10m":10,"is_day":1},"utc_offset_seconds":-7200}`))
	}))
	defer s.Close()
	m := New(Config{Dir: t.TempDir(), Weather: s.URL}, slog.New(slog.DiscardHandler))
	got, err := m.WeatherAt(0.31234, -30.71234)
	if err != nil || got.Sky != "rain" || got.Cloud != 0.8 || !got.Day || *got.Clock != -7200 {
		t.Errorf("%+v, %v", got, err)
	}
	if _, err := m.WeatherAt(0.44, -30.51); err != nil { // the same square
		t.Error(err)
	}
	if len(asked) != 1 || asked[0] != "0.375 -30.625" {
		t.Errorf("asked for %q", asked)
	}
}

func TestRidges(t *testing.T) {
	all := Ridges(func(lat, lon float64) float64 {
		if math.Hypot(lat-0.3, lon) < 0.03 {
			return 2000
		}
		return 0
	}, 0, 0)
	for i, h := range all[0] {
		if h >= 1 {
			t.Fatalf("a mountain close by, in direction %d", i)
		}
	}
	far := all[2]
	for _, h := range far {
		if h > far[0] {
			t.Fatal("the mountain isn't in the north")
		}
	}
	if far[0] <= 45 || far[Directions/2] >= 1 {
		t.Errorf("%d in the north, %d in the south", far[0], far[Directions/2])
	}
}

func TestHeights(t *testing.T) {
	i := image.NewNRGBA(image.Rect(0, 0, pngSize, pngSize))
	for y := range pngSize {
		for x := range pngSize {
			i.Set(x, y, color.NRGBA{128, 10, 128, 255})
		}
	}
	var raw bytes.Buffer
	if err := png.Encode(&raw, i); err != nil {
		t.Fatal(err)
	}
	h, err := readHeights(raw.Bytes())
	if err != nil || h.at(3, 200) != 10.5 {
		t.Errorf("%v, %v", h, err)
	}
	if _, err := readHeights([]byte("no picture")); err == nil {
		t.Error("read heights out of nothing")
	}
}

func TestCalled(t *testing.T) {
	place := func(name, kind string, x, y float64) land.Feature {
		return land.Feature{Layer: "place", Type: 1, Tags: map[string]any{"name": name, "class": kind}, Rings: [][]Point{{{x, y}}}}
	}
	limit := func(line ...Point) land.Feature {
		return land.Feature{Layer: "boundary", Type: 2, Tags: map[string]any{"admin_level": 8.0}, Rings: [][]Point{line}}
	}
	// everything in miles from the one who asks
	both := []land.Feature{place("Bigville", "city", 3.8, 0), place("Smallton", "town", -2, 0)}
	for _, c := range []struct {
		say, want string
		more      []land.Feature
	}{
		{"the town limits count, however large the neighbor is", "Smallton", []land.Feature{limit(Point{1, -9}, Point{1, 9})}},
		{"and the other way around", "Bigville", []land.Feature{limit(Point{-1, -9}, Point{-1, 9})}},
		{"the nearest one where the map has no limits", "Bigville", nil},
		{"the part of town comes first", "Oldtown, Smallton", []land.Feature{limit(Point{1, -9}, Point{1, 9}), place("Oldtown", "suburb", -0.4, 0)}},
		{"an island over the water isn't where one is", "Bigville", []land.Feature{place("Gull Island", "island", 0, 2.5)}},
		{"but one that is right here is", "Gull Island, Bigville", []land.Feature{place("Gull Island", "island", 0, 0.5)}},
	} {
		got := calledOf(append(append([]land.Feature{}, both...), c.more...))
		if got == nil {
			t.Errorf("%s: nothing", c.say)
			continue
		}
		name := got.Name
		if got.Of != nil {
			name += ", " + *got.Of
		}
		if name != c.want {
			t.Errorf("%s: %s, want %s", c.say, name, c.want)
		}
	}
	if got := calledOf([]land.Feature{place("Gull Island", "island", 0, 2.5)}); got == nil || got.Name != "Gull Island" {
		t.Errorf("a large island with no town on it is called %v", got)
	}
	if got := calledOf(nil); got != nil {
		t.Errorf("nowhere is called %s", got.Name)
	}
}

func TestOrbits(t *testing.T) {
	one := func(number, epoch, motion string) string {
		return `{"NORAD_CAT_ID":` + number + `,"EPOCH":"` + epoch + `","MEAN_MOTION":` + motion + `,"ECCENTRICITY":0.001,"INCLINATION":51.6,"RA_OF_ASC_NODE":1,"ARG_OF_PERICENTER":2,"MEAN_ANOMALY":3,"MEAN_MOTION_DOT":0.0001}`
	}
	raw := "[" + strings.Join([]string{one("25544", "2000-01-02T12:00:00.000000", "15.5"), one("7", "2000-01-02T12:00:00", "99"), `{"NORAD_CAT_ID":8}`, one("9", "some day", "15")}, ",") + "]"
	got, err := readOrbits([]byte(raw), lists[0])
	if err != nil || len(got.Named) != 1 || got.Named[0].id != "iss" || got.Named[0].Orbit[0] != 1 || got.Named[0].Orbit[1] != 15.5 {
		t.Errorf("%+v, %v", got, err)
	}
	if _, err := readOrbits([]byte(`[]`), lists[0]); err == nil {
		t.Error("an empty sky was kept")
	}
	if got := some([]int{0, 1, 2, 3, 4, 5, 6, 7}, 4); len(got) != 4 || got[3] != 6 {
		t.Errorf("some of them: %v", got)
	}
}

// What a pull request with a new capital has to pass. The messages are for whoever wrote the file. Whether a building makes sense is
// checked by the client, which draws them.
func TestCapitals(t *testing.T) {
	in, err := fs.Sub(share.Files, ".")
	if err != nil {
		t.Fatal(err)
	}
	all, wrong := ReadCapitals(in)
	for _, w := range wrong {
		t.Error(w)
	}
	states := 0
	for region := range all {
		if strings.HasPrefix(region, "US-") {
			states++
		}
	}
	if states != 51 || len(all) <= 190 {
		t.Errorf("%d states and %d capitals", states, len(all))
	}
}

func TestAnotherPlaceIsAskedWhenTheFirstIsDown(t *testing.T) {
	asked := 0
	down := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		asked++
		w.WriteHeader(http.StatusGatewayTimeout)
	}))
	t.Cleanup(down.Close)
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte(`{"elements":[]}`))
	}))
	t.Cleanup(up.Close)
	m := New(Config{Dir: t.TempDir(), Overpass: down.URL + "," + up.URL}, slog.New(slog.DiscardHandler))
	for range 3 {
		if _, err := m.Overpass(";node(1);out;", time.Second); err != nil {
			t.Fatal(err)
		}
	}
	if asked != 1 {
		t.Errorf("the one that is down was asked %d times", asked)
	}
}
