package post

import (
	"bufio"
	"io"
	"net"
	"strings"
	"testing"
)

// grumpy is a mail server that says no to one thing, and repeats the address as it does.
func grumpy(t *testing.T, at, no string) string {
	t.Helper()
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = l.Close() })
	go func() {
		c, err := l.Accept()
		if err != nil {
			return
		}
		defer func() { _ = c.Close() }()
		in := bufio.NewScanner(c)
		say := func(word, fine string) {
			if word == at {
				fine = no
			}
			_, _ = io.WriteString(c, fine+"\r\n")
		}
		say("", "220 here")
		for in.Scan() {
			word, _, _ := strings.Cut(in.Text(), " ")
			if word != "DATA" {
				say(word, "250 fine")
				continue
			}
			if say(word, "354 go on"); at == word {
				continue
			}
			for in.Scan() && in.Text() != "." {
			}
			say(".", "250 thanks")
		}
	}()
	return "smtp://" + l.Addr().String()
}

func TestARefusedLetterNeverSaysToWhom(t *testing.T) {
	const to = "ada@example.com"
	for _, at := range []string{"", "MAIL", "RCPT", "DATA", "."} {
		o, err := Open(grumpy(t, at, "550 5.1.1 <"+to+">: no such user"), "Exoverse <noreply@example.com>", io.Discard)
		if err != nil {
			t.Fatal(err)
		}
		err = o.Send(t.Context(), Letter{To: to, Subject: "Hello", Name: "Ada", Say: []string{"Hello"}})
		if err == nil {
			t.Fatalf("%q: it was taken", at)
		}
		if got := err.Error(); strings.Contains(got, "ada") || strings.Contains(got, "such user") || !strings.Contains(got, "550") {
			t.Errorf("%q: got %q, want the number and nothing else that the server said", at, got)
		}
	}
}
