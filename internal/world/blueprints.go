package world

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"math"
	"net/http"
	"os"
	"slices"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/form"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// Blueprint is that of a house. It stands in the world once it is put in the place of a house on the map. Craft: it was built in the
// game and can be changed there.
type Blueprint struct {
	ID     string  `json:"id"`
	Name   string  `json:"name"`
	Who    *string `json:"who"`
	Placed bool    `json:"placed"`
	Craft  bool    `json:"craft"`
	// Home: they live in it, and their world is laid out from it.
	Home bool `json:"home,omitzero"`
	// At is where it stands, by steps from the home's tile, and Turn which way it is turned.
	At   *Where   `json:"at,omitzero"`
	Turn *float64 `json:"turn,omitzero"`
	// What follows only its owner gets to know. Ahead: something was changed that isn't on their land yet. Size is how wide and deep the
	// house is, in feet, and Floors how many it has over the ground.
	Revision int        `json:"revision,omitzero"`
	Off      []string   `json:"off,omitzero"`
	Ahead    bool       `json:"ahead,omitzero"`
	Size     [2]float64 `json:"size,omitzero"`
	Floors   int        `json:"floors,omitzero"`
	// By is who built it, by their name. Empty for a starter home, and once they are gone.
	By string `json:"by,omitzero"`
	// Credit is whose work it is, where it wasn't begun in the game.
	Credit  homes.Credit `json:"credit,omitzero"`
	Updated int64        `json:"updated,omitzero"`
	// Address is the lot they mean it for.
	Address string `json:"address,omitzero"`
	// Barred: an admin took it off the street, and why, if they said so.
	Barred *string `json:"barred,omitzero"`
}

// Lot is a house on a tile: where on that tile it stands, and whose it is.
type Lot struct {
	ID      string  `json:"id"`
	Spot    Spot    `json:"spot"`
	Who     *string `json:"who"`
	Outline []Point `json:"outline"`
	// Built is how often it was changed where it stands, so that a browser knows that it has to draw it again.
	Built int `json:"built,omitzero"`
	// Mark is another one after every change of it, for a browser that keeps its plan.
	Mark string `json:"mark,omitzero"`
	// Shut: whoever asks sees it from outside, and is told no more of it (outside.go).
	Shut bool `json:"shut,omitzero"`
	// Made is whose work it is, if it stands there and nobody lives in it (unclaimed.go).
	Made *homes.Made `json:"made,omitzero"`
	// Before is what the map has there: it stands in until the browser has built the home.
	Before []land.Building `json:"before,omitempty"`
	// door is where one stands in front of it, on the tile, and the way one looks then.
	door Point
	yaw  float64
	// open: everybody may see the inside.
	open bool
	// fences are those that whoever lives there drew, on the tile.
	fences [][]Point
	// paved is its driveway, on the tile, and garages are where one goes on straight to the street (paved.go).
	paved   [][]Point
	garages []garage
	// builder is who built it, and credit whose work it is.
	builder *string
	credit  homes.Credit
}

// place is a spot on a tile, for a house to stand on, as it lies on the map.
type place struct {
	tile Tile
	spot Spot
	left *spared // what has no room there
	over *strays // how far it stood over the line, if it doesn't stand there any more
}

var (
	errNone  = web.Refuse(http.StatusNotFound, "No such blueprint")
	errOther = web.Refuse(http.StatusForbidden, "That house belongs to someone else")
)

// turned is a spot on a tile as it lies on the map, for whoever has the map turned; north is the way back.
func turned(s Spot, by float64) Spot {
	p := geo.Turned(0, 0, by, Point{s.X, s.Z})
	return Spot{X: p[0], Z: p[1], Turn: s.Turn + by}
}
func north(s Spot, by float64) Spot { return turned(s, -by) }

