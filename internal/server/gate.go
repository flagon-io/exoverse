package server

import (
	"log/slog"
	"net/http"
	"net/netip"
	"strings"
	"sync"
	"time"

	"golang.org/x/time/rate"

	"github.com/flagon-io/exoverse/internal/web"
)

// paces is how often each address may ask, in memory: counting it in the database would wake that, and be the very thing to flood.
type paces struct {
	every time.Duration
	most  int // at once, before every counts
	mu    sync.Mutex
	// Whoever hasn't asked for a while is in before, and forgotten the next time that all is full.
	all, before map[string]*rate.Limiter
}

const crowd = 20_000

func (p *paces) may(who string) bool {
	p.mu.Lock()
	defer p.mu.Unlock()
	l := p.all[who]
	if l == nil {
		if len(p.all) >= crowd {
			p.all, p.before = nil, p.all
		}
		if p.all == nil {
			p.all = map[string]*rate.Limiter{}
		}
		if l = p.before[who]; l == nil {
			l = rate.NewLimiter(rate.Every(p.every), p.most)
		}
		p.all[who] = l
	}
	return l.Allow()
}

// costly is what takes long, fills the disk or asks somebody else's server.
var costly = []string{"/api/drafts", "/api/settle/", "/api/claims", "/api/signup", "/api/password/", "/api/email/", "/api/pairings", "/oauth/register"}

// atMost stands in front of everything and stops floods. It counts by address, and knows nothing else about anybody yet. What somebody may
// do how often with their account is counted where it is done, exactly, and after this.
//
// Whoever comes from a private address goes through: that is somebody's own network, or a proxy that nobody named (CLIENT_IP_HEADER), behind
// which all players would count as one.
func atMost(log *slog.Logger, from func(*http.Request) string, next http.Handler) http.Handler {
	// a game that loads asks for some hundred things at once, and a family sits behind one address
	asks := &paces{every: time.Second / 40, most: 800}
	changes := &paces{every: time.Second / 10, most: 200}
	heavy := &paces{every: 2 * time.Second, most: 60}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		who, ok := counted(from(r))
		if !ok || web.TraceOf(r.Context()).Passed || !strings.HasPrefix(r.URL.Path, "/api/") && !strings.HasPrefix(r.URL.Path, "/oauth/") && !strings.HasPrefix(r.URL.Path, "/pair/") && r.URL.Path != "/mcp" {
			next.ServeHTTP(w, r)
			return
		}
		wait := ""
		reads := r.Method == http.MethodGet || r.Method == http.MethodHead
		switch {
		case !asks.may(who):
			wait = "5"
		case !reads && !changes.may(who):
			wait = "10"
		case r.Method == http.MethodPost && starts(r.URL.Path, costly) && !heavy.may(who):
			wait = "30"
		}
		if wait == "" {
			next.ServeHTTP(w, r)
			return
		}
		web.Handle(log, func(w http.ResponseWriter, _ *http.Request) error {
			w.Header().Set("Retry-After", wait)
			return web.Refuse(http.StatusTooManyRequests, "That was a lot at once. Wait a moment, and try again")
		})(w, r)
	})
}

func starts(path string, with []string) bool {
	for _, s := range with {
		if strings.HasPrefix(path, s) {
			return true
		}
	}
	return false
}

// counted is what an address counts as, if it does. One connection has a whole /64 of IPv6 to itself, so that is one.
func counted(at string) (string, bool) {
	ip, err := netip.ParseAddr(at)
	if err != nil {
		return "", false
	}
	ip = ip.Unmap().WithZone("")
	if ip.IsLoopback() || ip.IsPrivate() || ip.IsLinkLocalUnicast() {
		return "", false
	}
	if ip.Is6() {
		if n, err := ip.Prefix(64); err == nil {
			return n.String(), true
		}
	}
	return ip.String(), true
}
