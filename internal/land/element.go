// Package land knows what the map says about a neighborhood: its houses, streets, water, shops and lots, and which of it is
// everybody's. It asks nobody and keeps nothing. It is the same as tile.ts, bridges.ts, brands.ts, shops.ts, roads.ts, fit.ts,
// plots.ts, places.ts, capitals.ts and landmarks.ts in src/rules in the client, and testdata holds the two against each other.
package land

import (
	"math"
	"slices"
	"strconv"
	"strings"

	"github.com/flagon-io/exoverse/internal/geo"
)

type (
	Point  = geo.Point
	LatLon = geo.LatLon
	Tags   = map[string]string
)

// Element is one of OpenStreetMap, as Overpass gives it with "out geom".
type Element struct {
	Type     string   `json:"type"`
	ID       int64    `json:"id"`
	Lat      *float64 `json:"lat,omitzero"`
	Lon      *float64 `json:"lon,omitzero"`
	Center   *LatLon  `json:"center,omitzero"`
	Tags     Tags     `json:"tags,omitempty"`
	Geometry []LatLon `json:"geometry,omitempty"`
	Members  []Member `json:"members,omitempty"`
}
type Member struct {
	Role     string   `json:"role"`
	Geometry []LatLon `json:"geometry,omitempty"`
}

// Dot is where something is that has no outline.
func Dot(kind string, id int64, tags Tags, at LatLon) Element {
	return Element{Type: kind, ID: id, Tags: tags, Lat: &at.Lat, Lon: &at.Lon}
}

// At is the one spot of a node.
func (e *Element) At() (LatLon, bool) {
	if e.Lat == nil || e.Lon == nil {
		return LatLon{}, false
	}
	return LatLon{Lat: *e.Lat, Lon: *e.Lon}, true
}

// Middle is the one spot of anything, of what has an outline as Overpass gives it with "out center".
func (e *Element) Middle() (LatLon, bool) {
	if at, ok := e.At(); ok || e.Center == nil {
		return at, ok
	}
	return *e.Center, true
}

func oneOf(v string, all ...string) bool {
	return slices.Contains(all, v)
}

// number reads as much of a text as is a number, and nothing where it doesn't begin with one.
func number(s string) float64 {
	s = strings.TrimSpace(s)
	end, dot := 0, false
	for ; end < len(s); end++ {
		c := s[end]
		if c == '.' && !dot {
			dot = true
		} else if (c < '0' || c > '9') && (end > 0 || (c != '-' && c != '+')) {
			break
		}
	}
	v, err := strconv.ParseFloat(strings.TrimSuffix(s[:end], "."), 64)
	if err != nil {
		return 0
	}
	return v
}

// whole reads a text that is a number and nothing else.
func whole(s string) float64 {
	v, err := strconv.ParseFloat(strings.TrimSpace(s), 64)
	if err != nil || math.IsNaN(v) || math.IsInf(v, 0) {
		return 0
	}
	return v
}
