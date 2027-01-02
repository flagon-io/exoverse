package play

import (
	"context"
	"encoding/json/v2"
	"net/http"
	"time"

	"github.com/coder/websocket"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/web"
)

const (
	most  = 40 // messages a second from one page; it sends ten or so
	beat  = 25 * time.Second
	pulse = 10 * time.Second
	queue = 256
)

// Routes is the way in.
func (s *Service) Routes(mux *http.ServeMux) { mux.HandleFunc("GET /api/play", s.line) }

func (s *Service) line(w http.ResponseWriter, r *http.Request) {
	// another site may not open a line in the name of whoever visits it
	if !web.Same(r) {
		http.Error(w, "Not from another site", http.StatusUnauthorized)
		return
	}
	me, err := s.who.Who(r.Context(), r)
	if err != nil || me == nil {
		http.Error(w, "Nobody is in", http.StatusUnauthorized)
		return
	}
	if me.Renew {
		http.Error(w, "Choose a new password first", http.StatusForbidden)
		return
	}
	if !me.Aged {
		http.Error(w, "Say when you were born first", http.StatusForbidden)
		return
	}
	// it stays what it is while the line is open: whoever moves house loads the page again
	f, err := s.from(r.Context(), me.ID)
	if err != nil {
		http.Error(w, "The world doesn't answer", http.StatusServiceUnavailable)
		return
	}
	if f == nil {
		http.Error(w, "They have no home yet", http.StatusConflict)
		return
	}
	s.mu.Lock()
	turns := s.turns
	s.mu.Unlock()
	var apart []string
	if s.Apart != nil {
		if apart, err = s.Apart(r.Context(), me.ID); err != nil {
			http.Error(w, "The world doesn't answer", http.StatusServiceUnavailable)
			return
		}
	}
	var ties Ties
	if s.Ties != nil {
		if ties, err = s.Ties(r.Context(), me.ID); err != nil {
			http.Error(w, "The world doesn't answer", http.StatusServiceUnavailable)
			return
		}
	}
	c, err := websocket.Accept(w, r, &websocket.AcceptOptions{InsecureSkipVerify: true}) // where it comes from was looked at above
	if err != nil {
		return
	}
	defer func() { _ = c.CloseNow() }()
	c.SetReadLimit(2048)
	ctx, stop := context.WithCancel(r.Context())
	defer stop()
	// they hear why, which a browser says of no line that was refused, and try again by themselves. Whoever looks after the place always gets in
	if !me.Runs() && s.full(me.ID) {
		if raw, err := json.Marshal(told{Kind: "full", Count: &s.Most}); err == nil {
			soon, done := context.WithTimeout(ctx, 5*time.Second)
			defer done()
			_ = c.Write(soon, websocket.MessageText, raw)
		}
		_ = c.Close(websocket.StatusTryAgainLater, "")
		return
	}

	key := r.URL.Query().Get("key")
	if len(key) < 16 || len(key) > 64 {
		key = ""
	}
	say := newMail()
	p := s.join(me.ID, me.Name, key, *f, apart, ties, func(t told) {
		if ctx.Err() == nil && !say.put(t) {
			stop() // they come again, and hear everything anew
		}
	}, stop)
	s.mu.Lock()
	if s.turns != turns {
		go s.again(p) // somebody may have taken a key back since that was looked up
	}
	s.mu.Unlock()
	gone := s.broke
	defer func() { gone(p) }()
	say.put(told{Kind: "you", ID: p.id})
	go func() {
		defer stop()
		// so that a page knows that its line still works when nobody is near
		alive := time.NewTicker(pulse)
		defer alive.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-alive.C:
				say.put(told{Kind: "beat"})
			case <-say.rings:
			}
			for _, t := range say.take() {
				raw, err := json.Marshal(t)
				if err != nil {
					return
				}
				soon, done := context.WithTimeout(ctx, 10*time.Second)
				err = c.Write(soon, websocket.MessageText, raw)
				done()
				if err != nil {
					return
				}
			}
		}
	}()
	go func() {
		defer stop()
		t := time.NewTicker(beat)
		defer t.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-t.C:
			}
			// gone without a word, or no longer let in
			soon, done := context.WithTimeout(ctx, beat)
			err := c.Ping(soon)
			if err == nil {
				if still, e := s.who.Who(soon, r); e == nil && (still == nil || still.ID != me.ID) {
					err = context.Canceled
				}
			}
			done()
			if err != nil {
				return
			}
		}
	}()
	count, second := 0, time.Now()
	for {
		_, raw, err := c.Read(ctx)
		if err != nil {
			if websocket.CloseStatus(err) != -1 {
				gone = s.leave // the page said so itself
			}
			return
		}
		if time.Since(second) > time.Second {
			count, second = 0, time.Now()
		}
		if count++; count > most {
			continue
		}
		var at where
		if content.Check("here", raw) != nil || json.Unmarshal(raw, &at) != nil {
			continue // one word that makes no sense is no reason to take them away from everybody
		}
		s.move(p, &at)
	}
}
