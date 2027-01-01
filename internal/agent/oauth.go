package agent

import (
	"cmp"
	"context"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/json/v2"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"regexp"
	"slices"
	"strings"
	"time"

	share "github.com/flagon-io/exoverse/content"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// How an app comes in: OAuth 2.1, the way MCP asks for it (modelcontextprotocol.io, version 2026-07-28). The app sends the player's browser
// to /oauth/authorize, a page of ours, where they sign in as always and are asked. If they say yes the app gets a code, trades it for tokens
// with the word that only it knows (PKCE), and is in. This server is both the one that lets in and the one that is asked afterwards, so a
// token is a random word that is looked up each time, and whoever is disconnected is out at once.

const (
	codeLasts    = time.Minute
	accessLasts  = time.Hour
	refreshLasts = 60 * 24 * time.Hour
	mostApps     = 20
)

var grants = []string{"authorization_code", "refresh_token"}

// ---------- what one may allow ----------

type may struct {
	ID    string   `json:"id"`
	Name  string   `json:"name"`
	Text  string   `json:"text"`
	Tools []string `json:"tools"`
	// Admins: only they are asked about it, and nobody else hears of it.
	Admins bool `json:"admins"`
}

// connect is content/connect.json: the page at /mcp, the settings and the question at the door are made of it as well.
var connect = func() (c struct {
	May      []may    `json:"may"`
	Never    []string `json:"never"`
	Yourself []string `json:"yourself"`
	Apps     []struct {
		ID    string   `json:"id"`
		Name  string   `json:"name"`
		Steps []string `json:"steps"`
		Copy  string   `json:"copy"`
		Note  string   `json:"note"`
	} `json:"apps"`
	Say     []string `json:"say"`
	Trouble []struct {
		When string `json:"when"`
		Then string `json:"then"`
	} `json:"trouble"`
}) {
	if err := json.Unmarshal(share.Connect, &c); err != nil {
		panic(err) // it is built in
	}
	return c
}()

// everything is all that any player may allow. The first of it comes with being connected at all.
func everything() []string { return allowed(false) }

// allowed is that, and for admins what only they may allow as well.
func allowed(admin bool) (all []string) {
	for _, m := range connect.May {
		if admin || !m.Admins {
			all = append(all, m.ID)
		}
	}
	return all
}

// granted is that part of it which somebody ticked, always in the same order.
func granted(ticked map[string]bool) []string {
	return slices.DeleteFunc(allowed(true), func(id string) bool { return id != connect.May[0].ID && !ticked[id] })
}
func ticked(ids []string) map[string]bool {
	is := map[string]bool{}
	for _, id := range ids {
		is[id] = true
	}
	return is
}

// ---------- where this is ----------

// site is the address of this server, and resource that of the one thing in it that a token is good for.
func (s *Service) site(r *http.Request) string {
	return cmp.Or(s.public, strings.ToLower(web.Origin(r).String()))
}
func (s *Service) resource(r *http.Request) string { return cmp.Or(s.mcp, s.site(r)+"/mcp") }

// about is where an app reads who lets it in: at the host it asked, and with the path that it asked for at the end.
func (s *Service) about(r *http.Request) string {
	const at = "/.well-known/oauth-protected-resource"
	if s.mcp != "" {
		return s.mcp + at
	}
	return s.site(r) + at + "/mcp"
}

// ours says whether an app means us. Upper case in the host and a slash at the end make no difference.
func (s *Service) ours(r *http.Request, resource string) bool {
	u, err := url.Parse(resource)
	if err != nil {
		return false
	}
	u.Host = strings.ToLower(u.Host)
	want, err := url.Parse(s.resource(r))
	return err == nil && strings.TrimSuffix(u.String(), "/") == want.String()
}

// ---------- what goes wrong, in the words of OAuth ----------

type oops struct{ code, say string }

func (o *oops) Error() string { return o.code + ": " + o.say }
func wrong(code, say string) error {
	return &oops{code, say}
}

// app is for what programs ask, not people.
func (s *Service) app(do func(http.ResponseWriter, *http.Request) error) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		err := do(w, r)
		if err == nil {
			return
		}
		status, no := http.StatusInternalServerError, &oops{"server_error", "Something broke on the server. Try again"}
		if o, ok := errors.AsType[*oops](err); ok {
			status, no = http.StatusBadRequest, o
		} else if o, ok := errors.AsType[*web.Refused](err); ok {
			status, no = o.Status, &oops{"temporarily_unavailable", o.Say}
		} else {
			s.log.Error("agent: "+web.Route(r), "error", web.Kind(err))
		}
		w.Header().Set("Cache-Control", "no-store")
		_ = web.Answer(w, status, map[string]string{"error": no.code, "error_description": no.say})
	}
}

