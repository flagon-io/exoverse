package world

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"math"
	"net/http"
	"slices"
	"strconv"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// The Visitors' Bureaus. There is one under every gas station one can walk into, behind a door that says it is for staff. It has the number of the
// building it is under, and is written down the first time somebody's map has that building, so that a stamp on a hand still means something
// when the map has changed. What it is like down there is the client's: src/game/places/bureau.ts.

// bureau is one. At: the middle of the station, Name what is over its door, and Road what it stands at. Region: the state or country it is in,
// once that is known.
type bureau struct {
	ID     string  `json:"-"`
	Tile   Tile    `json:"-"`
	At     LatLon  `json:"at"`
	Name   string  `json:"name"`
	Road   string  `json:"road"`
	Region *string `json:"region"`
}

func (s *Service) someBureaus(ctx context.Context, where string, by any) ([]bureau, error) {
	type row struct {
		ID, Tile string
		Body     bureau
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), "SELECT id, tile, body FROM world.bureaus WHERE "+where+" ORDER BY created_at, id", by)
	out := make([]bureau, len(all))
	for i, r := range all {
		out[i] = r.Body
		out[i].ID = r.ID
		out[i].Tile, _ = geo.ParseTile(r.Tile)
	}
	return out, err
}
func (s *Service) oneBureau(ctx context.Context, where, by string) (*bureau, error) {
	all, err := s.someBureaus(ctx, where, by)
	if len(all) == 0 {
		return nil, err
	}
	return &all[0], err
}
func (s *Service) bureausOn(ctx context.Context, t Tile) ([]bureau, error) {
	return s.someBureaus(ctx, "tile = $1", t.String())
}

const (
	// oneStation is how far apart two buildings on two readings of the map can be and still be one station, in feet.
	oneStation = 60.0
	// closest is on how many tiles they are looked up for whoever asks.
	closest = 6
)

// blocks is how wide it is looked where there is none near, in tiles.
var blocks = []int{32, 256}

// stations are the Bureaus under what stands on a tile, one for each building that is a station. New ones are written down.
func (s *Service) stations(ctx context.Context, t Tile, frame geo.Anchor, buildings []land.Building, roads []land.Road) ([]bureau, error) {
	var found []land.Building
	for _, b := range buildings {
		if land.Station(b) {
			found = append(found, b)
		}
	}
	if len(found) == 0 {
		return nil, nil
	}
	known, err := s.bureausOn(ctx, t)
	if err != nil {
		return nil, err
	}
	out := make([]bureau, len(found))
	for i, b := range found {
		mid := geo.Middle(b.Outline)
		if j := slices.IndexFunc(known, func(o bureau) bool { return geo.Dist(frame.ToPlan(o.At), mid) < oneStation }); j >= 0 {
			out[i] = known[j]
			continue
		}
		o := bureau{ID: secret.Hash("bureau " + strconv.FormatInt(b.ID, 10))[:12], Tile: t, At: frame.ToEarth(mid), Name: land.Called(b), Road: land.RoadBy(roads, mid)}
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO world.bureaus (id, tile, body) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING", o.ID, t.String(), o); err != nil {
			return nil, err
		}
		out[i], known = o, append(known, o)
	}
	return out, nil
}

// stationsOn is the same for whoever isn't there.
func (s *Service) stationsOn(ctx context.Context, t Tile) ([]bureau, error) {
	m, err := s.read(ctx, geo.Anchor{}, t)
	if err != nil {
		return nil, err
	}
	return s.stations(ctx, t, t.Frame(0), m.Buildings, m.Roads)
}

// pumps are the gas stations of a large block of the map, by where they are.
type pumps struct {
	sync.Mutex
	all map[string][]LatLon
}

func (k *pumps) of(name string) ([]LatLon, bool) {
	k.Lock()
	defer k.Unlock()
	all, ok := k.all[name]
	return all, ok
}
func (k *pumps) keep(name string, all []LatLon) {
	k.Lock()
	defer k.Unlock()
	if k.all == nil || len(k.all) > 200 {
		k.all = map[string][]LatLon{}
	}
	k.all[name] = all
}

