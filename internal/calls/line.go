package calls

import (
	"bytes"
	"cmp"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"math/rand/v2"
	"net"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/telemetry"
	"github.com/flagon-io/exoverse/internal/web"
)

// Calls over the network are signed with a secret that all the servers share, and good for a moment only. The way in for them has an
// address of its own, which nobody outside is to reach: the one for players knows nothing of it.

const (
	path    = "/call/"
	fresh   = 30 * time.Second
	largest = 32 << 20
	// tries is how often something is asked that may be asked again.
	tries = 3
	// tired is after how many failures in a row nobody is asked for a while, so that whoever waits hears at once that it is of no use.
	tired = 5
	rest  = 2 * time.Second

	headAsking  = "Exoverse-Asking"
	headTime    = "Exoverse-Time"
	headSign    = "Exoverse-Sign"
	headAnswer  = "Exoverse-Answer" // only whoever knows the calls sets it: a proxy in between that says no does not
	headRequest = "X-Request-Id"
	headTrace   = "Traceparent"
)

var errShape = web.Broke("it speaks of something else", nil)

func marshal(v any) ([]byte, error)     { return json.Marshal(v) }
func unmarshal(raw []byte, v any) error { return json.Unmarshal(raw, v) }

// Away is a call without an answer: whoever has it isn't there, or something broke.
type Away struct {
	Call string
	Err  error
}

func (a *Away) Error() string { return fmt.Sprintf("%s: no answer: %v", a.Call, a.Err) }
func (a *Away) Unwrap() error { return a.Err }
func (a *Away) Kind() string  { return a.Call + ": no answer: " + web.Kind(a.Err) }

// Unavailable has package web say that it may work in a moment.
func (a *Away) Unavailable() bool { return true }

// key is the secret for calls, which is another one than what the servers of a cluster know each other by.
func key(secret string) []byte {
	m := hmac.New(sha256.New, []byte(secret))
	m.Write([]byte("exoverse calls 1"))
	return m.Sum(nil)
}
func sign(key []byte, name, at, as, request string, body []byte) string {
	sum := sha256.Sum256(body)
	m := hmac.New(sha256.New, key)
	for _, part := range []string{name, at, as, request, hex.EncodeToString(sum[:])} {
		fmt.Fprintf(m, "%d:%s\n", len(part), part)
	}
	return hex.EncodeToString(m.Sum(nil))
}

// line is the way to another program.
type line struct {
	to   string
	key  []byte
	http *http.Client

	mu    sync.Mutex
	fails int
	until time.Time
}

// There is the way to a program at an address, which knows the same secret.
func There(address, secret string) Way {
	return Way{line: &line{to: strings.TrimSuffix(address, "/") + path, key: key(secret), http: &http.Client{
		Transport: &http.Transport{
			DialContext:         (&net.Dialer{Timeout: time.Second, KeepAlive: 30 * time.Second}).DialContext,
			MaxIdleConnsPerHost: 32, IdleConnTimeout: 90 * time.Second, TLSHandshakeTimeout: 2 * time.Second,
		},
		// nobody who answers sends one elsewhere, and what is signed is meant for them alone
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}}}
}

// Far says whether it leads to another program.
func (w Way) Far() bool { return w.line != nil }

func (l *line) resting() bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	return time.Now().Before(l.until)
}
func (l *line) went(well bool) {
	l.mu.Lock()
	defer l.mu.Unlock()
	if well {
		l.fails = 0
	} else if l.fails++; l.fails >= tired {
		l.until = time.Now().Add(rest)
	}
}

func (l *line) ask(ctx context.Context, name string, k kind, body []byte) ([]byte, error) {
	for n := 1; ; n++ {
		if l.resting() {
			return nil, &Away{name, errors.New("it didn't answer the last times")}
		}
		out, err := l.try(ctx, name, body)
		away, no := errors.AsType[*Away](err)
		if ctx.Err() == nil || !no {
			l.went(!no)
		}
		if !no {
			return out, err
		}
		// if nobody was there it can't have been done, whatever it was
		op, dialed := errors.AsType[*net.OpError](away.Err)
		if n == tries || ctx.Err() != nil || (k == once && !(dialed && op.Op == "dial")) {
			return nil, err
		}
		wait := time.Duration(n*n) * (40 + rand.N(time.Duration(40))) * time.Millisecond
		select {
		case <-ctx.Done():
			return nil, err
		case <-time.After(wait):
		}
	}
}

// broke is an answer that says it broke there, which trying again at once doesn't mend.
type broke struct{ call string }

