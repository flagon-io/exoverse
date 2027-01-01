package owed

import (
	"context"
	"encoding/json/jsontext"
	"errors"
	"slices"
	"sync"
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/database/testdb"
)

// somebody, and a payment of theirs
const (
	ada = "019b0000-0000-7000-8000-000000000001"
	x   = "019b0000-0000-7000-8000-000000000002"
)

// purse is one that can lose its answer on the way.
type purse struct {
	sync.Mutex
	cash  int
	paid  map[string]int
	gone  map[string]bool
	fails func(what string) error // after it was done
}

func (p *purse) Pay(_ context.Context, id, _ string, change int) (int, bool, error) {
	p.Lock()
	defer p.Unlock()
	had := p.cash
	if _, was := p.paid[id]; !was && !p.gone[id] && had+change >= 0 {
		p.cash, p.paid[id] = had+change, change
	}
	_, ok := p.paid[id]
	return had, ok && !p.gone[id], p.fail(pay)
}
func (p *purse) Undo(_ context.Context, id, _ string) error {
	p.Lock()
	defer p.Unlock()
	if !p.gone[id] {
		p.cash, p.gone[id] = p.cash-p.paid[id], true
	}
	return p.fail(undo)
}
func (p *purse) fail(what string) error {
	if p.fails != nil {
		return p.fails(what)
	}
	return nil
}

func book(t *testing.T) (*Book, *purse, *database.DB) {
	db := testdb.Open(t)
	p := &purse{cash: 1000, paid: map[string]int{}, gone: map[string]bool{}}
	b := New(db, "space.owed", testdb.Quiet())
	b.Paying(p)
	if _, err := db.Q(t.Context()).Exec(t.Context(), "CREATE TABLE public.things (name text)"); err != nil {
		t.Fatal(err)
	}
	return b, p, db
}
func count(t *testing.T, db *database.DB, table string) (n int) {
	t.Helper()
	if err := db.Q(t.Context()).QueryRow(t.Context(), "SELECT count(*) FROM "+table).Scan(&n); err != nil {
		t.Fatal(err)
	}
	return n
}
func overdue(t *testing.T, db *database.DB) {
	t.Helper()
	if _, err := db.Q(t.Context()).Exec(t.Context(), "UPDATE space.owed SET due_at = now()"); err != nil {
		t.Fatal(err)
	}
}

var broken = errors.New("the line went dead")

func short(int, int) error { return errors.New("too little") }

func TestSomebodyHasEitherTheThingOrTheirMoney(t *testing.T) {
	b, p, db := book(t)
	buy := func(price int, after error) error {
		return b.Buy(t.Context(), ada, false, short, func(ctx context.Context, till *Till) error {
			if err := till.Take(price); err != nil {
				return err
			}
			if _, err := db.Q(ctx).Exec(ctx, "INSERT INTO public.things VALUES ('dome')"); err != nil {
				return err
			}
			return after
		})
	}
	check := func(what string, cash, things int) {
		t.Helper()
		if n := count(t, db, "public.things"); p.cash != cash || n != things {
			t.Errorf("%s: %d and %d things, want %d and %d", what, p.cash, n, cash, things)
		}
		if n := count(t, db, "space.owed"); n != 0 {
			t.Errorf("%s: %d still owed", what, n)
		}
	}
	if err := buy(0, nil); err != nil || len(p.paid) != 0 {
		t.Error("something free went by the purse", err)
	}
	check("free", 1000, 1)
	if err := buy(300, nil); err != nil {
		t.Error(err)
	}
	check("bought", 700, 2)
	if err := buy(300, broken); !errors.Is(err, broken) {
		t.Error(err)
	}
	check("not handed over", 700, 2)
	if err := buy(900, nil); err == nil {
		t.Error("bought with too little")
	}
	check("too little", 700, 2)
	// the money was taken, and nobody heard of it
	p.fails = func(what string) error {
		if what == pay {
			return broken
		}
		return nil
	}
	if err := buy(300, nil); !errors.Is(err, broken) {
		t.Error(err)
	}
	check("no answer", 700, 2)
	// nor does the way back work at first
	p.fails = func(string) error { return broken }
	if err := buy(300, nil); !errors.Is(err, broken) {
		t.Error(err)
	}
	p.fails = nil
	overdue(t, db)
	b.Settle(t.Context())
	check("later", 700, 2)
}

func TestAPriceThatChangesMeanwhileIsPaidAsItIsInTheEnd(t *testing.T) {
	b, p, _ := book(t)
	price := 100
	if err := b.Buy(t.Context(), ada, false, short, func(_ context.Context, till *Till) error {
		defer func() { price = min(price+50, 200) }()
		return till.Take(price)
	}); err != nil || p.cash != 800 {
		t.Error(err, p.cash)
	}
}

