package bus

import (
	"cmp"
	"context"
	"fmt"
	"maps"
	"net"
	"net/url"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/nats-io/nats-server/v2/server"
)

// NATS looks up a name once, and gives up for good if the only address it finds is its own. That is how it is for the first machine of
// several, and for two that start at the same moment. So names are looked up here, again and again.

const (
	again = 5 * time.Second
	lost  = 5 * time.Minute // before an address is given up that the name no longer has
)

// routes sorts those that are written down into names to look up and addresses that stay what they are.
func routes(cfg Config) (names []string, known []*url.URL, err error) {
	for _, r := range cfg.Routes {
		if r = strings.TrimSpace(r); r == "" {
			continue
		}
		_, r = before(r, "://")
		host, port, err := net.SplitHostPort(r)
		if err != nil {
			return nil, nil, fmt.Errorf("bus: route %q: want host:port", r)
		}
		if net.ParseIP(host) == nil {
			names = append(names, r)
			continue
		}
		known = append(known, route(cfg, host, port))
	}
	return names, known, nil
}

// before cuts a text in two, and has all of it behind where there is nothing to cut at.
func before(s, at string) (front, rest string) {
	if front, rest, ok := strings.Cut(s, at); ok {
		return front, rest
	}
	return "", s
}

func route(cfg Config, host, port string) *url.URL {
	return &url.URL{Scheme: "nats", User: url.UserPassword("exoverse", cfg.Secret), Host: net.JoinHostPort(host, port)}
}

// own says whether an address is the one that this server listens on.
func own(cfg Config, host, port string) bool {
	if port != strconv.Itoa(cfg.ClusterPort) {
		return false
	}
	at := net.ParseIP(host)
	if mine := net.ParseIP(cfg.ClusterHost); mine != nil && !mine.IsUnspecified() {
		return mine.Equal(at)
	}
	all, _ := net.InterfaceAddrs()
	return slices.ContainsFunc(all, func(a net.Addr) bool {
		n, ok := a.(*net.IPNet)
		return ok && n.IP.Equal(at)
	})
}

// find keeps the routes to whatever the names stand for.
func find(ctx context.Context, cfg Config, srv *server.Server, o *server.Options, names []string) {
	lookup := cfg.Lookup
	if lookup == nil {
		lookup = net.DefaultResolver.LookupHost
	}
	fixed := o.Routes
	seen := map[string]time.Time{} // when an address was last among them
	var had []string
	pause := time.NewTimer(0)
	defer pause.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-pause.C:
		}
		for _, n := range names {
			host, port, _ := net.SplitHostPort(n)
			ctx, stop := context.WithTimeout(ctx, again)
			all, err := lookup(ctx, host)
			stop()
			if err != nil {
				continue // nobody has that name yet, or nobody can say
			}
			for _, ip := range all {
				if !own(cfg, ip, port) {
					seen[net.JoinHostPort(ip, port)] = time.Now()
				}
			}
		}
		maps.DeleteFunc(seen, func(_ string, when time.Time) bool { return time.Since(when) > lost })
		if now := slices.Sorted(maps.Keys(seen)); !slices.Equal(now, had) {
			next := o.Clone()
			next.Routes = slices.Clone(fixed)
			for _, at := range now {
				host, port, _ := net.SplitHostPort(at)
				next.Routes = append(next.Routes, route(cfg, host, port))
			}
			if err := srv.ReloadOptions(next); err == nil {
				had = now
			}
		}
		pause.Reset(cmp.Or(cfg.again, again))
	}
}
