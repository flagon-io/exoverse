package land

import (
	"fmt"

	"github.com/paulmach/orb"
	"github.com/paulmach/orb/encoding/mvt"
)

// Feature is something on a vector tile, the format web maps are made of. Its rings are shares of the tile. A tag is a string, a
// float64 or a bool.
type Feature struct {
	Layer string
	Type  int
	Tags  map[string]any
	Rings [][]Point
}

// Text is a tag that is a word.
func (f *Feature) Text(key string) string { s, _ := f.Tags[key].(string); return s }

// Number is a tag that is a number, and whether it is one.
func (f *Feature) Number(key string) (float64, bool) { n, ok := f.Tags[key].(float64); return n, ok }

// Features reads a Mapbox vector tile.
func Features(all []byte) ([]Feature, error) {
	layers, err := mvt.Unmarshal(all)
	if err != nil {
		return nil, fmt.Errorf("that is not a map tile: %w", err)
	}
	var out []Feature
	for _, l := range layers {
		extent := float64(l.Extent)
		if extent == 0 {
			extent = mvt.DefaultExtent
		}
		for _, f := range l.Features {
			one := Feature{Layer: l.Name, Tags: make(map[string]any, len(f.Properties))}
			add := func(line []orb.Point) {
				q := make([]Point, len(line))
				for i, p := range line {
					q[i] = Point{p[0] / extent, p[1] / extent}
				}
				one.Rings = append(one.Rings, q)
			}
			// a ring ends where it began there, and here it doesn't say so
			rings := func(p orb.Polygon) {
				for _, r := range p {
					if len(r) > 1 && r[0] == r[len(r)-1] {
						r = r[:len(r)-1]
					}
					add(r)
				}
			}
			switch g := f.Geometry.(type) {
			case orb.Point:
				one.Type = 1
				add([]orb.Point{g})
			case orb.MultiPoint:
				one.Type = 1
				for _, p := range g {
					add([]orb.Point{p})
				}
			case orb.LineString:
				one.Type = 2
				add(g)
			case orb.MultiLineString:
				one.Type = 2
				for _, line := range g {
					add(line)
				}
			case orb.Polygon:
				one.Type = 3
				rings(g)
			case orb.MultiPolygon:
				one.Type = 3
				for _, p := range g {
					rings(p)
				}
			}
			for k, v := range f.Properties {
				switch n := v.(type) {
				case string, bool, float64:
					one.Tags[k] = n
				case float32:
					one.Tags[k] = float64(n)
				case int64:
					one.Tags[k] = float64(n)
				case uint64:
					one.Tags[k] = float64(n)
				}
			}
			out = append(out, one)
		}
	}
	return out, nil
}
