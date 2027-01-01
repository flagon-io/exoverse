package maps

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"net/url"
	"strconv"
	"time"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/web"
)

// Where one lot ends and the next begins, from the states that give their parcel maps away. Asked for are whole tiles and only the
// outlines: some of these services also know who owns what, which is no business of a game, so it is never asked for, and dropped unread
// if it comes anyway. Elsewhere lots are worked out from the houses and streets.

// layers are open parcel layers, each a layer of an ArcGIS server, and roughly where they are good for: west, south, east and north.
var layers = []struct {
	name string
	box  [4]float64
	url  string
}{
	{"Utah", [4]float64{-114.06, 36.99, -109.04, 42.01}, "https://services1.arcgis.com/99lidPhWCzftIe9K/arcgis/rest/services/UtahStatewideParcels/FeatureServer/0"},
	{"Colorado", [4]float64{-109.06, 36.99, -102.04, 41.01}, "https://gis.colorado.gov/public/rest/services/Address_and_Parcel/Colorado_Public_Parcels/FeatureServer/0"},
	{"North Carolina", [4]float64{-84.33, 33.84, -75.4, 36.59}, "https://services.nconemap.gov/secure/rest/services/NC1Map_Parcels/FeatureServer/1"},
	{"Florida", [4]float64{-87.64, 24.4, -79.97, 31.01}, "https://services9.arcgis.com/Gh9awoU677aKree0/arcgis/rest/services/Florida_Statewide_Cadastral/FeatureServer/0"},
	{"New Jersey", [4]float64{-75.57, 38.9, -73.88, 41.36}, "https://services2.arcgis.com/XVOqAjTOJ5P6ngMu/arcgis/rest/services/Parcels_Composite_NJ_WM/FeatureServer/0"},
	{"Massachusetts", [4]float64{-73.51, 41.23, -69.9, 42.89}, "https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Property_Tax_Parcels/FeatureServer/0"},
	{"Vermont", [4]float64{-73.44, 42.72, -71.46, 45.02}, "https://services1.arcgis.com/BkFxaEFNwHqX3tAw/arcgis/rest/services/FS_VCGI_OPENDATA_Cadastral_VTPARCELS_poly_standardized_parcels_SP_v1/FeatureServer/0"},
}

const mostLots = 4000 // outlines on a tile

type parcelAnswer struct {
	Error *struct {
		Message string `json:"message"`
	} `json:"error"`
	More bool `json:"exceededTransferLimit"`
	All  *[]struct {
		Geometry *struct {
			Rings []jsontext.Value `json:"rings"`
		} `json:"geometry"`
	} `json:"features"`
}

// outlines takes the outlines out of an answer, and nothing else.
func (a parcelAnswer) outlines() ([][]LatLon, error) {
	if a.All == nil {
		return nil, web.Broke("the parcel map sent something else", nil)
	}
	var out [][]LatLon
	for _, f := range *a.All {
		// the first ring is the outline; holes in it don't matter
		var ring [][]*float64
		if f.Geometry == nil || len(f.Geometry.Rings) == 0 || json.Unmarshal(f.Geometry.Rings[0], &ring) != nil || len(ring) < 4 || len(ring) > 2000 {
			continue
		}
		q := make([]LatLon, 0, len(ring))
		for _, p := range ring {
			if len(p) < 2 || p[0] == nil || p[1] == nil {
				break
			}
			q = append(q, LatLon{Lat: geo.Round(*p[1]*1e7) / 1e7, Lon: geo.Round(*p[0]*1e7) / 1e7})
		}
		if len(q) == len(ring) {
			out = append(out, q)
		}
	}
	return out, nil
}

func (m *Maps) lotsFile(t Tile) string { return m.path("lots", t.String()+".json") }
func (m *Maps) fetchLots(t Tile, from []string) error {
	a, b := Tile{t[0], t[1] + 1}.Corner(), Tile{t[0] + 1, t[1]}.Corner()
	found, answered := [][]LatLon{}, false
	one := func(layer string) error {
		for at := 0; at < mostLots; {
			q := url.Values{"where": {"1=1"}, "geometry": {fmt.Sprintf("%v,%v,%v,%v", a.Lon, a.Lat, b.Lon, b.Lat)}, "geometryType": {"esriGeometryEnvelope"}, "inSR": {"4326"}, "outSR": {"4326"}, "spatialRel": {"esriSpatialRelIntersects"}, "returnGeometry": {"true"}, "outFields": {"OBJECTID"}, "resultOffset": {strconv.Itoa(at)}, "f": {"json"}}
			raw, err := m.get("the parcel map", layer+"/query?"+q.Encode(), 30*time.Second, 64*mb)
			if err != nil {
				return err
			}
			var got parcelAnswer
			if err := json.Unmarshal(raw, &got); err != nil {
				return web.Broke("the parcel map sent something else", nil)
			}
			if got.Error != nil {
				return web.Broke("the parcel map says no", nil)
			}
			more, err := got.outlines()
			if err != nil {
				return err
			}
			found, answered = append(found, more...), true
			if !got.More || len(*got.All) == 0 {
				return nil
			}
			at += len(*got.All)
		}
		return nil
	}
	for _, layer := range from {
		if err := one(layer); err != nil {
			m.log.Warn("no parcels", "error", web.Kind(err))
		}
		if len(found) > 0 {
			break
		}
	}
	if !answered {
		return web.Broke("no parcels now", nil)
	}
	return m.saveJSON(m.lotsFile(t), found)
}

// Lots are the outlines on a tile. There may be no map of them; and while it can't be had there are none at all.
func (m *Maps) Lots(ctx context.Context, t Tile) (all [][]LatLon, mapped bool) {
	c := t.Corner()
	var from []string
	if m.cfg.Parcels != "" {
		from = append(from, m.cfg.Parcels)
	}
	for _, l := range layers {
		if c.Lon > l.box[0] && c.Lon < l.box[2] && c.Lat > l.box[1] && c.Lat < l.box[3] {
			from = append(from, l.url)
		}
	}
	if from == nil {
		return nil, false
	}
	if !m.there(m.lotsFile(t)) {
		ctx, stop := context.WithTimeout(ctx, treePatien)
		defer stop()
		if m.Queue(ctx, "parcels", t.String(), func() error { return m.fetchLots(t, from) }) != nil {
			return nil, true
		}
	}
	all, err := loadJSON[[][]LatLon](m, m.lotsFile(t))
	if err != nil {
		return nil, true
	}
	return all, len(all) > 0
}
