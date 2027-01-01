package play

import (
	"encoding/json/v2"
	"fmt"
	"log/slog"
	"sync/atomic"
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/bus"
	"github.com/flagon-io/exoverse/internal/clients/live"
)

// BenchmarkPlaying is what a second costs in which everybody walks, and says so ten times as a page does, all at one spot, or a few
// at each of many. A server keeps up as long as that is well below a second of its processor. What is told goes as far as the socket.
func BenchmarkPlaying(b *testing.B) {
	for _, n := range []struct{ players, places, crowd int }{{60, 1, 60}, {200, 1, 0}, {200, 1, 60}, {500, 1, 0}, {500, 1, 60}, {1000, 1, 60}, {1000, 100, 60}, {2000, 200, 60}, {2000, 2000, 60}} {
		b.Run(fmt.Sprintf("%d in %d, %d each", n.players, n.places, n.crowd), func(b *testing.B) {
			over, err := bus.Start(bus.Config{})
			if err != nil {
				b.Fatal(err)
			}
			defer over.Close()
			quiet := slog.New(slog.DiscardHandler)
			s := NewService(over, nil, live.NewTeller(over, quiet), nil, quiet)
			s.Crowd, s.Meeting = n.crowd, anywhere
			var said, sent, bytes atomic.Int64
			all := make([]*player, n.players)
			for i := range all {
				post := newMail()
				ctx := b.Context()
				go func() {
					for {
						select {
						case <-ctx.Done():
							return
						case <-post.rings:
						}
						for _, t := range post.take() {
							if raw, err := json.Marshal(t); err == nil {
								bytes.Add(int64(len(raw)))
								sent.Add(1)
							}
						}
					}
				}()
				all[i] = s.join(fmt.Sprint("p", i), "Somebody", "", Frame{}, nil, Ties{}, func(t told) {
					said.Add(1)
					post.put(t)
				}, func() {})
			}
			spot := func(i, turn int) *where {
				w := at(i % n.places * 70)
				w.At.S += i % n.places % 7 * 70
				w.At.X, w.Yaw = float64(turn%50), float64(turn)
				return w
			}
			settle := func() {
				for was := int64(-1); was != said.Load(); time.Sleep(60 * time.Millisecond) {
					was = said.Load()
				}
			}
			for i, p := range all {
				s.move(p, spot(i, 0))
			}
			settle()
			time.Sleep(2500 * time.Millisecond) // the crowds find their copies
			settle()
			said.Store(0)
			bytes.Store(0)
			b.ResetTimer()
			turn := 0
			for b.Loop() {
				for range 10 {
					turn++
					for i, p := range all {
						s.move(p, spot(i, turn))
					}
				}
				// until the last word of this has come back over the bus
				for done := false; !done; {
					s.mu.Lock()
					done = true
					for _, p := range all {
						o := s.all[p.id]
						done = done && o != nil && o.N >= p.n
					}
					s.mu.Unlock()
				}
			}
			b.ReportMetric(float64(said.Load())/float64(b.N)/float64(n.players), "told/player")
			b.ReportMetric(float64(bytes.Load())/float64(max(1, sent.Load())), "B/told")
		})
	}
}
