package agent

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
)

// whole is every app that somebody has let in, for themselves, and nothing that an app comes in with.
func (s *Service) whole(ctx context.Context, account string) (jsontext.Value, error) {
	type app struct {
		Name    string     `json:"name"`
		Host    string     `json:"host"`
		May     []string   `json:"may"`
		Created time.Time  `json:"connected"`
		Seen    *time.Time `json:"last_seen"`
	}
	all, err := database.All[app](ctx, s.db.Q(ctx), "SELECT name, host, may, created_at, seen_at FROM agent.agents WHERE account = $1 ORDER BY created_at, id", account)
	if err != nil {
		return nil, err
	}
	return json.Marshal(map[string]any{"connected": all})
}
