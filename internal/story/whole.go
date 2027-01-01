package story

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
)

// whole is everything there is in here about somebody, for themselves: how far they are, and what was paid.
func (s *Service) whole(ctx context.Context, account string) (jsontext.Value, error) {
	type receipt struct {
		Change int64      `json:"change"`
		Paid   bool       `json:"paid"`
		Undone *time.Time `json:"undone,omitzero"`
		At     time.Time  `json:"at"`
	}
	now, err := s.Of(ctx, account)
	if err != nil {
		return nil, err
	}
	receipts, err := database.All[receipt](ctx, s.db.Q(ctx), "SELECT change, paid, undone_at, created_at FROM story.receipts WHERE account = $1 ORDER BY created_at, id", account)
	if err != nil {
		return nil, err
	}
	return json.Marshal(map[string]any{"now": now, "payments": receipts}, json.Deterministic(true))
}
