// Package geo gets from the map to feet and back. The world is cut into the tiles that web maps use, and each has its own level frame
// of feet, measured from its northwest corner and turned like the home's plan. So nothing gets less exact, or the wrong size, far
// from home. It is the same as src/rules/base/geo.ts in the client.
package geo

import (
	"fmt"
	"math"
	"strconv"
	"strings"
)

// LatLon is somewhere on earth.
type LatLon struct {
	Lat float64 `json:"lat"`
	Lon float64 `json:"lon"`
}

// Anchor is where 0, 0 of a plan is on earth, and how far the plan is turned from north-up, in degrees clockwise. That of the home is
// private: it stays on the server.
type Anchor struct {
	Lat  float64 `json:"lat"`
	Lon  float64 `json:"lon"`
	Turn float64 `json:"turn"`
}

// Zoom is how close the tiles are: about 1,500 feet to a side.
const (
	Zoom = 16
	// N is how many tiles there are around the earth.
	N   = 1 << Zoom
	rad = math.Pi / 180
)

// scale is the feet per degree somewhere, on the WGS84 ellipsoid.
func scale(lat float64) (lon, north float64) {
	const e2, a = 0.00669438, 20_925_646.3
	sin := math.Sin(lat * rad)
	w := 1 - e2*sin*sin
	return a * math.Cos(lat*rad) / math.Sqrt(w) * rad, a * (1 - e2) / math.Pow(w, 1.5) * rad
}

// East is how many degrees one spot is to the east of another, the short way around.
func East(to, from float64) float64 { return math.Mod(to-from+540, 360) - 180 }

func (a Anchor) ToPlan(at LatLon) Point {
	kx, ky := scale(a.Lat)
	return Turned(0, 0, a.Turn, Point{East(at.Lon, a.Lon) * kx, (a.Lat - at.Lat) * ky})
}
func (a Anchor) ToEarth(p Point) LatLon {
	kx, ky := scale(a.Lat)
	q := Turned(0, 0, -a.Turn, p)
	return LatLon{a.Lat - q[1]/ky, a.Lon + q[0]/kx}
}

// Tile is one by its numbers on the map.
type Tile [2]int

func (t Tile) String() string { return fmt.Sprintf("%d-%d", t[0], t[1]) }

// ParseTile reads what String writes.
func ParseTile(s string) (Tile, bool) {
	x, y, ok := strings.Cut(s, "-")
	a, err := strconv.Atoi(x)
	b, err2 := strconv.Atoi(y)
	return Tile{a, b}, ok && err == nil && err2 == nil
}

func TileOf(at LatLon) Tile {
	return Tile{int(math.Floor((at.Lon + 180) / 360 * N)), int(math.Floor((1 - math.Asinh(math.Tan(at.Lat*rad))/math.Pi) / 2 * N))}
}

// Corner is the one in the northwest.
func (t Tile) Corner() LatLon {
	return LatLon{math.Atan(math.Sinh(math.Pi*(1-2*float64(t[1])/N))) / rad, float64(t[0])/N*360 - 180}
}

// Step is the tile some steps from another. East goes on around the earth; north and south end where web maps do.
func (t Tile) Step(east, south int) (Tile, bool) {
	down := t[1] + south
	return Tile{((t[0]+east)%N + N) % N, down}, down >= 0 && down < N
}

// Steps is how many it is to another tile, the short way around.
func (t Tile) Steps(to Tile) (east, south int) {
	e := ((to[0]-t[0])%N + N) % N
	if e > N/2 {
		e -= N
	}
	return e, to[1] - t[1]
}

func (t Tile) Frame(turn float64) Anchor {
	c := t.Corner()
	return Anchor{c.Lat, c.Lon, turn}
}

// Sides are those of a tile in feet, as far as they go to the east and to the south.
func (t Tile) Sides(turn float64) (east, south Point) {
	f, far := t.Frame(turn), Tile{t[0] + 1, t[1] + 1}.Corner()
	return f.ToPlan(LatLon{f.Lat, far.Lon}), f.ToPlan(LatLon{far.Lat, f.Lon})
}
