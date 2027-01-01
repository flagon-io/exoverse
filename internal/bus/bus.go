// Package bus carries short messages between the parts of the server, wherever they run. Nothing of it is kept: whoever isn't
// listening misses it. It is NATS, built in, so that there is nothing else to install; with a cluster port several servers share one.
package bus

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/nats-io/nats-server/v2/server"
	"github.com/nats-io/nats.go"

	"github.com/flagon-io/exoverse/internal/telemetry"
)

type Bus interface {
	// Publish sends a message to whoever listens. The trace that the context is in goes along.
	Publish(ctx context.Context, subject string, data []byte) error
	// Subscribe calls fn for each message, one after the other, those from this very process as well. The answer stops it.
	Subscribe(subject string, fn func(ctx context.Context, data []byte)) (stop func(), err error)
	Close()
}

type Config struct {
	// ClusterHost is the address to listen on for the others: all there are, if it is empty.
	ClusterHost string
	// ClusterPort is where the others reach this one: 0 for nobody else, and -1 for any port that is free.
	ClusterPort int
	// Routes are the others, as host:port. A name stands for every address it has, now and later: servers come and go.
	Routes []string
	// Secret is what the servers of a cluster know each other by.
	Secret string
	// Lookup finds the addresses of a name, if not as usual.
	Lookup func(ctx context.Context, host string) ([]string, error)
	// again is how long to wait before they are looked up once more.
	again time.Duration
}

type natsBus struct {
	srv  *server.Server
	conn *nats.Conn
	stop context.CancelFunc // ends looking for others
}

func Start(cfg Config) (Bus, error) {
	var names []string
	o := &server.Options{DontListen: cfg.ClusterPort == 0, Host: "127.0.0.1", Port: -1, NoSigs: true, NoLog: true}
	if cfg.ClusterPort != 0 {
		o.Cluster = server.ClusterOpts{Name: "exoverse", Host: cmp.Or(cfg.ClusterHost, "0.0.0.0"), Port: cfg.ClusterPort, Username: "exoverse", Password: cfg.Secret}
		var err error
		if names, o.Routes, err = routes(cfg); err != nil {
			return nil, err
		}
	}
	srv, err := server.NewServer(o)
	if err != nil {
		return nil, fmt.Errorf("bus: %w", err)
	}
	go srv.Start()
	if !srv.ReadyForConnections(10 * time.Second) {
		srv.Shutdown()
		return nil, errors.New("bus: did not start")
	}
	conn, err := nats.Connect("", nats.InProcessServer(srv), nats.MaxReconnects(-1))
	if err != nil {
		srv.Shutdown()
		return nil, fmt.Errorf("bus: %w", err)
	}
	ctx, stop := context.WithCancel(context.Background())
	if len(names) > 0 {
		go find(ctx, cfg, srv, o, names)
	}
	return &natsBus{srv, conn, stop}, nil
}

// headTrace is what W3C calls it.
const headTrace = "traceparent"

func (b *natsBus) Publish(ctx context.Context, subject string, data []byte) error {
	if at := telemetry.Parent(ctx); at != "" {
		return b.conn.PublishMsg(&nats.Msg{Subject: subject, Data: data, Header: nats.Header{headTrace: {at}}})
	}
	return b.conn.Publish(subject, data)
}
func (b *natsBus) Subscribe(subject string, fn func(context.Context, []byte)) (func(), error) {
	what, _, _ := strings.Cut(subject, ".") // the rest can be a place
	s, err := b.conn.Subscribe(subject, func(m *nats.Msg) {
		ctx, done := context.Background(), func(error) {}
		if len(m.Header) > 0 {
			ctx, done = telemetry.Heard(ctx, "hear "+what, m.Header.Get(headTrace))
		}
		fn(ctx, m.Data)
		done(nil)
	})
	if err != nil {
		return nil, fmt.Errorf("bus: %w", err)
	}
	return func() { _ = s.Unsubscribe() }, nil
}
func (b *natsBus) Close() {
	b.stop()
	b.conn.Close()
	b.srv.Shutdown()
}
