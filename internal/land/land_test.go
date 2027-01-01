package land

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"math"
	"os"
	"reflect"
	"slices"
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
)

func load(t *testing.T, name string, into any) {
	t.Helper()
	raw, err := os.ReadFile("testdata/" + name)
	if err == nil {
		err = json.Unmarshal(raw, into, json.MatchCaseInsensitiveNames(true))
	}
	if err != nil {
		t.Fatal(err)
	}
}

// differs says where two values part, with a little room for the last digits of a number.
func differs(at string, a, b any, slack float64) string {
	switch a := a.(type) {
	case map[string]any:
		b, ok := b.(map[string]any)
		if !ok {
			break
		}
		for k := range b {
			if _, ok := a[k]; !ok {
				return fmt.Sprintf("%s.%s: missing, want %v", at, k, b[k])
			}
		}
		for k := range a {
			if _, ok := b[k]; !ok {
				return fmt.Sprintf("%s.%s: %v, want none", at, k, a[k])
			}
			if d := differs(at+"."+k, a[k], b[k], slack); d != "" {
				return d
			}
		}
		return ""
	case []any:
		b, ok := b.([]any)
		if !ok || len(a) != len(b) {
			return fmt.Sprintf("%s: %d things, want %d", at, len(a), len(b))
		}
		for i := range a {
			if d := differs(fmt.Sprintf("%s[%d]", at, i), a[i], b[i], slack); d != "" {
				return d
			}
		}
		return ""
	case float64:
		if b, ok := b.(float64); ok && math.Abs(a-b) <= slack {
			return ""
		}
	}
	if !reflect.DeepEqual(a, b) {
		return fmt.Sprintf("%s: %v, want %v", at, a, b)
	}
	return ""
}
func agree(t *testing.T, what string, got any, want jsontext.Value, slack float64) {
	t.Helper()
	raw, err := json.Marshal(got)
	if err != nil {
		t.Fatal(err)
	}
	var a, b any
	_ = json.Unmarshal(raw, &a)
	_ = json.Unmarshal(want, &b)
	if d := differs(what, a, b, slack); d != "" {
		t.Error(d)
	}
}

// corners leaves out those in the middle of a straight side: whether a cut that runs along a side makes one is up to the last digit.
func corners(q []Point) (out []Point) {
	q = slices.CompactFunc(slices.Clone(q), func(a, b Point) bool { return geo.Dist(a, b) < 0.01 })
	for i, p := range q {
		a, b := q[(i+len(q)-1)%len(q)], q[(i+1)%len(q)]
		if on, _ := geo.OnLine(a, b, p); geo.Dist(on, p) > 0.01 {
			out = append(out, p)
		}
	}
	return
}