// fuelIn asks the map for those of a block, which is never just around somebody's home.
func (s *Service) fuelIn(ctx context.Context, t Tile, wide int) ([]LatLon, error) {
	c := Tile{t[0] / wide * wide, t[1] / wide * wide}
	name := c.String() + " " + strconv.Itoa(wide)
	if all, ok := s.pumps.of(name); ok {
		return all, nil
	}
	err := s.maps.Queue(ctx, "bureaus", name, func() error {
		a, b := Tile{c[0], c[1] + wide}.Corner(), Tile{c[0] + wide, c[1]}.Corner()
		all, err := s.maps.Overpass(fmt.Sprintf(`[bbox:%.6f,%.6f,%.6f,%.6f];nwr["amenity"="fuel"];out center tags 3000;`, a.Lat, a.Lon, b.Lat, b.Lon), 20*time.Second)
		if err != nil {
			return err
		}
		out := []LatLon{}
		for _, e := range all {
			if at, ok := e.Middle(); ok {
				out = append(out, at)
			}
		}
		s.pumps.keep(name, out)
		return nil
	})
	if err != nil {
		return nil, err
	}
	all, _ := s.pumps.of(name)
	return all, nil
}

// regionAt is the state or country something is in, as far as there is a capital for it. Only the corner of a map tile is asked about.
func (s *Service) regionAt(t Tile) (string, error) {
	c := t.Corner()
	all, err := s.maps.Overpass(fmt.Sprintf(`;is_in(%.4f,%.4f)->.a;area.a["boundary"="administrative"]["admin_level"~"^[2-6]$"];out tags;`, c.Lat, c.Lon), 15*time.Second)
	if err != nil {
		return "", err
	}
	var codes []string
	for _, e := range all {
		codes = append(codes, e.Tags["ISO3166-2"], cmp.Or(e.Tags["ISO3166-1"], e.Tags["ISO3166-1:alpha2"]))
	}
	slices.SortStableFunc(codes, func(a, b string) int { return len(b) - len(a) })
	for _, code := range codes {
		if _, ok := s.maps.Capitals[code]; ok {
			return code, nil
		}
	}
	return "", nil
}

type site struct {
	tile Tile
	at   LatLon
	turn float64
}

// room is where something of ours fits beside a street of a tile, close to a spot.
func (s *Service) room(ctx context.Context, t Tile, near LatLon, how func(land.Tile, Point, [][]Point, func(Point) bool) (land.Spot, bool)) (*site, error) {
	all, err := s.maps.Elements(ctx, t)
	if err != nil {
		return nil, err
	}
	frame := t.Frame(0)
	taken, err := s.theirs(ctx, t)
	if err != nil {
		return nil, err
	}
	if grounds, err := s.maps.Grounds(t); err == nil {
		for _, e := range grounds {
			if why := land.CommonOf[e.Tags["common"]]; why != "" && why != "civic" && why != "park" && len(e.Geometry) > 0 {
				taken = append(taken, flat(frame, e.Geometry))
			}
		}
	}
	// and the ground of what is drawn by hand
	c := t.Corner()
	for _, l := range s.famous() {
		if math.Abs(l.Lat-c.Lat) >= 0.03 || math.Abs(l.Lon-c.Lon) >= 0.05 {
			continue
		}
		p := frame.ToPlan(LatLon{Lat: l.Lat, Lon: l.Lon})
		for _, r := range l.Clear {
			m := geo.Turned(p[0], p[1], l.Turn, Point{r[0], r[1]})
			ring := make([]Point, 16)
			for i := range ring {
				sin, cos := math.Sincos(float64(i) / 16 * math.Pi * 2)
				ring[i] = Point{m[0] + cos*r[2], m[1] + sin*r[2]}
			}
			taken = append(taken, ring)
		}
	}
	// the map of a tile doesn't always have what only reaches into it, and whatever is put somewhere stays there: so the next tiles are
	// read as well, and without them it waits for another time
	for i := -1; i <= 1; i++ {
		for j := -1; j <= 1; j++ {
			n, ok := t.Step(i, j)
			if !ok {
				continue
			}
			beside, err := s.maps.Elements(ctx, n)
			if err != nil {
				return nil, err
			}
			taken = append(taken, land.Standing(beside, frame.ToPlan)...)
		}
	}
	here := on(t, frame)
	spot, ok := how(land.ReadTile(all, frame.ToPlan, here, nil), frame.ToPlan(near), taken, here)
	if !ok {
		return nil, nil
	}
	return &site{t, frame.ToEarth(Point{spot.X, spot.Z}), spot.Turn}, nil
}

func flat(frame geo.Anchor, all []LatLon) []Point {
	out := make([]Point, len(all))
	for i, p := range all {
		out[i] = frame.ToPlan(p)
	}
	return out
}

// theirs is what players have on a tile, in feet as it lies on the map: nothing of the public's goes on that.
func (s *Service) theirs(ctx context.Context, t Tile) ([][]Point, error) {
	claims, err := s.claimsOn(ctx, t, 0)
	if err != nil {
		return nil, err
	}
	var out [][]Point
	for _, c := range claims {
		out = append(out, c.Outline)
	}
	lots, err := s.lotsOn(ctx, t, 0)
	for _, l := range lots {
		out = append(out, l.Outline)
	}
	return out, err
}

