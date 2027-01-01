// Package web has what every way in over HTTP shares: answers and refusals as JSON, and bodies that are what they should be.
package web

import (
	"cmp"
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/url"
	"reflect"
	"strconv"
	"strings"
)

// Refused is something that can't be done, with the reason to show.
type Refused struct {
	Status int
	Say    string
	// Field is which part of a form it is about, if it is about one.
	Field string
}

func (r *Refused) Error() string { return r.Say }

// Refuse says no, and why.
func Refuse(status int, say string, with ...any) error {
	if len(with) > 0 {
		say = fmt.Sprintf(say, with...)
	}
	return &Refused{Status: status, Say: say}
}

// About says which field of a form a refusal is about. Any other error stays as it is.
func About(field string, err error) error {
	if no, ok := errors.AsType[*Refused](err); ok {
		return &Refused{no.Status, no.Say, field}
	}
	return err
}

// IsRefused tells a no from something that broke.
func IsRefused(err error) bool {
	_, no := errors.AsType[*Refused](err)
	return no
}

// Answer sends something as JSON.
func Answer(w http.ResponseWriter, status int, body any) error {
	raw, err := json.Marshal(body)
	if err != nil {
		return err
	}
	return Raw(w, status, raw)
}

// Raw sends what is JSON already.
func Raw(w http.ResponseWriter, status int, raw []byte) error {
	h := w.Header()
	h.Set("Content-Type", "application/json")
	if h.Get("Cache-Control") == "" {
		h.Set("Cache-Control", "private, no-store")
	}
	w.WriteHeader(status)
	_, _ = w.Write(raw) // whoever is gone doesn't need it
	return nil
}

// Done is for what needs no answer.
func Done(w http.ResponseWriter) error {
	w.WriteHeader(http.StatusNoContent)
	return nil
}

// Handle makes a handler of something that can fail.
func Handle(log *slog.Logger, do func(http.ResponseWriter, *http.Request) error) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if err := do(w, r); err != nil {
			fail(log, w, r, err)
		}
	}
}

// Route is what a request was for, for the logs: never its address, which can have the code of a link or a place in it.
func Route(r *http.Request) string {
	if r.Pattern == "" {
		return "none"
	}
	return r.Pattern
}

// Method is how it was asked, for the logs as well: one of those there are, since anybody can send any word in its place.
func Method(r *http.Request) string {
	switch r.Method {
	case http.MethodGet, http.MethodHead, http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete, http.MethodOptions:
		return r.Method
	}
	return "other"
}

// Trace is by what one finds everything again that happened because of one request, on whichever server: a number of our own, and what a
// tool for traces has sent along, if there is one.
type Trace struct {
	Request, Parent string
	// Passed is that another one of our servers has sent it, and signed it.
	Passed bool
}
type trace struct{}

// Tracing puts it into the context, and TraceOf takes it out again.
func Tracing(ctx context.Context, t Trace) context.Context {
	return context.WithValue(ctx, trace{}, t)
}
func TraceOf(ctx context.Context) Trace { t, _ := ctx.Value(trace{}).(Trace); return t }

func fail(log *slog.Logger, w http.ResponseWriter, r *http.Request, err error) {
	no, refused := errors.AsType[*Refused](err)
	_, large := errors.AsType[*http.MaxBytesError](err)
	sql, asked := errors.AsType[interface {
		error
		SQLState() string
	}](err)
	gone, away := errors.AsType[interface {
		error
		Unavailable() bool
	}](err)
	say := func(status int, what string) { _ = Answer(w, status, map[string]string{"error": what}) }
	w.Header().Del("Cache-Control")
	switch {
	case refused:
		if no.Field != "" {
			_ = Answer(w, no.Status, map[string]string{"error": no.Say, "field": no.Field})
			return
		}
		say(no.Status, no.Say)
	case large:
		say(http.StatusRequestEntityTooLarge, "That is too much at once")
	case asked && (sql.SQLState() == "22P05" || sql.SQLState() == "22021"):
		say(http.StatusBadRequest, "There are signs in there that no text has")
	case asked && sql.SQLState() == "22P02": // no id looks like that, so there is nothing by that name
		say(http.StatusNotFound, "There is no such thing")
	case r.Context().Err() != nil: // whoever asked is gone
	case away && gone.Unavailable():
		log.Warn("somebody doesn't answer", "method", Method(r), "route", Route(r), "request", TraceOf(r.Context()).Request, "error", Kind(err))
		w.Header().Set("Retry-After", "2")
		say(http.StatusServiceUnavailable, "A part of the server doesn't answer. Try again in a moment")
	default:
		log.Error("failed", "method", Method(r), "route", Route(r), "request", TraceOf(r.Context()).Request, "error", Kind(err))
		say(http.StatusInternalServerError, "Something broke on the server. Try again")
	}
}

// ---------- what comes in ----------

// Body takes all of a request, up to so many bytes.
func Body(w http.ResponseWriter, r *http.Request, most int64) ([]byte, error) {
	raw, err := io.ReadAll(http.MaxBytesReader(w, r.Body, most))
	if err != nil {
		return nil, err
	}
	if !jsontext.Value(raw).IsValid() {
		return nil, Refuse(http.StatusBadRequest, "The body is not JSON")
	}
	return raw, nil
}

