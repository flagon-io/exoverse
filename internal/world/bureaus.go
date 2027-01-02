package world

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"math"
	"net/http"
	"slices"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// The mark and the Visitors' Bureau of each district, chosen once from the open map and kept, so that neighbors have the same ones and
// nothing moves later. Maps are asked for whole districts, never for a home.

type mark struct {
	Name string  `json:"name"`
	Kind string  `json:"kind"`
	Lat  float64 `json:"lat"`
	Lon  float64 `json:"lon"`
}

// bureau is one. Turn: of the building, clockwise from one that faces south. Mark: what it stands next to, if there is anything to see
// around there. Region: the state or country it is in, once that is known.
type bureau struct {
	ID     string  `json:"-"`
	Tile   Tile    `json:"-"`
	At     LatLon  `json:"at"`
	Turn   float64 `json:"turn"`
	Mark   *mark   `json:"mark"`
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

// districtOf is the corner of the district a tile is in.
func districtOf(t Tile) Tile {
	return Tile{t[0] / land.District * land.District, t[1] / land.District * land.District}
}

// districts are the four that meet closest to a tile: whatever is near a home is in one of them.
func districts(t Tile) []Tile {
	const half = land.District / 2
	first := districtOf(Tile{(t[0] - half + geo.N) % geo.N, max(0, t[1]-half)})
	var out []Tile
	for _, d := range [][2]int{{0, 0}, {1, 0}, {0, 1}, {1, 1}} {
		if n, ok := first.Step(d[0]*land.District, d[1]*land.District); ok {
			out = append(out, n)
		}
	}
	return out
}

// drawnIn is what is drawn by hand, which comes first. A place of worship is not one to send tourists to, and a capitol has a counter of its
// own, in the basement.
func (s *Service) drawnIn(d Tile) []land.Known {
	var all []land.Known
	for _, l := range content.Earth().Landmarks {
		if l.ID != "temple" && l.ID != "capitol" {
			all = append(all, land.Known{Kind: "landmark", Name: l.Name, Lat: l.Lat, Lon: l.Lon, Fame: 30})
		}
	}
	return within(d, all)
}
func within(d Tile, all []land.Known) []land.Known {
	return slices.DeleteFunc(all, func(k land.Known) bool { return districtOf(geo.TileOf(k.LatLon)) != d })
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

// candidates are what the map knows in a district, from whoever answers.
func (s *Service) candidates(d Tile) ([]land.Known, error) {
	a, b := Tile{d[0], d[1] + land.District}.Corner(), Tile{d[0] + land.District, d[1]}.Corner()
	all, err := s.maps.Overpass(fmt.Sprintf("[bbox:%.6f,%.6f,%.6f,%.6f];(%s);out center tags;", a.Lat, a.Lon, b.Lat, b.Lon, land.Marked), 20*time.Second)
	if err != nil {
		if !s.maps.Spare() {
			return nil, err
		}
		s.log.Warn("taking the marks from the spare map", "error", web.Kind(err))
		const n = land.District / 4
		all = nil
		for i := range n * n {
			more, err := s.maps.Marked(Tile{d[0] + i%n*4, d[1] + i/n*4})
			if err != nil {
				return nil, err
			}
			all = append(all, more...)
		}
	}
	return append(s.drawnIn(d), within(d, land.KnownPlaces(all))...), nil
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

func (s *Service) choose(ctx context.Context, d Tile) error {
	keep := func(f *site, m *mark) error {
		_, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO world.bureaus (district, id, tile, body) VALUES ($1, $2, $3, $4) ON CONFLICT (district) DO NOTHING",
			d.String(), secret.Hash("bureau " + d.String())[:12], f.tile.String(), bureau{At: f.at, Turn: f.turn, Mark: m})
		return err
	}
	all, err := s.candidates(d)
	if err != nil {
		return err
	}
	// whoever goes to a capitol is at the next step already
	all = slices.DeleteFunc(all, func(k land.Known) bool { return k.Kind == "capitol" })
	// a shop that has closed, close to the best known places
	for _, k := range all[:min(3, len(all))] {
		for _, by := range [][2]int{{0, 0}, {1, 0}, {-1, 0}, {0, 1}, {0, -1}} {
			t, ok := geo.TileOf(k.LatLon).Step(by[0], by[1])
			if !ok {
				continue
			}
			f, err := s.room(ctx, t, k.LatLon, land.TakeOver)
			if err != nil {
				return err
			}
			if f != nil {
				return keep(f, &mark{k.Name, k.Kind, k.Lat, k.Lon})
			}
		}
	}
	// there is none: beside a street that has room next to it
	for _, k := range all[:min(5, len(all))] {
		for _, by := range [][2]int{{0, 0}, {1, 0}, {-1, 0}, {0, 1}, {0, -1}} {
			t, ok := geo.TileOf(k.LatLon).Step(by[0], by[1])
			if !ok {
				continue
			}
			f, err := s.room(ctx, t, k.LatLon, land.SiteBureau)
			if err != nil {
				return err
			}
			if f != nil {
				return keep(f, &mark{k.Name, k.Kind, k.Lat, k.Lon})
			}
		}
	}
	// nothing to see around here: by itself on some street, from the middle of the district out
	m := Tile{d[0] + land.District/2, d[1] + land.District/2}
	for _, by := range [][2]int{{0, 0}, {-3, 0}, {3, 0}, {0, -3}, {0, 3}, {-5, -5}, {5, 5}, {5, -5}, {-5, 5}} {
		t, ok := m.Step(by[0], by[1])
		if !ok {
			continue
		}
		f, err := s.room(ctx, t, t.Corner(), land.SiteBureau)
		if err != nil {
			return err
		}
		if f != nil {
			return keep(f, nil)
		}
	}
	return errors.New("no street in this district")
}

// settleBureau is that of a district, chosen now if nobody ever came here. Nil while the map can't be had, and where there is only sea.
func (s *Service) settleBureau(ctx context.Context, d Tile) (*bureau, error) {
	old, err := s.oneBureau(ctx, "district = $1", d.String())
	if old != nil || err != nil {
		return old, err
	}
	// whoever asked may leave; the next one is glad to have it. What goes wrong is in the log already
	if s.maps.Queue(ctx, "bureaus", d.String(), func() error { return s.choose(context.WithoutCancel(ctx), d) }) != nil {
		return nil, ctx.Err()
	}
	return s.oneBureau(ctx, "district = $1", d.String())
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

// Post is a Visitors' Bureau. Turn: on the plan. Next: what it stands next to. Far: feet from where one asked, as the crow flies.
type Post struct {
	ID      string  `json:"id"`
	At      Where   `json:"at"`
	Turn    float64 `json:"turn"`
	Next    *next   `json:"next"`
	Far     float64 `json:"far"`
	Capital *seat   `json:"capital"`
}
type next struct {
	Name string `json:"name"`
	Kind string `json:"kind"`
	At   Where  `json:"at"`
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
	p := &Post{ID: b.ID, At: find(a, b.At), Turn: b.Turn + a.Turn}
	if b.Mark != nil {
		p.Next = &next{b.Mark.Name, b.Mark.Kind, find(a, LatLon{Lat: b.Mark.Lat, Lon: b.Mark.Lon})}
	}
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
// from the district, and it has no building of its own: At is where one comes up again, at the bottom of the front steps.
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

func (s *Service) posts(ctx context.Context, e, so int) ([]*Post, error) {
	a, t, err := s.at(ctx, e, so)
	if err != nil {
		return nil, err
	}
	all := districts(t)
	found, errs := make([]*Post, len(all)), make([]error, len(all))
	from := t.Corner()
	var wait sync.WaitGroup
	for i, d := range all {
		wait.Go(func() {
			b, err := s.settleBureau(ctx, d)
			if b != nil && err == nil {
				found[i], err = s.post(ctx, a, b, &from)
			}
			errs[i] = err
		})
	}
	wait.Wait()
	out := slices.DeleteFunc(found, func(p *Post) bool { return p == nil })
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
