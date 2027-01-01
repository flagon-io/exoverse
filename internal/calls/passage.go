package calls

import (
	"context"
	"crypto/hmac"
	"errors"
	"log/slog"
	"net"
	"net/http"
	"net/http/httputil"
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/web"
)

// Players come to one address, whichever program has what they ask for. The one that stands there passes on what isn't its own, over the
// same line as the calls and signed like them. It adds no rights: who somebody is, the other one finds out from their cookie. What it is
// trusted with is where they ask from.

const headFrom = "Exoverse-From"

// passing is what is signed of a request on its way through. What is in it isn't: it can be large, and says itself who sends it.
func passing(k []byte, r *http.Request, at, from, request string) string {
	return sign(k, "through "+r.Method+" "+r.URL.RequestURI(), at, from, request, nil)
}

type outer struct{}

// signing puts the signature on last, when nothing about the request changes any more.
type signing struct {
	key []byte
	http.RoundTripper
}

func (s signing) RoundTrip(r *http.Request) (*http.Response, error) {
	at := strconv.FormatInt(time.Now().Unix(), 10)
	r = r.Clone(r.Context())
	r.Header.Set(headTime, at)
	r.Header.Set(headSign, passing(s.key, r, at, r.Header.Get(headFrom), r.Header.Get(headRequest)))
	return s.RoundTripper.RoundTrip(r)
}

// Through passes requests of players on to the program at an address, lines that stay open included. from says where one comes from.
func Through(log *slog.Logger, address, secret string, from func(*http.Request) string) (http.Handler, error) {
	to, err := url.Parse(address)
	if err != nil {
		return nil, errors.New("the address of another program can't be read")
	}
	return passed(&httputil.ReverseProxy{
		Transport: signing{key(secret), &http.Transport{DialContext: (&net.Dialer{Timeout: time.Second, KeepAlive: 30 * time.Second}).DialContext, MaxIdleConnsPerHost: 64, IdleConnTimeout: 90 * time.Second, TLSHandshakeTimeout: 2 * time.Second, DisableCompression: true}},
		Rewrite: func(p *httputil.ProxyRequest) {
			p.SetURL(to)
			p.Out.URL.RawQuery = p.In.URL.RawQuery // as it was written: the other one reads it the same way
			h, at, t := p.Out.Header, web.Origin(p.In), web.TraceOf(p.In.Context())
			p.Out.Host = p.In.Host
			h.Set("X-Forwarded-Proto", at.Scheme)
			h.Set("X-Forwarded-Host", at.Host)
			h.Set(headFrom, from(p.In))
			h.Set(headRequest, t.Request)
			h.Del(headTrace)
			if t.Parent != "" {
				h.Set(headTrace, t.Parent)
			}
		},
		FlushInterval: -1,
		// what the other one says of its answer counts, and isn't said twice
		ModifyResponse: func(r *http.Response) error {
			if h, ok := r.Request.Context().Value(outer{}).(http.Header); ok {
				for k := range r.Header {
					h.Del(k)
				}
			}
			return nil
		},
		ErrorLog: slog.NewLogLogger(log.Handler(), slog.LevelWarn),
		ErrorHandler: func(w http.ResponseWriter, r *http.Request, err error) {
			web.Handle(log, func(http.ResponseWriter, *http.Request) error {
				if large, ok := errors.AsType[*http.MaxBytesError](err); ok {
					return large
				}
				if op, ok := errors.AsType[*url.Error](err); ok {
					err = op.Err // without the address
				}
				return &Away{"what was passed on", err}
			})(w, r)
		},
	}), nil
}

// passed remembers which headers the answer has already.
func passed(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), outer{}, w.Header())))
	})
}

// Entry is the other end: it answers calls, and lets requests of players through to public that another one of ours has passed on.
// Nothing else gets an answer. trusted is the header by which public would otherwise go for where somebody asks from.
func Entry(log *slog.Logger, secret, trusted string, calls, public http.Handler) http.Handler {
	k := key(secret)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasPrefix(r.URL.Path, path) {
			calls.ServeHTTP(w, r)
			return
		}
		h := r.Header
		at, _ := strconv.ParseInt(h.Get(headTime), 10, 64)
		off := time.Since(time.Unix(at, 0))
		if !hmac.Equal([]byte(h.Get(headSign)), []byte(passing(k, r, h.Get(headTime), h.Get(headFrom), h.Get(headRequest)))) || max(off, -off) > fresh {
			log.Warn("something was passed on that nobody here signed, or a clock is wrong")
			http.Error(w, "No", http.StatusUnauthorized)
			return
		}
		r = r.WithContext(web.Tracing(r.Context(), web.Trace{Request: h.Get(headRequest), Parent: h.Get(headTrace), Passed: true}))
		r.Header = h.Clone()
		r.RemoteAddr = net.JoinHostPort(h.Get(headFrom), "0")
		for _, name := range []string{headTime, headSign, headFrom, headRequest, trusted, web.HeadCloudflare} {
			if name != "" {
				r.Header.Del(name)
			}
		}
		public.ServeHTTP(w, r)
	})
}