// regionOf is the state or country a Bureau is in. Asked once; while nobody answers, the closest capital has to do, and it is asked
// again later.
func (s *Service) regionOf(ctx context.Context, b *bureau) (string, error) {
	if b.Region != nil {
		return *b.Region, nil
	}
	var found string
	_ = s.maps.Queue(ctx, "regions", b.ID, func() (err error) {
		if found, err = s.regionAt(b.Tile); err != nil || found == "" {
			return err
		}
		aside := context.WithoutCancel(ctx)
		_, err = s.db.Q(aside).Exec(aside, "UPDATE world.bureaus SET body = jsonb_set(body, '{region}', to_jsonb($2::text)) WHERE id = $1", b.ID, found)
		return err
	})
	if ctx.Err() != nil {
		return "", ctx.Err()
	}
	if now, err := s.oneBureau(ctx, "id = $1", b.ID); err != nil {
		return "", err
	} else if now != nil && now.Region != nil {
		return *now.Region, nil
	}
	best, name := math.Inf(1), ""
	for _, c := range s.capitals() {
		if off := math.Hypot(c.At[0]-b.At.Lat, geo.East(c.At[1], b.At.Lon)*math.Cos(b.At.Lat*math.Pi/180)); off < best {
			best, name = off, c.Region
		}
	}
	return name, nil
}

// common is what is everybody's on a tile. place: from the earth to its feet.
func (s *Service) common(t Tile, place func(LatLon) Point) []land.Common {
	all, err := s.maps.Grounds(t)
	if err != nil {
		return nil
	}
	var out []land.Common
	for _, e := range all {
		why := land.CommonOf[e.Tags["common"]]
		if why == "" {
			continue
		}
		var at []Point
		if e.Geometry != nil {
			for _, p := range e.Geometry {
				at = append(at, place(p))
			}
		} else if p, ok := e.At(); ok {
			at = []Point{place(p)}
		}
		if len(at) > 0 {
			out = append(out, land.Common{Why: why, At: at})
		}
	}
	return out
}

// ---------- for whoever looks for one ----------

// Post is a Visitors' Bureau. At: the middle of the station it is under, and for a capitol where one comes up in front of it, looking by Turn.
// Name and Road are those of the station. Far: feet from where one asked, as the crow flies.
type Post struct {
	ID      string  `json:"id"`
	At      Where   `json:"at"`
	Turn    float64 `json:"turn"`
	Name    string  `json:"name"`
	Road    string  `json:"road"`
	Far     float64 `json:"far"`
	Capital *seat   `json:"capital"`
}

// seat is where its door leads: the capital of the state or country. Here: this is the counter in the capitol itself.
type seat struct {
	Region string   `json:"region"`
	Name   string   `json:"name"`
	City   string   `json:"city"`
	Here   bool     `json:"here"`
	Lines  []string `json:"lines"`
	// Building is what the capitol looks like, for the model of it on a table down there.
	Building *land.CapitalBuilding `json:"building,omitzero"`
}

func (s *Service) post(ctx context.Context, a Anchor, b *bureau, from *LatLon) (*Post, error) {
	p := &Post{ID: b.ID, At: find(a, b.At), Name: b.Name, Road: b.Road}
	if from != nil {
		p.Far = geo.Round(hypot(Anchor{Lat: from.Lat, Lon: from.Lon}.ToPlan(b.At)))
	}
	region, err := s.regionOf(ctx, b)
	if c, ok := s.maps.Capitals[region]; ok {
		p.Capital = &seat{c.Region, c.Name, c.City, false, append([]string{}, c.Lines...), nil}
	}
	return p, err
}

// capitol is the counter of a state or a country, in the basement of its capitol. Its number is made from the region, as that of a Bureau is
// from its building: At is where one comes up again, at the bottom of the front steps.
func capitol(a Anchor, c land.Capital) *Post {
	spot, turn := a.ToPlan(LatLon{Lat: c.At[0], Lon: c.At[1]}), a.Turn
	if b := c.Building; b != nil {
		turn += b.Turn
		spot = geo.Turned(spot[0], spot[1], turn, Point{0, b.Deep/2 + steps})
	}
	return &Post{ID: capitolID(c.Region), At: find(a, a.ToEarth(spot)), Turn: turn, Capital: &seat{c.Region, c.Name, c.City, true, append([]string{}, c.Lines...), c.Building}}
}
func capitolID(region string) string { return secret.Hash("capitol " + region)[:12] }

