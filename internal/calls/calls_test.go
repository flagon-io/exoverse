package calls

import (
	"bytes"
	"context"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/database/testdb"
	"github.com/flagon-io/exoverse/internal/web"
)

const word = "only for a test, and long enough"

type ask struct {
	Who  string `json:"who"`
	Many int    `json:"many"`
}
type said struct {
	Who, Asking, Request, Parent string
	Leaks                        bool
}
type leak struct{}

var (
	look  = Reading[ask, said]("test.look")
	twice = Again[ask, int]("test.twice")
	only  = Once[ask, int]("test.only")
	slow  = Reading[ask, None]("test.slow").Within(80 * time.Millisecond)
)

func desk() *Desk {
	d := NewDesk("test")
	Answer(d, look, func(ctx context.Context, in ask) (said, error) {
		switch in.Who {
		case "nobody":
			return said{}, web.About("who", web.Refuse(http.StatusNotFound, "There is no such player"))
		case "trouble":
			return said{}, errors.New("a table is on fire")
		}
		t := web.TraceOf(ctx)
		return said{in.Who, Asking(ctx), t.Request, t.Parent, ctx.Value(leak{}) != nil}, nil
	})
	Answer(d, twice, func(_ context.Context, in ask) (int, error) { return in.Many * 2, nil })
	Answer(d, only, func(_ context.Context, in ask) (int, error) { return in.Many, nil })
	Answer(d, slow, func(ctx context.Context, _ ask) (None, error) { <-ctx.Done(); return None{}, ctx.Err() })
	return d
}

// both runs a test on either way.
func both(t *testing.T, do func(t *testing.T, w Way)) {
	t.Run("here", func(t *testing.T) { do(t, Here(desk())) })
	t.Run("there", func(t *testing.T) {
		srv := httptest.NewServer(Handler(slog.New(slog.DiscardHandler), word, desk()))
		defer srv.Close()
		do(t, There(srv.URL, word))
	})
}

func TestTheSameCrossesOverEitherWay(t *testing.T) {
	both(t, func(t *testing.T, w Way) {
		ctx := context.WithValue(As(t.Context(), "ada"), leak{}, true)
		ctx = web.Tracing(ctx, web.Trace{Request: "r1", Parent: "00-1-2-01"})
		got, err := Ask(ctx, w, look, ask{Who: "ben"})
		if want := (said{Who: "ben", Asking: "ada", Request: "r1", Parent: "00-1-2-01"}); err != nil || got != want {
			t.Errorf("%+v %v, want %+v", got, err, want)
		}
		_, err = Ask(ctx, w, look, ask{Who: "nobody"})
		no, ok := errors.AsType[*web.Refused](err)
		if !ok || no.Status != http.StatusNotFound || no.Say != "There is no such player" || no.Field != "who" {
			t.Errorf("a no came back as %v", err)
		}
		if _, err = Ask(ctx, w, look, ask{Who: "trouble"}); err == nil || web.IsRefused(err) {
			t.Errorf("trouble came back as %v", err)
		}
		if w.Far() && strings.Contains(err.Error(), "fire") {
			t.Error("tells over the network what broke")
		}
		begin := time.Now()
		if _, err := Ask(ctx, w, slow, ask{}); err == nil || time.Since(begin) > time.Second {
			t.Errorf("%v after %v", err, time.Since(begin))
		}
	})
}

func TestNothingElsewhereChangesWithinATransaction(t *testing.T) {
	db := testdb.Open(t)
	both(t, func(t *testing.T, w Way) {
		_ = db.Do(t.Context(), func(ctx context.Context) error {
			if _, err := Ask(ctx, w, twice, ask{Many: 1}); !errors.Is(err, ErrWithin) {
				t.Errorf("%v", err)
			}
			if _, err := Ask(ctx, w, only, ask{Many: 1}); !errors.Is(err, ErrWithin) {
				t.Errorf("%v", err)
			}
			if _, err := Ask(ctx, w, look, ask{Who: "ben"}); err != nil {
				t.Errorf("can't read: %v", err)
			}
			return nil
		})
	})
}

