package space

import (
	"math"
	"strconv"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

// BodyNamed is anything in the sky, by its id.
func BodyNamed(id string) (Body, bool) {
	for _, b := range content.Earth().Bodies {
		if b.ID == id {
			return Body{ID: b.ID, Name: b.Name, Radius: b.Radius, Gravity: b.Gravity, Star: b.Star}, true
		}
	}
	return madeBody(id)
}

const famous = 90 // kilometers around a known place that belong to it

func between(radius, lat1, lon1, lat2, lon2 float64) float64 {
	const rad = math.Pi / 180
	cos := math.Sin(lat1*rad)*math.Sin(lat2*rad) + math.Cos(lat1*rad)*math.Cos(lat2*rad)*math.Cos((lon1-lon2)*rad)
	return math.Acos(max(-1, min(1, cos))) * radius
}

// SiteAt is the place one comes down at: a known one if that is close, or else the wild, which is a spot to a tenth of a degree.
func SiteAt(on Body, lat, lon float64) content.Site {
	var near content.Site
	least := math.Inf(1)
	for _, s := range content.Earth().Sites {
		if s.On != on.ID {
			continue
		}
		if far := between(on.Radius, s.Lat, s.Lon, lat, lon); far < least {
			near, least = s, far
		}
	}
	// there is one spot on a star where one can stand, and every way down ends there
	if least < famous || (on.Star && !math.IsInf(least, 1)) {
		return near
	}
	a, b := geo.Round(lat*10)/10+0, geo.Round(lon*10)/10+0
	if b == -180 {
		b = 180
	}
	say := func(v float64) string { return strconv.FormatFloat(v, 'f', -1, 64) }
	return content.Site{ID: on.ID + " " + say(a) + " " + say(b), On: on.ID, Name: on.Name, Lat: a, Lon: b, Open: true}
}

var (
	fronts = []string{"Camp", "Port", "Fort", "Mount", "Little", "New", "Upper", "Lake"}
	backs  = []string{"Breakfast", "Regret", "Wobble", "Leftovers", "Maybe", "Pancake", "Overtime", "Elbow", "Thursday", "Gravy", "Nonsense", "Backpack", "Mitten", "Teacup", "Detour", "Hiccup"}
)

// NameFor is what a place is called when somebody settles there; always the same for the same place.
func NameFor(site string) string {
	seed := int64(7)
	for _, c := range site {
		seed = (seed*31 + int64(c)) % 99_991
	}
	r := roll(land.Dice(seed))
	return pick(fronts, r()) + " " + pick(backs, r())
}
