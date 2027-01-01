package house

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"

	"github.com/flagon-io/exoverse/internal/database"
)

// FurnitureOf is every way that somebody has saved to furnish one of their homes, or, without a home, those from before they had one.
func (s *Service) FurnitureOf(ctx context.Context, account, home string) (jsontext.Value, error) {
	return s.furnitureIn(ctx, within(account, home))
}
func (s *Service) furnitureIn(ctx context.Context, in inside) (jsontext.Value, error) {
	all, err := s.layoutsWhere(ctx, "WHERE "+here, in.of, in.home, in.lab)
	if err != nil {
		return nil, err
	}
	return json.Marshal(all)
}

// LabOf is what somebody has made of their lab, and what they have tried out for it.
func (s *Service) LabOf(ctx context.Context, account string) (jsontext.Value, error) {
	now, err := s.labOf(ctx, account)
	if err != nil {
		return nil, err
	}
	tried, err := s.furnitureIn(ctx, inside{of: account, lab: true})
	if err != nil {
		return nil, err
	}
	return json.Marshal(map[string]any{"changed": now, "tried_out": tried}, json.Deterministic(true))
}

// DevicesOf is what the devices in the home of somebody were left at.
func (s *Service) DevicesOf(ctx context.Context, account string) (jsontext.Value, error) {
	type device struct {
		ID    string         `json:"id"`
		State jsontext.Value `json:"state"`
	}
	all, err := database.All[device](ctx, s.db.Q(ctx), "SELECT id, state FROM house.devices WHERE account = $1 ORDER BY id", account)
	if err != nil {
		return nil, err
	}
	return json.Marshal(all)
}