func (s *Service) oauthRoutes(mux *http.ServeMux) {
	open := func(what func(r *http.Request) any) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Access-Control-Allow-Origin", "*") // anybody may know, also a program that runs in a page
			_ = web.Answer(w, http.StatusOK, what(r))
		}
	}
	protected := open(func(r *http.Request) any {
		return map[string]any{
			"resource": s.resource(r), "authorization_servers": []string{s.site(r)}, "scopes_supported": everything(),
			"bearer_methods_supported": []string{"header"}, "resource_name": "Exoverse", "resource_documentation": s.resource(r),
		}
	})
	mux.HandleFunc("GET /.well-known/oauth-protected-resource", protected)
	mux.HandleFunc("GET /.well-known/oauth-protected-resource/mcp", protected)
	mux.HandleFunc("GET /.well-known/oauth-authorization-server", open(func(r *http.Request) any {
		at := s.site(r)
		return map[string]any{
			"issuer": at, "authorization_endpoint": at + "/oauth/authorize", "token_endpoint": at + "/oauth/token",
			"registration_endpoint": at + "/oauth/register", "revocation_endpoint": at + "/oauth/revoke",
			"scopes_supported": everything(), "response_types_supported": []string{"code"}, "response_modes_supported": []string{"query"},
			"grant_types_supported": grants, "token_endpoint_auth_methods_supported": []string{"none"}, "revocation_endpoint_auth_methods_supported": []string{"none"},
			"code_challenge_methods_supported": []string{"S256"}, "client_id_metadata_document_supported": true,
			"authorization_response_iss_parameter_supported": true, "service_documentation": s.resource(r),
		}
	}))
	// a program that looks for something else there gets a no, and not the door
	mux.HandleFunc("/.well-known/", http.NotFound)
	mux.HandleFunc("GET /llms.txt", s.told)

	mux.HandleFunc("POST /oauth/register", s.app(s.register))
	mux.HandleFunc("POST /oauth/token", s.app(s.token))
	mux.HandleFunc("POST /oauth/revoke", s.app(s.revoke))

	mux.Handle("GET /api/connect/address", s.who.API(func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		return web.Answer(w, http.StatusOK, map[string]string{"address": s.resource(r)})
	}))
	mux.Handle("GET /api/connect", s.who.API(s.asked))
	mux.Handle("POST /api/connect", s.who.API(s.answered))
}

// ---------- somebody is asked ----------

// request is what an app wants, once it is sure who gets the answer.
type request struct {
	client    *client
	back      *url.URL
	redirect  string // the same as it was written
	state     string
	challenge string
	may       []string
	// no is what is wrong with it otherwise. That goes back to the app, if the player likes.
	no *oops
}

var challenge = regexp.MustCompile(`^[A-Za-z0-9_-]{43}$`)

