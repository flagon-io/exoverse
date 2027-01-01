package story

import (
	"context"
	"fmt"
	"net/http"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/web"
)

// Whoever pays says for what, with an id of their own. A receipt is kept for each, so a payment that is asked for twice, because an answer
// got lost on the way, is made once. Whatever is bought in another domain is paid first and handed over then; if that comes to nothing,
// the payment is undone, by the same id.

// receipts are kept for longer than anybody could still ask about one.
const receipts = "90 days"

type receipt struct {
	Account     string
	Change, Had int
	Paid        bool
	Undone      bool
}

func (s *Service) receipt(ctx context.Context, id, account string) (receipt, bool, error) {
	r, ok, err := database.One[receipt](ctx, s.db.Q(ctx), "SELECT account, change, had, paid, undone_at IS NOT NULL FROM story.receipts WHERE id = $1", id)
	if err == nil && ok && r.Account != account {
		err = web.Refuse(http.StatusConflict, "That is the receipt of somebody else")
	}
	return r, ok, err
}

// Pay gives somebody money, or takes it if there is less than nothing to give. It says how much they had, and whether that was enough. The
// same id is paid once, and gets the same answer again; one that was undone is not paid any more.
func (s *Service) Pay(ctx context.Context, id, account string, change int) (had int, ok bool, err error) {
	if id == "" {
		return 0, false, fmt.Errorf("story: a payment without an id")
	}
	return had, ok, s.db.Do(ctx, func(ctx context.Context) error {
		// whoever asks twice at the same time waits here for the first answer
		r, err := s.begin(ctx, account)
		if err != nil {
			return err
		}
		old, was, err := s.receipt(ctx, id, account)
		if err != nil {
			return err
		}
		if was {
			if old.Change != change && !old.Undone {
				return web.Refuse(http.StatusConflict, "That receipt is for something else")
			}
			had, ok = old.Had, old.Paid && !old.Undone
			return nil
		}
		had = r.Story.Cash
		if ok = had+change >= 0; ok && change != 0 {
			if err := s.purse(ctx, account, &r, change); err != nil {
				return err
			}
		}
		_, err = s.db.Q(ctx).Exec(ctx, "INSERT INTO story.receipts (id, account, change, had, paid) VALUES ($1, $2, $3, $4, $5)", id, account, change, had, ok)
		return err
	})
}

// Undo gives back what was taken by that id. If it hasn't come yet, it never will: whoever undoes something is done with it.
func (s *Service) Undo(ctx context.Context, id, account string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		r, there, err := s.read(ctx, account, " FOR UPDATE")
		if err != nil {
			return err
		}
		// it is written down first, which has a payment by the same id wait for this, or this for that
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO story.receipts (id, account, change, had, paid, undone_at) VALUES ($1, $2, 0, $3, false, now()) ON CONFLICT (id) DO NOTHING", id, account, r.Story.Cash); err != nil {
			return err
		}
		old, _, err := s.receipt(ctx, id, account)
		if err != nil || old.Undone {
			return err
		}
		if old.Change > 0 {
			return web.Refuse(http.StatusConflict, "What somebody was given is theirs")
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE story.receipts SET undone_at = now() WHERE id = $1", id); err != nil {
			return err
		}
		// whoever left has no purse to put it into
		if !old.Paid || !there {
			return nil
		}
		return s.purse(ctx, account, &r, -old.Change)
	})
}

func (s *Service) purse(ctx context.Context, account string, r *row, change int) error {
	r.Story.Cash += change
	if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE story.stories SET story = $2, updated_at = now() WHERE account = $1", account, r.Story); err != nil {
		return fmt.Errorf("story: %w", err)
	}
	return nil
}

// Tidy throws away receipts that nobody asks about any more.
func (s *Service) Tidy(ctx context.Context) error {
	_, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM story.receipts WHERE created_at < now() - $1::interval", receipts)
	return err
}
