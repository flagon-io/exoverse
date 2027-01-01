package world

import (
	"math"
	"net/http"
	"strings"
	"sync"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/web"
)

// Where homes may stand. For now that is the United States, or anywhere, whichever the server is told. Traveling is not part of this:
// everybody may go everywhere.
//
// A coarse outline answers nearly always, without asking anybody. Only close to Canada and Mexico the map is asked what country it is, by
// the corner of a map tile as ever, and if it doesn't answer the outline has to do.

// Anywhere is the setting for homes all over the earth.
const Anywhere = "anywhere"

// abroad is said to whoever asks for a home where there are none yet.
const abroad = "Homes are in the United States for now, and we are working on the rest of the world. You can already travel all of it"

type outline [][2]float64 // latitude and longitude

var (
	// Borders run from the west to the east.
	canada = outline{
		{48.4, -124.8}, {48.22, -123.55}, {48.42, -123.12}, {48.77, -123.01}, {49, -123.32}, {49, -95.15}, {49.38, -95.15}, {49.32, -94.8}, {48.87, -94.69}, {48.7, -94.5},
		{48.6, -93.4}, {48.52, -92.65}, {48.23, -92.3}, {48.35, -91.9}, {48.07, -91.4}, {48.1, -90.8}, {48.02, -90}, {48, -89.5}, {48.3, -88.4}, {47.3, -86.5}, {46.9, -84.9}, {46.5, -84.4},
		{46.1, -84.1}, {46.05, -83.6}, {45.8, -83.5}, {45.35, -82.5}, {43.6, -82.12}, {43, -82.42}, {42.6, -82.52}, {42.33, -82.95}, {42.24, -83.13}, {42, -83.14}, {41.68, -82.68}, {42.2, -81.2},
		{42.55, -79.8}, {42.88, -78.91}, {43.27, -79.07}, {43.45, -79.2}, {43.63, -78.7}, {43.63, -76.8}, {44.1, -76.4}, {44.4, -75.85}, {44.85, -75.3}, {45, -74.7}, {45.01, -71.5}, {45.3, -71.1},
		{45.3, -70.85}, {45.75, -70.4}, {45.95, -70.28}, {46.4, -70.05}, {46.7, -70}, {47.46, -69.22}, {47.18, -68.9}, {47.35, -68.35}, {47.07, -67.79}, {45.7, -67.8}, {45.6, -67.43}, {45.15, -67.2}, {44.8, -66.9},
	}
	mexico = outline{
		{32.53, -117.3}, {32.72, -114.72}, {32.49, -114.81}, {31.33, -111.07}, {31.33, -108.21}, {31.78, -108.21}, {31.78, -106.53}, {31.4, -106}, {30.6, -104.95}, {29.55, -104.4}, {29.18, -103.6},
		{28.98, -103.2}, {29.2, -102.88}, {29.77, -102.5}, {29.78, -101.5}, {29.35, -100.92}, {28.7, -100.5}, {28.2, -100.22}, {27.5, -99.52}, {26.4, -99.05}, {26.05, -98.2}, {25.87, -97.4}, {25.95, -97},
	}
	alaska = outline{{70.5, -141}, {60.3, -141}, {60.1, -139.1}, {59, -137.5}, {59.6, -136.3}, {59.75, -135.3}, {59.3, -134.95}, {58.4, -133.4}, {56.7, -131.9}, {56.1, -130.1}, {55.2, -130}, {54.7, -130.6}}
	// and the coasts far out at sea, where nobody lives
	atlantic = outline{{43.5, -67.5}, {41, -69.3}, {40.2, -72}, {38.5, -73.8}, {35, -75}, {33, -77.5}, {31, -80}, {27, -79.6}, {25, -79.8}, {24.2, -81}, {24.2, -83.2}, {27, -83.6}, {28.9, -84.5}, {28.6, -89}, {28.8, -93}, {27, -96.6}}
	pacific  = outline{{32.4, -119}, {33.8, -120.9}, {36, -122.5}, {38, -124}, {40.4, -125}, {46, -125}}
	bering   = outline{{54.4, -132}, {54.4, -134}, {57, -137}, {59, -142}, {57, -150}, {54, -160}, {50.5, -175}, {50.5, -180}, {54, -180}, {62, -176}, {65.6, -168.7}, {69, -168}, {72, -157}}
	boxes    = [][4]float64{ // south, west, north, east
		{18.5, -160.8, 22.6, -154.5}, // Hawaii
		{17.6, -68, 18.7, -65.2},     // Puerto Rico
		{51, 172, 53.5, 180},         // the last of the Aleutians
	}
	states   = append(append(append(append(outline{}, canada...), atlantic...), backwards(mexico)...), pacific...)
	farNorth = append(append(outline{}, alaska...), bering...)
)

