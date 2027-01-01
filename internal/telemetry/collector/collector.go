// Package collector takes in telemetry for tests, the way a real one does, and shows what came.
package collector

import (
	"io"
	"net/http"
	"net/http/httptest"
	"slices"
	"sync"
	"testing"

	"go.opentelemetry.io/proto/otlp/collector/metrics/v1"
	traces "go.opentelemetry.io/proto/otlp/collector/trace/v1"
	metrics "go.opentelemetry.io/proto/otlp/metrics/v1"
	spans "go.opentelemetry.io/proto/otlp/trace/v1"
	"google.golang.org/protobuf/proto"
)

type Collector struct {
	URL string

	mu      sync.Mutex
	raw     []byte
	reports int
	spans   []*spans.Span
	numbers map[string]*metrics.Metric
}

func New(t testing.TB) *Collector {
	c := &Collector{numbers: map[string]*metrics.Metric{}}
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, err := io.ReadAll(r.Body)
		if err != nil {
			return
		}
		c.mu.Lock()
		defer c.mu.Unlock()
		c.raw = append(append(c.raw, r.URL.String()...), raw...)
		for k, v := range r.Header {
			for _, v := range v {
				c.raw = append(append(c.raw, k...), v...)
			}
		}
		switch r.URL.Path {
		case "/v1/traces":
			var in traces.ExportTraceServiceRequest
			if err := proto.Unmarshal(raw, &in); err != nil {
				t.Error(err)
			}
			for _, r := range in.ResourceSpans {
				for _, s := range r.ScopeSpans {
					c.spans = append(c.spans, s.Spans...)
				}
			}
		case "/v1/metrics":
			var in v1.ExportMetricsServiceRequest
			if err := proto.Unmarshal(raw, &in); err != nil {
				t.Error(err)
			}
			c.reports++
			for _, r := range in.ResourceMetrics {
				for _, s := range r.ScopeMetrics {
					for _, m := range s.Metrics {
						c.numbers[m.Name] = m
					}
				}
			}
		default:
			t.Errorf("something came to %s", r.URL.Path)
		}
	}))
	t.Cleanup(s.Close)
	c.URL = s.URL
	return c
}

// Raw is everything that came, as it came.
func (c *Collector) Raw() string {
	c.mu.Lock()
	defer c.mu.Unlock()
	return string(c.raw)
}

// Spans are all that came.
func (c *Collector) Spans() []*spans.Span {
	c.mu.Lock()
	defer c.mu.Unlock()
	return slices.Clone(c.spans)
}

// Reports is how often numbers came.
func (c *Collector) Reports() int {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.reports
}

// Number is what came last under a name, or nil.
func (c *Collector) Number(name string) *metrics.Metric {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.numbers[name]
}
