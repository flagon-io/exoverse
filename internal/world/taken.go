package world

import (
	"cmp"
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"regexp"
	"sync"

	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
)

// What the console of whoever runs this world asks about lots and models (package sudo). Everybody else is told where homes are as seen
// from their own, and never this.

var lotID = regexp.MustCompile(`^[0-9a-f-]{1,40}$`)

// Taken are the lots that aren't free, the newest first: those that somebody claimed, and every other spot that a home stands
// on: one that Exoverse put there, or one of somebody’s where the map knows of no lot.
func (s *Service) Taken(ctx context.Context, q homes.Which) ([]homes.Taken, error) {
	if q.ID != "" && !lotID.MatchString(q.ID) {
		return []homes.Taken{}, nil
	}
	type row struct {
		ID, Tile       string
		Who            *string
		Since          int64
		Outline        []Point
		Home, On, Name *string
		X, Z, Turn     *float64
		House          []Point
		Builder        *string
		Credit         homes.Credit
		Model, State   *string
		Barred         []homes.Barred
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), `SELECT l.id, l.tile, l.account, (extract(epoch FROM l.at) * 1000)::bigint, l.outline, b.id, b.tile, b.name, b.x, b.z, b.turn, b.street->'house', b.builder, coalesce(b.credit, '{}'), m.id, m.state,
			coalesce((SELECT jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'why', o.barred) ORDER BY o.created_at) FROM world.blueprints o WHERE o.account = l.account AND o.barred IS NOT NULL), '[]')
		FROM (SELECT c.plot AS id, c.tile, c.account, c.created_at AS at, c.outline,
				(SELECT b.id FROM world.blueprints b WHERE b.account = c.account AND b.tile IS NOT NULL ORDER BY EXISTS (SELECT 1 FROM world.homes WHERE blueprint = b.id) DESC, b.created_at LIMIT 1) AS home
			FROM world.claims c
			UNION ALL SELECT id::text, tile, account, created_at, '[]', id FROM world.blueprints b WHERE tile IS NOT NULL AND NOT EXISTS (SELECT 1 FROM world.claims c WHERE c.account = b.account)) l
		LEFT JOIN world.blueprints b ON b.id = l.home LEFT JOIN world.models m ON m.id = b.data #>> '{house,model,id}'
		WHERE ($1 = '' OR l.id = $1 OR l.home::text = $1 OR l.account IN (SELECT account FROM world.blueprints WHERE id::text = $1)) AND ($2 = '' OR l.account::text = $2) ORDER BY l.at DESC, l.id OFFSET $3 LIMIT $4`, q.ID, q.Who, q.Skip, q.Most)
	if err != nil {
		return nil, err
	}
	names, out := map[string]string{}, make([]homes.Taken, 0, len(all))
	type called struct{ address, town string }
	var found []called
	var finds []func()
	for _, r := range all {
		t, ok := geo.ParseTile(r.Tile)
		if !ok {
			continue
		}
		l := homes.Taken{ID: r.ID, Since: r.Since, Who: or(r.Who), Barred: r.Barred}
		if l.Name, err = s.nameOf(ctx, r.Who, names); err != nil {
			return nil, err
		}
		var house []Point
		if r.Home != nil && r.On != nil {
			h := &homes.OnLot{ID: *r.Home, Name: *r.Name, Made: homes.Made{Credit: r.Credit}, Model: or(r.Model), State: or(r.State)}
			if h.Made.By, err = s.nameOf(ctx, r.Builder, names); err != nil {
				return nil, err
			}
			house = geo.Map(r.House, Spot{X: *r.X, Z: *r.Z, Turn: *r.Turn}.Put)
			if on, ok := geo.ParseTile(*r.On); ok && on != t {
				// a house may stand on another tile than the middle of its lot
				from, to := on.Frame(0), t.Frame(0)
				house = geo.Map(house, func(p Point) Point { return to.ToPlan(from.ToEarth(p)) })
			}
			l.Home = h
		}
		lot := r.Outline
		if len(lot) < 3 {
			lot = house
		}
		if len(lot) < 3 {
			continue
		}
		mid := geo.Middle(lot)
		near := func(q []Point) []Point {
			return geo.Map(q, func(p Point) Point { return geo.Tenths(Point{p[0] - mid[0], p[1] - mid[1]}) })
		}
		l.At = t.Frame(0).ToEarth(mid)
		if l.Home != nil {
			l.Home.Outline = near(house)
		}
		if len(r.Outline) > 2 {
			l.Lot, l.Feet = near(r.Outline), int(geo.Area(r.Outline))
		}
		out = append(out, l)
		found = append(found, called{})
		at := len(found) - 1
		finds = append(finds, func() { found[at].address, found[at].town = s.addressOf(t, lot, l.At) })
	}
	// the map is a while away when it has to be asked
	var wait sync.WaitGroup
	for _, f := range finds {
		wait.Go(f)
	}
	wait.Wait()
	for i, f := range found {
		out[i].Address, out[i].Town = f.address, f.town
	}
	return out, nil
}