func (b *broke) Error() string { return b.call + " broke over there" }
func (b *broke) Kind() string  { return b.Error() }

func (l *line) try(ctx context.Context, name string, body []byte) ([]byte, error) {
	r, err := http.NewRequestWithContext(ctx, http.MethodPost, l.to+name, bytes.NewReader(body))
	if err != nil {
		return nil, web.Broke(name+": the address of whoever answers can't be read", nil)
	}
	t, at, as := web.TraceOf(ctx), strconv.FormatInt(time.Now().Unix(), 10), Asking(ctx)
	h := r.Header
	h.Set("Content-Type", "application/json")
	h.Set(headTime, at)
	h.Set(headAsking, as)
	h.Set(headRequest, t.Request)
	if at := cmp.Or(telemetry.Parent(ctx), t.Parent); at != "" {
		h.Set(headTrace, at)
	}
	h.Set(headSign, sign(l.key, name, at, as, t.Request, body))
	got, err := l.http.Do(r)
	if err != nil {
		// without the address it was sent to
		if ctx.Err() != nil {
			return nil, &Away{name, ctx.Err()}
		}
		return nil, &Away{name, errors.Unwrap(err)}
	}
	defer func() { _ = got.Body.Close() }()
	raw, err := io.ReadAll(io.LimitReader(got.Body, largest))
	switch {
	case err != nil:
		return nil, &Away{name, err}
	case got.Header.Get(headAnswer) == "":
		return nil, &Away{name, web.Broke(fmt.Sprintf("somebody else said %d", got.StatusCode), nil)}
	case got.StatusCode == http.StatusOK:
		return raw, nil
	case got.StatusCode >= 500:
		return nil, &broke{name}
	}
	var no struct {
		Say   string `json:"error"`
		Field string `json:"field"`
	}
	if err := json.Unmarshal(raw, &no); err != nil {
		return nil, &Away{name, errShape}
	}
	return nil, &web.Refused{Status: got.StatusCode, Say: no.Say, Field: no.Field}
}

// Handler answers calls that come over the network, for these desks. It belongs on an address that only the other servers reach.
func Handler(log *slog.Logger, secret string, desks ...*Desk) http.Handler {
	k := key(secret)
	find := func(name string) (a answer, known bool) {
		for _, d := range desks {
			if a, known = d.all[name]; known {
				break
			}
		}
		return a, known
	}
	no := func(w http.ResponseWriter, status int, say, field string) {
		_ = web.Answer(w, status, map[string]string{"error": say, "field": field})
	}
	mux := http.NewServeMux()
	mux.HandleFunc("POST "+path+"{name}", func(w http.ResponseWriter, r *http.Request) {
		body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, largest))
		if err != nil {
			return
		}
		h, name := r.Header, r.PathValue("name")
		at, _ := strconv.ParseInt(h.Get(headTime), 10, 64)
		off := time.Since(time.Unix(at, 0))
		good := hmac.Equal([]byte(h.Get(headSign)), []byte(sign(k, name, h.Get(headTime), h.Get(headAsking), h.Get(headRequest), body)))
		if !good || max(off, -off) > fresh {
			log.Warn("a call that nobody here signed, or a clock that is wrong")
			http.Error(w, "No", http.StatusUnauthorized) // without the mark of an answer: it says nothing about what was asked
			return
		}
		a, known := find(name)
		if !known {
			log.Warn("a call for somebody else", "call", name)
			http.Error(w, "Not here", http.StatusNotFound)
			return
		}
		ctx, stop := context.WithTimeout(r.Context(), a.most)
		defer stop()
		ctx = web.Tracing(As(ctx, h.Get(headAsking)), web.Trace{Request: h.Get(headRequest), Parent: h.Get(headTrace), Passed: true})
		ctx, done := telemetry.Answered(ctx, name, h.Get(headTrace))
		out, err := func() (out []byte, err error) {
			defer func() {
				if e := recover(); e != nil {
					err = web.Fell(e)
				}
			}()
			return a.raw(ctx, body)
		}()
		done(err)
		w.Header().Set(headAnswer, "1")
		if refused, is := errors.AsType[*web.Refused](err); is {
			no(w, cmp.Or(refused.Status, http.StatusUnprocessableEntity), refused.Say, refused.Field)
			return
		}
		if err != nil {
			if r.Context().Err() == nil {
				log.Error("a call failed", "call", name, "request", h.Get(headRequest), "error", web.Kind(err))
			}
			no(w, http.StatusInternalServerError, "", "")
			return
		}
		_ = web.Raw(w, http.StatusOK, out)
	})
	return mux
}
