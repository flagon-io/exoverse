package server

import (
	"encoding/hex"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"slices"
	"strconv"
	"strings"
	"sync"
	"testing"
	"time"

	spans "go.opentelemetry.io/proto/otlp/trace/v1"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/telemetry"
	"github.com/flagon-io/exoverse/internal/telemetry/collector"
)

// kept is a log that several servers write.
type kept struct {
	mu  sync.Mutex
	all strings.Builder
}

func (k *kept) Write(b []byte) (int, error) { k.mu.Lock(); defer k.mu.Unlock(); return k.all.Write(b) }
func (k *kept) String() string              { k.mu.Lock(); defer k.mu.Unlock(); return k.all.String() }

// observed turns on telemetry and the log, for the servers that start after it.
func observed(t *testing.T) (*collector.Collector, *kept) {
	t.Helper()
	to, log := collector.New(t), &kept{}
	was := logs
	logs = slog.NewTextHandler(io.MultiWriter(log), &slog.HandlerOptions{Level: slog.LevelDebug, ReplaceAttr: func(_ []string, a slog.Attr) slog.Attr {
		if a.Key == slog.TimeKey || a.Key == "folder" || a.Key == "at" {
			return slog.Attr{}
		}
		return a
	}})
	stop, err := telemetry.Open(t.Context(), telemetry.Config{Endpoint: to.URL, Every: 100 * time.Millisecond, Roles: "all"}, slog.New(logs))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { stop(); logs = was })
	return to, log
}

// Everything that somebody could be known by goes in, and none of it comes out: not in a span, a number or a line of the log.
func TestTelemetryNamesNobody(t *testing.T) {
	to, log := observed(t)
	c := conf(t)
	c.Open, c.MailFrom, c.IPHeader = true, "Exoverse <noreply@example.com>", "X-Test-Ip"
	c.SMTP, _ = letterbox(t)
	p := start(t, c)
	host := p.enter("Hostperson")
	const (
		name, email, word = "Adalovely", "ada.lovely@example.com", "a-boat-full-of-bees"
		chat, street, ip  = "the-owl-flies-at-noon", "Seashell Lane", "203.0.113.77"
	)
	header := func(r *http.Request) {
		r.Header.Set("X-Test-Ip", ip)
		r.Header.Set("User-Agent", "Secretbrowser/1")
		r.Header.Set("Traceparent", "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01")
		r.Header.Set("Tracestate", "who="+name)
		r.Header.Set("Baggage", "who="+name)
	}
	send := func(method, path, body, cookie string) *http.Response {
		t.Helper()
		r, err := http.NewRequest(method, p.url+path, strings.NewReader(body))
		if err != nil {
			t.Fatal(err)
		}
		header(r)
		r.Header.Set("Content-Type", "application/json")
		if cookie != "" {
			r.Header.Set("Cookie", cookie)
		}
		got, err := http.DefaultClient.Do(r)
		if err != nil {
			t.Fatal(err)
		}
		_, _ = io.Copy(io.Discard, got.Body)
		_ = got.Body.Close()
		return got
	}
	in := send("POST", "/api/signup", fmt.Sprintf(`{"name":%q,"email":%q,"password":%q,"born":"1990-05-17"}`, name, email, word), "")
	if in.StatusCode != http.StatusNoContent || len(in.Cookies()) != 1 {
		t.Fatalf("signing up: %d", in.StatusCode)
	}
	ada := &somebody{place: p, cookie: in.Cookies()[0].Value}
	cookie := in.Cookies()[0].Name + "=" + ada.cookie
	ada.id = ada.me().ID
	ada.settle(2, 0)
	host.settle(0, 0)
	home := ada.home()
	line := ada.play()
	line.stand(t, 0)
	soon(t, "she plays", func() bool { return p.app.play.Playing(ada.id) })
	ada.types(http.StatusOK, "near", chat)
	ada.types(http.StatusOK, "", "/w Hostperson "+chat)
	at := along(2)
	tile := geo.TileOf(at)
	for _, ask := range [][3]string{
		{"POST", "/api/signin", fmt.Sprintf(`{"who":%q,"password":"wrong%s"}`, email, word)},
		{"GET", "/api/address?q=" + strings.ReplaceAll(street, " ", "+"), ""},
		{"GET", "/api/world/0/0?" + name, ""},
		{"GET", "/api/blueprints/" + home, ""},
		{"GET", "/api/people/" + ada.id, ""},
		{"GET", "/nowhere/" + name + "/" + ada.id, ""},
		{"PATCH", "/api/me", fmt.Sprintf(`{"name":%q}`, email)},
		{name, "/", ""}, // a method of their own
		{"GET", "/api/me", ""},
	} {
		send(ask[0], ask[1], ask[2], cookie)
	}
	// and what breaks says no more than what works: the table of friends is gone
	p.put("ALTER TABLE social.friends RENAME TO enemies")
	send("GET", "/api/people", "", cookie)
	send("PUT", "/api/friends/"+host.id, "", cookie)
	soon(t, "the numbers come", func() bool {
		return to.Number("exoverse.players") != nil && to.Number("http.server.request.duration") != nil && to.Number("db.client.operation.duration") != nil && to.Number("exoverse.call.duration") != nil && to.Number("exoverse.map.tiles") != nil && to.Number("exoverse.map.outside.duration") != nil
	})
	soon(t, "the last request comes", func() bool {
		return slices.ContainsFunc(to.Spans(), func(s *spans.Span) bool { return strings.HasPrefix(s.Name, "PUT /api/friends/") })
	})
	if !strings.Contains(log.String(), "42P01") {
		t.Errorf("the log doesn't say what broke:\n%.2000s", log.String())
	}
	private := map[string]string{
		"username": name, "username in small letters": strings.ToLower(name), "host": "Hostperson", "email": "ada.lovely", "password": word, "chat": chat, "street": "Seashell", "ip": ip, "browser": "Secretbrowser",
		"account": ada.id, "host's account": host.id, "home": home, "cookie": ada.cookie, "trace of theirs": "0af7651916cd43dd8448eb211c80319c",
		"tile": tile.String(), "e": strconv.Itoa(tile[0]), "s": strconv.Itoa(tile[1]), "lat": strconv.FormatFloat(at.Lat, 'f', 3, 64), "lon": strconv.FormatFloat(at.Lon, 'f', 3, 64), "a question to the database": "WHERE",
	}
	theirs, _ := hex.DecodeString(private["trace of theirs"])
	private["trace of theirs, packed"] = string(theirs)
	for where, all := range map[string]string{"telemetry": to.Raw(), "log": log.String()} {
		if len(all) < 1000 {
			t.Errorf("the %s has only %d bytes", where, len(all))
		}
		for what, no := range private {
			if no == "" {
				t.Fatalf("no %s to look for", what)
			}
			if i := strings.Index(all, no); i >= 0 {
				t.Errorf("the %s has the %s in it: %q", where, what, all[max(0, i-120):min(len(all), i+60)])
			}
		}
	}
}

