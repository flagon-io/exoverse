// Package post sends mail over SMTP, which every provider speaks. Without a server for it, letters are shown to whoever sits at this one.
package post

import (
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"io"
	"net"
	"net/mail"
	"net/smtp"
	"net/url"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/web"
)

type Office struct {
	server *url.URL
	from   *mail.Address
	desk   io.Writer
}

// Open takes an address like smtp://name:password@mail.example.com:587, or smtps:// for one that starts out with TLS, and who the mail
// is from. Without an address letters are written to desk.
func Open(server, from string, desk io.Writer) (*Office, error) {
	if server == "" {
		return &Office{desk: desk}, nil
	}
	u, err := url.Parse(server)
	if err != nil || u.Hostname() == "" || (u.Scheme != "smtp" && u.Scheme != "smtps") {
		return nil, errors.New("SMTP_URL: want smtp://name:password@host:587") // what it was may have a password in it
	}
	a, err := mail.ParseAddress(from)
	if err != nil {
		return nil, fmt.Errorf("MAIL_FROM: %q is not an address", from)
	}
	return &Office{u, a, desk}, nil
}

// Sends says whether letters leave this computer.
func (o *Office) Sends() bool { return o != nil && o.server != nil }

// Address reads an email address, and nothing around it.
func Address(s string) (string, bool) {
	s = strings.TrimSpace(s)
	a, err := mail.ParseAddress(s)
	if err != nil || a.Address != s || len(s) > 254 || strings.ContainsAny(s, "\r\n\"<> ") || !strings.Contains(s[strings.LastIndex(s, "@"):], ".") {
		return "", false
	}
	return s, true
}

// Send hands a letter over. That it was taken doesn't mean that it arrives. If it wasn't, the error says what sort of failure it was and
// the number the mail server gave, and never its words: many repeat the address in them.
func (o *Office) Send(ctx context.Context, l Letter) error {
	if err := o.send(ctx, l); err != nil {
		return web.Broke(web.Kind(err), nil)
	}
	return nil
}
func (o *Office) send(ctx context.Context, l Letter) error {
	if o.server == nil {
		_, err := fmt.Fprintf(o.desk, "\n  There is no mail server, so this letter stays here (SMTP_URL).\n  To: %s\n  %s\n\n  %s\n\n", l.To, l.Subject, strings.ReplaceAll(l.Plain(), "\n", "\n  "))
		return err
	}
	host, port := o.server.Hostname(), o.server.Port()
	whole := o.server.Scheme == "smtps"
	if port == "" {
		port = "587"
		if whole {
			port = "465"
		}
	}
	ctx, stop := context.WithTimeout(ctx, 30*time.Second)
	defer stop()
	line, err := (&net.Dialer{}).DialContext(ctx, "tcp", net.JoinHostPort(host, port))
	if err != nil {
		return web.Broke("the mail server can't be reached", err)
	}
	defer func() { _ = line.Close() }()
	until, _ := ctx.Deadline()
	_ = line.SetDeadline(until)
	safe := &tls.Config{ServerName: host, MinVersion: tls.VersionTLS12}
	if whole {
		line = tls.Client(line, safe)
	}
	c, err := smtp.NewClient(line, host)
	if err != nil {
		return web.Broke("the mail server doesn't say hello", err)
	}
	if can, _ := c.Extension("STARTTLS"); can && !whole {
		if err := c.StartTLS(safe); err != nil {
			return web.Broke("the mail server has no safe line", err)
		}
	}
	if u := o.server.User; u != nil {
		word, _ := u.Password()
		// refuses by itself to say a password over a line that anybody can read
		if err := c.Auth(smtp.PlainAuth("", u.Username(), word, host)); err != nil {
			return web.Broke("the mail server doesn't take the name and the password", err)
		}
	}
	if err := errors.Join(c.Mail(o.from.Address), c.Rcpt(l.To)); err != nil {
		return web.Broke("the mail server doesn't take the letter", err)
	}
	raw, err := o.write(l)
	if err != nil {
		return web.Broke("the letter can't be written", err)
	}
	w, err := c.Data()
	if err != nil {
		return web.Broke("the mail server doesn't take the letter", err)
	}
	if _, err := w.Write(raw); err != nil {
		return web.Broke("the letter broke off", err)
	}
	if err := w.Close(); err != nil {
		return web.Broke("the mail server doesn't take the letter", err)
	}
	if err := c.Quit(); err != nil {
		return web.Broke("the mail server took the letter, and doesn't say goodbye", err)
	}
	return nil
}
