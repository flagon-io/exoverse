package agent

import (
	"log/slog"
	"testing"
	"time"

	"golang.org/x/time/rate"

	"github.com/flagon-io/exoverse/internal/bus"
)

// Two servers let a program do as much as one does, and not twice that.
func TestServersCountTogether(t *testing.T) {
	b, err := bus.Start(bus.Config{})
	if err != nil {
		t.Fatal(err)
	}
	defer b.Close()
	var both [2]*Service
	for i := range both {
		both[i] = &Service{log: slog.New(slog.DiscardHandler), paces: map[string]*rate.Limiter{}}
		if err := both[i].Share(b); err != nil {
			t.Fatal(err)
		}
	}
	allowed := 0
	begin := time.Now()
	for i := range 80 {
		if both[i%2].pace(t.Context(), "one") {
			allowed++
		}
		time.Sleep(3 * time.Millisecond) // for the word to get around
	}
	if most := 20 + int(2*time.Since(begin).Seconds()) + 3; allowed < 18 || allowed > most {
		t.Errorf("%d went through, want 20 and at most %d", allowed, most)
	}
	if !both[0].pace(t.Context(), "another") {
		t.Error("one has to wait for another")
	}
}
