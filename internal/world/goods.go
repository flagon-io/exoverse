package world

import (
	"cmp"
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"maps"
	"net/http"
	"strings"

	"golang.org/x/text/language"
	"golang.org/x/text/message"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/owed"
	"github.com/flagon-io/exoverse/internal/web"
)

// The big things for a home cost money: content.Priced. A draft can have all of them, and nobody asks. What stands in the home that
// somebody lives in has to be theirs, or have come with it. What they buy is only counted, by its kind: it stays theirs when it is taken
// out of a home, and can go into any other.

// mostOf is how many of one thing anybody can own.
const mostOf = 99

// tally is how many there are of each, by its id.
type tally = map[string]int

func more(a, b tally) tally {
	out := maps.Clone(a)
	for id, n := range b {
		out[id] = max(out[id], n)
	}
	return out
}

var english = message.NewPrinter(language.English)

func dollars(n int) string { return english.Sprintf("$%d", n) }

// owned is what somebody has bought.
func (s *Service) owned(ctx context.Context, account string) (tally, error) {
	type row struct {
		Good string
		Many int
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), "SELECT good, many FROM world.goods WHERE account = $1", account)
	out := tally{}
	for _, r := range all {
		out[r.Good] = r.Many
	}
	return out, err
}

// came is what a home came with.
func (s *Service) came(ctx context.Context, home string) (tally, error) {
	r, _, err := database.One[struct{ Came tally }](ctx, s.db.Q(ctx), "SELECT came FROM world.blueprints WHERE id = $1", home)
	return r.Came, err
}

// count has everything that is in a home belong to it: whatever its plan, any way to furnish it, and what it was before, have in them.
func (s *Service) count(ctx context.Context, home string) error {
	type row struct {
		Account                        *string
		Came                           tally
		Data, Whole, Ahead, AheadWhole jsontext.Value
	}
	r, ok, err := database.One[row](ctx, s.db.Q(ctx), "SELECT account, came, data, whole, ahead, ahead_whole FROM world.blueprints WHERE id = $1", home)
	if err != nil || !ok {
		return err
	}
	out := r.Came
	add := func(plan, layout jsontext.Value) error {
		n, err := content.CountPriced(plan, layout)
		out = more(out, n)
		return err
	}
	ways := []jsontext.Value{nil}
	if r.Account != nil {
		raw, err := s.Inside.FurnitureOf(ctx, *r.Account, home)
		if err != nil {
			return err
		}
		var all []struct {
			Data jsontext.Value `json:"data"`
		}
		if err := json.Unmarshal(raw, &all); err != nil {
			return err
		}
		for _, l := range all {
			ways = append(ways, l.Data)
		}
	}
	for _, plan := range []jsontext.Value{r.Data, r.Whole, r.Ahead, r.AheadWhole} {
		if plan == nil {
			continue
		}
		for _, way := range ways {
			if err := add(plan, way); err != nil {
				return err
			}
		}
	}
	old, err := database.All[struct{ Data, Furniture jsontext.Value }](ctx, s.db.Q(ctx), "SELECT data, furniture FROM world.versions WHERE blueprint = $1", home)
	if err != nil {
		return err
	}
	for _, v := range old {
		if err := add(v.Data, v.Furniture); err != nil {
			return err
		}
	}
	return s.setCame(ctx, home, out)
}
func (s *Service) setCame(ctx context.Context, home string, all tally) error {
	_, err := s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET came = $2 WHERE id = $1", home, all)
	return err
}

// begunWith is what somebody begins with who builds a home in the game: what the one had that they copied, or what is in the ones that we
// give away to build from. What they put in there themselves is not from anybody.
func (s *Service) begunWith(ctx context.Context, home string, on *string) error {
	if on != nil {
		had, err := s.came(ctx, *on)
		if err != nil {
			return err
		}
		return s.setCame(ctx, home, had)
	}
	had, err := s.came(ctx, home)
	if err != nil {
		return err
	}
	for id := range had {
		had[id] = min(had[id], content.Earth().Begun[id])
	}
	return s.setCame(ctx, home, had)
}

// Paid refuses a home that has something in it which is neither its owner's nor came with it. home: the one, or nothing for what is in
// none, where only what the layout adds counts.
func (s *Service) Paid(ctx context.Context, owner, home string, layout jsontext.Value) error {
	var plan jsontext.Value
	if home != "" {
		r, _, err := database.One[struct{ Data jsontext.Value }](ctx, s.db.Q(ctx), "SELECT data FROM world.blueprints WHERE id = $1", home)
		if err != nil {
			return err
		}
		plan = r.Data
	}
	return s.paid(ctx, owner, home, plan, layout)
}
func (s *Service) paid(ctx context.Context, owner, home string, plan, layout jsontext.Value) error {
	there, err := content.CountPriced(plan, layout)
	if err != nil || len(there) == 0 {
		return err
	}
	had := tally{}
	if home != "" {
		if had, err = s.came(ctx, home); err != nil {
			return err
		}
	}
	own, err := s.owned(ctx, owner)
	if err != nil {
		return err
	}
	var names []string
	total := 0
	for _, p := range content.Earth().Priced {
		n := there[p.ID] - had[p.ID] - own[p.ID]
		if n <= 0 {
			continue
		}
		total += n * p.Price
		if n > 1 {
			names = append(names, fmt.Sprintf("%d × %s", n, p.Name))
		} else {
			names = append(names, p.Name)
		}
	}
	if total == 0 {
		return nil
	}
	return web.Refuse(http.StatusPaymentRequired, "Not paid for yet: %s. That is %s, in the Editor", strings.Join(names, ", "), dollars(total))
}