// read makes sense of the address that an app has sent somebody to. An error is for the player alone: whoever would get it may be anybody.
func (s *Service) read(r *http.Request, me *accounts.Player, query string) (*request, error) {
	q, err := url.ParseQuery(query)
	if err != nil {
		return nil, web.Refuse(http.StatusBadRequest, "The app sent you here with an address that can't be read")
	}
	for _, name := range []string{"client_id", "redirect_uri"} {
		if len(q[name]) != 1 || q.Get(name) == "" {
			return nil, web.Refuse(http.StatusBadRequest, "The app didn't say who it is. Start again from the app")
		}
	}
	out := &request{redirect: q.Get("redirect_uri"), state: q.Get("state"), challenge: q.Get("code_challenge")}
	if out.client, err = s.client(r.Context(), q.Get("client_id")); err != nil {
		return nil, err
	}
	var ok bool
	if out.back, ok = out.client.back(out.redirect); !ok {
		return nil, web.Refuse(http.StatusBadRequest, "This would send you somewhere that %s never named. Better not", out.client.Name)
	}
	for _, name := range []string{"state", "code_challenge", "code_challenge_method", "response_type", "scope"} {
		if len(q[name]) > 1 {
			out.no = &oops{"invalid_request", name + " is there twice"}
			return out, nil
		}
	}
	switch {
	case len(out.state) > 4096:
		out.state, out.no = "", &oops{"invalid_request", "state is too long"}
	case q.Get("response_type") != "code":
		out.no = &oops{"unsupported_response_type", "response_type has to be code"}
	case q.Get("code_challenge_method") != "S256" || !challenge.MatchString(out.challenge):
		out.no = &oops{"invalid_request", "It takes PKCE with S256"}
	case slices.ContainsFunc(q["resource"], func(one string) bool { return !s.ours(r, one) }):
		out.no = &oops{"invalid_target", "resource has to be " + s.resource(r)}
	}
	// without a word about it an app asks for everything, and it is the player who says how much of it
	want := strings.Fields(q.Get("scope"))
	if len(want) == 0 {
		want = everything()
	}
	// an app can't know of what is only for admins, so they are asked about it whatever it wants
	is := ticked(want)
	for _, m := range connect.May {
		if m.Admins {
			is[m.ID] = me.Runs()
		}
	}
	out.may = granted(is)
	return out, nil
}

// to is the address that somebody goes back to, with an answer in it.
func (q *request) to(site string, with url.Values) string {
	if q.state != "" {
		with.Set("state", q.state)
	}
	with.Set("iss", site)
	u := *q.back
	if u.RawQuery != "" {
		u.RawQuery += "&"
	}
	u.RawQuery += with.Encode()
	return u.String()
}
func (q *request) refused(site string, no *oops) string {
	return q.to(site, url.Values{"error": {no.code}, "error_description": {no.say}})
}

func (s *Service) asked(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
	// it may have us ask another server
	if err := s.who.Slowly(r.Context(), "connect", me.ID, 60, 10*time.Minute); err != nil {
		return err
	}
	q, err := s.read(r, me, r.URL.RawQuery)
	if err != nil {
		return err
	}
	kind, host := "app", q.back.Scheme
	switch {
	case q.back.Scheme == "https":
		kind, host = "site", q.back.Host
	case q.back.Scheme == "http":
		kind, host = "here", q.back.Hostname()
	}
	out := map[string]any{"as": me.Name, "app": q.client.Name, "from": q.client.host(), "to": map[string]string{"kind": kind, "host": host}, "may": q.may}
	if q.no != nil {
		out["wrong"], out["back"] = q.no.say, q.refused(s.site(r), q.no)
	}
	return web.Answer(w, http.StatusOK, out)
}

