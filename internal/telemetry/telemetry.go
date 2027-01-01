// Package telemetry says how the server is doing, to whoever runs it, with OpenTelemetry: traces of what a request set off, and a few
// numbers. It is off unless an address to send it to is set, and then nothing here does anything.
//
// It never says who, where or what: what goes in is the pattern of a route, the name of a call or of a table, a status, a time. So there is
// no way in here for an id, a path, a message or an error: of those there is only the kind (web.Kind).
package telemetry

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/codes"
	"go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetrichttp"
	"go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracehttp"
	"go.opentelemetry.io/otel/metric"
	"go.opentelemetry.io/otel/propagation"
	sdkmetric "go.opentelemetry.io/otel/sdk/metric"
	"go.opentelemetry.io/otel/sdk/metric/exemplar"
	"go.opentelemetry.io/otel/sdk/metric/metricdata"
	"go.opentelemetry.io/otel/sdk/resource"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
	"go.opentelemetry.io/otel/trace"

	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

type Config struct {
	// Endpoint is where it goes, over OTLP: http://collector:4318. Without one there is no telemetry.
	Endpoint string
	Protocol string
	Off      bool
	Roles    string
	// Every is the time between two reports of the numbers: a minute, if nothing is said.
	Every time.Duration
}

// Check says what is wrong with the settings.
func (c Config) Check() error {
	if c.Endpoint == "" || c.Off {
		return nil
	}
	if u, err := url.Parse(c.Endpoint); err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
		return errors.New("OTEL_EXPORTER_OTLP_ENDPOINT: want a whole address, like http://localhost:4318")
	}
	if c.Protocol != "" && c.Protocol != "http/protobuf" {
		return errors.New("OTEL_EXPORTER_OTLP_PROTOCOL: only http/protobuf, which collectors take on port 4318")
	}
	return nil
}

// sending is all there is while it is on.
type sending struct {
	tracer trace.Tracer
	meter  metric.Meter

	requests, calls, queries, outside, work metric.Float64Histogram
	tiles                                   metric.Int64Counter

	// fresh is that something was counted since the last report.
	fresh atomic.Bool
}

var now atomic.Pointer[sending]

// On says whether anybody listens.
func On() bool { return now.Load() != nil }

// Open begins to send, if there is an address, until the answer is called. That waits a moment for what is still to go out.
func Open(ctx context.Context, cfg Config, log *slog.Logger) (stop func(), err error) {
	if cfg.Endpoint == "" || cfg.Off {
		return func() {}, nil
	}
	if err := cfg.Check(); err != nil {
		return nil, err
	}
	// headers, certificates and names come from the other OTEL_ settings, which the library reads by itself
	to := strings.TrimSuffix(cfg.Endpoint, "/")
	spans, err := otlptracehttp.New(ctx, otlptracehttp.WithEndpointURL(to+"/v1/traces"))
	if err != nil {
		return nil, web.Broke("telemetry", err)
	}
	numbers, err := otlpmetrichttp.New(ctx, otlpmetrichttp.WithEndpointURL(to+"/v1/metrics"))
	if err != nil {
		return nil, web.Broke("telemetry", err)
	}
	// nothing about the machine: its name can be that of a person
	from, err := resource.New(ctx, resource.WithTelemetrySDK(),
		resource.WithAttributes(attribute.String("service.name", "exoverse"), attribute.String("service.instance.id", secret.Passing()), attribute.String("exoverse.roles", cfg.Roles)),
		resource.WithFromEnv())
	if err != nil {
		return nil, web.Broke("OTEL_RESOURCE_ATTRIBUTES", err)
	}
	if cfg.Every <= 0 {
		cfg.Every = time.Minute
	}
	s := &sending{}
	traces := sdktrace.NewTracerProvider(sdktrace.WithBatcher(spans), sdktrace.WithResource(from))
	meters := sdkmetric.NewMeterProvider(sdkmetric.WithResource(from), sdkmetric.WithExemplarFilter(exemplar.AlwaysOffFilter),
		sdkmetric.WithReader(sdkmetric.NewPeriodicReader(&quiet{Exporter: numbers, of: s}, sdkmetric.WithInterval(cfg.Every))))
	s.tracer, s.meter = traces.Tracer("exoverse"), meters.Meter("exoverse")
	if err := s.instruments(); err != nil {
		return nil, web.Broke("telemetry", err)
	}
	otel.SetErrorHandler(&grumbling{log: log})
	now.Store(s)
	return func() {
		now.CompareAndSwap(s, nil)
		soon, done := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
		defer done()
		if err := errors.Join(traces.Shutdown(soon), meters.Shutdown(soon)); err != nil {
			log.Warn("the last of the telemetry got lost", "error", web.Kind(err))
		}
	}, nil
}