func TestOnlyWhatMayBeRepeatedIsTriedAgain(t *testing.T) {
	var asked atomic.Int32
	inner := Handler(slog.New(slog.DiscardHandler), word, desk())
	fails := int32(2)
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if asked.Add(1) <= fails { // like a proxy in front of something that isn't up yet
			http.Error(w, "nobody home", http.StatusBadGateway)
			return
		}
		inner.ServeHTTP(w, r)
	}))
	defer srv.Close()
	if n, err := Ask(t.Context(), There(srv.URL, word), twice, ask{Many: 4}); err != nil || n != 8 || asked.Load() != 3 {
		t.Errorf("%d %v after %d tries", n, err, asked.Load())
	}
	asked.Store(0)
	_, err := Ask(t.Context(), There(srv.URL, word), only, ask{Many: 4})
	if away, ok := errors.AsType[*Away](err); !ok || asked.Load() != 1 || strings.Contains(away.Error(), "127.0.0.1") {
		t.Errorf("%v after %d tries", err, asked.Load())
	}
	// somebody who never answers is left alone for a while
	fails = 1 << 30
	w := There(srv.URL, word)
	for range 4 {
		_, _ = Ask(t.Context(), w, twice, ask{})
	}
	asked.Store(0)
	if _, err := Ask(t.Context(), w, twice, ask{}); err == nil || asked.Load() != 0 {
		t.Errorf("%v, and asked %d times", err, asked.Load())
	}
}

func TestNobodyIsAnsweredWhoDoesntKnowTheSecret(t *testing.T) {
	var log bytes.Buffer
	srv := httptest.NewServer(Handler(slog.New(slog.NewTextHandler(&log, nil)), word, desk()))
	defer srv.Close()
	if _, err := Ask(As(t.Context(), "ada"), There(srv.URL, "another word, just as long"), look, ask{Who: "ben"}); err == nil || web.IsRefused(err) {
		t.Errorf("%v", err)
	}
	send := func(change func(h http.Header), body string) int {
		at := time.Now()
		r, _ := http.NewRequest(http.MethodPost, srv.URL+path+"test.look", strings.NewReader(body))
		stamp := func(t time.Time) {
			s := t.Unix()
			r.Header.Set(headTime, strconv.FormatInt(s, 10))
			r.Header.Set(headSign, sign(key(word), "test.look", strconv.FormatInt(s, 10), "ada", "", []byte(`{"who":"ben","many":0}`)))
		}
		r.Header.Set(headAsking, "ada")
		stamp(at)
		if change != nil {
			change(r.Header)
		}
		if r.Header.Get("Old") != "" {
			stamp(at.Add(-time.Minute))
		}
		got, err := http.DefaultClient.Do(r)
		if err != nil {
			t.Fatal(err)
		}
		defer got.Body.Close()
		return got.StatusCode
	}
	const body = `{"who":"ben","many":0}`
	for what, status := range map[string]int{
		"as it is":          send(nil, body),
		"in another name":   send(func(h http.Header) { h.Set(headAsking, "mallory") }, body),
		"something else":    send(nil, `{"who":"mallory","many":0}`),
		"without a word":    send(func(h http.Header) { h.Del(headSign) }, body),
		"from a minute ago": send(func(h http.Header) { h.Set("Old", "1") }, body),
	} {
		if (status == http.StatusOK) != (what == "as it is") {
			t.Errorf("%s: %d", what, status)
		}
	}
	for _, private := range []string{"ada", "ben", "mallory", "127.0.0.1"} {
		if strings.Contains(log.String(), private) {
			t.Errorf("the log knows %s: %s", private, log.String())
		}
	}
}

func BenchmarkHere(b *testing.B) {
	w := Here(desk())
	for b.Loop() {
		_, _ = Ask(b.Context(), w, twice, ask{Many: 1})
	}
}