// Blueprints are those of whoever asks.
func (s *Service) Blueprints(ctx context.Context) ([]Blueprint, error) {
	type row struct {
		ID, Name   string
		Who, Tile  *string
		X, Z, Turn *float64
		Craft      bool
		Home       bool
		Revision   int
		Off        []string
		Ahead      bool
		House      []Point
		Up         bool
		Updated    time.Time
		Builder    *string
		Credit     homes.Credit
		Address    string
		Barred     *string
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), `SELECT id, name, account, tile, x, z, turn, coalesce(ahead, data) ? 'craft', EXISTS (SELECT 1 FROM world.homes WHERE blueprint = b.id), revision, coalesce(ahead_off, off), ahead IS NOT NULL,
		data->'site'->'house', jsonb_array_length(coalesce(data->'house'->'zones'->'up', '[]')) > 0, updated_at, builder, credit, address, barred FROM world.blueprints b WHERE account = $1 ORDER BY created_at, id`, accounts.Asking(ctx))
	if err != nil {
		return nil, err
	}
	a, err := s.Anchor(ctx)
	if err != nil {
		return nil, err
	}
	out, names := make([]Blueprint, len(all)), map[string]string{}
	for i, r := range all {
		out[i] = Blueprint{ID: r.ID, Name: r.Name, Who: r.Who, Placed: r.Tile != nil, Craft: r.Craft, Home: r.Home, Revision: r.Revision, Off: r.Off, Ahead: r.Ahead, Updated: database.Ms(r.Updated), Floors: 1, Size: extent(r.House), Credit: r.Credit, Address: r.Address, Barred: r.Barred}
		if r.Up {
			out[i].Floors = 2
		}
		if out[i].By, err = s.nameOf(ctx, r.Builder, names); err != nil {
			return nil, err
		}
		if r.Tile == nil || a == nil || r.ID == a.id {
			continue
		}
		if t, ok := geo.ParseTile(*r.Tile); ok {
			e, so := tileOf(*a).Steps(t)
			at := turned(Spot{X: *r.X, Z: *r.Z, Turn: *r.Turn}, a.Turn)
			out[i].At, out[i].Turn = &Where{E: e, S: so, X: at.X, Z: at.Z}, &at.Turn
		}
	}
	return out, nil
}

// nameOf is how somebody is called, or empty for nobody. known: those that were asked for already.
func (s *Service) nameOf(ctx context.Context, id *string, known map[string]string) (string, error) {
	if id == nil {
		return "", nil
	}
	if name, ok := known[*id]; ok {
		return name, nil
	}
	a, err := s.who.Get(ctx, *id)
	if err != nil || a == nil {
		return "", err
	}
	known[*id] = a.Name
	return a.Name, nil
}

// madeBy is who built a house and whose work it is. Whether whoever asks may know is for the caller to see to.
func (s *Service) madeBy(ctx context.Context, id string) (m homes.Made, err error) {
	type row struct {
		Builder *string
		Credit  homes.Credit
	}
	r, _, err := database.One[row](ctx, s.db.Q(ctx), "SELECT builder, credit FROM world.blueprints WHERE id = $1", id)
	if err != nil {
		return m, err
	}
	m.Credit = r.Credit
	m.By, err = s.nameOf(ctx, r.Builder, map[string]string{})
	return m, err
}

// credits writes down whose work a home is.
func (s *Service) credits(ctx context.Context, id string, c homes.Credit) error {
	raw, err := json.Marshal(c)
	if err != nil {
		return err
	}
	_, err = s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET credit = $2::text::jsonb WHERE id = $1", id, string(raw))
	return err
}

// extent is how wide and deep an outline is.
func extent(q []Point) [2]float64 {
	x0, x1, z0, z1 := math.Inf(1), math.Inf(-1), math.Inf(1), math.Inf(-1)
	for _, p := range q {
		x0, x1, z0, z1 = min(x0, p[0]), max(x1, p[0]), min(z0, p[1]), max(z1, p[1])
	}
	if len(q) == 0 {
		return [2]float64{}
	}
	return [2]float64{x1 - x0, z1 - z0}
}

