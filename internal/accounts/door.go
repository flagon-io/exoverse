package accounts

import (
	"encoding/base64"
	"html"
	"net/http"

	share "github.com/flagon-io/exoverse/content"
)

// page is what someone sees who opens a link to come in. Plain HTML, so that it works before anything else does.
type page struct {
	Title, Text, Form string
	Status            int
}

// icon comes with the page, which asks for no files.
var icon = base64.StdEncoding.EncodeToString(share.Icon)

const paint = `:root{color-scheme:light dark;--ink:light-dark(#26313d,#f6eede);--bg:light-dark(#f4f8f8,#131211)}body{margin:0;min-height:100dvh;display:grid;place-content:center;gap:8px;padding:24px;background:var(--bg);color:var(--ink);font:18px/1.45 system-ui,sans-serif}h1{font-size:30px;line-height:1.1;margin:0}p{margin:0;max-width:34ch}label{display:grid;gap:4px;margin-top:12px}input{font:inherit;padding:10px;border:2px solid var(--ink);border-radius:4px;background:var(--bg);color:var(--ink)}button{margin-top:12px;width:100%;min-height:56px;font:inherit;font-weight:700;border:0;border-radius:4px;background:var(--ink);color:var(--bg)}`

func (p page) show(w http.ResponseWriter) {
	h := w.Header()
	h.Set("Content-Type", "text/html; charset=utf-8")
	h.Set("Cache-Control", "no-store")
	h.Set("Content-Security-Policy", "default-src 'none'; img-src data:; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'")
	if p.Status == 0 {
		p.Status = http.StatusOK
	}
	w.WriteHeader(p.Status)
	title := html.EscapeString(p.Title)
	_, _ = w.Write([]byte(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>` + title + `</title><link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,` + icon + "\">\n<style>" + paint + "</style>\n<h1>" + title + "</h1><p>" + html.EscapeString(p.Text) + "</p>" + p.Form + "</html>"))
}
func tooLate(w http.ResponseWriter) {
	page{Title: "This link has run out", Text: "A link works once, for a few minutes. Show a new code on a browser that is already paired, or run \"exoverse pair\" on the server.", Status: http.StatusGone}.show(w)
}
