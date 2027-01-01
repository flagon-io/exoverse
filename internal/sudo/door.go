// Package sudo is the console that the online world is run from: reports, players, lots and models (docs/sudo.md). It has a
// port of its own, and two doors. Cloudflare Access stands in front, and this one doesn't take its word for it: every request has to
// bring the token that Access signed, and it has to name an admin. No cookie of the game counts.
package sudo

import (
	"context"
	"log/slog"
	"net/http"
	"time"

	"github.com/coreos/go-oidc/v3/oidc"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/web"
)

// Token is where Access puts what it signed.
const Token = "Cf-Access-Jwt-Assertion"

// door checks who comes.
type door struct {
	log *slog.Logger
	who *accounts.Service
	// signed checks a token: who signed it, for which application, and until when.
	signed *oidc.IDTokenVerifier
}

func newDoor(team, audience string, who *accounts.Service, log *slog.Logger) *door {
	// the keys of the team are asked for when they are needed, and kept
	ctx := oidc.ClientContext(context.Background(), &http.Client{Timeout: 10 * time.Second})
	keys := oidc.NewRemoteKeySet(ctx, team+"/cdn-cgi/access/certs")
	return &door{log, who, oidc.NewVerifier(team, keys, &oidc.Config{ClientID: audience, SupportedSigningAlgs: []string{oidc.RS256}})}
}

// enters is the admin whom a request is from, or nil. Why it is nobody goes into the log of the server, and not to whoever asked.
func (d *door) enters(r *http.Request) (*accounts.Account, error) {
	raw := r.Header.Get(Token)
	if raw == "" {
		d.log.Warn("somebody came to the console without Access")
		return nil, nil
	}
	t, err := d.signed.Verify(r.Context(), raw)
	if err != nil {
		d.log.Warn("a token for the console is no good", "error", web.Kind(err))
		return nil, nil
	}
	var says struct {
		Email string `json:"email"`
	}
	// a program that comes with a key of its own has no address, and no business here
	if err := t.Claims(&says); err != nil || says.Email == "" {
		d.log.Warn("a token for the console names nobody")
		return nil, nil
	}
	a, err := d.who.AdminBy(r.Context(), says.Email)
	if err == nil && a == nil {
		d.log.Warn("Access let somebody through to the console who is no admin")
	}
	return a, err
}

type inside struct{}

// admin is who asks, once they are through the door.
func admin(ctx context.Context) *accounts.Account {
	a, _ := ctx.Value(inside{}).(*accounts.Account)
	return a
}

// guard lets nobody at anything, the pages themselves included, who isn't an admin.
func (d *door) guard(next http.Handler) http.Handler {
	return web.Handle(d.log, func(w http.ResponseWriter, r *http.Request) error {
		a, err := d.enters(r)
		if err != nil {
			return err
		}
		if a == nil {
			return web.Refuse(http.StatusForbidden, "Nothing to see here")
		}
		if r.Method != http.MethodGet && r.Method != http.MethodHead && web.Foreign(r) {
			return web.Refuse(http.StatusForbidden, "That came from another site")
		}
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), inside{}, a)))
		return nil
	})
}