// Blueprint is all of one, as it stands or would stand. What it was made of is only for whoever works on it.
func (s *Service) Blueprint(ctx context.Context, id string) (jsontext.Value, error) {
	type row struct{ Data jsontext.Value }
	r, ok, err := database.One[row](ctx, s.db.Q(ctx), "SELECT data - 'form' FROM world.blueprints WHERE id = $1", id)
	if err == nil && !ok {
		err = errNone
	}
	return r.Data, err
}

// standing is one the way it stands on its lot, without what has no room there.
func (s *Service) standing(ctx context.Context, id string) (jsontext.Value, error) {
	raw, err := s.Blueprint(ctx, id)
	if err != nil {
		return nil, err
	}
	r, _, err := database.One[struct{ Spared *spared }](ctx, s.db.Q(ctx), "SELECT spared FROM world.blueprints WHERE id = $1 AND tile IS NOT NULL", id)
	if err != nil {
		return nil, err
	}
	return r.Spared.off(raw)
}

// maySee refuses the inside of a house to whoever has no business there.
func (s *Service) maySee(ctx context.Context, id, who string) error {
	var may bool
	err := s.db.Q(ctx).QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM world.blueprints WHERE id = $1 AND (open AND tile IS NOT NULL OR account = $2 OR id IN ("+unlocked+"$2)))", id, who).Scan(&may)
	if err != nil || may {
		return err
	}
	// an admin gets into every home, but not into drafts
	runs, err := s.runs(ctx, who)
	if err == nil && runs {
		err = s.db.Q(ctx).QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM world.blueprints WHERE id = $1 AND tile IS NOT NULL AND (account IS NULL OR id IN (SELECT blueprint FROM world.homes)))", id).Scan(&may)
	}
	if err == nil && !may {
		err = errNone
	}
	return err
}

// facade is a home from outside, and the model that it names, if any.
type facade struct{ out, model jsontext.Value }

// fromOutside is a home the way everybody sees it from the street. Working that out takes a while, and all who pass by ask for the same.
func (s *Service) fromOutside(ctx context.Context, id string) (jsontext.Value, error) {
	r, ok, err := database.One[struct{ Version string }](ctx, s.db.Q(ctx), "SELECT xmin::text FROM world.blueprints WHERE id = $1 AND tile IS NOT NULL", id)
	if err != nil {
		return nil, err
	}
	if !ok {
		return nil, errNone
	}
	f, err := s.facades.of(id+" "+r.Version, func() (f facade, err error) {
		raw, err := s.standing(ctx, id)
		if err != nil {
			return f, err
		}
		if f.model, err = named(raw); err != nil {
			return f, err
		}
		f.out, err = outside(raw)
		return f, err
	})
	if err != nil || f.model == nil {
		return f.out, err
	}
	// a model goes with it once an admin had a look
	if state, err := s.stateOf(ctx, f.model); err != nil || state != letIn {
		return f.out, err
	}
	var all map[string]jsontext.Value
	if err := json.Unmarshal(f.out, &all); err != nil {
		return nil, err
	}
	house := as[map[string]jsontext.Value](all["house"])
	house["model"] = f.model
	all["house"] = to(house)
	return to(all), nil
}

// street is what a street has to know of a home. The database takes it out of the file whenever that changes (world.street in the tables).
type street struct {
	House   []Point      `json:"house"`
	Start   [3]float64   `json:"start"`
	Fencing []form.Fence `json:"fencing"`
	Fences  [][]Point    `json:"fences"`
	Apron   []Point      `json:"apron"`
	Walks   []walk       `json:"walks"`
	Spans   [][]float64  `json:"spans"`
	Shed    []Point      `json:"shed"`
	More    [][]Point    `json:"more"`
}

