// Package leaving is what every domain that keeps something about players can be asked for: to forget one who went for good, and to hand
// somebody everything it keeps about them.
package leaving

import (
	"context"
	"encoding/json/jsontext"

	"github.com/flagon-io/exoverse/internal/calls"
)

func forget(domain string) calls.Call[string, calls.None] {
	return calls.Again[string, calls.None](domain + ".forget")
}

// Answer has a domain forget players.
func Answer(d *calls.Desk, domain string, do func(ctx context.Context, account string) error) {
	calls.Answer(d, forget(domain), func(ctx context.Context, id string) (calls.None, error) { return calls.None{}, do(ctx, id) })
}

// Forget asks a domain to forget somebody. Asked twice there is nothing left to forget.
func Forget(ctx context.Context, to calls.Way, domain, account string) error {
	return calls.Do(ctx, to, forget(domain), account)
}

func whole(domain string) calls.Call[string, jsontext.Value] {
	return calls.Reading[string, jsontext.Value](domain + ".whole")
}

// AnswerWhole has a domain tell all it keeps about a player, for that player to read: without anything that lets somebody in, and without
// what belongs to others. It comes as an object with names that say what is in it.
func AnswerWhole(d *calls.Desk, domain string, do func(ctx context.Context, account string) (jsontext.Value, error)) {
	calls.Answer(d, whole(domain), do)
}

// Whole asks a domain for that.
func Whole(ctx context.Context, to calls.Way, domain, account string) (jsontext.Value, error) {
	return calls.Ask(ctx, to, whole(domain), account)
}

// Apps have more to do with somebody who was shut out: whatever lets a program in as them ends, though they stay.
var shut = calls.Again[string, calls.None]("apps.shut")

func AnswerShut(d *calls.Desk, do func(ctx context.Context, account string) error) {
	calls.Answer(d, shut, func(ctx context.Context, id string) (calls.None, error) { return calls.None{}, do(ctx, id) })
}
func Shut(ctx context.Context, apps calls.Way, account string) error {
	return calls.Do(ctx, apps, shut, account)
}
