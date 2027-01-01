package maps

import (
	"math"
	"testing"
)

const pixelWide = 7.0 // meters, about what it is in Rome

func drawn(wide int, f func(x, y float64) float64) field {
	out := newField(wide, wide)
	for k := range out.all {
		out.all[k] = f(float64(k%wide)*pixelWide, float64(k/wide)*pixelWide)
	}
	return out
}
func (f field) at(x, y float64) float64 { return f.all[int(y/pixelWide)*f.wide+int(x/pixelWide)] }

// within says whether a spot is in a square around another.
func within(x, y, a, b, half float64) bool { return math.Abs(x-a) < half && math.Abs(y-b) < half }

func TestTowersAreNoHill(t *testing.T) {
	ground := func(x, _ float64) float64 { return 50 + x*0.02 }
	// a quarter of towers, 350 meters wide, the way it looks from space
	lumps := drawn(260, func(x, y float64) float64 {
		if within(x, y, 900, 900, 175) && int(x/60)%2 == 0 {
			return 1
		}
		return 0
	})
	roofs := lumps.blurred(15 / pixelWide)
	high := drawn(260, ground)
	for k := range high.all {
		high.all[k] += roofs.all[k] * 80
	}
	if before := high.at(900, 900) - ground(900, 900); before < 25 {
		t.Fatalf("the lump is only %.0f m to begin with", before)
	}
	got := withoutTowers(high, lumps, pixelWide)
	for y := 500.0; y < 1300; y += 50 {
		for x := 500.0; x < 1300; x += 50 {
			if off := got.at(x, y) - high.at(x, y); off > 1e-9 {
				t.Fatalf("the land at %.0f, %.0f went up by %.1f m", x, y, off)
			}
			if off := math.Abs(got.at(x, y) - ground(x, y)); off > 6 {
				t.Errorf("at %.0f, %.0f there are still %.1f m of tower", x, y, off)
			}
		}
	}
}

func TestAHillStaysUnderATown(t *testing.T) {
	hill := func(x, y float64) float64 {
		return 28 + 45*math.Exp(-(math.Pow(x-900, 2)+math.Pow(y-900, 2))/(2*260*260))
	}
	high := drawn(260, hill)
	town := drawn(260, func(float64, float64) float64 { return 0.35 })
	got := forTown(high, town, pixelWide)
	if off := got.at(900, 900) - hill(900, 900); math.Abs(off) > 6 {
		t.Errorf("the top of the hill moved by %.1f m", off)
	}
	if off := got.at(200, 200) - hill(200, 200); math.Abs(off) > 2 {
		t.Errorf("the foot of it moved by %.1f m", off)
	}
	// a large house on its flank is no reason to take the hill away
	house := drawn(260, func(x, y float64) float64 { return map[bool]float64{true: 1}[within(x, y, 1100, 900, 60)] })
	if off := withoutTowers(high, house, pixelWide).at(1100, 900) - hill(1100, 900); math.Abs(off) > 5 {
		t.Errorf("the ground under a house on the hill moved by %.1f m", off)
	}
}

func TestATownHasNoCliffs(t *testing.T) {
	// 24 meters up in 20
	high := drawn(260, func(x, _ float64) float64 { return 30 + 24*max(0, min(1, (x-900)/20)) })
	town := forTown(high, drawn(260, func(float64, float64) float64 { return 0.3 }), pixelWide).steep(pixelWide)
	wild := forTown(high, newField(260, 260), pixelWide).steep(pixelWide)
	if s := town.at(907, 900); s > 0.2 {
		t.Errorf("a street would climb %.0f%%", s*100)
	}
	if s := wild.at(907, 900); s < 0.8 {
		t.Errorf("out of town the cliff is gone as well: %.0f%%", s*100)
	}
}

func TestTwoPiecesAgreeAtTheirEdge(t *testing.T) {
	bumpy := func(x, y float64) float64 { return 60 + 20*math.Sin(x/170) + 14*math.Cos(y/90) + 9*math.Sin((x+y)/45) }
	housed := func(x, y float64) float64 { return max(0, math.Sin(x/60)*math.Sin(y/80)) }
	more := int(math.Ceil(reach/pixelWide)) + 4
	wide := 64 + 2*more
	piece := func(from float64) field {
		shift := func(f func(x, y float64) float64) field {
			return drawn(wide, func(x, y float64) float64 { return f(x+from, y) })
		}
		b := shift(housed)
		return forTown(withoutTowers(shift(bumpy), b, pixelWide), b, pixelWide)
	}
	left, right := piece(0), piece(64*pixelWide)
	for j := more; j < more+64; j++ {
		if off := math.Abs(left.all[j*wide+more+64] - right.all[j*wide+more]); off > 0.05 {
			t.Fatalf("they are %.2f m apart", off)
		}
	}
}