// lotsOn are the houses that were built on a tile, for whoever has the map turned by so much.
func (s *Service) lotsOn(ctx context.Context, t Tile, by float64) ([]Lot, error) {
	all, err := s.lotsOf(ctx, []Tile{t}, func(Tile) float64 { return by })
	return all[t], err
}

// release is another one for every build of the server, which may show a home otherwise than the one before.
var release = sync.OnceValue(func() string {
	name, err := os.Executable()
	if err != nil {
		return ""
	}
	f, err := os.Stat(name)
	if err != nil {
		return ""
	}
	return fmt.Sprint(f.Size(), f.ModTime().Unix())
})

// lotsOf are those on several tiles, asked for in one go. by: how far the map of each is turned.
func (s *Service) lotsOf(ctx context.Context, tiles []Tile, by func(Tile) float64) (map[Tile][]Lot, error) {
	type row struct {
		ID, Tile   string
		Who        *string
		X, Z, Turn float64
		Open       bool
		Street     street
		Spared     *spared
		Built      int
		Builder    *string
		Credit     homes.Credit
		Version    string
	}
	names := make([]string, len(tiles))
	for i, t := range tiles {
		names[i] = t.String()
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), "SELECT id, tile, account, x, z, turn, open, street, spared, built, builder, credit, xmin::text AS version FROM world.blueprints WHERE tile = ANY($1) ORDER BY created_at, id", names)
	if err != nil {
		return nil, err
	}
	out := map[Tile][]Lot{}
	for _, r := range all {
		t := tiles[slices.Index(names, r.Tile)]
		at, on := turned(Spot{X: r.X, Z: r.Z, Turn: r.Turn}, by(t)), r.Street
		l := Lot{ID: r.ID, Who: r.Who, Built: r.Built, Mark: secret.Hash(r.ID + " " + r.Version + " " + release())[:12], Spot: at, Outline: geo.Map(on.House, at.Put), door: at.Put(Point{on.Start[0], on.Start[1]}), yaw: on.Start[2] - at.Turn, open: r.Open, builder: r.Builder, credit: r.Credit}
		for _, f := range r.Spared.left(on.Fencing) {
			l.fences = append(l.fences, geo.Map(f.Path, at.Put))
		}
		if r.Spared != nil && r.Spared.Bare {
			on.Apron, on.Walks = nil, nil
		}
		drawn, doors := drives(on.Apron, on.Walks, on.Spans, append([][]Point{on.House, on.Shed}, on.More...))
		for _, q := range drawn {
			l.paved = append(l.paved, geo.Map(q, at.Put))
		}
		for _, g := range doors {
			l.garages = append(l.garages, garage{at.Put(g[0]), at.Put(g[1])})
		}
		out[t] = append(out[t], l)
	}
	return out, nil
}

// owner is whose a house is, if anybody's.
func (s *Service) mustOwn(ctx context.Context, id, who string) error {
	type row struct{ Who *string }
	r, ok, err := database.One[row](ctx, s.db.Q(ctx), "SELECT account FROM world.blueprints WHERE id = $1", id)
	switch {
	case err != nil:
		return err
	case !ok:
		return errNone
	case r.Who == nil || *r.Who != who:
		return errOther
	}
	return nil
}

// plan is what the server has to know of a blueprint.
type plan struct {
	Name string `json:"name"`
	Site struct {
		House []Point `json:"house"`
	} `json:"site"`
	House struct {
		Levels  map[string]float64 `json:"levels"`
		Flights [][]jsontext.Value `json:"flights"`
		// Zones are the rooms of each floor: their outline, how high they are, and their ceiling.
		Zones map[string][][]jsontext.Value `json:"zones"`
		// Steps are those outside: their area, which way they go, how many there are, and from where to where.
		Steps [][]jsontext.Value `json:"steps"`
	} `json:"house"`
	Craft jsontext.Value `json:"craft"`
}

