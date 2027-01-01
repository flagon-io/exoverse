package world

import (
	"cmp"
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/database"
)

// Everything there is in here about somebody, for themselves. Their homes come one by one, as each can be large.

// aHouse is one of somebody's homes. File is the one that the Editor saves, in the open format, with nothing taken off; Standing is what
// is on their land as long as they haven't put that there. Lies says where: feet on a tile of the map, and degrees.
type aHouse struct {
	Name      string         `json:"name"`
	Lived     bool           `json:"lives_in_it"`
	Shown     bool           `json:"open_to_everybody"`
	Lies      *lies          `json:"stands_at"`
	Stood     jsontext.Value `json:"stood_at"`
	Off       []string       `json:"taken_off"`
	File      jsontext.Value `json:"file"`
	Standing  jsontext.Value `json:"standing,omitzero"`
	Created   time.Time      `json:"created"`
	Updated   time.Time      `json:"changed"`
	Versions  []aVersion     `json:"versions"`
	Furniture jsontext.Value `json:"furniture"`
}
type aVersion struct {
	Note      string         `json:"note"`
	At        time.Time      `json:"at"`
	File      jsontext.Value `json:"file"`
	Furniture jsontext.Value `json:"furniture"`
}
type lies struct {
	Tile string  `json:"tile"`
	X    float64 `json:"x"`
	Z    float64 `json:"z"`
	Turn float64 `json:"turn"`
}

// file is the form of a home, or its plan as long as its walls were never changed.
func file(sql string) string { return "coalesce((" + sql + ")->'form', " + sql + ")" }

// WholeHouse is all about one home of somebody.
func (s *Service) WholeHouse(ctx context.Context, who, id string) (jsontext.Value, error) {
	type row struct {
		Name             string
		Lived, Shown     bool
		Tile             *string
		X, Z, Turn       *float64
		Stood            jsontext.Value
		Off              []string
		File, Standing   jsontext.Value
		Created, Updated time.Time
	}
	r, ok, err := database.One[row](ctx, s.db.Q(ctx), `SELECT name, EXISTS (SELECT 1 FROM world.homes WHERE blueprint = b.id), open, tile, x, z, turn, stood, coalesce(ahead_off, off), `+file(drawnAs)+`,
		CASE WHEN ahead IS NOT NULL THEN `+file("coalesce(whole, data)")+` END, created_at, updated_at FROM world.blueprints b WHERE id = $1 AND account = $2`, id, who)
	if err != nil || !ok {
		return nil, cmp.Or(err, errNone)
	}
	h := aHouse{Name: r.Name, Lived: r.Lived, Shown: r.Shown, Stood: r.Stood, Off: r.Off, File: r.File, Standing: r.Standing, Created: r.Created, Updated: r.Updated}
	if r.Tile != nil && r.X != nil && r.Z != nil && r.Turn != nil {
		h.Lies = &lies{*r.Tile, *r.X, *r.Z, *r.Turn}
	}
	if h.Versions, err = database.All[aVersion](ctx, s.db.Q(ctx), "SELECT note, created_at, "+file("coalesce(whole, data)")+", furniture FROM world.versions WHERE blueprint = $1 ORDER BY n", id); err != nil {
		return nil, err
	}
	if h.Furniture, err = s.Inside.FurnitureOf(ctx, who, id); err != nil {
		return nil, err
	}
	return json.Marshal(h)
}

// whole is the rest: their land, whom they live with, and who has a key.
func (s *Service) whole(ctx context.Context, who string) (jsontext.Value, error) {
	type lot struct {
		Plot    string    `json:"lot"`
		Tile    string    `json:"tile"`
		Outline []Point   `json:"outline"`
		Claimed time.Time `json:"claimed"`
	}
	out, q := map[string]any{}, s.db.Q(ctx)
	lots, err := database.All[lot](ctx, q, "SELECT plot, tile, outline, created_at FROM world.claims WHERE account = $1 ORDER BY created_at, plot", who)
	if err != nil {
		return nil, err
	}
	out["land"] = lots
	for name, sql := range map[string]string{
		"lives_with":         "SELECT owner AS id FROM world.housemates WHERE account = $1",
		"housemates":         "SELECT account AS id FROM world.housemates WHERE owner = $1 ORDER BY created_at, account",
		"asked_to_move_in":   "SELECT account AS id FROM world.asked WHERE owner = $1 ORDER BY created_at, account",
		"asked_by":           "SELECT owner AS id FROM world.asked WHERE account = $1 ORDER BY created_at, owner",
		"has_keys_of":        "SELECT owner AS id FROM world.keys WHERE account = $1 ORDER BY created_at, owner",
		"gave_their_keys_to": "SELECT account AS id FROM world.keys WHERE owner = $1 ORDER BY created_at, account",
	} {
		all, err := s.asked(ctx, sql, who)
		if err != nil {
			return nil, err
		}
		names := make([]string, len(all))
		for i, a := range all {
			names[i] = a.Name
		}
		out[name] = names
	}
	type brought struct {
		Name   string         `json:"name"`
		Near   string         `json:"near,omitzero"`
		Lat    float64        `json:"lat"`
		Lon    float64        `json:"lon"`
		Turn   float64        `json:"turn"`
		Credit jsontext.Value `json:"credit"`
		State  string         `json:"state"`
		Why    string         `json:"why,omitzero"`
		Came   time.Time      `json:"brought"`
	}
	if out["buildings_brought"], err = database.All[brought](ctx, q, "SELECT name, near, lat, lon, turn, credit, state, why, came FROM world.brought WHERE who = $1 ORDER BY came", who); err != nil {
		return nil, err
	}
	bought, err := s.owned(ctx, who)
	if err != nil {
		return nil, err
	}
	out["bought_for_the_home"] = bought
	aside, ok, err := database.One[struct{ Aside accounts.Kept }](ctx, q, "SELECT aside FROM world.housemates WHERE account = $1", who)
	if err != nil {
		return nil, err
	}
	if ok {
		out["left_at_their_own_home"] = aside.Aside
	}
	if out["furniture_without_a_home"], err = s.Inside.FurnitureOf(ctx, who, ""); err != nil {
		return nil, err
	}
	if out["devices"], err = s.Inside.DevicesOf(ctx, who); err != nil {
		return nil, err
	}
	if out["lab"], err = s.Inside.LabOf(ctx, who); err != nil {
		return nil, err
	}
	return json.Marshal(out, json.Deterministic(true))
}
