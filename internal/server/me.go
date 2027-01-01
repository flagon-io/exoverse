package server

import (
	"cmp"
	"context"
	"encoding/json/jsontext"
	"net/http"
	"slices"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/clients/story"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/play"
	"github.com/flagon-io/exoverse/internal/social"
	"github.com/flagon-io/exoverse/internal/web"
	"github.com/flagon-io/exoverse/internal/world"
)

// Me is who one is here, with everything one carries along. It is put together from several modules, and so is Somebody.
type Me struct {
	ID    string         `json:"id"`
	Name  string         `json:"name"`
	Looks jsontext.Value `json:"looks"`
	Host  bool           `json:"host"`
	// Admin: looks after this world, as its host does.
	Admin bool `json:"admin"`
	// God: may have everything at once: whoever looks after this world, and anybody while the game is being built.
	God bool `json:"god"`
	// Dev: this server is for working on the game (EXOVERSE_DEV), so what is still to come is shown in full.
	Dev bool `json:"dev,omitzero"`
	// Email is nothing for whoever came by a link and never chose a password.
	Email     string      `json:"email,omitzero"`
	Confirmed bool        `json:"confirmed"`
	Of        string      `json:"of"` // whose world this is
	Home      *homes.Home `json:"home"`
	// Household is whose home they live in, and Asked who would like them to move in.
	Household *homes.Lives  `json:"household"`
	Asked     []homes.Asker `json:"asked"`
	Kept      accounts.Kept `json:"kept"`
	// HomesIn is where homes may stand in this world, if not anywhere.
	HomesIn string `json:"homesIn,omitzero"`
}

// Somebody is anyone who lives in this world. Home and At, where they are while they play, are for friends and housemates.
type Somebody struct {
	ID    string         `json:"id"`
	Name  string         `json:"name"`
	Host  bool           `json:"host"`
	Looks jsontext.Value `json:"looks"`
	Lots  int            `json:"lots"`
	Admin bool           `json:"admin,omitzero"`
	// Banned: shut out right now, which only admins are told.
	Banned bool `json:"banned,omitzero"`
	// Tie is what one has to do with them, if anything.
	Tie social.Tie `json:"tie,omitzero"`
	// Party: they are in the same one. As long as that is so each of them knows where the others are, and no more than that.
	Party bool `json:"party,omitzero"`
	// With is whose home they live in, if it isn't their own. Heir is who gets theirs if they are shown out: somebody who lives there.
	With string   `json:"with,omitzero"`
	Heir string   `json:"heir,omitzero"`
	Home *address `json:"home"`
	At   *play.At `json:"at"`
}
type address struct {
	At  homes.Where `json:"at"`
	Yaw *float64    `json:"yaw"`
	// First: it is the house that this world is laid out from. Hatch: where their way down is, on the plan of that home.
	First bool         `json:"first,omitzero"`
	Hatch *story.Hatch `json:"hatch,omitzero"`
}

