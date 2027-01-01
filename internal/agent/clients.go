package agent

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"syscall"
	"time"
	"unicode"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// Which apps there are. Most have a page of their own that says who they are, and its address is their name (Client ID Metadata Documents).
// Older ones introduce themselves here first (RFC 7591). Nothing that either of them says is checked by anybody, but for where the first
// kind has its page: so a person is always asked, and sees that.

// client is an app, and where it may have somebody sent back to.
type client struct {
	ID, Name  string
	Redirects []string
}

// host is where its page is. One that only introduced itself has none.
func (c client) host() string {
	if u, err := url.Parse(c.ID); err == nil && u.Scheme == "https" {
		return u.Hostname()
	}
	return ""
}

func (s *Service) client(ctx context.Context, id string) (*client, error) {
	c, ok, err := database.One[client](ctx, s.db.Q(ctx), "SELECT id, name, redirects FROM agent.clients WHERE id = $1 AND (fresh_until IS NULL OR fresh_until > now())", id)
	if err != nil || ok {
		return &c, err
	}
	if !strings.HasPrefix(id, "https://") {
		return nil, web.Refuse(http.StatusBadRequest, "This server doesn't know that app. Remove the connection in the app, and add it again")
	}
	if err := addressed(id); err != nil {
		return nil, err
	}
	raw, good, err := fetch(ctx, s.outside, id)
	if err != nil {
		s.log.Info("agent: an app doesn't say who it is", "error", web.Kind(err))
		return nil, web.Refuse(http.StatusBadRequest, "That app doesn't say who it is: its page can't be read")
	}
	if c, err = described(id, raw); err != nil {
		return nil, err
	}
	_, err = s.db.Q(ctx).Exec(ctx, `INSERT INTO agent.clients (id, name, redirects, fresh_until) VALUES ($1, $2, $3, $4)
		ON CONFLICT (id) DO UPDATE SET name = excluded.name, redirects = excluded.redirects, fresh_until = excluded.fresh_until`, c.ID, c.Name, c.Redirects, time.Now().Add(good))
	return &c, err
}

// addressed says whether the name of an app is an address we would ask at all.
func addressed(id string) error {
	u, err := url.Parse(id)
	switch {
	case err != nil, len(id) > 500, u.Scheme != "https", u.Hostname() == "", u.User != nil, strings.Contains(id, "#"), u.Path == "" || u.Path == "/",
		u.Port() != "" && u.Port() != "443", !plain(id), slices.ContainsFunc(strings.Split(u.Path, "/"), func(p string) bool { return p == "." || p == ".." }):
		return web.Refuse(http.StatusBadRequest, "That is no address of an app")
	}
	return nil
}

// plain is what stands in an address without looking like something else.
func plain(s string) bool {
	return !strings.ContainsFunc(s, func(r rune) bool { return r <= ' ' || r > '~' || r == '\\' })
}

type description struct {
	ID        string         `json:"client_id"`
	Name      string         `json:"client_name"`
	Redirects []string       `json:"redirect_uris"`
	Proof     string         `json:"token_endpoint_auth_method"`
	Secret    jsontext.Value `json:"client_secret"`
}

func described(id string, raw []byte) (client, error) {
	var d description
	if err := json.Unmarshal(raw, &d); err != nil || d.ID != id || named(d.Name) == "" || len(d.Redirects) == 0 || len(d.Redirects) > mostRedirects || d.Secret != nil {
		return client{}, web.Refuse(http.StatusBadRequest, "That app doesn't say who it is: its page makes no sense")
	}
	if d.Proof != "" && d.Proof != "none" {
		return client{}, web.Refuse(http.StatusBadRequest, "That app wants to sign in with a key of its own, and this server can't do that")
	}
	return client{id, named(d.Name), d.Redirects}, nil
}

// named is what an app calls itself, without signs that turn a line around or can't be seen.
func named(s string) string {
	s = strings.Join(strings.Fields(strings.Map(func(r rune) rune {
		if unicode.IsSpace(r) {
			return ' '
		}
		if !unicode.IsGraphic(r) || r == unicode.ReplacementChar {
			return -1
		}
		return r
	}, s)), " ")
	if r := []rune(s); len(r) > 60 {
		s = strings.TrimSpace(string(r[:60]))
	}
	return s
}

// ---------- asking a stranger's server ----------

const mostSaid = 10 << 10

var errPrivate = errors.New("that address isn't out on the internet")

// special are the parts of the internet that aren't, besides those that netip knows.
var special = func() (all []netip.Prefix) {
	for _, p := range []string{"0.0.0.0/8", "100.64.0.0/10", "192.0.0.0/24", "192.0.2.0/24", "192.88.99.0/24", "198.18.0.0/15", "198.51.100.0/24", "203.0.113.0/24", "240.0.0.0/4",
		"2001::/23", "2001:db8::/32", "2002::/16", "3fff::/20"} {
		all = append(all, netip.MustParsePrefix(p))
	}
	return all
}()
var global6 = netip.MustParsePrefix("2000::/3")

// abroad says whether an address is out on the internet, and not here or next door.
func abroad(ip netip.Addr) bool {
	ip = ip.Unmap()
	return ip.IsGlobalUnicast() && !ip.IsPrivate() && (ip.Is4() || global6.Contains(ip)) && !slices.ContainsFunc(special, func(p netip.Prefix) bool { return p.Contains(ip) })
}