func TestTheSameTownAsTheClient(t *testing.T) {
	var all []struct {
		Tile     geo.Tile
		Turn     float64
		Elements []Element
		Sides    jsontext.Value
		Map      jsontext.Value
		Shops    jsontext.Value
		Guessed  []struct {
			Of      Point
			Outline []Point
		}
		Bureau jsontext.Value
		Near   []struct {
			P         Point
			X, Z, Far float64
		}
		Ways []struct {
			A, B Point
			Line jsontext.Value
		}
		Fits []struct {
			Plan, Outline     []Point
			Lie               *float64
			Street            *Point
			X, Z, Turn, Share float64
		}
		Measured, Without jsontext.Value
	}
	load(t, "lands.json", &all)
	for i, c := range all {
		t.Run(fmt.Sprint(i), func(t *testing.T) {
			frame := c.Tile.Frame(c.Turn)
			east, south := c.Tile.Sides(c.Turn)
			agree(t, "sides", [2]Point{east, south}, c.Sides, 1e-6)
			place := func(p LatLon) Point { return frame.ToPlan(p) }
			here := func(p Point) bool { return geo.TileOf(frame.ToEarth(p)) == c.Tile }
			edge := []Point{{0, 0}, east, {east[0] + south[0], east[1] + south[1]}, south}
			m := ReadTile(c.Elements, place, here, edge)
			agree(t, "map", m, c.Map, 1e-6)
			agree(t, "shops", ShopsOn(c.Elements, place, here), c.Shops, 1e-6)

			lots := Guessed(m.Buildings, m.Roads, edge)
			if len(lots) != len(c.Guessed) {
				t.Fatalf("%d lots, want %d", len(lots), len(c.Guessed))
			}
			for i, g := range lots {
				want, _ := json.Marshal(corners(c.Guessed[i].Outline))
				agree(t, fmt.Sprintf("lot %d", i), corners(g.Outline), want, 0.002)
			}
			var site any
			if s, ok := SiteBureau(m, Point{800, 800}, nil, here); ok {
				site = s
			}
			agree(t, "bureau", site, c.Bureau, 1e-6)
			for _, n := range c.Near {
				if b, ok := NearestRoad(m.Roads, n.P); !ok || geo.Dist(b.At, Point{n.X, n.Z}) > 1e-6 || math.Abs(b.Far-n.Far) > 1e-6 {
					t.Errorf("the road near %v: %v, want %v", n.P, b, n)
				}
			}
			pieces := []Piece{NewPiece(m.Roads, Point{})}
			for i, w := range c.Ways {
				agree(t, fmt.Sprintf("way %d", i), Route(pieces, w.A, w.B), w.Line, 0.002)
			}
			for i, f := range c.Fits {
				lies := Lie(m.Roads, geo.Middle(f.Outline))
				if (lies == nil) != (f.Lie == nil) || lies != nil && math.Abs(*lies-*f.Lie) > 1e-6 {
					t.Errorf("the streets lie %v, want %v", lies, f.Lie)
				}
				s, share := Fit(f.Plan, f.Outline, lies, f.Street)
				if math.Abs(s.X-f.X)+math.Abs(s.Z-f.Z)+math.Abs(s.Turn-f.Turn) > 0.01 || math.Abs(share-f.Share) > 1e-6 {
					t.Errorf("house %d: %v %v, want %v", i, s, share, f)
				}
			}
			agree(t, "measured", Measured([]Point{{0, 0}, {100, 3}, {220, 0}, {400, 20}}, []Point{{60, 6}, {150, 9}, {260, 5}}), c.Measured, 0.002)
			agree(t, "without", Without([]Point{{0, -900}, {3, -100}, {2, 400}, {60, 700}}, [3]float64{20, -300, 300}, func(p Point) Point { return p }), c.Without, 0.002)
		})
	}
}

func TestWhatADistrictIsKnownFor(t *testing.T) {
	var c struct {
		All   []Element
		Known []struct {
			ID       int64
			Kind     string
			Name     string
			Lat, Lon float64
			Fame     int
		}
	}
	load(t, "known.json", &c)
	got := KnownPlaces(c.All)
	if len(got) != len(c.Known) {
		t.Fatalf("%d places, want %d", len(got), len(c.Known))
	}
	for i, k := range c.Known {
		if g := got[i]; g.ID != k.ID || g.Kind != k.Kind || g.Name != k.Name || g.Fame != k.Fame || g.Lat != k.Lat || g.Lon != k.Lon {
			t.Errorf("%d: %+v, want %+v", i, g, k)
		}
	}
}

func TestAFrontDoorLooksAtTheStreetAndNotAtTheNeighbor(t *testing.T) {
	roads := []Road{
		{Kind: "street", Line: []Point{{-200, 60}, {200, 60}}},
		{Kind: "street", Line: []Point{{-80, -200}, {-80, 200}}},
	}
	own := Building{Kind: "house", Outline: []Point{{-10, -10}, {10, -10}, {10, 10}, {-10, 10}}}
	next := Building{Kind: "house", Outline: []Point{{-20, 20}, {20, 20}, {20, 50}, {-20, 50}}}
	if b, ok := Facing(roads, []Building{own}, Point{}); !ok || b.At != (Point{0, 60}) {
		t.Errorf("with nothing between them it faces the closest street: %v", b.At)
	}
	if b, ok := Facing(roads, []Building{own, next}, Point{}); !ok || b.At != (Point{-80, 0}) {
		t.Errorf("it looks past the neighbor: %v", b.At)
	}
	if b, ok := Facing(roads[:1], []Building{own, next}, Point{}); !ok || b.At != (Point{0, 60}) {
		t.Errorf("behind another house the closest street has to do: %v", b.At)
	}
}