func (a *App) meRoutes(mux *http.ServeMux) {
	mux.Handle("GET /api/me", a.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx := r.Context()
		out := Me{ID: me.ID, Name: me.Name, Looks: me.Looks, Host: me.Host, Admin: me.Runs(), God: a.who.God(&me.Account), Dev: a.cfg.Dev, Of: me.Name}
		if a.cfg.HomesIn != world.Anywhere {
			out.HomesIn = a.cfg.HomesIn
		}
		host, err := a.who.Host(ctx)
		if err != nil {
			return err
		}
		if host != nil {
			out.Of = host.Name
		}
		if out.Home, err = a.homes.HomeOf(ctx, &me.Account); err != nil {
			return err
		}
		if out.Household, err = a.homes.Lives(ctx, me.ID); err != nil {
			return err
		}
		if out.Asked, err = a.homes.AskedBy(ctx, me.ID); err != nil {
			return err
		}
		apart, err := a.social.Apart(ctx, me.ID)
		if err != nil {
			return err
		}
		out.Asked = slices.DeleteFunc(out.Asked, func(by homes.Asker) bool { return slices.Contains(apart, by.ID) })
		if l, err := a.who.LoginOf(ctx, me.ID); err != nil {
			return err
		} else if l != nil {
			out.Email, out.Confirmed = l.Email, l.Confirmed
		}
		if out.Kept, err = a.who.Kept(ctx, me.ID); err != nil {
			return err
		}
		told, ok, err := a.told.Told(ctx, me.ID)
		if err != nil {
			return err
		}
		if ok {
			out.Kept[accounts.Told] = told
		}
		w.Header().Set("Cache-Control", "private, no-store")
		return web.Answer(w, http.StatusOK, out)
	}))
	mux.Handle("PATCH /api/me", a.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx := r.Context()
		var in struct {
			Name  *string        `json:"name"`
			Looks jsontext.Value `json:"looks,omitzero"`
			Home  *string        `json:"home"`
		}
		if err := web.Read(w, r, 16<<10, &in); err != nil {
			return err
		}
		if in.Name != nil {
			if _, err := web.Text("name", *in.Name, 0, 60); err != nil {
				return err
			}
		}
		if in.Looks != nil {
			if err := content.Check("looks", in.Looks); err != nil {
				return web.Refuse(http.StatusBadRequest, "%s", err)
			}
		}
		if in.Home != nil && *in.Home != "" {
			own := a.homes.HasHome
			if *in.Home != accounts.House {
				own = func(ctx context.Context, who string) (bool, error) { return a.homes.Owns(ctx, *in.Home, who) }
			}
			mine, err := own(ctx, me.ID)
			if err != nil {
				return err
			}
			if !mine {
				return web.Refuse(http.StatusForbidden, "You can only live on a lot of your own")
			}
		}
		if in.Name != nil {
			if err := a.who.Rename(ctx, me.ID, *in.Name); err != nil {
				return err
			}
		}
		if in.Looks != nil {
			if err := a.who.SetLooks(ctx, me.ID, in.Looks); err != nil {
				return err
			}
		}
		if in.Home != nil && *in.Home != "" {
			if err := a.who.SetHome(ctx, me.ID, in.Home); err != nil {
				return err
			}
		}
		if in.Name != nil {
			a.live.Changed(ctx, live.Everything)
		} else {
			a.live.Changed(ctx, live.People)
		}
		return web.Done(w)
	}))
	a.leavingRoutes(mux)
	mux.Handle("GET /api/people", a.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx := r.Context()
		all, err := a.who.All(ctx)
		if err != nil {
			return err
		}
		here, err := a.whereabouts(ctx, me.ID)
		if err != nil {
			return err
		}
		mates, err := a.homes.Mates(ctx)
		if err != nil {
			return err
		}
		with, heir := map[string]string{}, map[string]string{}
		for _, m := range mates {
			with[m.Account] = m.Owner
			if heir[m.Owner] == "" {
				heir[m.Owner] = m.Account
			}
		}
		ties, err := a.social.Ties(ctx, me.ID)
		if err != nil {
			return err
		}
		fellows, err := a.social.Fellows(ctx, me.ID)
		if err != nil {
			return err
		}
		var banned []string
		if me.Runs() {
			if banned, err = a.who.Banned(ctx); err != nil {
				return err
			}
		}
		// where somebody is, and where they live, is for whoever they live with and for friends
		homeOf := func(id string) string { return cmp.Or(with[id], id) }
		mine := homeOf(me.ID)
		out := make([]Somebody, len(all))
		for i := range all {
			p := &all[i]
			out[i] = Somebody{ID: p.ID, Name: p.Name, Host: p.Host, Looks: p.Looks, Admin: p.Runs(), Banned: slices.Contains(banned, p.ID), Tie: ties[p.ID], With: with[p.ID], Heir: heir[p.ID], Party: slices.Contains(fellows, p.ID)}
			if out[i].Lots, err = a.homes.LotsOf(ctx, p.ID); err != nil {
				return err
			}
			near := homeOf(p.ID) == mine || ties[p.ID] == social.Friend
			if at, ok := here[p.ID]; ok && (near || out[i].Party) {
				out[i].At = &at
			}
			if !near {
				continue
			}
			// a friend can live with somebody who is none: then it isn't theirs to show
			if owner := homeOf(p.ID); owner == mine || ties[owner] == social.Friend {
				home, err := a.homes.HomeOf(ctx, p)
				if err != nil {
					return err
				}
				if home != nil {
					hatch, err := a.told.HatchOf(ctx, p.ID, home.Plot)
					if err != nil {
						return err
					}
					out[i].Home = &address{At: home.At, Yaw: home.Yaw, First: home.Plot == accounts.House, Hatch: hatch}
				}
			}
		}
		return web.Answer(w, http.StatusOK, out)
	}))
}