// or is what it points to, or nothing.
func or(v *string) string {
	if v == nil {
		return ""
	}
	return *v
}

// addressOf is what the map calls a lot. Where it doesn't know, or can't be asked now, it is nothing.
func (s *Service) addressOf(t Tile, lot []Point, at LatLon) (address, town string) {
	frame := t.Frame(0)
	address = s.maps.AddressIn(at, func(p LatLon) bool { return geo.Inside(lot, frame.ToPlan(p)) })
	c, err := s.maps.NamesAt(at.Lat, at.Lon)
	if err != nil || c == nil {
		return address, ""
	}
	town = c.Name
	if c.Of != nil {
		town += ", " + *c.Of
	}
	return address, town
}

// PlanOn is the whole plan of a home that stands somewhere, as the game draws it for whoever may go inside.
func (s *Service) PlanOn(ctx context.Context, home string) (jsontext.Value, error) {
	var stands bool
	if err := s.db.Q(ctx).QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM world.blueprints WHERE id = $1 AND tile IS NOT NULL)", home).Scan(&stands); err != nil || !stands {
		return nil, cmp.Or(err, errNone)
	}
	raw, err := s.standing(ctx, home)
	if err != nil {
		return nil, err
	}
	var all map[string]jsontext.Value
	if err := json.Unmarshal(raw, &all); err != nil {
		return nil, err
	}
	delete(all, "drawn")
	return json.Marshal(all)
}

// Models are those that somebody brought: first those that nobody has looked at, the oldest first, then those the street sees, and last
// those that were taken out, the newest first.
func (s *Service) Models(ctx context.Context, q homes.Which) ([]homes.Model, error) {
	type row struct {
		ID, State    string
		Who          *string
		Came         int64
		Faces, Bytes int
		Low, High    []float64
		Until        *int64
		Home, Lot    *string
		Credit       homes.Credit
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), `SELECT m.id, m.state, m.who, (extract(epoch FROM m.came) * 1000)::bigint, m.faces, length(m.body), m.low, m.high,
			CASE WHEN m.state = 'out' AND length(m.body) > 0 THEN (extract(epoch FROM m.looked_at + `+backFor+`) * 1000)::bigint END AS until, b.name AS home, b.lot, coalesce(b.credit, '{}')
		FROM world.models m LEFT JOIN LATERAL (SELECT b.name, b.credit, CASE WHEN b.tile IS NOT NULL THEN coalesce((SELECT plot FROM world.claims c WHERE c.account = b.account), b.id::text) END AS lot
			FROM world.blueprints b WHERE m.id IN (b.data #>> '{house,model,id}', b.whole #>> '{house,model,id}', b.ahead #>> '{house,model,id}', b.ahead_whole #>> '{house,model,id}')
				OR b.id IN (SELECT blueprint FROM world.removed WHERE model = m.id) ORDER BY b.tile IS NULL, b.created_at LIMIT 1) b ON true
		WHERE ($1 = '' OR m.id = $1) AND ($2 = '' OR m.who::text = $2) AND (b.name IS NOT NULL OR NOT EXISTS (SELECT 1 FROM world.works WHERE model = m.id) AND NOT EXISTS (SELECT 1 FROM world.brought WHERE model = m.id AND state = 'waiting'))
		ORDER BY array_position(ARRAY['waiting', 'in', 'out'], m.state), CASE WHEN m.state = 'waiting' THEN m.came END, m.came DESC, m.id OFFSET $3 LIMIT $4`, q.ID, q.Who, q.Skip, q.Most)
	if err != nil {
		return nil, err
	}
	names, out := map[string]string{}, make([]homes.Model, len(all))
	for i, r := range all {
		m := homes.Model{ID: r.ID, State: r.State, Who: or(r.Who), Came: r.Came, Faces: r.Faces, Bytes: r.Bytes, Home: or(r.Home), Lot: or(r.Lot), Credit: r.Credit}
		if m.By, err = s.nameOf(ctx, r.Who, names); err != nil {
			return nil, err
		}
		if r.Until != nil {
			m.Until = *r.Until
		}
		for k := range m.Size {
			m.Size[k] = geo.Round((r.High[k]-r.Low[k])*10) / 10
		}
		out[i] = m
	}
	return out, nil
}

// ModelFile is one of them, as it was brought, for as long as it is kept.
func (s *Service) ModelFile(ctx context.Context, id string) ([]byte, error) {
	m, ok, err := database.One[struct{ Body []byte }](ctx, s.db.Q(ctx), "SELECT body FROM world.models WHERE id = $1 AND length(body) > 0", id)
	if err != nil || !ok {
		return nil, cmp.Or(err, errNone)
	}
	return m.Body, nil
}

// Decide lets the street see a model, takes it out, or deletes the file of one that is out.
func (s *Service) Decide(ctx context.Context, by, id, state string) error {
	if err := s.decide(ctx, by, id, state, ""); err != nil {
		return err
	}
	s.live.Changed(ctx, live.World)
	return nil
}