// steps is how far in front of a capitol one comes up, in feet, less what whoever asks goes on from any gate: past the last of its steps, where
// one can see the dome.
const steps = 75

// posts are the closest ones, wherever they are: what is known to be sold around here says where to look, and where there is no gas station for
// miles the map is asked for the next.
func (s *Service) posts(ctx context.Context, e, so int) ([]*Post, error) {
	a, t, err := s.at(ctx, e, so)
	if err != nil {
		return nil, err
	}
	var near []Tile
	add := func(n Tile) {
		if len(near) < closest && !slices.Contains(near, n) {
			near = append(near, n)
		}
	}
	for _, p := range s.shops(a, t, e, so) {
		if n, ok := t.Step(p.At.E-e, p.At.S-so); ok && p.Trade == "fuel" {
			add(n)
		}
	}
	out, later := s.postsOn(ctx, a, t, near)
	for _, wide := range blocks {
		if len(out) > 0 || ctx.Err() != nil {
			break
		}
		all, err := s.fuelIn(ctx, t, wide)
		if err != nil {
			later = errors.Join(later, err)
			continue
		}
		from := t.Frame(0)
		near = nil
		for _, p := range slices.SortedStableFunc(slices.Values(all), func(p, q LatLon) int { return cmp.Compare(hypot(from.ToPlan(p)), hypot(from.ToPlan(q))) }) {
			add(geo.TileOf(p))
		}
		more, err := s.postsOn(ctx, a, t, near)
		out, later = more, errors.Join(later, err)
	}
	if len(out) == 0 && later != nil {
		return nil, later
	}
	return out, nil
}

// postsOn are those on some tiles, the closest first. One tile that can't be read doesn't take the others with it.
func (s *Service) postsOn(ctx context.Context, a Anchor, t Tile, on []Tile) ([]*Post, error) {
	all, errs := make([][]*Post, len(on)), make([]error, len(on))
	from := t.Corner()
	together(len(on), func(i int) {
		found, err := s.stationsOn(ctx, on[i])
		if err != nil {
			errs[i] = err
			return
		}
		for j := range found {
			// two parts of one station are over the same one
			if slices.ContainsFunc(all[i], func(p *Post) bool { return p.ID == found[j].ID }) {
				continue
			}
			p, err := s.post(ctx, a, &found[j], &from)
			if err != nil {
				errs[i] = err
				return
			}
			all[i] = append(all[i], p)
		}
	})
	out := append([]*Post{}, slices.Concat(all...)...)
	slices.SortStableFunc(out, func(p, q *Post) int { return cmp.Compare(p.Far, q.Far) })
	return out, errors.Join(errs...)
}

// postsBy are those with these numbers, wherever they are.
func (s *Service) postsBy(ctx context.Context, ids []string) ([]*Post, error) {
	a, err := s.here(ctx)
	if err != nil {
		return nil, err
	}
	out := []*Post{}
	seats := map[string]land.Capital{}
	for _, c := range s.capitals() {
		seats[capitolID(c.Region)] = c
	}
	for _, id := range ids {
		if c, ok := seats[id]; ok {
			out = append(out, capitol(a, c))
			continue
		}
		b, err := s.oneBureau(ctx, "id = $1", id)
		if err != nil {
			return nil, err
		}
		if b == nil {
			continue
		}
		p, err := s.post(ctx, a, b, nil)
		if err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, nil
}

// capitolOf is the counter of a region, for whoever stands in front of it or under it.
func (s *Service) capitolOf(ctx context.Context, region string) (*Post, error) {
	a, err := s.here(ctx)
	if err != nil {
		return nil, err
	}
	c, ok := s.maps.Capitals[region]
	if !ok {
		return nil, web.Refuse(http.StatusNotFound, "Nobody knows a capital like that")
	}
	return capitol(a, c), nil
}

// capitalPost is the counter in the capital of the state or country that a Bureau is in.
func (s *Service) capitalPost(ctx context.Context, id string) (*Post, error) {
	a, err := s.here(ctx)
	if err != nil {
		return nil, err
	}
	from, err := s.oneBureau(ctx, "id = $1", id)
	if err != nil {
		return nil, err
	}
	if from == nil {
		return nil, web.Refuse(http.StatusNotFound, "There is no such Bureau")
	}
	region, err := s.regionOf(ctx, from)
	if err != nil {
		return nil, err
	}
	c, ok := s.maps.Capitals[region]
	if !ok {
		return nil, web.Refuse(http.StatusNotFound, "Nobody knows which capital this one belongs to")
	}
	return capitol(a, c), nil
}
