package server

import (
	"cmp"
	"context"
	"encoding/json/jsontext"
	"maps"
	"net/http"
	"slices"
	"strings"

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
	// Ask: they have to say when they were born before anything else. Minor: they are under 18, and get a street picked for them.
	Ask   bool `json:"ask,omitzero"`
	Minor bool `json:"minor,omitzero"`
	// Renew: they have to choose a new password before even that, and until then hear nothing but this and their name.
	Renew bool `json:"renew,omitzero"`
}

// Somebody is anyone who lives in this world. Home is for those who live there or have a key to it. At, where they are while they play, is for
// them, for friends and for the party, and says as much as each of these may know.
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
	// Asked is since when one of the two has been waiting for an answer, and until when that stands.
	Asked *social.Pending `json:"asked,omitzero"`
	// Party: they are in the same one.
	Party bool `json:"party,omitzero"`
	// With is whose home they live in, if it isn't their own, for whoever may know both. Heir is who gets theirs if they are shown out, somebody
	// who lives there, and it is for whoever could do that.
	With string            `json:"with,omitzero"`
	Heir string            `json:"heir,omitzero"`
	Home *address          `json:"home"`
	At   *play.Whereabouts `json:"at"`
}
type address struct {
	At  homes.Where `json:"at"`
	Yaw *float64    `json:"yaw"`
	// First: it is the house that this world is laid out from. Hatch: where their way down is, on the plan of that home.
	First bool         `json:"first,omitzero"`
	Hatch *story.Hatch `json:"hatch,omitzero"`
}

func (a *App) meRoutes(mux *http.ServeMux) {
	mux.Handle("GET /api/me", a.who.First(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx := r.Context()
		if me.Renew {
			w.Header().Set("Cache-Control", "private, no-store")
			return web.Answer(w, http.StatusOK, Me{ID: me.ID, Name: me.Name, Of: me.Name, Asked: []homes.Asker{}, Kept: accounts.Kept{}, Renew: true})
		}
		out := Me{ID: me.ID, Name: me.Name, Looks: me.Looks, Host: me.Host, Admin: me.Runs(), God: a.who.God(&me.Account), Dev: a.cfg.Dev, Of: me.Name, Ask: !me.Aged, Minor: me.Aged && me.Minor()}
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
	// Nobody gets a list of everybody: only whom they have something to do with, or the one whose username they know.
	mux.Handle("GET /api/people", a.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx := r.Context()
		name := r.URL.Query().Get("name")
		if name == "" {
			out, err := a.around(ctx, me, nil)
			if err != nil {
				return err
			}
			return web.Answer(w, http.StatusOK, out)
		}
		p, err := a.find(ctx, me, name)
		if err != nil {
			return err
		}
		out, err := a.around(ctx, me, p)
		if err != nil {
			return err
		}
		w.Header().Set("Cache-Control", "private, no-store")
		return web.Answer(w, http.StatusOK, out[0])
	}))
	// what those look like whom one runs into: their ids come with where they stand
	mux.Handle("GET /api/faces", a.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx := r.Context()
		ids := strings.Split(r.URL.Query().Get("who"), ",")
		if len(ids) > mostFaces {
			return web.Refuse(http.StatusBadRequest, "That is a crowd")
		}
		apart, err := a.social.Apart(ctx, me.ID)
		if err != nil {
			return err
		}
		ids = slices.DeleteFunc(ids, func(id string) bool { return slices.Contains(apart, id) })
		all, err := a.who.Some(ctx, ids)
		if err != nil {
			return err
		}
		out := make([]Face, len(all))
		for i, p := range all {
			out[i] = Face{ID: p.ID, Name: p.Name, Looks: p.Looks, Host: p.Host, Admin: p.Runs()}
		}
		w.Header().Set("Cache-Control", "private, no-store")
		return web.Answer(w, http.StatusOK, out)
	}))
}

// Face is what one sees of somebody by standing next to them.
type Face struct {
	ID    string         `json:"id"`
	Name  string         `json:"name"`
	Looks jsontext.Value `json:"looks"`
	Host  bool           `json:"host,omitzero"`
	Admin bool           `json:"admin,omitzero"`
}

