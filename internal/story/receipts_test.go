package story

import (
	"context"
	"sync"
	"sync/atomic"
	"testing"

	"github.com/flagon-io/exoverse/internal/database/testdb"
	"github.com/flagon-io/exoverse/internal/secret"
)

// atOnce does something so many times at the same time.
func atOnce(n int, do func(i int)) {
	var wait sync.WaitGroup
	begin := make(chan struct{})
	for i := range n {
		wait.Go(func() { <-begin; do(i) })
	}
	close(begin)
	wait.Wait()
}

func purse(t *testing.T) (s *Service, who string, cash func() int) {
	s, who = NewService(testdb.Open(t), testdb.Quiet()), secret.ID()
	return s, who, func() int {
		t.Helper()
		now, err := s.Of(t.Context(), who)
		if err != nil {
			t.Fatal(err)
		}
		return now.Cash
	}
}
func (s *Service) must(t *testing.T, id, who string, change int) (had int, ok bool) {
	t.Helper()
	had, ok, err := s.Pay(context.Background(), id, who, change)
	if err != nil {
		t.Error(err)
	}
	return had, ok
}

func TestTheSameReceiptIsPaidOnceHoweverOftenItIsAskedFor(t *testing.T) {
	s, who, cash := purse(t)
	s.must(t, secret.ID(), who, 1000)
	start, id := cash(), secret.ID()
	atOnce(24, func(int) {
		if had, ok := s.must(t, id, who, -300); had != start || !ok {
			t.Errorf("had %d and %v, want %d and yes", had, ok, start)
		}
	})
	if now := cash(); now != start-300 {
		t.Errorf("%d are left of %d", now, start)
	}
	// a no stays a no, also with more money in the purse
	id = secret.ID()
	if _, ok := s.must(t, id, who, -1_000_000); ok {
		t.Error("paid with money that isn't there")
	}
	s.must(t, secret.ID(), who, 2_000_000)
	if _, ok := s.must(t, id, who, -1_000_000); ok {
		t.Error("the second answer is another one than the first")
	}
	if _, _, err := s.Pay(t.Context(), id, who, -5); err == nil {
		t.Error("one receipt for two prices")
	}
	if _, _, err := s.Pay(t.Context(), id, secret.ID(), -1_000_000); err == nil {
		t.Error("one receipt for two players")
	}
}

func TestNobodySpendsTheSameMoneyTwice(t *testing.T) {
	s, who, cash := purse(t)
	s.must(t, secret.ID(), who, 1000-cash())
	var paid atomic.Int32
	atOnce(24, func(int) {
		if _, ok := s.must(t, secret.ID(), who, -300); ok {
			paid.Add(1)
		}
	})
	if paid.Load() != 3 || cash() != 100 {
		t.Errorf("paid %d times, and %d are left", paid.Load(), cash())
	}
}

func TestWhatIsUndoneIsGivenBackOnceAndNeverPaidAfterwards(t *testing.T) {
	s, who, cash := purse(t)
	s.must(t, secret.ID(), who, 1000)
	start := cash()
	undo := func(id string) {
		if err := s.Undo(context.Background(), id, who); err != nil {
			t.Error(err)
		}
	}
	id := secret.ID()
	s.must(t, id, who, -300)
	atOnce(12, func(int) { undo(id) })
	if cash() != start {
		t.Errorf("%d after a payment was undone, want %d", cash(), start)
	}
	// both at once, in any order: in the end nothing was paid
	for range 20 {
		id := secret.ID()
		atOnce(4, func(i int) {
			if i%2 == 0 {
				undo(id)
			} else {
				s.must(t, id, who, -10)
			}
		})
		if _, ok := s.must(t, id, who, -10); ok {
			t.Error("paid after it was undone")
		}
	}
	if cash() != start {
		t.Errorf("%d are left, want %d", cash(), start)
	}
	given := secret.ID()
	s.must(t, given, who, 50)
	if err := s.Undo(t.Context(), given, who); err == nil {
		t.Error("a present was taken back")
	}
	// somebody who left gets no purse again by it
	id = secret.ID()
	s.must(t, id, who, -10)
	if err := s.Forget(t.Context(), who); err != nil {
		t.Fatal(err)
	}
	undo(id)
	if _, there, err := s.Told(t.Context(), who); err != nil || there {
		t.Error("whoever left is back", err)
	}
}
