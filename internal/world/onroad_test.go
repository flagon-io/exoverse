package world

import (
	"math"
	"testing"

	"github.com/flagon-io/exoverse/internal/form"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

func TestAHouseIsMovedOffTheStreet(t *testing.T) {
	plan := &drawn{}
	plan.Site.House = []Point{{-15, -10}, {15, -10}, {15, 10}, {-15, 10}}
	plan.Site.Shed = []Point{{0, -30}, {8, -30}, {8, -22}, {0, -22}}
	at := geo.LatLon{Lat: 0.001, Lon: 0.001} // at sea
	tile := geo.TileOf(at)
	p := tile.Frame(0).ToPlan(at)
	road := func(kind string, off, width float64) land.Road {
		return land.Road{Kind: kind, Width: width, Line: []Point{{p[0] - 200, p[1] + off}, {p[0] + 200, p[1] + off}}}
	}
	lay := func(lot []Point, roads ...land.Road) *Placed {
		return (&ground{at: at, tile: tile, p: p, all: roads, roads: roads, lot: lot}).lay(plan, 0)
	}
	if out := lay(nil, road("street", 0, 24)); out.Road || out.Why != "" {
		t.Errorf("there is room beside the street, and it stands %+v", out)
	}
	// a driveway goes up to a house, and a bridge over it
	over := road("street", 0, 24)
	over.Over = &land.Over{}
	for _, r := range []land.Road{road("lane", 0, 10), road("walk", 0, 6), over} {
		if out := lay(nil, r); out.Road || geo.Dist(geo.Middle(out.Outline), Point{}) > 1 {
			t.Errorf("a %s moves it to %v", r.Kind, out.Outline)
		}
	}
	// nowhere else to go: it says so
	if out := lay(nil, road("main", 0, 24), road("street", -40, 40), road("street", 40, 40), road("street", -75, 40), road("street", 75, 40)); !out.Road {
		t.Errorf("streets everywhere, and not a word: %+v", out)
	}
	if n := len(plan.apart()); n != 1 {
		t.Errorf("%d buildings stand by themselves", n)
	}
}

// A house between two streets, on a lot that is wide at the back and narrow at the front.
func TestAHouseLooksTheWayItsOwnLotDoes(t *testing.T) {
	at := geo.LatLon{Lat: 0.001, Lon: 0.001} // at sea
	tile := geo.TileOf(at)
	p := tile.Frame(0).ToPlan(at)
	road := func(off float64) land.Road {
		return land.Road{Kind: "street", Width: 24, Line: []Point{{p[0] - 200, p[1] + off}, {p[0] + 200, p[1] + off}}}
	}
	lot := []Point{{-70, -60}, {70, -60}, {25, 50}, {-25, 50}}
	turned := func(q []Point, turn float64) []Point { return geo.Map(q, Spot{X: p[0], Z: p[1], Turn: turn}.Put) }
	plan := &drawn{}
	plan.Site.House = geo.Rect(-20, -12, 40, 24)
	for _, turn := range []float64{0, 180} {
		// the closer street is behind it, and then in front
		roads := []land.Road{road(-75), road(90)}
		g := &ground{at: at, tile: tile, p: p, all: roads, roads: roads, mine: turned(plan.Site.House, turn), lot: turned(lot, turn), mapped: true}
		front := func(lot []Point) float64 {
			plan.Site.Lot = lot
			return g.lay(plan, 0).Front[1] * math.Cos(turn*math.Pi/180)
		}
		if f := front(lot); f < 39 {
			t.Errorf("turned by %.0f it looks at the back of its lot: %v", turn, f)
		}
		// without a lot of its own, or with one that says nothing, the closest street has to do
		for _, q := range [][]Point{nil, geo.Rect(-50, -50, 100, 100)} {
			if f := front(q) * math.Cos(turn*math.Pi/180); f > -39 {
				t.Errorf("with a lot of %v it looks away from the closest street: %v", q, f)
			}
		}
	}
}

func TestAHomeStaysWhereItStands(t *testing.T) {
	home := func(wide float64) *drawn {
		plan := &drawn{}
		plan.Site.House = []Point{{-wide / 2, -10}, {wide / 2, -10}, {wide / 2, 10}, {-wide / 2, 10}}
		plan.yard = plan.Site.House
		return plan
	}
	at := geo.LatLon{Lat: 0.001, Lon: 0.001} // at sea
	tile := geo.TileOf(at)
	frame := tile.Frame(0)
	p := frame.ToPlan(at)
	road := land.Road{Kind: "street", Width: 24, Line: []Point{{p[0] - 200, p[1] + 14}, {p[0] + 200, p[1] + 14}}}
	lot := geo.Rect(p[0]-40, p[1]-60, 80, 90)
	house := geo.Rect(p[0]-15, p[1]-10, 30, 20)
	// it stands half on the street, a little askew, as one from before anybody looked
	stands := Spot{X: p[0] + 1.23, Z: p[1] + 2.34, Turn: 3}
	on := frame.ToEarth(Point{stands.X, stands.Z})
	plan := home(30)
	old := &Anchor{Anchor: geo.Anchor{Lat: on.Lat, Lon: on.Lon, Turn: -stands.Turn}, drawn: plan, id: "one"}
	for name, g := range map[string]*ground{
		"a lot that is known": {lot: lot}, "with a house on the map": {lot: lot, mine: house}, "no lot": {}, "no lot, a house": {mine: house},
	} {
		g.at, g.tile, g.p, g.all, g.roads = at, tile, p, []land.Road{road}, []land.Road{road}
		if !g.onRoad(plan, stands) {
			t.Fatal("it has to stand on the street for this")
		}
		if laid := g.lay(plan, 0).to.spot; geo.Dist(Point{laid.X, laid.Z}, Point{stands.X, stands.Z}) < 1 {
			t.Fatalf("%s: laid anew it is at the same spot, which shows nothing", name)
		}
		for what, next := range map[string]*drawn{"the same": plan, "a foot wider": home(31)} {
			out := g.back("one", next, old, nil, 0)
			if s := out.to.spot; !out.stays || out.Why != "" || geo.Dist(Point{s.X, s.Z}, Point{stands.X, stands.Z}) > 0.001 || s.Turn != stands.Turn {
				t.Errorf("%s, %s: it went to %+v: %s", name, what, s, out.Why)
			}
		}
		// one that stood there last comes back to that spot, and any other is laid
		was := &place{tile: tile, spot: stands}
		if s := g.back("two", plan, old, was, 0).to.spot; geo.Dist(Point{s.X, s.Z}, Point{stands.X, stands.Z}) > 0.001 {
			t.Errorf("%s: what stood there comes back to %+v", name, s)
		}
		if g.back("two", plan, old, nil, 0).to.spot != g.lay(plan, 0).to.spot {
			t.Errorf("%s: a new one isn't laid like any other", name)
		}
		// whoever turns it asks for something else, and is kept off the street again
		if out := g.back("one", plan, old, nil, 2); out.stays || out.Road {
			t.Errorf("%s: turned it stands %+v", name, out)
		}
	}
	// the house next door is somewhere else, even if they touch
	next := frame.ToEarth(Point{p[0] + 31, p[1]})
	g := &ground{at: next, tile: tile, p: Point{p[0] + 31, p[1]}, mine: geo.Rect(p[0]+16, p[1]-10, 30, 20)}
	if g.back("one", plan, old, nil, 0).stays {
		t.Error("it doesn't move to the house next door")
	}
}

func TestAFenceKeepsOffTheStreet(t *testing.T) {
	plan := &drawn{}
	plan.Site.House = []Point{{-15, -10}, {15, -10}, {15, 10}, {-15, 10}}
	plan.Site.Fencing = []form.Fence{{ID: "f", Kind: "picket", Path: []Point{{30, -20}, {30, 80}}}}
	plan.Site.Trees = [][]float64{{0, 50, 10}, {0, 30, 10}}
	road := func(kind string, z, width float64) land.Road {
		return land.Road{Kind: kind, Width: width, Line: []Point{{-200, z}, {200, z}}}
	}
	over := road("street", 0, 20)
	over.Over = &land.Over{}
	g := &ground{all: []land.Road{road("walk", 35, 5), road("street", 50, 20), road("lane", 0, 10), over}}
	left := g.spares(plan, Spot{})
	if left == nil || len(left.Fences["f"]) != 1 {
		t.Fatalf("left out is %+v", left)
	}
	// 20 feet along it is the middle of the house. The sidewalk begins at 32.5, and the few feet between it and the street are no fence
	if c := left.Fences["f"][0]; c[0] < 51 || c[0] > 53 || c[1] < 81 || c[1] > 83 {
		t.Errorf("it is left out from %v", c)
	}
	if len(left.Plants["trees"]) != 1 {
		t.Errorf("trees on the street: %v", left.Plants)
	}
	g.lot = geo.Rect(-100, -100, 200, 200)
	if left := g.spares(plan, Spot{}); left != nil {
		t.Errorf("the lot is known, and it says %+v", left)
	}
}

func TestAHomeOverTheLineMayBeChanged(t *testing.T) {
	home := func(wide, shed float64) *drawn {
		plan := &drawn{}
		plan.Site.House = geo.Rect(-15, -10, wide, 20)
		plan.Site.More = [][]Point{geo.Rect(-shed, -30, 10, 8)}
		plan.yard = append(plan.Site.House, plan.Site.More[0]...)
		return plan
	}
	tile := geo.TileOf(geo.LatLon{Lat: 0.001, Lon: 0.001}) // at sea
	g := &ground{tile: tile, lot: geo.Rect(-40, -40, 45, 80)}
	at := tile.Frame(0).ToEarth(Point{})
	old := &Anchor{Anchor: geo.Anchor{Lat: at.Lat, Lon: at.Lon}, drawn: home(30, 10), id: "one"}
	for _, c := range []struct {
		what       string
		wide, shed float64
		fine       bool
	}{{"as it is", 30, 10, true}, {"its shed moved", 30, 20, true}, {"made smaller", 28, 10, true}, {"farther over the line", 36, 10, false}, {"a shed over the line on the other side", 30, 50, false}} {
		if out := g.stays(home(c.wide, c.shed), old); (out.Why == "") != c.fine {
			t.Errorf("%s: %q", c.what, out.Why)
		}
	}
}

// A starter home goes on a lot whole, with its porch and a bit of lawn in front of it, also if what stands there on the map is close to
// the street. A home that was drawn after that house stays where the house is.
func TestAStarterKeepsItsPorchOnItsLot(t *testing.T) {
	at := geo.LatLon{Lat: 0.001, Lon: 0.001} // at sea
	tile := geo.TileOf(at)
	p := tile.Frame(0).ToPlan(at)
	rect := func(x, z, w, d float64) []Point { return geo.Rect(p[0]+x, p[1]+z, w, d) }
	street := land.Road{Kind: "street", Width: 24, Line: []Point{{p[0] - 200, p[1] + 28}, {p[0] + 200, p[1] + 28}}}
	for _, mapped := range []bool{true, false} {
		g := &ground{at: at, tile: tile, p: p, all: []land.Road{street}, roads: []land.Road{street}, mine: rect(-20, -14, 40, 28), lot: rect(-40, -120, 80, 131), mapped: mapped}
		for i, plan := range starters() {
			if len(plan.House.Outside) == 0 {
				t.Fatalf("starter %d has no porch, and nothing to look at", i)
			}
			out := g.lay(plan, 0)
			if out.Why != "" && !out.Yard {
				t.Errorf("starter %d: %s", i, out.Why)
			}
			parts := [][]Point{plan.Site.House, {{plan.House.Start[0], plan.House.Start[1]}}}
			for _, d := range plan.House.Outside {
				parts = append(parts, d)
			}
			for _, q := range parts {
				if q = geo.Map(q, out.to.spot.Put); g.out(q) > 0.5 || g.blocks(q) {
					t.Errorf("starter %d: %.1f feet over the line, on the street: %v", i, g.out(q), g.blocks(q))
				}
			}
		}
		own := &drawn{}
		own.Site.House = geo.Rect(-19, -14, 38, 28)
		if s := g.lay(own, 0).to.spot; geo.Dist(Point{s.X, s.Z}, p) > 1 != mapped {
			t.Errorf("mapped %v: a home drawn after the house there is laid at %.1f %.1f from it", mapped, s.X-p[0], s.Z-p[1])
		}
	}
}