// grumbling writes down that nobody takes it, now and then and not for every report.
type grumbling struct {
	log  *slog.Logger
	mu   sync.Mutex
	last time.Time
}

func (g *grumbling) Handle(err error) {
	g.mu.Lock()
	defer g.mu.Unlock()
	if time.Since(g.last) < 10*time.Minute {
		return
	}
	g.last = time.Now()
	g.log.Warn("telemetry doesn't arrive", "error", web.Kind(err))
}

// ---------- traces ----------

var header propagation.TraceContext

// from gives a context the span that a header names, and no other.
func from(ctx context.Context, parent string) context.Context {
	return header.Extract(trace.ContextWithSpanContext(ctx, trace.SpanContext{}), propagation.MapCarrier{"traceparent": parent})
}

// Parent is the span of a context the way it goes into a header, or nothing.
func Parent(ctx context.Context) string {
	if !On() || !trace.SpanContextFromContext(ctx).IsValid() {
		return ""
	}
	c := propagation.MapCarrier{}
	header.Inject(ctx, c)
	return c["traceparent"]
}

// Carry gives a context the span of another one.
func Carry(from, to context.Context) context.Context {
	if !On() {
		return to
	}
	return trace.ContextWithSpan(to, trace.SpanFromContext(from))
}

func in(ctx context.Context) bool { return trace.SpanContextFromContext(ctx).IsValid() }

func nothing(error) {}

// say puts onto a span how it ended. A no is an answer, and no error.
func say(span trace.Span, err error) (kind string) {
	if err == nil {
		return "ok"
	}
	if no, ok := errors.AsType[*web.Refused](err); ok {
		span.SetAttributes(attribute.Int("exoverse.refused", no.Status))
		return "refused"
	}
	what := web.Kind(err)
	span.SetAttributes(attribute.String("error.type", what))
	span.SetStatus(codes.Error, what)
	return "error"
}

// Asked is a call from one domain to another, for whoever asks. here: that it is answered in the same program.
func Asked(ctx context.Context, name string, here bool) (context.Context, func(error)) {
	s := now.Load()
	if s == nil {
		return ctx, nothing
	}
	begin, span, kind := time.Now(), trace.Span(nil), trace.SpanKindClient
	if here {
		kind = trace.SpanKindInternal
	}
	if in(ctx) {
		ctx, span = s.tracer.Start(ctx, name, trace.WithSpanKind(kind))
	} else {
		span = trace.SpanFromContext(ctx)
	}
	return ctx, func(err error) {
		s.time(s.calls, begin, attribute.String("exoverse.call", name), attribute.String("exoverse.result", say(span, err)))
		span.End()
	}
}

// Answered is the same call where it is answered, if that is in another program than the one that asked.
func Answered(ctx context.Context, name, parent string) (context.Context, func(error)) {
	return follow(ctx, name, parent, trace.SpanKindServer)
}

