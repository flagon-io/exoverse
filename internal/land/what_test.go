package land

import "testing"

// A church and the house beside it are often one building on the map, with one list of parts.
func TestEachOutlineHasOnlyThePartsThatStandOnIt(t *testing.T) {
	square := func(x, z, half float64) []LatLon {
		return []LatLon{{Lat: x - half, Lon: z - half}, {Lat: x + half, Lon: z - half}, {Lat: x + half, Lon: z + half}, {Lat: x - half, Lon: z + half}}
	}
	ring := func(g []LatLon) (q []Point) {
		for _, p := range g {
			q = append(q, Point{p.Lat, p.Lon})
		}
		return q
	}
	part := func(x, z, half float64) *Element {
		return &Element{Type: "way", Tags: Tags{"building:part": "yes", "part_of": "1", "height": "60"}, Geometry: square(x, z, half)}
	}
	all := map[string][]*Element{"1": {part(-20, 0, 8), part(20, 0, 8), part(200, 0, 10)}}
	tags := Tags{"parts": "1"}
	church, house := ring(square(0, 0, 50)), ring(square(200, 0, 12))

	if n := len(piecesOn(all, tags, church, false, ring, 100)); n < 2 || n > 3 {
		t.Errorf("the church has %d parts, want its two towers and at most what they stand on", n)
	}
	for _, p := range piecesOn(all, tags, house, false, ring, 100) {
		if !over(house, p.Outline) {
			t.Errorf("the house has a part at %v, which stands on the church", p.Outline[0])
		}
	}
	if n := len(piecesOn(all, tags, church, true, ring, 100)); n < 3 {
		t.Errorf("a building that is all in one has %d parts, want all three", n)
	}
}