// read looks at what the check can't see: whether a house comes out of it.
func read(raw []byte) (*plan, error) {
	p := &plan{}
	no := func(why string) error {
		return web.Refuse(http.StatusUnprocessableEntity, "No house can be built from this: %s", why)
	}
	if err := json.Unmarshal(raw, p); err != nil {
		return nil, no(err.Error())
	}
	if len(p.Site.House) < 3 {
		return nil, no("it has no outline")
	}
	for _, f := range p.House.Flights {
		// area, from, start, to, end: the levels it goes between have to be there
		for _, i := range []int{3, 5} {
			var name string
			if len(f) <= i || json.Unmarshal(f[i], &name) != nil {
				return nil, no("a flight of stairs doesn't say where it goes")
			}
			if _, ok := p.House.Levels[name]; !ok {
				return nil, no(fmt.Sprintf("stairs go to %q, and there is no such level", name))
			}
		}
	}
	if p.landless() {
		return nil, web.Refuse(http.StatusUnprocessableEntity, "This is one floor of a building, with no ground of its own. Your neighbor comes through the yard, so an apartment can’t be used.")
	}
	return p, nil
}

// landless says whether all of it is up in the air, with no steps from the ground: a flat, and nowhere to dig a way down. Whoever draws
// one on the ground gets away with it. The page asks the same (landless in web/play/src/rules/home/needs.ts).
func (p *plan) landless() bool {
	const high = 6 // feet over the ground in front of it
	number := func(of []jsontext.Value, i int) float64 {
		var n float64
		if len(of) <= i || json.Unmarshal(of[i], &n) != nil {
			return 0
		}
		return n
	}
	rooms := 0
	for _, floor := range p.House.Zones {
		for _, z := range floor {
			if number(z, 1) <= high {
				return false
			}
			rooms++
		}
	}
	return rooms > 0 && !slices.ContainsFunc(p.House.Steps, func(s []jsontext.Value) bool { return number(s, 3) < high })
}

// AddBlueprint takes in a new one, which stands nowhere yet. Whoever it is for has built it.
func (s *Service) AddBlueprint(ctx context.Context, raw jsontext.Value, who *string) (*Blueprint, error) {
	p, err := read(raw)
	if err != nil {
		return nil, err
	}
	b := &Blueprint{ID: secret.ID(), Name: p.Name, Who: who, Craft: p.Craft != nil}
	came, err := content.CountPriced(raw, nil)
	if err != nil {
		return nil, err
	}
	_, err = s.db.Q(ctx).Exec(ctx, "INSERT INTO world.blueprints (id, name, data, account, builder, came) VALUES ($1, $2, $3, $4, $4, $5)", b.ID, b.Name, raw, who, came)
	return b, err
}

// put stands one somewhere, or takes it out of the world with nil.
func (s *Service) put(ctx context.Context, id string, to *place) error {
	var tile *string
	var x, z, turn *float64
	var left *spared
	if to != nil {
		left = to.left
		name := to.tile.String()
		tile, x, z, turn = &name, &to.spot.X, &to.spot.Z, &to.spot.Turn
	}
	t, err := s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET tile = $2, x = $3, z = $4, turn = $5, spared = $6 WHERE id = $1", id, tile, x, z, turn, left)
	if err == nil && t.RowsAffected() == 0 {
		err = errNone
	}
	return err
}
func (s *Service) removeBlueprint(ctx context.Context, id string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		on, ok, err := database.One[struct{ Name string }](ctx, s.db.Q(ctx), "SELECT name FROM world.blueprints WHERE based = $1 AND id <> $1 LIMIT 1", id)
		if err != nil {
			return err
		}
		if ok {
			return web.Refuse(http.StatusConflict, "“%s” is built on a copy of this home and needs it. Delete that first", on.Name)
		}
		t, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM world.blueprints WHERE id = $1", id)
		if err == nil && t.RowsAffected() == 0 {
			err = errNone
		}
		if err != nil {
			return err
		}
		return s.Inside.Clear(ctx, id)
	})
}
