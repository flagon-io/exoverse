package web

import (
	"context"
	"encoding/json/v2"
	"errors"
	"fmt"
	"net"
	"net/textproto"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

type sqlError struct{ code, text string }

func (s sqlError) Error() string    { return s.text }
func (s sqlError) SQLState() string { return s.code }

func TestKindNeverRepeatsWhatSomebodySaid(t *testing.T) {
	const private = "ada@example.com"
	_, gone := os.ReadFile(filepath.Join(t.TempDir(), private))
	_, line := net.Dial("tcp", "127.0.0.1:0")
	var number struct{ N int }
	shape := json.Unmarshal([]byte(`{"N":"`+private+`"}`), &number)
	text := json.Unmarshal([]byte(private), &number)
	for _, c := range []struct {
		err  error
		want string
	}{
		{&textproto.Error{Code: 550, Msg: "no such user " + private}, "550"},
		{sqlError{"22P02", "invalid input: " + private}, "22P02"},
		{Refuse(409, "%s is taken", private), "409"},
		{gone, "open: "},
		{line, "dial: "},
		{shape, "another shape"},
		{text, "no JSON"},
		{&net.DNSError{Name: private}, "no such host"},
		{context.DeadlineExceeded, "too long"},
		{errors.New(private), "*errors.errorString"},
		{errors.Join(errors.New(private), &textproto.Error{Code: 451, Msg: private}), "451"},
		{Broke("the mail server", &textproto.Error{Code: 550, Msg: private}), "the mail server: the answer was 550"},
		{Broke("the mail server", errors.New(private)), "the mail server: something else"},
	} {
		for _, err := range []error{c.err, fmt.Errorf("of %s: %w", private, c.err)} {
			if got := Kind(err); !strings.Contains(got, c.want) || strings.Contains(got, private) {
				t.Errorf("%T: got %q, want something with %q", c.err, got, c.want)
			}
		}
	}
}

func TestWhereItFellOver(t *testing.T) {
	fall := func(do func()) (err error) {
		defer func() { err = Fell(recover()) }()
		do()
		return nil
	}
	var none []int
	if got := Kind(fall(func() { none[len(none)]++ })); !strings.HasPrefix(got, "fell over at kind_test.go:") || !strings.HasSuffix(got, "index out of range") {
		t.Errorf("got %q", got)
	}
	if got := Kind(fall(func() { panic("ada@example.com") })); !strings.HasPrefix(got, "fell over at kind_test.go:") || strings.Contains(got, "ada") {
		t.Errorf("got %q", got)
	}
}