func (s *Service) answered(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
	// what lets somebody in wants more than no sign that it is another site: it has to be our own page that says so
	if !web.Same(r) {
		return web.Refuse(http.StatusForbidden, "Asked from another site")
	}
	var in struct {
		Query string   `json:"query"`
		Allow bool     `json:"allow"`
		May   []string `json:"may"`
	}
	if err := web.Read(w, r, 32<<10, &in); err != nil {
		return err
	}
	ctx := r.Context()
	if err := s.who.Slowly(ctx, "connect", me.ID, 60, 10*time.Minute); err != nil {
		return err
	}
	q, err := s.read(r, me, in.Query)
	if err != nil {
		return err
	}
	answer := func(to string) error { return web.Answer(w, http.StatusOK, map[string]string{"to": to}) }
	if q.no != nil {
		return answer(q.refused(s.site(r), q.no))
	}
	if !in.Allow {
		return answer(q.refused(s.site(r), &oops{"access_denied", "The player said not now"}))
	}
	var n int
	if err := s.db.Q(ctx).QueryRow(ctx, "SELECT count(*) FROM agent.agents WHERE account = $1", me.ID).Scan(&n); err != nil {
		return err
	}
	if n >= mostApps {
		return web.Refuse(http.StatusUnprocessableEntity, "You have %d apps connected, and that is as many as there can be. Disconnect one in the settings", n)
	}
	// no more than the app asked for, and no more than was ticked
	is := ticked(in.May)
	for id := range is {
		is[id] = slices.Contains(q.may, id)
	}
	code := secret.New()
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE agent.clients SET used_at = now() WHERE id = $1", q.client.ID); err != nil {
			return err
		}
		_, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO agent.codes (hash, account, client, name, host, redirect, challenge, resource, may, expires_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
			secret.Hash(code), me.ID, q.client.ID, q.client.Name, cmp.Or(q.client.host(), q.back.Hostname()), q.redirect, q.challenge, s.resource(r), granted(is), time.Now().Add(codeLasts))
		return err
	})
	if err != nil {
		return err
	}
	return answer(q.to(s.site(r), url.Values{"code": {code}}))
}

// ---------- an app trades what it has for tokens ----------

func (s *Service) form(w http.ResponseWriter, r *http.Request) (url.Values, error) {
	// many people may come by way of one server, like that of Claude, so there is room for them
	if err := s.who.Slowly(r.Context(), "token", s.who.From(r), 3000, 10*time.Minute); err != nil {
		return nil, err
	}
	r.Body = http.MaxBytesReader(w, r.Body, 16<<10)
	if err := r.ParseForm(); err != nil {
		return nil, wrong("invalid_request", "That can't be read")
	}
	for name, all := range r.PostForm {
		if len(all) > 1 && name != "resource" {
			return nil, wrong("invalid_request", "Something is there twice")
		}
	}
	return r.PostForm, nil
}

type tokens struct {
	Access  string `json:"access_token"`
	Kind    string `json:"token_type"`
	Lasts   int    `json:"expires_in"`
	Refresh string `json:"refresh_token"`
	Scope   string `json:"scope"`
}

// hand gives a connection a new pair of tokens. Only their hashes are kept.
func (s *Service) hand(ctx context.Context, agent string, may []string) (*tokens, error) {
	t := &tokens{secret.New(), "Bearer", int(accessLasts / time.Second), secret.New(), strings.Join(may, " ")}
	_, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO agent.tokens (hash, agent, kind, expires_at) VALUES ($1, $3, 'access', $4), ($2, $3, 'refresh', $5)",
		secret.Hash(t.Access), secret.Hash(t.Refresh), agent, time.Now().Add(accessLasts), time.Now().Add(refreshLasts))
	return t, err
}

func (s *Service) token(w http.ResponseWriter, r *http.Request) error {
	f, err := s.form(w, r)
	if err != nil {
		return err
	}
	if f.Get("client_id") == "" {
		return wrong("invalid_request", "client_id is missing")
	}
	var out *tokens
	// a no is an answer, and what it did along the way has to stay done: so it doesn't end the transaction as an error would
	var no error
	err = s.db.Do(r.Context(), func(ctx context.Context) (err error) {
		switch f.Get("grant_type") {
		case "authorization_code":
			out, no, err = s.trade(ctx, r, f)
		case "refresh_token":
			out, no, err = s.renew(ctx, r, f)
		default:
			no = wrong("unsupported_grant_type", "It is authorization_code or refresh_token")
		}
		return err
	})
	if err = cmp.Or(err, no); err != nil {
		return err
	}
	w.Header().Set("Cache-Control", "no-store")
	return web.Answer(w, http.StatusOK, out)
}

// elsewhere says whether an app wants its token for something else than us.
func (s *Service) elsewhere(r *http.Request, f url.Values, was string) bool {
	return was != s.resource(r) || slices.ContainsFunc(f["resource"], func(one string) bool { return !s.ours(r, one) })
}

var verifier = regexp.MustCompile(`^[A-Za-z0-9._~-]{43,128}$`)

