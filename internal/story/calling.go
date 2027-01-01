package story

import (
	"math"
	"slices"
	"strings"

	"github.com/flagon-io/exoverse/internal/content"
)

// Somebody's ship is one thing in one place. Whoever has called it waits until it has flown all the way, by the clock here, whether
// they are looking or not. The same as in src/rules/space/calling.ts.

// Berth is a place for it: on the earth by its degrees, elsewhere by the site and the feet from its middle.
type Berth struct {
	On   string  `json:"on"`
	Site string  `json:"site"`
	Lat  float64 `json:"lat"`
	Lon  float64 `json:"lon"`
	X    float64 `json:"x"`
	Z    float64 `json:"z"`
	Yaw  float64 `json:"yaw"`
}

func (b Berth) sane() bool {
	return len(b.On) > 0 && len(b.On) <= 40 && len(b.Site) <= 80 && math.Abs(b.Lat) <= 90 && math.Abs(b.Lon) <= 180 && math.Abs(b.X) <= 1e5 && math.Abs(b.Z) <= 1e5 && math.Abs(b.Yaw) <= 10
}

// Ship is where it stands, or where it is going.
type Ship struct {
	At    Berth  `json:"at"`
	Up    int64  `json:"up"`   // when somebody was last at its wheel
	From  *Berth `json:"from"` // where it comes from, if it was called, and when it left and arrives
	Left  int64  `json:"left"`
	There int64  `json:"there"`
}

// underWay says whether it is flying by itself, and aloft whether somebody is at its wheel.
func (s *Ship) underWay(now int64) bool { return s != nil && s.From != nil && now < s.There }
func (s *Ship) aloft(now int64) bool {
	return s != nil && s.Up != 0 && now-s.Up < content.Get().Calling.Aloft
}

func (s Story) engine() int {
	all := content.Get().Calling.Engines
	for i, part := range all {
		if !slices.Contains(s.Kit, part) {
			return i
		}
	}
	return len(all)
}

func apart(a, b Berth) float64 {
	const rad = math.Pi / 180
	u, v := math.Sin((b.Lat-a.Lat)*rad/2), math.Sin((b.Lon-a.Lon)*rad/2)
	h := u*u + math.Cos(a.Lat*rad)*math.Cos(b.Lat*rad)*v*v
	return 2 * 6371 * math.Asin(min(1, math.Sqrt(h)))
}

// lasts is how many seconds it takes from one place to another, or 0 if that is out of its reach.
func lasts(a, b Berth, engine int) int64 {
	c := content.Get().Calling
	if a.On != b.On {
		league := func(on string) int {
			of, ok := c.Of[on]
			if !ok {
				of = "star" // what is made up belongs to some star
			}
			return slices.Index(c.Leagues, of)
		}
		all := c.Times[c.Leagues[max(league(a.On), league(b.On))]][engine]
		if all == 0 && b.On == "earth" {
			return c.Homeward // home it finds from anywhere
		}
		return all
	}
	if a.On != "earth" {
		return c.Across[engine]
	}
	return int64(max(int(c.Land.Least), round((c.Land.Least+c.Land.Each*math.Log2(1+apart(a, b)/2))*c.Land.Share[engine])))
}

func along(gone, all int64) float64 {
	c := content.Get().Calling
	k := max(0, min(1, float64(gone-c.Rises)/float64(max(1, all-c.Rises-c.Sinks))))
	return k * k * k * (k*(6*k-15) + 10)
}

func midway(a, b Berth, k float64) Berth {
	cents := func(n float64) float64 { return math.Floor(n*1e6+0.5) / 1e6 }
	turn := func(n float64) float64 {
		if n > 180 {
			n -= 360
		}
		if n < -180 {
			n += 360
		}
		return n
	}
	a.Lat, a.Lon = cents(a.Lat+(b.Lat-a.Lat)*k), cents(turn(a.Lon+turn(b.Lon-a.Lon)*k))
	return a
}

// landable says whether it could come down there by itself.
func landable(b Berth) bool {
	if b.On == "earth" {
		return b.Site == ""
	}
	if b.Site == "" {
		return slices.Contains(content.Get().Calling.Docks, b.On)
	}
	return strings.HasPrefix(b.Site, b.On+" ") || slices.ContainsFunc(content.Earth().Sites, func(s content.Site) bool { return s.ID == b.Site && s.On == b.On })
}

// park is somebody getting out of it, or starting it for the first time.
func (s Story) park(at Berth, now int64) (Story, bool) {
	if !s.Past("ship") || s.Ship.underWay(now) || (s.Ship != nil && s.Ship.Up == 0) {
		return s, false
	}
	s.Ship = &Ship{At: at}
	return s, true
}

// fly is somebody at its wheel, who says so now and then.
func (s Story) fly(at Berth, now int64) (Story, bool) {
	if !s.Past("ship") || s.Ship.underWay(now) {
		return s, false
	}
	s.Ship = &Ship{At: at, Up: now}
	return s, true
}

// summon has it come, or go somewhere else than where it was going.
func (s Story) summon(to Berth, now int64) (Story, bool) {
	ship := s.Ship
	if !s.Past("ship") || ship == nil || ship.aloft(now) || !landable(to) {
		return s, false
	}
	engine := s.engine()
	from, all := ship.At, int64(0)
	switch {
	case !ship.underWay(now):
		all = lasts(from, to, engine)
	case ship.From.On == "earth" && ship.At.On == "earth":
		from = midway(*ship.From, ship.At, along(now-ship.Left, ship.There-ship.Left))
		all = lasts(from, to, engine)
	default:
		// nobody turns around between two worlds without having been at one of them
		back, on := lasts(*ship.From, to, engine), lasts(ship.At, to, engine)
		if back > 0 {
			back += now - ship.Left
		}
		if on > 0 {
			on += ship.There - now
		}
		if from, all = *ship.From, back; on > 0 && (back == 0 || on < back) {
			from, all = ship.At, on
		}
	}
	if all == 0 {
		return s, false
	}
	s.Ship = &Ship{At: to, From: &from, Left: now, There: now + all}
	return s, true
}

// recall has it turn around, which takes as long as it has been gone.
func (s Story) recall(now int64) (Story, bool) {
	ship := s.Ship
	if !ship.underWay(now) {
		return s, false
	}
	to := ship.At
	s.Ship = &Ship{At: *ship.From, From: &to, Left: now - (ship.There - now), There: now + max(0, now-ship.Left)}
	return s, true
}