func backwards(o outline) outline {
	out := make(outline, 0, len(o))
	for i := range o {
		out = append(out, o[len(o)-1-i])
	}
	return out
}

func (o outline) holds(at LatLon) bool {
	in := false
	for i, a := range o {
		b := o[(i+1)%len(o)]
		if (a[0] > at.Lat) != (b[0] > at.Lat) && at.Lon < (b[1]-a[1])*(at.Lat-a[0])/(b[0]-a[0])+a[1] {
			in = !in
		}
	}
	return in
}

// passes says whether a line comes within so many degrees of a spot.
func (o outline) passes(at LatLon, by float64) bool {
	wide := math.Cos(at.Lat * math.Pi / 180)
	for i := range len(o) - 1 {
		ax, ay := (o[i][1]-at.Lon)*wide, o[i][0]-at.Lat
		bx, by_ := (o[i+1][1]-at.Lon)*wide, o[i+1][0]-at.Lat
		dx, dy := bx-ax, by_-ay
		k := 0.0
		if long := dx*dx + dy*dy; long > 0 {
			k = min(1, max(0, -(ax*dx+ay*dy)/long))
		}
		if math.Hypot(ax+dx*k, ay+dy*k) < by {
			return true
		}
	}
	return false
}

// inStates is what the outline says, and whether it is too close to a border to be sure.
func inStates(at LatLon) (in, sure bool) {
	for _, b := range boxes {
		if at.Lat > b[0] && at.Lon > b[1] && at.Lat < b[2] && at.Lon < b[3] {
			return true, true
		}
	}
	const close = 0.4
	return states.holds(at) || farNorth.holds(at), !canada.passes(at, close) && !mexico.passes(at, close) && !alaska.passes(at, close)
}

// edges remembers which tiles along a border are in the country.
type edges struct {
	sync.Mutex
	known map[Tile]bool
}

// mayLive refuses a home where there are none yet.
func (s *Service) mayLive(at LatLon) error {
	if err := onEarth(at); err != nil || s.HomesIn == "" || s.HomesIn == Anywhere {
		return err
	}
	in, sure := inStates(at)
	if !sure {
		in = s.across(geo.TileOf(at), in)
	}
	if !in {
		return web.Refuse(http.StatusUnprocessableEntity, abroad)
	}
	return nil
}

func (s *Service) across(t Tile, guess bool) bool {
	s.edges.Lock()
	in, ok := s.edges.known[t]
	s.edges.Unlock()
	if ok {
		return in
	}
	// a border may run through the tile, so its other corner counts as well
	corners := []Tile{t}
	if other, ok := t.Step(1, 1); ok {
		corners = append(corners, other)
	}
	for _, c := range corners {
		region, err := s.regionAt(c)
		if err != nil {
			s.log.Warn("no telling which country it is", "error", web.Kind(err))
			return guess
		}
		if in = strings.HasPrefix(region, "US"); in {
			break
		}
	}
	s.edges.Lock()
	defer s.edges.Unlock()
	if s.edges.known == nil || len(s.edges.known) > 5000 {
		s.edges.known = map[Tile]bool{}
	}
	s.edges.known[t] = in
	return in
}
