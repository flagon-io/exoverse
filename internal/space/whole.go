package space

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
)

// whole is everything there is in here about somebody, for themselves.
func (s *Service) whole(ctx context.Context, account string) (jsontext.Value, error) {
	type outpost struct {
		Site    string         `json:"site"`
		On      string         `json:"on"`
		Lat     float64        `json:"lat"`
		Lon     float64        `json:"lon"`
		Name    string         `json:"name"`
		X       float64        `json:"x"`
		Z       float64        `json:"z"`
		Modules jsontext.Value `json:"modules"`
		Created time.Time      `json:"created"`
	}
	type find struct {
		ID string    `json:"id"`
		At time.Time `json:"at"`
	}
	outposts, err := database.All[outpost](ctx, s.db.Q(ctx), "SELECT site, body, lat, lon, name, x, z, modules, created_at FROM space.outposts WHERE account = $1 ORDER BY created_at, site", account)
	if err != nil {
		return nil, err
	}
	finds, err := database.All[find](ctx, s.db.Q(ctx), "SELECT id, created_at FROM space.finds WHERE account = $1 ORDER BY created_at, id", account)
	if err != nil {
		return nil, err
	}
	return json.Marshal(map[string]any{"outposts": outposts, "finds": finds}, json.Deterministic(true))
}
