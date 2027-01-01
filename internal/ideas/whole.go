package ideas

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
)

// whole is every idea that somebody has sent, for themselves.
func (s *Service) whole(ctx context.Context, account string) (jsontext.Value, error) {
	type sent struct {
		Place string    `json:"place"`
		Idea  string    `json:"idea"`
		At    time.Time `json:"at"`
	}
	all, err := database.All[sent](ctx, s.db.Q(ctx), "SELECT place, idea, created_at FROM ideas.ideas WHERE account = $1 ORDER BY id", account)
	if err != nil {
		return nil, err
	}
	return json.Marshal(map[string]any{"sent": all})
}