func TestWhoeverIsTooLateGetsTheirMoneyBackAndNotTheThing(t *testing.T) {
	b, p, db := book(t)
	// a server that stopped after paying: only what was written down is left, and another one finds it
	if err := b.Owe(t.Context(), Debt{ID: x, Account: ada, About: "payment x", What: undo, Body: payment{ID: x, Account: ada}, In: patience}); err != nil {
		t.Fatal(err)
	}
	if _, _, err := p.Pay(t.Context(), x, ada, -300); err != nil {
		t.Fatal(err)
	}
	b.Settle(t.Context())
	if p.cash != 700 {
		t.Error("undone before its time")
	}
	overdue(t, db)
	var wait sync.WaitGroup
	for range 6 {
		wait.Go(func() { b.Settle(context.Background()) })
	}
	wait.Wait()
	if ours, err := b.Drop(t.Context(), x); err != nil || ours || p.cash != 1000 {
		t.Error("still for sale", err, ours, p.cash)
	}
}

func TestDebtsAreSettledInOrderAndOnlyIfTheirReasonHeld(t *testing.T) {
	b, _, db := book(t)
	var done []string
	var fail bool
	b.To("say", func(_ context.Context, body jsontext.Value) error {
		if fail {
			return broken
		}
		done = append(done, string(body))
		return nil
	})
	say := func(ctx context.Context, n int) {
		if err := b.Owe(ctx, Debt{Account: ada, What: "say", Body: n}); err != nil {
			t.Error(err)
		}
	}
	if err := db.Do(t.Context(), func(ctx context.Context) error { say(ctx, 1); return broken }); !errors.Is(err, broken) || len(done) != 0 {
		t.Error("done for something that never was", err, done)
	}
	if err := db.Do(t.Context(), func(ctx context.Context) error {
		say(ctx, 2)
		if len(done) != 0 {
			t.Error("done before the reason for it was sure")
		}
		return nil
	}); err != nil || !slices.Equal(done, []string{"2"}) {
		t.Error("not done by the time it is over", err, done)
	}
	// the first one waits, and those after it don't overtake it
	fail = true
	say(t.Context(), 3)
	fail = false
	say(t.Context(), 4)
	if len(done) != 1 {
		t.Error("overtaken", done)
	}
	time.Sleep(10 * time.Millisecond)
	overdue(t, db)
	b.Settle(t.Context())
	if !slices.Equal(done, []string{"2", "3", "4"}) {
		t.Error(done)
	}
	if err := b.Owe(t.Context(), Debt{Account: ada, What: "whistle"}); err == nil {
		t.Error("something nobody knows how to do")
	}
}

func TestWorkLooksOnlyWhileSomethingIsLeft(t *testing.T) {
	b, _, _ := book(t)
	var mu sync.Mutex
	fails, done := 1, 0
	b.To("say", func(context.Context, jsontext.Value) error {
		mu.Lock()
		defer mu.Unlock()
		if fails > 0 {
			fails--
			return broken
		}
		done++
		return nil
	})
	next := func() time.Time {
		b.mu.Lock()
		defer b.mu.Unlock()
		return b.next
	}
	wait := func(what string, is func() bool) {
		t.Helper()
		for end := time.Now().Add(8 * time.Second); !is(); time.Sleep(20 * time.Millisecond) {
			if time.Now().After(end) {
				t.Fatal("it never came to it that", what)
			}
		}
	}
	go b.Work(t.Context())
	wait("it looked once, and rests", func() bool { return next().IsZero() })
	if err := b.Owe(t.Context(), Debt{Account: ada, What: "say", Body: 1}); err != nil {
		t.Fatal(err)
	}
	// not at once: Work may be looking just now, and only then says when it comes back
	wait("somebody means to try again after a call failed", func() bool { return !next().IsZero() })
	wait("it was made good", func() bool { mu.Lock(); defer mu.Unlock(); return done == 1 })
	wait("it rests again", func() bool { return next().IsZero() })
	// what is to happen later is found at its time
	if err := b.Owe(t.Context(), Debt{Account: ada, What: "say", Body: 2, In: 2 * time.Second}); err != nil {
		t.Fatal(err)
	}
	wait("it was done at its time", func() bool { mu.Lock(); defer mu.Unlock(); return done == 2 })
}

func TestPausesGrow(t *testing.T) {
	for n := 1; n < 40; n++ {
		if a, b := pause(n), pause(n+1); b < a || b > longest || a < breath {
			t.Errorf("%s, then %s", a, b)
		}
	}
	if pause(40) != longest {
		t.Error(pause(40))
	}
}