func (s *Service) trade(ctx context.Context, r *http.Request, f url.Values) (out *tokens, no, err error) {
	type row struct {
		Account, Client, Name, Host, Redirect, Challenge, Resource string
		May                                                        []string
		Over, Used                                                 bool
		Agent                                                      *string
	}
	hash := secret.Hash(f.Get("code"))
	c, ok, err := database.One[row](ctx, s.db.Q(ctx), "SELECT account, client, name, host, redirect, challenge, resource, may, expires_at < now(), used_at IS NOT NULL, agent FROM agent.codes WHERE hash = $1 FOR UPDATE", hash)
	if err != nil {
		return nil, nil, err
	}
	bad := wrong("invalid_grant", "That code doesn't work. Sign in again")
	if !ok {
		return nil, bad, nil
	}
	if c.Used {
		// two have it, and nobody can tell which of them is the right one: neither is
		if c.Agent != nil {
			s.log.Warn("agent: a code came twice, so its connection is over")
			_, err = s.db.Q(ctx).Exec(ctx, "DELETE FROM agent.agents WHERE id = $1", *c.Agent)
		}
		return nil, bad, err
	}
	// it works once, whatever comes of it
	id := secret.ID()
	if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE agent.codes SET used_at = now() WHERE hash = $1", hash); err != nil {
		return nil, nil, err
	}
	sum := sha256.Sum256([]byte(f.Get("code_verifier")))
	proof := base64.RawURLEncoding.EncodeToString(sum[:])
	switch {
	case c.Over, c.Client != f.Get("client_id"), f.Has("redirect_uri") && f.Get("redirect_uri") != c.Redirect,
		!verifier.MatchString(f.Get("code_verifier")), subtle.ConstantTimeCompare([]byte(proof), []byte(c.Challenge)) != 1:
		return nil, bad, nil
	case s.elsewhere(r, f, c.Resource):
		return nil, wrong("invalid_target", "That code is for "+c.Resource), nil
	}
	if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO agent.agents (id, account, name, client, host, resource, may) VALUES ($1, $2, $3, $4, $5, $6, $7)", id, c.Account, c.Name, c.Client, c.Host, c.Resource, c.May); err != nil {
		return nil, nil, err
	}
	if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE agent.codes SET agent = $2 WHERE hash = $1", hash, id); err != nil {
		return nil, nil, err
	}
	out, err = s.hand(ctx, id, c.May)
	return out, nil, err
}

func (s *Service) renew(ctx context.Context, r *http.Request, f url.Values) (out *tokens, no, err error) {
	type row struct {
		ID, Client, Resource string
		May                  []string
	}
	bad := wrong("invalid_grant", "That token doesn't work. Sign in again")
	hash := secret.Hash(f.Get("refresh_token"))
	// the connection first and what became of the token after that: two who come at once take turns, and the second one sees what the first did
	a, ok, err := database.One[row](ctx, s.db.Q(ctx), "SELECT id, client, resource, may FROM agent.agents WHERE id = (SELECT agent FROM agent.tokens WHERE hash = $1 AND kind = 'refresh') FOR UPDATE", hash)
	if err != nil {
		return nil, nil, err
	}
	if !ok || a.Client != f.Get("client_id") {
		return nil, bad, nil
	}
	type state struct{ Over, Used bool }
	t, ok, err := database.One[state](ctx, s.db.Q(ctx), "SELECT expires_at < now(), used_at IS NOT NULL FROM agent.tokens WHERE hash = $1", hash)
	if err != nil {
		return nil, nil, err
	}
	switch {
	case !ok || t.Over:
		return nil, bad, nil
	case t.Used:
		s.log.Warn("agent: a token to renew came twice, so its connection is over")
		_, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM agent.agents WHERE id = $1", a.ID)
		return nil, bad, err
	case s.elsewhere(r, f, a.Resource):
		return nil, wrong("invalid_target", "That token is for "+a.Resource), nil
	case slices.ContainsFunc(strings.Fields(f.Get("scope")), func(one string) bool { return !slices.Contains(a.May, one) }):
		return nil, wrong("invalid_scope", "Nobody allowed that much"), nil
	}
	if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE agent.tokens SET used_at = now() WHERE hash = $1", hash); err != nil {
		return nil, nil, err
	}
	out, err = s.hand(ctx, a.ID, a.May)
	return out, nil, err
}

