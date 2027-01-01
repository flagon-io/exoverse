// Package live tells every open page what changed, whichever server it hangs on.
package live

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"log/slog"
	"net/http"
	"slices"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/bus"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/live"
)

type Service struct {
	*live.Teller
	bus bus.Bus

	mu    sync.Mutex
	pages map[*page]bool
}
type page struct {
	host bool
	who  string
	say  chan []byte
	gone func()
	// last is closed when they were signed out
	last chan struct{}
	out  sync.Once
}

func NewService(b bus.Bus, log *slog.Logger) *Service {
	return &Service{Teller: live.NewTeller(b, log), bus: b, pages: map[*page]bool{}}
}

// Start listens to all servers, for the pages that hang on this one.
func (s *Service) Start() (stop func(), err error) {
	return s.bus.Subscribe(live.Subject, func(_ context.Context, raw []byte) {
		var l live.Letter
		var m struct {
			Kind string `json:"kind"`
			For  string `json:"for"`
		}
		if json.Unmarshal(raw, &l) != nil || json.Unmarshal(l.Raw, &m) != nil {
			return
		}
		s.mu.Lock()
		defer s.mu.Unlock()
		for p := range s.pages {
			if m.Kind == "event" && !p.host || m.For != "" && m.For != p.who || l.To != nil && !slices.Contains(l.To, p.who) {
				continue
			}
			if l.Out {
				p.out.Do(func() { close(p.last) })
				continue
			}
			select {
			case p.say <- l.Raw:
			default: // it doesn't keep up: it comes again, and then asks for everything
				p.gone()
			}
		}
	})
}

// Anybody says whether a page is open on this server.
func (s *Service) Anybody() bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	return len(s.pages) > 0
}

// Pages is how many are open on this server.
func (s *Service) Pages() int {
	s.mu.Lock()
	defer s.mu.Unlock()
	return len(s.pages)
}

// Routes are the ways in. states: what every device does now, for whoever begins to listen.
func (s *Service) Routes(mux *http.ServeMux, who *accounts.Client, states func(ctx context.Context, of string) (jsontext.Value, error)) {
	mux.Handle("GET /api/stream", who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx, stop := context.WithCancel(r.Context())
		defer stop()
		p := &page{host: me.Host, who: me.ID, say: make(chan []byte, 64), gone: stop, last: make(chan struct{})}
		s.mu.Lock()
		s.pages[p] = true
		s.mu.Unlock()
		defer func() {
			s.mu.Lock()
			delete(s.pages, p)
			s.mu.Unlock()
		}()
		now, err := states(ctx, me.ID)
		if err != nil {
			return err
		}
		h := w.Header()
		h.Set("Content-Type", "text/event-stream")
		h.Set("Cache-Control", "no-cache, no-transform")
		h.Set("X-Accel-Buffering", "no")
		line := http.NewResponseController(w)
		send := func(raw []byte) bool {
			_ = line.SetWriteDeadline(time.Now().Add(30 * time.Second))
			if _, err := fmt.Fprintf(w, "%s\n\n", raw); err != nil {
				return false
			}
			return line.Flush() == nil
		}
		data := func(raw []byte) bool { return send(append([]byte("data: "), raw...)) }
		real := false
		hello, err := json.Marshal(live.Message{Kind: "hello", Real: &real, States: now})
		if err != nil {
			return err
		}
		beat := time.NewTicker(20 * time.Second) // or proxies close it
		defer beat.Stop()
		for ok := data(hello); ok; {
			select {
			case <-ctx.Done():
				return nil
			case raw := <-p.say:
				ok = data(raw)
			case <-p.last:
				data([]byte(`{"kind":"out"}`))
				return nil
			case <-beat.C:
				// whoever signed out, or was shown out, hears no more
				if still, err := who.Who(ctx, r); err == nil && (still == nil || still.ID != me.ID) {
					return nil
				}
				ok = send([]byte(":"))
			}
		}
		return nil
	}))
}
