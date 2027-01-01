package post

import (
	"bytes"
	_ "embed"
	"encoding/base64"
	"html/template"
	"mime"
	"mime/quotedprintable"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/secret"
)

// Letter is one mail. It goes out twice in one: in plain text, and drawn like the game.
type Letter struct {
	To, Subject string
	Title       string   // what stands over it
	Name        string   // whom it greets
	Say         []string // paragraphs, one at least
	Go, Link    string   // a button and where it leads, if there is anything to open
	After       []string
}

//go:embed letter.html
var drawn string

// head is the top of every letter: the logo, 1120 by 264, made out of web/www/art/logo.ts. It travels in the letter, so nothing is fetched
// from anywhere when somebody opens it, and nobody learns that they did.
//
//go:embed head.png
var head []byte

var page = template.Must(template.New("letter").Parse(drawn))

// Plain is all of it without a picture.
func (l Letter) Plain() string {
	all := append([]string{"Hello " + l.Name + ","}, l.Say...)
	if l.Link != "" {
		all = append(all, l.Link)
	}
	return strings.Join(append(all, l.After...), "\n\n")
}

func (o *Office) write(l Letter) ([]byte, error) {
	var b, html bytes.Buffer
	if err := page.Execute(&html, l); err != nil {
		return nil, err
	}
	domain := o.from.Address[strings.LastIndex(o.from.Address, "@")+1:]
	// between the parts: nothing that could stand in one of them
	either, whole := "either-"+secret.New(), "whole-"+secret.New()
	lines := func(all ...string) { b.WriteString(strings.Join(all, "\r\n") + "\r\n") }
	lines("From: "+o.from.String(), "To: "+l.To, "Subject: "+mime.QEncoding.Encode("utf-8", l.Subject), "Date: "+time.Now().Format(time.RFC1123Z), "Message-ID: <"+secret.New()+"@"+domain+">", "MIME-Version: 1.0",
		"Auto-Submitted: auto-generated", `Content-Type: multipart/alternative; boundary="`+either+`"`, "",
		"--"+either, "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: 8bit", "", strings.ReplaceAll(l.Plain(), "\n", "\r\n"), "",
		"--"+either, `Content-Type: multipart/related; type="text/html"; boundary="`+whole+`"`, "",
		"--"+whole, "Content-Type: text/html; charset=utf-8", "Content-Transfer-Encoding: quoted-printable", "")
	q := quotedprintable.NewWriter(&b)
	if _, err := q.Write(html.Bytes()); err != nil {
		return nil, err
	}
	if err := q.Close(); err != nil {
		return nil, err
	}
	lines("", "--"+whole, "Content-Type: image/png", "Content-Transfer-Encoding: base64", "Content-ID: <head@exoverse>", `Content-Disposition: inline; filename="exoverse.png"`, "")
	for picture := base64.StdEncoding.EncodeToString(head); picture != ""; {
		n := min(76, len(picture))
		lines(picture[:n])
		picture = picture[n:]
	}
	lines("--"+whole+"--", "", "--"+either+"--")
	return b.Bytes(), nil
}
