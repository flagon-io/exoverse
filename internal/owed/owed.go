// Package owed keeps the promises between domains. They share no transaction, so whoever changes something of their own, and wants
// something done elsewhere because of it, writes that down in the same go. It is done right after, and if something comes in between, a
// worker does it later. So it can happen twice, and whatever is asked for this way has to mean the same the second time.
package owed

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"log/slog"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/telemetry"
	"github.com/flagon-io/exoverse/internal/web"
)

const (
	// lease is how long one of them belongs to whoever began with it. A call gives up long before that.
	lease = time.Minute
	// longest is what lies between two tries at most.
	longest = time.Hour
	// breath is what lies between two looks at least.
	breath = time.Second
)

// Do makes a call that was owed.
type Do func(ctx context.Context, body jsontext.Value) error

// Book is what one domain owes the others. The table is its own.
type Book struct {
	db    *database.DB
	table string
	log   *slog.Logger
	calls map[string]Do
	purse Purse

	mu sync.Mutex
	// next is when to look again, or nothing while nothing is owed as far as this server knows. bell says that it changed.
	next time.Time
	bell chan struct{}
}

// New opens the book of a domain. calls are all there can be in it.
func New(db *database.DB, table string, log *slog.Logger) *Book {
	return &Book{db: db, table: table, log: log, calls: map[string]Do{}, bell: make(chan struct{}, 1)}
}

// To says how a call is made. All of them are known before the first one is owed.
func (b *Book) To(what string, do Do) { b.calls[what] = do }

// Debt is one call that is owed.
type Debt struct {
	// ID is a new one, if it is empty.
	ID string
	// Account is whom it is for: when they go for good, so does this.
	Account string
	// About keeps those about the same thing in order. Without it that is the account.
	About string
	What  string
	Body  any
	// In is how long it can wait: for what is only to happen if nobody takes it back before then.
	In time.Duration
}

// Owe writes one down, within the transaction it belongs to, and has it done right after that.
func (b *Book) Owe(ctx context.Context, d Debt) error {
	if _, ok := b.calls[d.What]; !ok {
		return fmt.Errorf("owed: nobody knows how to %s", d.What)
	}
	if d.ID == "" {
		d.ID = secret.ID()
	}
	if d.About == "" {
		d.About = d.Account
	}
	raw, err := json.Marshal(d.Body)
	if err != nil {
		return err
	}
	if _, err := b.db.Q(ctx).Exec(ctx, "INSERT INTO "+b.table+" (id, account, about, what, body, due_at) VALUES ($1, $2, $3, $4, $5, now() + $6::interval)", d.ID, d.Account, d.About, d.What, jsontext.Value(raw), d.In); err != nil {
		return fmt.Errorf("owed: %w", err)
	}
	b.db.After(ctx, func(ctx context.Context) {
		if d.In > 0 {
			b.look(d.In)
			return
		}
		b.settle(ctx, d.About)
	})
	return nil
}

// Drop takes one back that was to wait. False: somebody has begun with it, or it is done.
func (b *Book) Drop(ctx context.Context, id string) (bool, error) {
	t, err := b.db.Q(ctx).Exec(ctx, "DELETE FROM "+b.table+" WHERE id = $1 AND tries = 0", id)
	return t.RowsAffected() > 0, err
}

// Now has one that was to wait done at once.
func (b *Book) Now(ctx context.Context, id string) {
	b.db.After(ctx, func(ctx context.Context) {
		ctx = context.WithoutCancel(ctx)
		d, ok, err := database.One[struct{ About string }](ctx, b.db.Q(ctx), "UPDATE "+b.table+" SET due_at = now() WHERE id = $1 AND tries = 0 RETURNING about", id)
		if err != nil {
			b.log.Warn("something owed has to wait", "error", web.Kind(err))
			b.look(lease)
		}
		if ok {
			b.settle(ctx, d.About)
		}
	})
}

// Forget drops what is owed about somebody who left, and Clear all there is.
func (b *Book) Forget(ctx context.Context, account string) error {
	_, err := b.db.Q(ctx).Exec(ctx, "DELETE FROM "+b.table+" WHERE account = $1", account)
	return err
}
func (b *Book) Clear(ctx context.Context) error {
	_, err := b.db.Q(ctx).Exec(ctx, "DELETE FROM "+b.table)
	return err
}

type due struct {
	ID, What string
	Body     jsontext.Value
	Tries    int
}

