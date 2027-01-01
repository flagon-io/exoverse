package play

import (
	"math"

	"github.com/flagon-io/exoverse/internal/geo"
)

// Frame is what somebody tells places from: the tile their home is on, how far their plan is turned from north up, in degrees
// clockwise, and how high the ground is there, in feet over the sea. Everybody has another one. Between the servers places have the
// numbers of their tiles, north up and feet over the sea, and each player hears of them the way their own world lies.
type Frame struct {
	Tile geo.Tile
	Turn float64
	High float64
}

// spot is a place: steps to another tile, or its numbers on the map, and feet from the corner of that one.
type spot struct {
	E int     `json:"e"`
	S int     `json:"s"`
	X float64 `json:"x"`
	Z float64 `json:"z"`
}

func round(n, to float64) float64 { return math.Round(n*to) / to }
func spun(by, x, z float64) (float64, float64) {
	p := geo.Turned(0, 0, by, geo.Point{x, z})
	return round(p[0], 1000), round(p[1], 1000)
}

// yaw is counted the other way around than turns are, in radians.
func spunYaw(by, yaw float64) float64 {
	if by == 0 {
		return yaw
	}
	return round(math.Remainder(yaw-by*math.Pi/180, 2*math.Pi), 1e5)
}

func (f Frame) onMap(at spot) spot {
	t, _ := f.Tile.Step(at.E, at.S)
	x, z := spun(-f.Turn, at.X, at.Z)
	return spot{t[0], t[1], x, z}
}
func (f Frame) fromMap(at spot) spot {
	e, s := f.Tile.Steps(geo.Tile{at.E, at.S})
	x, z := spun(f.Turn, at.X, at.Z)
	return spot{e, s, x, z}
}

func (w where) moved(place func(spot) spot, by, high float64) *where {
	w.At, w.Yaw = place(w.At), spunYaw(by, w.Yaw)
	if w.Ship != nil {
		s := *w.Ship
		s.At, s.Yaw, s.Y = place(s.At), spunYaw(by, s.Yaw), round(s.Y+high, 1000)
		s.Pace[0], s.Pace[2] = spun(by, s.Pace[0], s.Pace[2])
		w.Ship = &s
	}
	return &w
}

// told is a place as somebody says it, for everybody; heard is the way back, for somebody. Whoever is off the earth says where in a way
// that is the same for all.
func (f Frame) told(w *where) *where  { return w.moved(f.onMap, -f.Turn, f.High) }
func (f Frame) heard(w *where) *where { return w.moved(f.fromMap, f.Turn, -f.High) }
