package homes

import (
	"cmp"
	"fmt"
	"net/url"
	"regexp"
	"slices"
	"strings"
	"unicode"
	"unicode/utf8"
)

// Credit is whose work a home is, as its file says it. Empty: it was built in the game, by whoever is its builder, if anybody changed a
// wall of it. The browser asks for the same (web/play/src/rules/home/credit.ts).
type Credit struct {
	// What somebody else's work is called. Without it, it is the work of whoever brought it.
	What string `json:"what,omitzero"`
	// By is its author, as they want to be called.
	By string `json:"by,omitzero"`
	// At is the page it is from.
	At      string `json:"at,omitzero"`
	License string `json:"license,omitzero"`
	Changed string `json:"changed,omitzero"`
	// With are the programs it was made with. The server writes down an AI that is connected, so that none can leave itself out.
	With     []string `json:"with,omitzero"`
	Accuracy string   `json:"accuracy,omitzero"`
}

// Made is what is said of a home that stands somewhere. By is who built it here, for whoever may know.
type Made struct {
	By     string `json:"by,omitzero"`
	Credit Credit `json:"credit"`
}

const (
	alone     = "Not for others"
	permitted = "With permission"
	mostWith  = 4
	mostName  = 24
)

var (
	free = []string{"CC0 1.0", "Public domain", "CC BY 2.0", "CC BY 2.5", "CC BY 3.0", "CC BY 4.0", "CC BY-SA 2.0", "CC BY-SA 2.5", "CC BY-SA 3.0", "CC BY-SA 4.0"}
	own  = []string{alone, "CC0 1.0", "CC BY 4.0", "CC BY-SA 4.0"}
	kind = regexp.MustCompile(`\s*\(.*$`)
)

// Lacks is what still has to be said about a home that was brought from somewhere, or nothing.
func (c Credit) Lacks() string {
	switch {
	case c.By == "":
		return "credit.by: who made it. Your own work counts as well"
	case c.What == "" && !slices.Contains(own, c.License):
		return "credit.license: for your own work one of " + strings.Join(own, ", ")
	case c.What != "" && c.License != permitted && !slices.Contains(free, c.License):
		return "credit.license: one of " + strings.Join(free, ", ") + ", or " + permitted + ". Others don’t let us use it"
	case c.What != "" && c.At == "" && c.License != permitted:
		return "credit.at: the address of the page it is from"
	}
	return c.odd()
}

// Shared says whether others may pass it on, as they have to with what stands there for everybody.
func (c Credit) Shared() bool { return c.License != alone && c.License != permitted }

// odd is what can't be right about it, whether something is missing or not.
func (c Credit) odd() string {
	for of, has := range map[string]struct {
		text string
		most int
	}{"what": {c.What, 80}, "by": {c.By, 80}, "at": {c.At, 300}, "changed": {c.Changed, 200}} {
		if utf8.RuneCountInString(has.text) > has.most || strings.ContainsFunc(has.text, unicode.IsControl) {
			return fmt.Sprintf("credit.%s: one line of at most %d letters", of, has.most)
		}
	}
	if len(c.With) > mostWith || slices.ContainsFunc(c.With, func(w string) bool { return w == "" || utf8.RuneCountInString(w) > mostName }) {
		return fmt.Sprintf("credit.with: at most %d programs, of at most %d letters each", mostWith, mostName)
	}
	if c.At == "" {
		return ""
	}
	if u, err := url.Parse(c.At); err != nil || (u.Scheme != "https" && u.Scheme != "http") || u.Host == "" || u.User != nil {
		return "credit.at: that is not the address of a page"
	}
	return ""
}

// Used adds a program that worked on it.
func (c Credit) Used(app string) Credit {
	app = strings.TrimSpace(kind.ReplaceAllString(app, ""))
	if utf8.RuneCountInString(app) > mostName {
		app = strings.TrimSpace(string([]rune(app)[:mostName]))
	}
	app = cmp.Or(app, "an AI")
	if !slices.Contains(c.With, app) && len(c.With) < mostWith {
		c.With = append(slices.Clone(c.With), app)
	}
	return c
}

// Outside is what everybody may know: the work of others needs its credit wherever it stands, and one's own would say who lives there.
func (c Credit) Outside() Credit {
	if c.What == "" {
		return Credit{With: c.With}
	}
	return c
}