// settle does everything that is due about one thing, or about anything at all, until one of them can't be done.
func (b *Book) settle(ctx context.Context, about string) {
	ctx = context.WithoutCancel(ctx) // it is owed, whether or not somebody still waits for the answer
	for {
		more, err := b.one(ctx, about)
		if err != nil {
			b.log.Warn("something owed has to wait", "error", web.Kind(err))
			if about != "" { // or else Work is at it already
				b.look(breath)
			}
		}
		if !more {
			return
		}
	}
}

// one does the first of them. Only the oldest about a thing can be taken, so that a late one never undoes what came after it; and whoever
// has it has it alone, so several servers can be at it.
func (b *Book) one(ctx context.Context, about string) (more bool, err error) {
	d, ok, err := database.One[due](ctx, b.db.Q(ctx), "UPDATE "+b.table+` SET tries = tries + 1, due_at = now() + $2::interval WHERE id = (
			SELECT o.id FROM `+b.table+` o WHERE ($1 = '' OR o.about = $1) AND o.due_at <= now() AND NOT EXISTS (SELECT 1 FROM `+b.table+` e WHERE e.about = o.about AND e.n < o.n)
			ORDER BY o.due_at, o.n LIMIT 1 FOR UPDATE SKIP LOCKED)
		RETURNING id, what, body, tries`, about, lease)
	if err != nil || !ok {
		return false, err
	}
	ctx, done := telemetry.Work(ctx, "owed "+d.What)
	defer func() { done(err) }()
	do, known := b.calls[d.What]
	if !known {
		err = web.Broke("nobody knows how to do it", nil)
	} else {
		err = do(ctx, d.Body)
	}
	if err != nil && !web.IsRefused(err) {
		wait := pause(d.Tries)
		if _, e := b.db.Q(ctx).Exec(ctx, "UPDATE "+b.table+" SET due_at = now() + $2::interval WHERE id = $1", d.ID, wait); e != nil {
			return false, e
		}
		return about == "", web.Broke(d.What, err)
	}
	if err != nil {
		// a no stays a no. What was refused can say who somebody is, so it isn't written down
		b.log.Warn("something owed was refused", "what", d.What)
	}
	_, err = b.db.Q(ctx).Exec(ctx, "DELETE FROM "+b.table+" WHERE id = $1", d.ID)
	return err == nil, err
}

// look has Work look again after a while, or before that if it was going to anyway.
func (b *Book) look(in time.Duration) {
	at := time.Now().Add(in)
	b.mu.Lock()
	defer b.mu.Unlock()
	if !b.next.IsZero() && b.next.Before(at) {
		return
	}
	b.next = at
	select {
	case b.bell <- struct{}{}:
	default: // it rings already
	}
}

// Look has Work look right away: somebody else may have left something.
func (b *Book) Look() { b.look(0) }

// Work does what was left, until the context is over. It looks as it starts, and from then on only while something is left, at the time
// that it is due: a database that nobody uses is to be left alone. What another server left behind as it stopped is found by Look.
func (b *Book) Work(ctx context.Context) {
	b.look(0)
	for bad := 0; ; {
		b.mu.Lock()
		next := b.next
		b.mu.Unlock()
		var due <-chan time.Time
		if !next.IsZero() {
			due = time.After(time.Until(next))
		}
		select {
		case <-ctx.Done():
			return
		case <-b.bell:
			continue
		case <-due:
		}
		b.mu.Lock()
		b.next = time.Time{}
		b.mu.Unlock()
		in, some, err := b.left(ctx)
		if err == nil && some && in <= 0 {
			b.Settle(ctx)
			in, some, err = b.left(ctx)
		}
		if err != nil {
			bad++
			if ctx.Err() == nil {
				b.log.Warn("nobody knows what is owed", "error", web.Kind(err))
			}
			b.look(pause(bad))
			continue
		}
		bad = 0
		if some {
			b.look(max(in, breath))
		}
	}
}

// pause is how long to wait after something went wrong so many times.
func pause(times int) time.Duration { return min(longest, breath<<min(times, 12)) }

// left says when the first of them is due, if there is any. Those behind another one wait for that.
func (b *Book) left(ctx context.Context) (in time.Duration, some bool, err error) {
	d, _, err := database.One[struct{ In *float64 }](ctx, b.db.Q(ctx), "SELECT extract(epoch FROM min(o.due_at) - now())::float8 FROM "+b.table+" o WHERE NOT EXISTS (SELECT 1 FROM "+b.table+" e WHERE e.about = o.about AND e.n < o.n)")
	if err != nil || d.In == nil {
		return 0, false, err
	}
	return time.Duration(*d.In * float64(time.Second)), true, nil
}

// Settle does everything that is due by now.
func (b *Book) Settle(ctx context.Context) { b.settle(ctx, "") }
