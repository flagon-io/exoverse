package world

import (
	"context"
	"slices"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

// Where strangers meet, and who may know where who lives. Everywhere else on the earth nobody hears of anybody who didn't give them a key:
// a username that shows up in front of a house would say who lives there.

const (
	inFront  = 40.0  // feet around something public that are still in front of it
	aroundIt = 150.0 // around a landmark that needs no room on the map, like a bridge
)

// Meeting is where on a tile strangers can meet. Most tiles have no such place, and nothing is asked of the map for those.
func (s *Service) Meeting(ctx context.Context, t Tile) (*homes.Meeting, error) {
	frame := t.Frame(0)
	east, south := t.Sides(0)
	g := &homes.Meeting{Known: true}
	for _, l := range s.nearby(t.Corner(), 0.05) {
		at := frame.ToPlan(LatLon{Lat: l.Lat, Lon: l.Lon})
		rounds := l.Clear
		if len(rounds) == 0 {
			rounds = [][3]float64{{0, 0, aroundIt}}
		}
		for _, c := range rounds {
			p, r := geo.Turned(at[0], at[1], l.Turn, Point{c[0], c[1]}), c[2]+inFront
			if p[0] > -r && p[1] > -r && p[0] < east[0]+r && p[1] < south[1]+r {
				g.Rounds, g.Names = append(g.Rounds, [3]float64{p[0], p[1], r}), append(g.Names, l.Name)
			}
		}
	}
	for n := range tilesBy(t) {
		all, err := s.bureausOn(ctx, n)
		if err != nil {
			return nil, err
		}
		for _, b := range all {
			p := frame.ToPlan(b.At)
			g.Areas = append(g.Areas, land.BureauOn(Spot{X: p[0], Z: p[1], Turn: b.Turn}, inFront))
		}
	}
	if len(g.Rounds)+len(g.Areas) == 0 {
		return g, nil
	}
	// what somebody has around here, also where it reaches over the edge
	for n := range tilesBy(t) {
		all, err := s.theirs(ctx, n)
		if err != nil {
			return nil, err
		}
		other := n.Frame(0)
		for _, q := range all {
			g.Lots = append(g.Lots, geo.Map(q, func(p Point) Point { return frame.ToPlan(other.ToEarth(p)) }))
		}
	}
	// and every lot that somebody could have
	v, err := s.view(accounts.As(ctx, ""), nil, t)
	if err != nil {
		return nil, err
	}
	g.Known = v.lots
	for _, p := range v.Plots {
		if p.Why == "" || slices.ContainsFunc(v.Held, func(h Held) bool { return h.Plot == p.ID }) {
			g.Lots = append(g.Lots, p.Outline)
		}
	}
	return g, nil
}

// Shared is whose home somebody may know, and who may know theirs: whoever lives in it, and whoever has a key to it. Being friends is not
// enough. A key shows where its owner lives, and of those who live with them only who is a friend as well: the others have told nobody.
func (s *Service) Shared(ctx context.Context, who string) (*homes.Shared, error) {
	owner, err := s.LivesWith(ctx, who)
	if err != nil {
		return nil, err
	}
	mates, err := s.Everybody(ctx, owner)
	if err != nil {
		return nil, err
	}
	friends, err := s.who.Friends(ctx, who)
	if err != nil {
		return nil, err
	}
	type row struct{ Owner, Account string }
	q := s.db.Q(ctx)
	// a key is to a home, so it is of no use while its owner lives in somebody else's
	to, err := database.All[row](ctx, q, `SELECT k.owner, coalesce(m.account, k.owner) AS account FROM world.keys k
		LEFT JOIN world.housemates m ON m.owner = k.owner WHERE k.account = $1 AND NOT EXISTS (SELECT 1 FROM world.housemates h WHERE h.account = k.owner)`, who)
	if err != nil {
		return nil, err
	}
	from, err := database.All[row](ctx, q, "SELECT owner, account FROM world.keys WHERE owner = $1", owner)
	if err != nil {
		return nil, err
	}
	out := &homes.Shared{}
	add := func(to *[]string, id string) {
		if !slices.Contains(*to, id) {
			*to = append(*to, id)
		}
	}
	// whoever moved in with somebody still has the house they left, and no one lives in it
	for _, id := range append([]string{who, owner}, mates...) {
		add(&out.Sees, id)
		add(&out.SeenBy, id)
	}
	of := []string{owner}
	for _, k := range to {
		add(&of, k.Owner)
		add(&out.Sees, k.Owner)
		if slices.Contains(friends, k.Account) {
			add(&out.Sees, k.Account)
		}
	}
	for _, k := range from {
		if owner == who || slices.Contains(friends, k.Account) {
			add(&out.SeenBy, k.Account)
		}
	}
	for _, id := range of {
		y, err := s.yardOf(ctx, id)
		if err != nil {
			return nil, err
		}
		if y != nil {
			y.Mine = id == owner
			out.Yards = append(out.Yards, *y)
		}
	}
	return out, nil
}

// yardOf is the ground of somebody's home, or nil if they have none.
func (s *Service) yardOf(ctx context.Context, owner string) (*homes.Yard, error) {
	a, err := s.StandsAt(ctx, owner)
	if err != nil {
		return nil, err
	}
	c, claimed, err := database.One[claim](ctx, s.db.Q(ctx), claimColumns+"WHERE account = $1", owner)
	if err != nil || a == nil && !claimed {
		return nil, err
	}
	y := &homes.Yard{Of: owner}
	if claimed {
		y.On = c.tile()
		y.Outlines = append(y.Outlines, c.Outline)
	} else {
		y.On = tileOf(*a)
	}
	if a != nil && len(a.Site.House) > 0 {
		frame := y.On.Frame(0)
		y.Outlines = append(y.Outlines, geo.Map(a.Site.House, func(p Point) Point { return frame.ToPlan(a.ToEarth(p)) }))
	}
	return y, nil
}
