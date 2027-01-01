// Package calls is how one domain asks another. Each call has a type for what goes in and one for what comes back, and travels in one of
// two ways: to a desk in the same program, or over the network to a program that has it. Both ways do the same, so that nothing works in
// the one and breaks in the other: who is asking crosses over, and the number of the request and its trace, and nothing else of the context; whatever
// changes something can't be asked for within a transaction; and a call takes only so long. What only a network needs, like trying again,
// is only there.
package calls

import (
	"context"
	"fmt"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/telemetry"
	"github.com/flagon-io/exoverse/internal/web"
)

// None is for a call that needs nothing, or has nothing to say.
type None struct{}

type kind int

const (
	reads kind = iota // changes nothing
	again             // changes something, and asked twice it is as if it had been asked once
	once
)

// patience is how long a call may take, with everything that is tried again.
const patience = 5 * time.Second

// Call is one thing that a domain can be asked for. Its name begins with that of the domain.
type Call[In, Out any] struct {
	name string
	kind kind
	most time.Duration
}

// Reading is a call that changes nothing.
func Reading[In, Out any](name string) Call[In, Out] { return Call[In, Out]{name, reads, patience} }

// Again is one that changes something, and may be asked twice.
func Again[In, Out any](name string) Call[In, Out] { return Call[In, Out]{name, again, patience} }

// Once is one that must not be asked twice: if the answer is lost, nobody knows whether it was done.
func Once[In, Out any](name string) Call[In, Out] { return Call[In, Out]{name, once, patience} }

// Within is the same call with more or less time for it.
func (c Call[In, Out]) Within(most time.Duration) Call[In, Out] { c.most = most; return c }

// Desk is where a domain answers. Everything it can be asked for is known before the first question comes.
type Desk struct {
	domain string
	all    map[string]answer
}
type answer struct {
	here func(ctx context.Context, in any) (any, error)
	raw  func(ctx context.Context, in []byte) ([]byte, error)
	most time.Duration
}

// NewDesk is the desk of a domain.
func NewDesk(domain string) *Desk { return &Desk{domain, map[string]answer{}} }

// Answer says who answers a call.
func Answer[In, Out any](d *Desk, c Call[In, Out], do func(ctx context.Context, in In) (Out, error)) {
	if _, there := d.all[c.name]; there {
		panic("calls: two answers to " + c.name)
	}
	d.all[c.name] = answer{
		here: func(ctx context.Context, in any) (any, error) { return do(ctx, in.(In)) },
		raw: func(ctx context.Context, raw []byte) ([]byte, error) {
			var in In
			if err := unmarshal(raw, &in); err != nil {
				return nil, fmt.Errorf("%w: %w", errShape, err)
			}
			out, err := do(ctx, in)
			if err != nil {
				return nil, err
			}
			return marshal(out)
		},
		most: c.most,
	}
}

// Way leads to a domain: to its desk here, or to a program elsewhere.
type Way struct {
	desk *Desk
	line *line
}

// Here is the way to a desk in the same program.
func Here(d *Desk) Way { return Way{desk: d} }

// ErrWithin is for whoever asks for a change elsewhere in the middle of one of their own. If theirs failed after that, the other one would
// have happened all the same: write down that it is owed instead (package owed).
var ErrWithin = web.Broke("a change in another domain within a transaction", nil)

// Ask asks, and waits for the answer. A no comes back as the same no as from here.
func Ask[In, Out any](ctx context.Context, w Way, c Call[In, Out], in In) (_ Out, err error) {
	var none Out
	ctx, done := telemetry.Asked(ctx, c.name, w.line == nil)
	defer func() { done(err) }()
	if c.kind != reads && database.Within(ctx) {
		return none, web.Broke(c.name, ErrWithin)
	}
	ctx, stop := context.WithTimeout(crossing(ctx), c.most)
	defer stop()
	if w.line != nil {
		raw, err := marshal(in)
		if err != nil {
			return none, web.Broke(c.name, err)
		}
		got, err := w.line.ask(ctx, c.name, c.kind, raw)
		if err != nil {
			return none, err
		}
		var out Out
		if err := unmarshal(got, &out); err != nil {
			return none, &Away{c.name, errShape}
		}
		return out, nil
	}
	if w.desk == nil {
		return none, web.Broke(c.name+": there is no way there", nil)
	}
	a, ok := w.desk.all[c.name]
	if !ok {
		return none, web.Broke(c.name+": nobody answers that", nil)
	}
	out, err := a.here(ctx, in)
	if err != nil {
		return none, err
	}
	return out.(Out), nil
}

// Do is Ask for a call that has nothing to say.
func Do[In any](ctx context.Context, w Way, c Call[In, None], in In) error {
	_, err := Ask(ctx, w, c, in)
	return err
}

// ---------- what crosses over ----------

type asking struct{}

// As says who asks for what comes next: places are told as they lie from their home.
func As(ctx context.Context, id string) context.Context { return context.WithValue(ctx, asking{}, id) }

// Asking is who that is, or nothing.
func Asking(ctx context.Context) string { id, _ := ctx.Value(asking{}).(string); return id }

// bare ends when the other context does, and knows nothing of what was in it.
type bare struct{ context.Context }

func (bare) Value(any) any { return nil }

// AfterFunc spares the package context a goroutine for each call.
func (b bare) AfterFunc(do func()) func() bool { return context.AfterFunc(b.Context, do) }

// crossing is the context on the other side. Whoever only reads does that in the transaction there is, or a server that is busy would
// wait for a second connection while it holds the first.
func crossing(ctx context.Context) context.Context {
	to := web.Tracing(As(bare{ctx}, Asking(ctx)), web.TraceOf(ctx))
	return database.Carry(ctx, telemetry.Carry(ctx, to))
}