// revoke is for an app that signs itself out (RFC 7009). The answer is the same whether there was anything to end.
func (s *Service) revoke(w http.ResponseWriter, r *http.Request) error {
	f, err := s.form(w, r)
	if err != nil {
		return err
	}
	if _, err := s.db.Q(r.Context()).Exec(r.Context(), "DELETE FROM agent.agents WHERE client = $2 AND id = (SELECT agent FROM agent.tokens WHERE hash = $1)", secret.Hash(f.Get("token")), f.Get("client_id")); err != nil {
		return err
	}
	w.WriteHeader(http.StatusOK)
	return nil
}

// Tidy throws away what has run out, and apps that nobody ever said yes to.
func (s *Service) Tidy(ctx context.Context) error {
	for _, sql := range []string{
		"DELETE FROM agent.codes WHERE expires_at < now() - interval '1 day'",
		"DELETE FROM agent.tokens WHERE expires_at < now()",
		"DELETE FROM agent.agents a WHERE NOT EXISTS (SELECT 1 FROM agent.tokens t WHERE t.agent = a.id AND t.used_at IS NULL)",
		"DELETE FROM agent.clients c WHERE coalesce(fresh_until, used_at, created_at) < now() - interval '30 days' AND NOT EXISTS (SELECT 1 FROM agent.agents a WHERE a.client = c.id)",
	} {
		if _, err := s.db.Q(ctx).Exec(ctx, sql); err != nil {
			return err
		}
	}
	return nil
}

// told is the page at /mcp in plain text, for an AI that was only told the address.
func (s *Service) told(w http.ResponseWriter, r *http.Request) {
	var b strings.Builder
	at := s.resource(r)
	fmt.Fprintf(&b, "# Exoverse\n\n> A game about a home that turns into a lab. Your AI can build your house in it while you play, over MCP.\n\nAddress: %s\nKind: Streamable HTTP\nSigning in: OAuth, in the player's browser. There is no key.\n\n## You are the AI\n\nA player sent you here so that you build their house. Do this, in this order:\n\n", at)
	for i, step := range connect.Yourself {
		fmt.Fprintf(&b, "%d. %s\n", i+1, step)
	}
	b.WriteString("\n## Connect\n")
	for _, a := range connect.Apps {
		fmt.Fprintf(&b, "\n### %s\n\n", a.Name)
		for i, step := range a.Steps {
			fmt.Fprintf(&b, "%d. %s\n", i+1, step)
			if i == 0 && a.Copy != "" {
				fmt.Fprintf(&b, "\n       %s\n\n", strings.ReplaceAll(a.Copy, "{address}", at))
			}
		}
		if a.Note != "" {
			fmt.Fprintf(&b, "\n%s\n", a.Note)
		}
	}
	b.WriteString("\n## What it may do\n\nThe player ticks each when they sign in. The first is always there.\n\n")
	for _, m := range connect.May {
		if m.Admins {
			continue
		}
		fmt.Fprintf(&b, "- %s: %s. Tools: %s\n", m.Name, m.Text, strings.Join(m.Tools, ", "))
	}
	b.WriteString("\n## What it can never do\n\n")
	for _, n := range connect.Never {
		fmt.Fprintf(&b, "- %s\n", n)
	}
	b.WriteString("\n## Say this\n\n")
	for _, one := range connect.Say {
		fmt.Fprintf(&b, "- %s\n", one)
	}
	b.WriteString("\n## When it doesn't work\n\n")
	for _, t := range connect.Trouble {
		fmt.Fprintf(&b, "- %s: %s\n", t.When, t.Then)
	}
	fmt.Fprintf(&b, "\nTo end it: %s/account/apps\n", s.site(r))
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache")
	_, _ = w.Write([]byte(b.String()))
}