// outside is a client for addresses that a stranger names. It looks at the address it is about to connect to, after the name was looked up,
// so no name leads it anywhere else; it knows no proxy, and follows nobody who sends it on.
func outside(may func(netip.Addr) bool, change func(*http.Transport)) *http.Client {
	d := &net.Dialer{Timeout: 3 * time.Second, Control: func(_, address string, _ syscall.RawConn) error {
		at, err := netip.ParseAddrPort(address)
		if err != nil || !may(at.Addr()) {
			return errPrivate
		}
		return nil
	}}
	t := &http.Transport{DialContext: d.DialContext, TLSHandshakeTimeout: 3 * time.Second, ResponseHeaderTimeout: 3 * time.Second, MaxResponseHeaderBytes: 16 << 10, DisableKeepAlives: true}
	if change != nil {
		change(t)
	}
	return &http.Client{Transport: t, Timeout: 5 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
}

var maxAge = regexp.MustCompile(`(?:^|[\s,])max-age=(\d{1,9})`)

// fetch reads the page of an app, and says for how long it is good: as long as it says itself, from five minutes to a day.
func fetch(ctx context.Context, by *http.Client, at string) ([]byte, time.Duration, error) {
	q, err := http.NewRequestWithContext(ctx, http.MethodGet, at, nil)
	if err != nil {
		return nil, 0, err
	}
	q.Header.Set("Accept", "application/json")
	q.Header.Set("User-Agent", "Exoverse")
	r, err := by.Do(q)
	if err != nil {
		return nil, 0, err
	}
	defer r.Body.Close()
	if r.StatusCode != http.StatusOK {
		return nil, 0, web.Broke(fmt.Sprintf("it answers %d", r.StatusCode), nil)
	}
	raw, err := io.ReadAll(io.LimitReader(r.Body, mostSaid+1))
	if err != nil {
		return nil, 0, err
	}
	if len(raw) > mostSaid {
		return nil, 0, errors.New("it says too much")
	}
	good := 5 * time.Minute
	if m := maxAge.FindStringSubmatch(strings.ToLower(r.Header.Get("Cache-Control"))); m != nil {
		n, _ := strconv.Atoi(m[1])
		good = min(max(good, time.Duration(n)*time.Second), 24*time.Hour)
	}
	return raw, good, nil
}

// ---------- where somebody is sent back to ----------

const mostRedirects = 20

// known are the names that apps on a computer go by without a dot. Any other one has to have a dot in it, as RFC 8252 wants: some of the
// rest start programs that nobody should be able to start from a page.
var known = []string{"claude", "cursor", "vscode", "vscode-insiders", "vscodium", "windsurf", "zed"}
var scheme = regexp.MustCompile(`^[a-z][a-z0-9+-]*(\.[a-z0-9+-]+)+$`)

func here(host string) bool { return host == "localhost" || host == "127.0.0.1" || host == "::1" }

// sendable reads an address to send somebody back to, or says no: https, an app by its own name, or this very computer.
func sendable(at string) (*url.URL, bool) {
	u, err := url.Parse(at)
	if err != nil || len(at) > 1000 || !plain(at) || u.Host == "" || u.User != nil || strings.Contains(at, "#") {
		return nil, false
	}
	if p := u.Port(); p != "" {
		if n, err := strconv.Atoi(p); err != nil || n < 1 || n > 65535 {
			return nil, false
		}
	}
	switch u.Scheme {
	case "https":
		return u, u.Hostname() != ""
	case "http":
		return u, here(u.Hostname())
	}
	return u, slices.Contains(known, u.Scheme) || scheme.MatchString(u.Scheme)
}

// back finds where to send somebody: one of the addresses of the app, letter by letter. Only the port may be another one, and only on this
// very computer, where a program takes whichever is free.
func (c client) back(asked string) (*url.URL, bool) {
	u, ok := sendable(asked)
	if !ok {
		return nil, false
	}
	if slices.Contains(c.Redirects, asked) {
		return u, true
	}
	return u, u.Scheme == "http" && slices.ContainsFunc(c.Redirects, func(one string) bool {
		k, ok := sendable(one)
		return ok && k.Scheme == "http" && k.Hostname() == u.Hostname() && k.EscapedPath() == u.EscapedPath() && k.RawQuery == u.RawQuery && k.ForceQuery == u.ForceQuery
	})
}

// ---------- apps that introduce themselves ----------

func (s *Service) register(w http.ResponseWriter, r *http.Request) error {
	ctx := r.Context()
	if err := s.who.Slowly(ctx, "register", s.who.From(r), 60, time.Hour); err != nil {
		return err
	}
	raw, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 16<<10))
	if err != nil {
		return wrong("invalid_client_metadata", "That is too much at once")
	}
	var in struct {
		Name      string   `json:"client_name"`
		Redirects []string `json:"redirect_uris"`
	}
	if err := json.Unmarshal(raw, &in); err != nil {
		return wrong("invalid_client_metadata", "That can't be read")
	}
	if len(in.Redirects) > mostRedirects {
		return wrong("invalid_redirect_uri", "Those are too many addresses")
	}
	c := client{ID: secret.ID(), Name: named(in.Name)}
	if c.Name == "" {
		c.Name = "An app without a name"
	}
	for _, one := range in.Redirects {
		if _, ok := sendable(one); ok {
			c.Redirects = append(c.Redirects, one)
		}
	}
	if len(c.Redirects) == 0 {
		return wrong("invalid_redirect_uri", "It takes an address with https, one on this computer, or one of an app")
	}
	if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO agent.clients (id, name, redirects) VALUES ($1, $2, $3)", c.ID, c.Name, c.Redirects); err != nil {
		return err
	}
	w.Header().Set("Cache-Control", "no-store")
	return web.Answer(w, http.StatusCreated, map[string]any{
		"client_id": c.ID, "client_id_issued_at": time.Now().Unix(), "client_name": c.Name, "redirect_uris": c.Redirects,
		"grant_types": grants, "response_types": []string{"code"}, "token_endpoint_auth_method": "none",
	})
}