// Heard is a message of another server, or of this one, that something in a trace has sent. What nobody follows gets no span.
func Heard(ctx context.Context, name, parent string) (context.Context, func(error)) {
	return follow(ctx, name, parent, trace.SpanKindConsumer)
}
func follow(ctx context.Context, name, parent string, kind trace.SpanKind) (context.Context, func(error)) {
	on := now.Load()
	if on == nil || parent == "" {
		return ctx, nothing
	}
	if ctx = from(ctx, parent); !in(ctx) {
		return ctx, nothing
	}
	ctx, span := on.tracer.Start(ctx, name, trace.WithSpanKind(kind))
	return ctx, func(err error) { say(span, err); span.End() }
}

// Work is something that the server does by itself, or that is long enough to be looked at alone.
func Work(ctx context.Context, name string) (context.Context, func(error)) {
	on := now.Load()
	if on == nil {
		return ctx, nothing
	}
	begin := time.Now()
	ctx, span := on.tracer.Start(ctx, name)
	return ctx, func(err error) {
		on.time(on.work, begin, attribute.String("exoverse.work", name), attribute.String("exoverse.result", say(span, err)))
		span.End()
	}
}

// Beat is Work that comes every few seconds: it has a time, and no trace.
func Beat(name string) (done func()) {
	on := now.Load()
	if on == nil {
		return func() {}
	}
	begin := time.Now()
	return func() {
		on.time(on.work, begin, attribute.String("exoverse.work", name), attribute.String("exoverse.result", "ok"))
	}
}

// ---------- requests ----------

// Requests follows every request. Those of players begin a trace of their own, whatever they send along: only the other servers, which
// have signed what they pass on, can say that theirs belongs to another.
func Requests(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		on := now.Load()
		if on == nil || unseen(r.URL.Path) {
			next.ServeHTTP(w, r)
			return
		}
		begin, t, ctx, method := time.Now(), web.TraceOf(r.Context()), r.Context(), web.Method(r)
		passed := t.Passed && t.Parent != ""
		if passed {
			ctx = from(ctx, t.Parent)
		} else {
			ctx = trace.ContextWithSpanContext(ctx, trace.SpanContext{})
		}
		span := trace.SpanFromContext(ctx)
		// the files of the game are many, and all the same
		if !strings.HasPrefix(r.URL.Path, "/_next/") {
			ctx, span = on.tracer.Start(ctx, method, trace.WithSpanKind(trace.SpanKindServer), trace.WithAttributes(attribute.String("exoverse.request", t.Request)))
			t.Parent = Parent(ctx)
			ctx = web.Tracing(ctx, t)
		}
		outer := r
		r = r.WithContext(ctx)
		said := &status{ResponseWriter: w}
		well := false
		defer func() {
			code := said.code
			if code == 0 {
				if code = http.StatusOK; !well {
					code = http.StatusInternalServerError
				}
			}
			outer.Pattern = r.Pattern // whoever writes the log looks there
			route := web.Route(r)
			if _, path, ok := strings.Cut(route, " "); ok {
				route = path
			}
			of := []attribute.KeyValue{attribute.String("http.request.method", method), attribute.String("http.route", route), attribute.Int("http.response.status_code", code), attribute.Bool("exoverse.passed", t.Passed)}
			span.SetName(method + " " + route)
			span.SetAttributes(of...)
			if code >= 500 || !well {
				span.SetStatus(codes.Error, "")
			}
			span.End()
			on.time(on.requests, begin, of...)
		}()
		next.ServeHTTP(said, r)
		well = true
	})
}

// unseen is what somebody asks who only looks whether this server runs, and the lines that stay open for as long as somebody plays.
func unseen(path string) bool {
	return path == "/healthz" || path == "/readyz" || path == "/api/play" || path == "/api/stream"
}

// status remembers how an answer began.
type status struct {
	http.ResponseWriter
	code int
}

func (s *status) WriteHeader(code int) {
	if s.code == 0 && code >= 200 {
		s.code = code
	}
	s.ResponseWriter.WriteHeader(code)
}
func (s *status) Write(b []byte) (int, error) {
	if s.code == 0 {
		s.code = http.StatusOK
	}
	return s.ResponseWriter.Write(b)
}

