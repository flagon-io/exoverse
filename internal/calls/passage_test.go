package calls

import (
	"bufio"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/web"
)

const passes = "a secret that is long enough"

// through is a front with one program behind it, and what stands inside.
func through(t *testing.T, public http.HandlerFunc) (front, inside *httptest.Server) {
	t.Helper()
	log := slog.New(slog.DiscardHandler)
	inside = httptest.NewServer(Entry(log, passes, "Fly-Client-Ip", Handler(log, passes), public))
	t.Cleanup(inside.Close)
	to, err := Through(log, inside.URL, passes, func(*http.Request) string { return "203.0.113.7" })
	if err != nil {
		t.Fatal(err)
	}
	front = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Security-Policy", "the front's")
		w.Header().Set("X-Only", "front")
		to.ServeHTTP(w, r.WithContext(web.Tracing(r.Context(), web.Trace{Request: "number one"})))
	}))
	t.Cleanup(front.Close)
	return front, inside
}

func TestWhatIsPassedOnArrivesAsItWas(t *testing.T) {
	var got *http.Request
	var body string
	front, _ := through(t, func(w http.ResponseWriter, r *http.Request) {
		raw, _ := io.ReadAll(r.Body)
		got, body = r, string(raw)
		w.Header().Set("Content-Security-Policy", "its own")
		w.WriteHeader(http.StatusTeapot)
	})
	r, _ := http.NewRequest(http.MethodPost, front.URL+"/pair/a%2Fb?x=1;2&y=%20", strings.NewReader("a film"))
	r.Header.Set("Cookie", "k=v")
	r.Header.Set("Exoverse-From", "10.0.0.1") // whoever plays can say what they like
	r.Header.Set("Exoverse-Sign", "mine")
	r.Header.Set("Fly-Client-IP", "10.0.0.2")
	r.Header.Set("Traceparent", "nonsense")
	a, err := http.DefaultClient.Do(r)
	if err != nil {
		t.Fatal(err)
	}
	_ = a.Body.Close()
	if a.StatusCode != http.StatusTeapot || len(a.Header.Values("Content-Security-Policy")) != 1 || a.Header.Get("Content-Security-Policy") != "its own" || a.Header.Get("X-Only") != "front" {
		t.Errorf("the answer is %d %v", a.StatusCode, a.Header)
	}
	if got == nil {
		t.Fatal("it never arrived")
	}
	if got.RequestURI != "/pair/a%2Fb?x=1;2&y=%20" || body != "a film" || got.Header.Get("Cookie") != "k=v" || "http://"+got.Host != front.URL {
		t.Errorf("%s at %s, %q", got.RequestURI, got.Host, body)
	}
	if got.RemoteAddr != "203.0.113.7:0" || got.Header.Get("Fly-Client-IP") != "" || got.Header.Get("Exoverse-Sign") != "" || got.Header.Get("Traceparent") != "" {
		t.Errorf("it comes from %s with %v", got.RemoteAddr, got.Header)
	}
	if web.TraceOf(got.Context()).Request != "number one" {
		t.Error("the number got lost")
	}
}

func TestNobodyComesInByTheSideDoor(t *testing.T) {
	reached := false
	_, inside := through(t, func(http.ResponseWriter, *http.Request) { reached = true })
	for _, h := range []http.Header{{}, {"Exoverse-Time": {"1"}, "Exoverse-Sign": {"x"}}} {
		r, _ := http.NewRequest(http.MethodGet, inside.URL+"/api/me", nil)
		r.Header = h
		a, err := http.DefaultClient.Do(r)
		if err != nil {
			t.Fatal(err)
		}
		_ = a.Body.Close()
		if a.StatusCode != http.StatusUnauthorized || reached {
			t.Errorf("%v came in with %d", h, a.StatusCode)
		}
	}
	// what was signed for one thing is good for nothing else
	k := key(passes)
	r := httptest.NewRequest(http.MethodGet, "/api/me", nil)
	if at := "1"; passing(k, r, at, "a", "b") == passing(k, httptest.NewRequest(http.MethodDelete, "/api/me", nil), at, "a", "b") || passing(k, r, at, "a", "b") == sign(k, "GET /api/me", at, "a", "b", nil) {
		t.Error("one signature for two things")
	}
}

func TestWhatComesBitByBitIsPassedOnBitByBit(t *testing.T) {
	more := make(chan bool)
	front, _ := through(t, func(w http.ResponseWriter, _ *http.Request) {
		_, _ = io.WriteString(w, "one\n")
		_ = http.NewResponseController(w).Flush()
		<-more
	})
	defer close(more)
	a, err := http.Get(front.URL + "/api/stream")
	if err != nil {
		t.Fatal(err)
	}
	defer a.Body.Close()
	line := make(chan string, 1)
	go func() { s, _ := bufio.NewReader(a.Body).ReadString('\n'); line <- s }()
	select {
	case s := <-line:
		if s != "one\n" {
			t.Errorf("%q", s)
		}
	case <-time.After(5 * time.Second):
		t.Error("it waits for the end")
	}
}

func TestAPartThatIsAwayIsA503(t *testing.T) {
	front, inside := through(t, func(http.ResponseWriter, *http.Request) {})
	inside.Close()
	a, err := http.Get(front.URL + "/api/me")
	if err != nil {
		t.Fatal(err)
	}
	defer a.Body.Close()
	raw, _ := io.ReadAll(a.Body)
	if a.StatusCode != http.StatusServiceUnavailable || strings.Contains(string(raw), "127.0.0.1") {
		t.Errorf("%d %s", a.StatusCode, raw)
	}
}
