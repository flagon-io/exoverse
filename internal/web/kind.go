package web

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"net/textproto"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
)

// Kind is what a log may say about an error: what sort of failure it was, and never its text. That can have anything in it that somebody
// typed or that another server said: a mail server repeats the address it doesn't know, a file of the map is named after its tile, and the
// database quotes what it couldn't read.
func Kind(err error) string {
	if err == nil {
		return "nothing"
	}
	if own, ok := errors.AsType[interface {
		error
		Kind() string
	}](err); ok {
		return own.Kind()
	}
	if no, ok := errors.AsType[*Refused](err); ok {
		return fmt.Sprintf("refused with %d", no.Status)
	}
	if sql, ok := errors.AsType[interface {
		error
		SQLState() string
	}](err); ok {
		return "the database says " + sql.SQLState()
	}
	if said, ok := errors.AsType[*textproto.Error](err); ok {
		return fmt.Sprintf("the answer was %d", said.Code)
	}
	if errors.Is(err, context.Canceled) {
		return "nobody waits for it any more"
	}
	if slow, ok := errors.AsType[net.Error](err); errors.Is(err, context.DeadlineExceeded) || errors.Is(err, os.ErrDeadlineExceeded) || ok && slow.Timeout() {
		return "it took too long"
	}
	if _, ok := errors.AsType[*net.DNSError](err); ok {
		return "no such host"
	}
	if large, ok := errors.AsType[*http.MaxBytesError](err); ok {
		return fmt.Sprintf("more than %d bytes", large.Limit)
	}
	if fell, ok := errors.AsType[runtime.Error](err); ok {
		what, _, _ := strings.Cut(strings.TrimPrefix(fell.Error(), "runtime error: "), " [")
		return what
	}
	// what the system says is one of a fixed list
	if no, ok := errors.AsType[syscall.Errno](err); ok {
		what := no.Error()
		if on, ok := errors.AsType[*net.OpError](err); ok {
			return on.Op + ": " + what
		}
		if on, ok := errors.AsType[*fs.PathError](err); ok {
			return on.Op + ": " + what
		}
		return what
	}
	if _, ok := errors.AsType[*jsontext.SyntacticError](err); ok {
		return "that is no JSON"
	}
	if _, ok := errors.AsType[*json.SemanticError](err); ok {
		return "JSON of another shape"
	}
	switch {
	case errors.Is(err, fs.ErrNotExist):
		return "no such file"
	case errors.Is(err, io.EOF), errors.Is(err, io.ErrUnexpectedEOF), errors.Is(err, net.ErrClosed):
		return "it broke off"
	}
	for {
		inner := errors.Unwrap(err)
		if inner == nil {
			return fmt.Sprintf("something else (%T)", err)
		}
		err = inner
	}
}

// Broke is an error in words of our own, which a log may have as they are. So nothing that came from outside goes into what, and no name,
// place or path. Why it broke is err, if there is a reason: of that the log gets the kind.
func Broke(what string, err error) error { return &broke{what, err} }

type broke struct {
	what string
	err  error
}

func (b *broke) Error() string {
	if b.err == nil {
		return b.what
	}
	return b.what + ": " + b.err.Error()
}
func (b *broke) Unwrap() error { return b.err }
func (b *broke) Kind() string {
	if b.err == nil {
		return b.what
	}
	return b.what + ": " + Kind(b.err)
}

// Fell is the same for what recover gives back, with the line where it fell over. Call it in the function that recovers.
func Fell(e any) error {
	err, ok := e.(error)
	if !ok {
		err = fmt.Errorf("%v", e)
	}
	return Broke("fell over at "+fellAt(), err)
}

func fellAt() string {
	at := make([]uintptr, 64)
	all := runtime.CallersFrames(at[:runtime.Callers(3, at)])
	for fell := false; ; {
		f, more := all.Next()
		if inside := strings.HasPrefix(f.Function, "runtime."); inside {
			fell = true
		} else if fell {
			return fmt.Sprintf("%s:%d", filepath.Base(f.File), f.Line)
		}
		if !more {
			return "nobody knows where"
		}
	}
}