// Read takes the body of a request into a struct. What the struct doesn't know is refused, and so is a field that isn't there, unless
// it is a pointer or may be left out.
func Read(w http.ResponseWriter, r *http.Request, most int64, into any) error {
	raw, err := Body(w, r, most)
	if err != nil {
		return err
	}
	return Parse(raw, into)
}

// Parse is Read for what is here already.
func Parse(raw []byte, into any) error {
	if err := json.Unmarshal(raw, into, json.RejectUnknownMembers(true)); err != nil {
		return Refuse(http.StatusBadRequest, "Can't read that: %s", Wrong(err))
	}
	if gone := missing(raw, reflect.TypeOf(into).Elem()); gone != "" {
		return Refuse(http.StatusBadRequest, "Can't read that: %s is missing", gone)
	}
	return nil
}

// Wrong says what is the matter with some JSON, and where in it, without a word about how it is kept here.
func Wrong(err error) string {
	if no, ok := errors.AsType[*json.SemanticError](err); ok {
		at := strings.ReplaceAll(strings.TrimPrefix(string(no.JSONPointer), "/"), "/", ".")
		switch {
		case errors.Is(err, json.ErrUnknownName):
			return at + " is nothing we know"
		case no.Err != nil:
			return Wrong(no.Err)
		case no.JSONKind != 0:
			return fmt.Sprintf("%s can't be a %s", cmp.Or(at, "the whole of it"), no.JSONKind)
		}
	}
	return strings.TrimPrefix(err.Error(), "json: ")
}

var reads = reflect.TypeFor[json.Unmarshaler]()

func missing(raw []byte, t reflect.Type) string {
	if t.Kind() != reflect.Struct || reflect.PointerTo(t).Implements(reads) {
		return ""
	}
	var all map[string]jsontext.Value
	if json.Unmarshal(raw, &all) != nil || all == nil {
		return "everything"
	}
	for f := range t.Fields() {
		name, more, _ := strings.Cut(f.Tag.Get("json"), ",")
		if f.Anonymous && name == "" {
			if gone := missing(raw, f.Type); gone != "" {
				return gone
			}
			continue
		}
		if !f.IsExported() || name == "-" || name == "" {
			continue
		}
		v, there := all[name]
		null := string(v) == "null"
		if f.Type.Kind() == reflect.Pointer {
			if there && !null {
				if gone := missing(v, f.Type.Elem()); gone != "" {
					return name + "." + gone
				}
			}
			continue
		}
		if !there && strings.HasPrefix(more, "omit") {
			continue
		}
		if !there || (null && f.Type != reflect.TypeFor[jsontext.Value]()) {
			return name
		}
		if gone := missing(v, f.Type); gone != "" {
			return name + "." + gone
		}
	}
	return ""
}

// Within is a word about a number that is out of bounds.
func Within(name string, v, low, high float64) error {
	if v >= low && v <= high {
		return nil
	}
	return Refuse(http.StatusBadRequest, "%s has to be from %v to %v", name, low, high)
}

// Whole is a whole number in the address of a request.
func Whole(r *http.Request, name string, low, high int) (int, error) {
	n, err := strconv.Atoi(r.URL.Query().Get(name))
	if err != nil {
		return 0, Refuse(http.StatusBadRequest, "%s has to be a whole number", name)
	}
	return n, Within(name, float64(n), float64(low), float64(high))
}

// Text is a word or a few, without blanks around it.
func Text(name, s string, least, most int) (string, error) {
	s = strings.TrimSpace(s)
	if n := len([]rune(s)); n < least || n > most {
		return "", Refuse(http.StatusBadRequest, "%s has to have from %d to %d letters", name, least, most)
	}
	return s, nil
}

// ---------- where it comes from ----------

// Origin is the address the browser used, also behind a reverse proxy.
func Origin(r *http.Request) *url.URL {
	first := func(s string) string { s, _, _ = strings.Cut(s, ","); return strings.TrimSpace(s) }
	scheme, host := first(r.Header.Get("X-Forwarded-Proto")), first(r.Header.Get("X-Forwarded-Host"))
	if scheme == "" {
		scheme = "http"
		if r.TLS != nil {
			scheme = "https"
		}
	}
	if host == "" {
		host = r.Host
	}
	return &url.URL{Scheme: scheme, Host: host}
}

// Foreign says whether a request that changes something comes from another site.
func Foreign(r *http.Request) bool {
	from := r.Header.Get("Origin")
	if from == "" {
		return r.Header.Get("Sec-Fetch-Site") == "cross-site"
	}
	return !Same(r)
}

// Same says whether a request names our own pages as where it comes from.
func Same(r *http.Request) bool {
	from, err := url.Parse(r.Header.Get("Origin"))
	if err != nil || from.Host == "" {
		return false
	}
	bare := func(u *url.URL) string {
		host := strings.ToLower(u.Host)
		if u.Scheme == "https" {
			return strings.TrimSuffix(host, ":443")
		}
		return strings.TrimSuffix(host, ":80")
	}
	return bare(from) == bare(Origin(r))
}