// One request is one trace, whichever servers have a part in it, over calls, requests that are passed on, and the bus.
func TestOneRequestIsOneTrace(t *testing.T) {
	to, _ := observed(t)
	p := start(t, conf(t))
	host, ada := p.enter("Host"), p.enter("Ada")
	host.settle(0, 0)
	ada.settle(1, 0)
	ada.ask(http.StatusOK, "PUT", "/api/friends/"+host.id, nil, nil)
	var all []*spans.Span
	soon(t, "all of it comes", func() bool {
		all = nil
		var trace []byte
		for _, s := range to.Spans() {
			if s.Name == "POST /api/settle" {
				trace = s.TraceId // the last of them
			}
		}
		if trace == nil {
			return false
		}
		for _, s := range to.Spans() {
			if string(s.TraceId) == string(trace) {
				all = append(all, s)
			}
		}
		return slices.ContainsFunc(all, func(s *spans.Span) bool { return s.Name == "hear live" }) &&
			slices.ContainsFunc(all, func(s *spans.Span) bool { return s.Name == "POST /api/settle" && len(s.ParentSpanId) == 0 })
	})
	time.Sleep(300 * time.Millisecond)
	by, count := map[string]*spans.Span{}, map[string]int{}
	for _, s := range all {
		by[string(s.SpanId)] = s
		what, _, _ := strings.Cut(s.Name, " ")
		if s.Kind == spans.Span_SPAN_KIND_CLIENT && strings.Contains(s.Name, ".") && what != strings.ToUpper(what) {
			what = "ask"
		} else if s.Kind == spans.Span_SPAN_KIND_SERVER && what != "POST" {
			what = "answer"
		}
		count[what]++
	}
	for _, s := range all {
		if len(s.ParentSpanId) > 0 && by[string(s.ParentSpanId)] == nil {
			t.Errorf("%s belongs to a span that never came", s.Name)
		}
	}
	t.Log(count)
	if count["SELECT"] == 0 || count["INSERT"] == 0 || count["hear"] == 0 {
		t.Errorf("something is missing: %v", count)
	}
	if inParts && (count["POST"] < 2 || count["ask"] == 0 || count["answer"] == 0) {
		t.Errorf("the parts are not in one trace: %v", count)
	}
}

// Telemetry is no reason to ask the database, nor to send anything, while nobody is here.
func TestTelemetryLetsAnIdleServerSleep(t *testing.T) {
	to, _ := observed(t)
	p := start(t, conf(t))
	p.enter("Host").settle(0, 0)
	asked := func() int { return strings.Count(to.Raw(), "/v1/") }
	for was := -1; was != asked(); time.Sleep(6 * time.Second) { // spans wait for five
		was = asked()
	}
	was := asked()
	for range 10 {
		time.Sleep(300 * time.Millisecond)
		for _, at := range []string{"/healthz", "/readyz"} {
			r, err := http.Get(p.url + at)
			if err != nil {
				t.Fatal(err)
			}
			_ = r.Body.Close()
		}
	}
	time.Sleep(5 * time.Second)
	if now := asked(); now != was {
		t.Errorf("sent something %d times while nobody was here", now-was)
	}
}
