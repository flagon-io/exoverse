package world

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"

	"github.com/flagon-io/exoverse/internal/calls"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/leaving"
	"github.com/flagon-io/exoverse/internal/owed"
)

// What homes and the other domains have to do with each other. What changes elsewhere because of something in here is owed: it happens
// right after what it belongs to has gone through, and in order for each player.

const (
	homeIs   = "say where somebody lives"
	resettle = "resettle somebody"
	uninvite = "end invitations"
)

type homed struct {
	ID   string  `json:"id"`
	Home *string `json:"home"`
}
type around struct {
	ID   string        `json:"id"`
	Kept accounts.Kept `json:"kept"`
}

func (s *Service) promises() {
	s.owes.To(tellAdmins, s.told)
	s.owes.To(homeIs, func(ctx context.Context, raw jsontext.Value) error {
		var in homed
		if err := json.Unmarshal(raw, &in); err != nil {
			return err
		}
		return s.who.SetHome(ctx, in.ID, in.Home)
	})
	s.owes.To(resettle, func(ctx context.Context, raw jsontext.Value) error {
		var in around
		if err := json.Unmarshal(raw, &in); err != nil {
			return err
		}
		return s.who.Resettle(ctx, in.ID, in.Kept)
	})
	s.owes.To(uninvite, func(ctx context.Context, raw jsontext.Value) error {
		var of string
		if err := json.Unmarshal(raw, &of); err != nil {
			return err
		}
		return s.who.Uninvite(ctx, of)
	})
}

// livesAt says where somebody lives from now on: the id of a lot, or accounts.House, or nowhere.
func (s *Service) livesAt(ctx context.Context, who string, home *string) error {
	return s.owes.Owe(ctx, owed.Debt{Account: who, What: homeIs, Body: homed{who, home}})
}
func (s *Service) livesInHouse(ctx context.Context, who string) error {
	house := accounts.House
	return s.livesAt(ctx, who, &house)
}

// resettled puts something around the front door of somebody in the place of what they had there.
func (s *Service) resettled(ctx context.Context, who string, kept accounts.Kept) error {
	return s.owes.Owe(ctx, owed.Debt{Account: who, What: resettle, Body: around{who, kept}})
}
func (s *Service) uninvited(ctx context.Context, of string) error {
	return s.owes.Owe(ctx, owed.Debt{Account: of, What: uninvite, Body: of})
}

// Desk is where the other domains ask. now: what the devices in the home of somebody do.
func (s *Service) Desk(now func(ctx context.Context, who string) (jsontext.Value, error)) *calls.Desk {
	d := calls.NewDesk("homes")
	homes.Answer(d, s, now)
	leaving.Answer(d, "homes", func(ctx context.Context, id string) error {
		return s.db.Do(ctx, func(ctx context.Context) error {
			if err := s.leave(ctx, id); err != nil {
				return err
			}
			return s.Inside.Leave(ctx, id)
		})
	})
	leaving.AnswerWhole(d, "homes", s.whole)
	return d
}
