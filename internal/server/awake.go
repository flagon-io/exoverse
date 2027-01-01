package server

import (
	"context"
	"errors"
	"net/http"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/web"
)

// A machine or a database that is paid by the minute sleeps while nobody plays, and nothing here is to wake it. So what has to be done
// now and then goes by whether somebody is here, and not by the clock alone.

const (
	glance = 15 * time.Second // how often it is looked, in memory, whether somebody is here
	round  = time.Hour        // between two times that what has run out is thrown away
)

// awake knows when somebody was last here.
type awake struct {
	mu sync.Mutex
	// last is when somebody asked something, and asked when the database was last seen to answer.
	last, asked time.Time
	well        bool
}

func (a *awake) here() {
	a.mu.Lock()
	defer a.mu.Unlock()
	a.last = time.Now()
}
func (a *awake) since(t time.Time) bool {
	a.mu.Lock()
	defer a.mu.Unlock()
	return a.last.After(t)
}

// noticing takes a request for a sign of somebody if it comes with a cookie or a key, or wants to change something. Whoever looks whether
// this server runs is nobody, and neither are the many programs that look at every address there is.
func (a *awake) noticing(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Cookie") != "" || r.Header.Get("Authorization") != "" || r.Method != http.MethodGet && r.Method != http.MethodHead {
			a.here()
		}
		next.ServeHTTP(w, r)
	})
}

// ready says whether the database answers. While nobody was here since it last did, that still counts: whoever looks after servers asks
// twice a minute, day and night.
func (a *awake) ready(ctx context.Context, ping func(context.Context) error) error {
	a.mu.Lock()
	known := a.well && !a.last.After(a.asked)
	a.mu.Unlock()
	if known {
		return nil
	}
	now := time.Now()
	err := ping(ctx)
	a.mu.Lock()
	defer a.mu.Unlock()
	a.asked, a.well = now, err == nil
	return err
}

// Anybody says whether somebody plays, on whichever server, or has a page open on this one.
func (a *App) Anybody() bool { return a.play.Anybody() || a.live.Anybody() }

// rounds throws away what has run out, and looks for what a server that is gone still owed: as it starts, and once an hour from then on,
// but only if somebody was here.
func (a *App) rounds(ctx context.Context) {
	t := time.NewTicker(glance)
	defer t.Stop()
	for last := time.Now(); ; {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
		}
		if a.Anybody() {
			a.awake.here()
		}
		if time.Since(last) >= round && a.awake.since(last) {
			last = time.Now()
			a.tidy(ctx)
			for _, b := range a.owes() {
				b.Look()
			}
		}
	}
}

// tidy throws away what has run out.
func (a *App) tidy(ctx context.Context) {
	// whoever has the world has its map on the disk
	if a.world != nil {
		switch k, err := a.world.TidyMap(ctx, int64(a.cfg.MapDisk*1e9)); {
		case err != nil && ctx.Err() == nil:
			a.log.Warn("the map was not tidied up", "error", web.Kind(err))
		case k.Went > 0:
			a.log.Info("tidied up the map", "had_mb", k.Had/1e6, "went_mb", k.Went/1e6)
		}
	}
	if !a.cfg.Has("worker") {
		return
	}
	var errs []error
	if a.who != nil {
		errs = append(errs, a.who.Tidy(ctx), a.social.Tidy(ctx))
	}
	if a.world != nil {
		errs = append(errs, a.world.Tidy(ctx))
	}
	if a.agent != nil {
		errs = append(errs, a.agent.Tidy(ctx))
	}
	if a.story != nil {
		errs = append(errs, a.story.Tidy(ctx))
	}
	if err := errors.Join(errs...); err != nil && ctx.Err() == nil {
		a.log.Warn("what has run out is still there", "error", web.Kind(err))
	}
}