// Unwrap is how everything else that a line can do is reached (http.ResponseController).
func (s *status) Unwrap() http.ResponseWriter { return s.ResponseWriter }

// ---------- numbers ----------

func (s *sending) instruments() error {
	var bad []error
	seconds := func(name, what string) metric.Float64Histogram {
		h, err := s.meter.Float64Histogram(name, metric.WithUnit("s"), metric.WithDescription(what),
			metric.WithExplicitBucketBoundaries(0.001, 0.0025, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30))
		bad = append(bad, err)
		return h
	}
	s.requests = seconds("http.server.request.duration", "Requests, by route and status")
	s.calls = seconds("exoverse.call.duration", "What domains ask each other")
	s.queries = seconds("db.client.operation.duration", "Questions to the database, by verb and table")
	s.outside = seconds("exoverse.map.outside.duration", "Questions to the services that the map comes from")
	s.work = seconds("exoverse.work.duration", "What the server does by itself: beats, saves, debts")
	var err error
	s.tiles, err = s.meter.Int64Counter("exoverse.map.tiles", metric.WithDescription("Tiles of the map, by where they came from: memory, disk or outside"))
	return errors.Join(append(bad, err)...)
}

func (s *sending) time(h metric.Float64Histogram, begin time.Time, of ...attribute.KeyValue) {
	s.fresh.Store(true)
	h.Record(context.Background(), time.Since(begin).Seconds(), metric.WithAttributes(of...))
}

// Tile counts a tile of the map: which kind, and where it came from.
func Tile(kind, from string) {
	if s := now.Load(); s != nil {
		s.fresh.Store(true)
		s.tiles.Add(context.Background(), 1, metric.WithAttributes(attribute.String("exoverse.tile", kind), attribute.String("exoverse.from", from)))
	}
}

// Outside is a question to a service that isn't ours. who is what we call it, and never its address.
func Outside(who string) (done func(error)) {
	s := now.Load()
	if s == nil {
		return nothing
	}
	begin := time.Now()
	return func(err error) {
		of := []attribute.KeyValue{attribute.String("exoverse.service", who), attribute.String("exoverse.result", "ok")}
		if err != nil {
			of[1] = attribute.String("exoverse.result", web.Kind(err))
		}
		s.time(s.outside, begin, of...)
	}
}

// Watch reports a number that is there at any time, until the answer is called. It is read from memory, once for every report: it must
// not ask the database, which sleeps while nobody plays. After that it is nothing: whoever collects the numbers keeps the last one for some
// minutes, and the players of a server that is gone would still count.
func Watch(name, what string, read func() int) (stop func()) {
	s := now.Load()
	if s == nil {
		return func() {}
	}
	g, err := s.meter.Int64ObservableGauge(name, metric.WithDescription(what))
	if err != nil {
		return func() {}
	}
	was, over := -1, atomic.Bool{}
	_, err = s.meter.RegisterCallback(func(_ context.Context, o metric.Observer) error {
		n := 0
		if !over.Load() {
			n = read()
		}
		if n != was {
			was = n
			s.fresh.Store(true)
		}
		o.ObserveInt64(g, int64(n))
		return nil
	}, g)
	if err != nil {
		return func() {}
	}
	return func() { over.Store(true) }
}

// quiet sends no report in which nothing is new, so that a server where nobody is sends none.
type quiet struct {
	sdkmetric.Exporter
	of *sending
	// again is that the last one had something new. What was counted while that one was on its way isn't in it, so one more follows.
	again bool
}

func (q *quiet) Export(ctx context.Context, all *metricdata.ResourceMetrics) error {
	fresh := q.of.fresh.Swap(false)
	if !fresh && !q.again {
		return nil
	}
	q.again = fresh
	err := q.Exporter.Export(ctx, all)
	if err != nil {
		q.of.fresh.Store(true) // all of it is in the next one
	}
	return err
}