// readyToLive refuses a draft that an admin took off the street, or with something in it that isn't paid for, as it is now.
func (s *Service) readyToLive(ctx context.Context, owner, home string) error {
	r, _, err := database.One[struct {
		Plan   jsontext.Value
		Barred *string
	}](ctx, s.db.Q(ctx), "SELECT coalesce(ahead, data) AS plan, barred FROM world.blueprints WHERE id = $1", home)
	if err != nil {
		return err
	}
	if r.Barred != nil {
		return web.Refuse(http.StatusConflict, "An admin took this home off the street, so nobody can live in it")
	}
	in, err := s.inside(ctx, home)
	if err != nil {
		return err
	}
	return s.paid(ctx, owner, home, r.Plan, in)
}

// buyGoods sells somebody whatever they lack to own so many of each. pay is what they were told it costs. Asked twice, it is paid once.
func (s *Service) buyGoods(ctx context.Context, who *accounts.Account, want tally, pay int) error {
	for id, n := range want {
		if n < 1 || n > mostOf {
			return web.Refuse(http.StatusBadRequest, "Between 1 and %d of each", mostOf)
		}
		if !known(id) {
			return web.Refuse(http.StatusBadRequest, "Nobody sells that: %s", id)
		}
	}
	return s.owes.Buy(ctx, who.ID, s.who.God(who), func(price, had int) error {
		return web.Refuse(http.StatusPaymentRequired, "That is %s, and you have %s", dollars(price), dollars(had))
	}, func(ctx context.Context, till *owed.Till) error {
		if err := s.db.Turn(ctx, "goods of "+who.ID); err != nil {
			return err
		}
		own, err := s.owned(ctx, who.ID)
		if err != nil {
			return err
		}
		price := 0
		for _, p := range content.Earth().Priced {
			price += max(0, want[p.ID]-own[p.ID]) * p.Price
		}
		if price != 0 && price != pay {
			return web.Refuse(http.StatusConflict, "That costs %s now. Look again", dollars(price))
		}
		if err := till.Take(price); err != nil {
			return err
		}
		for id, n := range want {
			if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO world.goods (account, good, many) VALUES ($1, $2, $3) ON CONFLICT (account, good) DO UPDATE SET many = greatest(world.goods.many, excluded.many)", who.ID, id, n); err != nil {
				return err
			}
		}
		return nil
	})
}
func known(id string) bool {
	for _, p := range content.Earth().Priced {
		if p.ID == id {
			return true
		}
	}
	return false
}

// Goods is what there is to know about a home before anything in it is paid for.
type Goods struct {
	// Owned is what whoever it belongs to has bought, and Came what belongs to the home.
	Owned tally `json:"owned"`
	Came  tally `json:"came"`
	// Mine: they can buy something for it. Whoever lives with somebody can't.
	Mine bool `json:"mine"`
	// Lived: it has to be paid for now, and not only when somebody moves in.
	Lived bool `json:"lived"`
	// Bare: only what a layout adds counts, as in the lab.
	Bare bool `json:"bare"`
}

func (s *Service) goodsRoutes(api func(string, accounts.Handler)) {
	api("GET /api/goods", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		ctx, home := r.Context(), r.URL.Query().Get("home")
		of, err := s.LivesWith(ctx, me.ID)
		if err != nil {
			return err
		}
		lives, err := s.LivesIn(ctx, of)
		if err != nil {
			return err
		}
		if home = cmp.Or(home, lives); home != lives && home != "" && home != "lab" {
			if err := s.mine(ctx, home, me.ID); err != nil {
				return err
			}
			of = me.ID
		} else if home == "lab" {
			of = me.ID
		}
		g := Goods{Came: tally{}, Mine: of == me.ID, Lived: home == lives, Bare: home == "" || home == "lab"}
		if home != "" && home != "lab" {
			if g.Came, err = s.came(ctx, home); err != nil {
				return err
			}
		}
		if g.Owned, err = s.owned(ctx, of); err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, g)
	})
	// how many of each to own, and what that costs as far as they know. So asking again is no second purchase
	api("POST /api/goods", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var ask struct {
			Own tally `json:"own"`
			Pay int   `json:"pay"`
		}
		if err := web.Read(w, r, 8<<10, &ask); err != nil {
			return err
		}
		if err := s.buyGoods(r.Context(), &me.Account, ask.Own, ask.Pay); err != nil {
			return err
		}
		own, err := s.owned(r.Context(), me.ID)
		if err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.Layouts)
		return web.Answer(w, http.StatusOK, map[string]any{"owned": own})
	})
}