const mostFaces = 100

// find is whoever goes by that username. Whoever blocked the one who asks isn't there, and is told apart from nobody in no way.
func (a *App) find(ctx context.Context, me *accounts.Player, name string) (*accounts.Account, error) {
	p, err := a.who.Called(ctx, name)
	if err != nil {
		return nil, err
	}
	if p != nil && p.ID != me.ID {
		apart, err := a.social.Apart(ctx, me.ID)
		if err != nil {
			return nil, err
		}
		if slices.Contains(apart, p.ID) {
			// one still finds those whom one blocked oneself, to take it back
			ties, err := a.social.Ties(ctx, me.ID)
			if err != nil {
				return nil, err
			}
			if ties[p.ID] != social.Blocked {
				p = nil
			}
		}
	}
	if p == nil {
		return nil, web.Refuse(http.StatusNotFound, "Nobody here goes by that name")
	}
	return p, nil
}

// around is whom somebody has something to do with, themselves included: friends, whoever asked to be one or was asked, those they live with,
// their party, and whom they blocked. Or only that one, whoever it is.
func (a *App) around(ctx context.Context, me *accounts.Player, only *accounts.Account) ([]Somebody, error) {
	mates, err := a.homes.Mates(ctx)
	if err != nil {
		return nil, err
	}
	with, heir := map[string]string{}, map[string]string{}
	for _, m := range mates {
		with[m.Account] = m.Owner
		if heir[m.Owner] == "" {
			heir[m.Owner] = m.Account
		}
	}
	homeOf := func(id string) string { return cmp.Or(with[id], id) }
	mine := homeOf(me.ID)
	ties, err := a.social.Ties(ctx, me.ID)
	if err != nil {
		return nil, err
	}
	waiting, err := a.social.Waiting(ctx, me.ID)
	if err != nil {
		return nil, err
	}
	fellows, err := a.social.Fellows(ctx, me.ID)
	if err != nil {
		return nil, err
	}
	var all []accounts.Account
	if only != nil {
		all = []accounts.Account{*only}
	} else {
		ids := slices.Concat([]string{me.ID, mine}, slices.Collect(maps.Keys(ties)), fellows)
		for id, owner := range with {
			if owner == mine {
				ids = append(ids, id)
			}
		}
		if all, err = a.who.Some(ctx, ids); err != nil {
			return nil, err
		}
	}
	here, knows, err := a.whereabouts(ctx, me.ID)
	if err != nil {
		return nil, err
	}
	var banned []string
	if me.Runs() {
		if banned, err = a.who.Banned(ctx); err != nil {
			return nil, err
		}
	}
	out := make([]Somebody, len(all))
	for i := range all {
		p := &all[i]
		out[i] = Somebody{ID: p.ID, Name: p.Name, Host: p.Host, Looks: p.Looks, Admin: p.Runs(), Banned: slices.Contains(banned, p.ID), Tie: ties[p.ID], Party: slices.Contains(fellows, p.ID)}
		if w, ok := waiting[p.ID]; ok && (out[i].Tie == social.Asked || out[i].Tie == social.Asks) {
			out[i].Asked = &w
		}
		if out[i].Lots, err = a.homes.LotsOf(ctx, p.ID); err != nil {
			return nil, err
		}
		known := slices.Contains(knows, p.ID)
		if at, ok := here[p.ID]; ok && (known || ties[p.ID] == social.Friend || out[i].Party) {
			out[i].At = &at
		}
		if me.Runs() {
			out[i].Heir = heir[p.ID]
		}
		// a friend can live with somebody who shows their home to nobody: then it isn't theirs to show, and nor is who that is
		if known && slices.Contains(knows, homeOf(p.ID)) {
			out[i].With = with[p.ID]
			home, err := a.homes.HomeOf(ctx, p)
			if err != nil {
				return nil, err
			}
			if home != nil {
				hatch, err := a.told.HatchOf(ctx, p.ID, home.Plot)
				if err != nil {
					return nil, err
				}
				out[i].Home = &address{At: home.At, Yaw: home.Yaw, First: home.Plot == accounts.House, Hatch: hatch}
			}
		}
	}
	return out, nil
}
