package telemetry

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"runtime"
	"testing"
	"time"

	sdkmetric "go.opentelemetry.io/otel/sdk/metric"
	"go.opentelemetry.io/otel/sdk/metric/metricdata"

	"github.com/flagon-io/exoverse/internal/telemetry/collector"
)

func open(t *testing.T, c Config) {
	t.Helper()
	stop, err := Open(t.Context(), c, slog.New(slog.DiscardHandler))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(stop)
}

func soon(t *testing.T, what string, is func() bool) {
	t.Helper()
	for range 500 {
		if is() {
			return
		}
		time.Sleep(20 * time.Millisecond)
	}
	t.Fatalf("it never came to it that %s", what)
}

func TestWithoutAnAddressThereIsNothing(t *testing.T) {
	to := collector.New(t)
	before := runtime.NumGoroutine()
	open(t, Config{})
	open(t, Config{Endpoint: to.URL, Off: true})
	if On() || Queries() != nil {
		t.Fatal("it is on")
	}
	if now := runtime.NumGoroutine(); now > before {
		t.Errorf("%d goroutines, and %d before", now, before)
	}
	ctx := t.Context()
	if n := testing.AllocsPerRun(100, func() {
		ctx, done := Asked(ctx, "story.pay", true)
		done(nil)
		_, done = Answered(ctx, "story.pay", "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01")
		done(nil)
		_, done = Work(ctx, "save the world")
		done(nil)
		Outside("the map service")(nil)
		Beat("sweep")()
		Tile("land", "disk")
		if Parent(ctx) != "" || Carry(ctx, ctx) != ctx {
			t.Error("there is a trace")
		}
	}); n != 0 {
		t.Errorf("costs %.0f allocations", n)
	}
	w := httptest.NewRecorder()
	Requests(http.HandlerFunc(func(got http.ResponseWriter, _ *http.Request) {
		if got != http.ResponseWriter(w) {
			t.Error("something stands between a request and its answer")
		}
	})).ServeHTTP(w, httptest.NewRequest("GET", "/", nil))
	if to.Raw() != "" {
		t.Error("something was sent")
	}
}

func TestWrongSettingsAreSaid(t *testing.T) {
	for _, c := range []Config{{Endpoint: "collector:4318"}, {Endpoint: "http://collector:4317", Protocol: "grpc"}} {
		if _, err := Open(t.Context(), c, slog.New(slog.DiscardHandler)); err == nil {
			t.Errorf("%+v is taken", c)
		}
	}
}

func TestNothingNewIsNotSent(t *testing.T) {
	to := collector.New(t)
	open(t, Config{Endpoint: to.URL, Every: 20 * time.Millisecond})
	players := 1
	gone := Watch("exoverse.players", "", func() int { return players })
	soon(t, "the first report comes", func() bool { return to.Number("exoverse.players") != nil })
	time.Sleep(200 * time.Millisecond)
	was := to.Reports()
	time.Sleep(300 * time.Millisecond)
	if now := to.Reports(); now != was {
		t.Errorf("%d reports while nothing happened", now-was)
	}
	Beat("sweep")()
	soon(t, "the next one comes", func() bool { return to.Reports() > was && to.Number("exoverse.work.duration") != nil })
	gone()
	soon(t, "nobody plays on a server that stops", func() bool { return to.Number("exoverse.players").GetGauge().DataPoints[0].GetAsInt() == 0 })
}

type counting struct {
	sdkmetric.Exporter
	sent int
}

func (c *counting) Export(context.Context, *metricdata.ResourceMetrics) error { c.sent++; return nil }

// What is counted while a report is on its way isn't in it, and comes with the next one.
func TestOneMoreFollowsWhatIsNew(t *testing.T) {
	to, of := &counting{}, &sending{}
	q := &quiet{Exporter: to, of: of}
	of.fresh.Store(true)
	for i, want := range []int{1, 2, 2, 2} {
		if err := q.Export(t.Context(), nil); err != nil || to.sent != want {
			t.Errorf("%d sent after %d, want %d: %v", to.sent, i+1, want, err)
		}
	}
}

// Whoever takes it is away: the server goes on, and what was counted comes later.
func TestNobodyTakesIt(t *testing.T) {
	away := httptest.NewServer(http.NotFoundHandler())
	away.Close()
	stop, err := Open(t.Context(), Config{Endpoint: away.URL, Every: 20 * time.Millisecond}, slog.New(slog.DiscardHandler))
	if err != nil {
		t.Fatal(err)
	}
	begin := time.Now()
	for range 10_000 {
		_, done := Work(t.Context(), "save the world")
		done(errors.New("no"))
	}
	if took := time.Since(begin); took > 2*time.Second {
		t.Errorf("waits for it: %s", took)
	}
	begin = time.Now()
	stop()
	if took := time.Since(begin); took > 7*time.Second {
		t.Errorf("the server can't stop: %s", took)
	}
}

func TestAPlayerCantNameTheTrace(t *testing.T) {
	to := collector.New(t)
	open(t, Config{Endpoint: to.URL})
	var parent string
	h := Requests(http.HandlerFunc(func(_ http.ResponseWriter, r *http.Request) { parent = Parent(r.Context()) }))
	r := httptest.NewRequest("GET", "/", nil)
	r.Header.Set("Traceparent", "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01")
	h.ServeHTTP(httptest.NewRecorder(), r)
	if parent == "" || parent[3:35] == "0af7651916cd43dd8448eb211c80319c" {
		t.Errorf("the trace is %q", parent)
	}
}

func TestQueriesHaveNoValues(t *testing.T) {
	for sql, want := range map[string]string{
		"SELECT id FROM accounts.accounts WHERE name = 'ada'":                            "SELECT accounts.accounts",
		"INSERT INTO social.said (id, text) VALUES ($1, 'hello.there')":                  "INSERT social.said",
		"UPDATE agent.agents a SET seen_at = now() FROM agent.tokens t":                  "UPDATE agent.agents",
		"DELETE FROM world.homes WHERE account = $1":                                     "DELETE world.homes",
		"WITH a AS (SELECT 1 FROM world.claims) SELECT * FROM a":                         "WITH world.claims",
		"SELECT extract(epoch FROM ada.lovelace), 'from ada.lovelace' FROM story.told t": "SELECT story.told",
		"SELECT pg_advisory_xact_lock(hashtextextended($1, 0))":                          "SELECT",
		"begin":       "BEGIN",
		"ada@example": "other",
		"":            "",
	} {
		if got := named(sql); got != want {
			t.Errorf("%q is called %q, want %q", sql, got, want)
		}
	}
}

func BenchmarkOff(b *testing.B) {
	for b.Loop() {
		_, done := Asked(context.Background(), "story.pay", true)
		done(nil)
	}
}
