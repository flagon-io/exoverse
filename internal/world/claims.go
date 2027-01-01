package world

import (
	"context"
	"math"
	"net/http"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/owed"
	"github.com/flagon-io/exoverse/internal/web"
)

// Whose land is whose. A lot belongs to whoever claimed it, and nobody has more than one: whoever moves lets go of the one they had.

// claim is a lot that is somebody's. Its outline is as it was when it was claimed, so that nobody loses land to a new map; and as it lies
// on the map, until it is turned.
type claim struct {
	Plot    string
	Tile    string
	Outline []Point
	Account string
	Created time.Time
	// Offered: it was picked for somebody under 18, and isn't an address they typed or clicked.
	Offered bool
}

func (c claim) tile() Tile { t, _ := geo.ParseTile(c.Tile); return t }
func (c *claim) turn(by float64) {
	c.Outline = geo.Map(c.Outline, func(p Point) Point { return geo.Turned(0, 0, by, p) })
}

const claimColumns = "SELECT plot, tile, outline, account, created_at AS created, offered FROM world.claims "

// Held is what the others get to know of a claim. Who and Name are empty for whoever has no business knowing where they live.
type Held struct {
	Plot string `json:"plot"`
	Who  string `json:"who"`
	Name string `json:"name"`
	// Home: whoever asks lives on it, whether it is theirs or that of whoever they live with.
	Home bool `json:"home,omitzero"`
	// Since is when it was claimed, in seconds, for whoever may know whose it is: it is as good as a name next to the day somebody came. Nothing
	// for a house that stood there before there were claims.
	Since int64 `json:"since,omitzero"`
	// Made is whose work the home is that stands there, if it is one from the Editor.
	Made *homes.Made `json:"made,omitzero"`
}

func (s *Service) claimsOn(ctx context.Context, t Tile, by float64) ([]claim, error) {
	all, err := database.All[claim](ctx, s.db.Q(ctx), claimColumns+"WHERE tile = $1 ORDER BY created_at, plot", t.String())
	for i := range all {
		all[i].turn(by)
	}
	return all, err
}

// holds is whether a spot on earth is on the lot, for one the way it was read.
func (c *claim) holds(at LatLon) bool { return geo.Inside(c.Outline, c.tile().Frame(0).ToPlan(at)) }

func (s *Service) claimed(ctx context.Context, plot string) (*claim, error) {
	c, ok, err := database.One[claim](ctx, s.db.Q(ctx), claimColumns+"WHERE plot = $1", plot)
	if !ok {
		return nil, err
	}
	return &c, err
}

// Owns says whether a lot is somebody's.
func (s *Service) Owns(ctx context.Context, plot, who string) (bool, error) {
	c, err := s.claimed(ctx, plot)
	return c != nil && c.Account == who, err
}

// LotsOf is how many lots somebody holds: one, or none.
func (s *Service) LotsOf(ctx context.Context, who string) (n int, err error) {
	err = s.db.Q(ctx).QueryRow(ctx, "SELECT count(*) FROM world.claims WHERE account = $1", who).Scan(&n)
	return
}
func (s *Service) isOf(ctx context.Context, id string) error {
	a, err := s.who.Get(ctx, id)
	if err != nil {
		return err
	}
	knows, err := s.knows(ctx, accounts.Asking(ctx))
	if err != nil {
		return err
	}
	name := "somebody"
	if a != nil && knows[a.ID] {
		name = a.Name
	}
	return web.Refuse(http.StatusConflict, "This is %s’s lot", name)
}

// buys has somebody pay for whatever costs something in what do does, which is a transaction.
func (s *Service) buys(ctx context.Context, who *accounts.Account, do func(ctx context.Context, till *owed.Till) error) error {
	return s.owes.Buy(ctx, who.ID, s.who.God(who), func(price, had int) error {
		return web.Refuse(http.StatusPaymentRequired, "This lot costs $%d, and you have $%d", price, had)
	}, do)
}

// Terms are what it takes to get a lot.
type Terms struct {
	Price int `json:"price"`
	// Leaves: they have another one, and that is free for everybody from then on.
	Leaves bool `json:"leaves"`
}

// terms says them for somebody and a lot, and which one they have now. stays: it is the one they have, however the map draws it today. For a
// day after somebody got a lot another one costs nothing, as one can click the wrong house, and nor does it for somebody who has to move
// (offers.go). in: how the lot lies on earth.
func (s *Service) terms(ctx context.Context, who *accounts.Account, plot land.Plot, in geo.Anchor) (t Terms, had *claim, stays bool, err error) {
	c, ok, err := database.One[claim](ctx, s.db.Q(ctx), claimColumns+"WHERE account = $1", who.ID)
	if err != nil || !ok {
		return t, nil, false, err
	}
	if c.Plot == plot.ID || c.holds(in.ToEarth(geo.Middle(plot.Outline))) || geo.Inside(plot.Outline, in.ToPlan(c.tile().Frame(0).ToEarth(geo.Middle(c.Outline)))) {
		return t, &c, true, nil
	}
	t = Terms{Price: land.PriceOf(land.Acres(plot.Outline)), Leaves: true}
	var fresh bool
	if err := s.db.Q(ctx).QueryRow(ctx, "SELECT created_at > now() - interval '1 day' FROM world.claims WHERE plot = $1", c.Plot).Scan(&fresh); err != nil {
		return t, nil, false, err
	}
	if fresh || who.Minor() && !c.Offered {
		t.Price = 0
	}
	return t, &c, false, nil
}

// anyPrice is for whoever asks for a lot by itself, and was told what it costs a moment ago.
const anyPrice = math.MaxInt

// claim takes a lot, unless it is somebody's, for what is in the till, and lets go of the one they had. The first one becomes one's home. It
// says what it cost. by: how far the map is turned that the lot was drawn on. agreed: what they were told it costs; for more they are asked
// again.
func (s *Service) claim(ctx context.Context, till *owed.Till, who *accounts.Account, t Tile, by float64, plot land.Plot, agreed int) (price int, err error) {
	err = s.db.Do(ctx, func(ctx context.Context) error {
		// always in this order, so that nobody waits for each other
		for _, turn := range []string{"lots of " + who.ID, "claims on " + t.String()} {
			if err := s.db.Turn(ctx, turn); err != nil {
				return err
			}
		}
		old, err := s.claimed(ctx, plot.ID)
		if err != nil {
			return err
		}
		if old != nil {
			if old.Account == who.ID {
				return nil
			}
			return s.isOf(ctx, old.Account)
		}
		if plot.Why != "" {
			return web.Refuse(http.StatusUnprocessableEntity, "%s: that ground is everybody’s, and nobody can claim it", land.Says[plot.Why])
		}
		// lots can be drawn anew, and then a claim from before may lie across them
		on, err := s.claimsOn(ctx, t, by)
		if err != nil {
			return err
		}
		within := func(q, in []Point) bool {
			return !slices.ContainsFunc(q, func(p Point) bool { return !geo.Inside(in, p) })
		}
		for _, c := range on {
			if c.Account != who.ID && (within(plot.Outline, c.Outline) || within(c.Outline, plot.Outline)) {
				return s.isOf(ctx, c.Account)
			}
		}
		is, had, stays, err := s.terms(ctx, who, plot, t.Frame(by))
		if err != nil || stays {
			return err
		}
		if who.Minor() {
			if o, ok, err := s.pending(ctx, who.ID); err != nil {
				return err
			} else if !ok || o.Plot != plot.ID {
				return errOffered
			}
			if _, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM world.offers WHERE account = $1", who.ID); err != nil {
				return err
			}
		}
		if price = is.Price; price > agreed {
			return web.Refuse(http.StatusConflict, "This lot costs $%d. Look at it again before you move", price)
		}
		if err := till.Take(price); err != nil {
			return err
		}
		// one lot for each. The day to think it over counts from the first one, or it would never end
		since := time.Now()
		if had != nil {
			var was time.Time
			if err := s.db.Q(ctx).QueryRow(ctx, "DELETE FROM world.claims WHERE plot = $1 AND account = $2 RETURNING created_at", had.Plot, who.ID).Scan(&was); err != nil {
				return err
			}
			if price == 0 {
				since = was
			}
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO world.claims (plot, tile, outline, account, created_at, offered) VALUES ($1, $2, $3, $4, $5, $6)", plot.ID, t.String(), geo.Map(plot.Outline, func(p Point) Point { return geo.Turned(0, 0, -by, p) }), who.ID, since, who.Minor()); err != nil {
			return err
		}
		if err := s.giveRoom(ctx, t, geo.Map(plot.Outline, func(p Point) Point { return geo.Turned(0, 0, -by, p) })); err != nil {
			return err
		}
		if who.Home == nil || *who.Home != accounts.House {
			return s.livesAt(ctx, who.ID, &plot.ID)
		}
		return nil
	})
	return price, err
}

// letGo gives up the lot of somebody who goes where nobody knows of any, unless they stay on it.
func (s *Service) letGo(ctx context.Context, who string, to LatLon) error {
	if err := s.db.Turn(ctx, "lots of "+who); err != nil {
		return err
	}
	c, ok, err := database.One[claim](ctx, s.db.Q(ctx), claimColumns+"WHERE account = $1", who)
	if err != nil || !ok || c.holds(to) {
		return err
	}
	_, err = s.db.Q(ctx).Exec(ctx, "DELETE FROM world.claims WHERE plot = $1", c.Plot)
	return err
}
func (s *Service) giveUp(ctx context.Context, who *accounts.Account, plot string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		c, err := s.claimed(ctx, plot)
		if err != nil {
			return err
		}
		if a, err := s.StandsAt(ctx, who.ID); err != nil {
			return err
		} else if a != nil && c != nil && c.Account == who.ID && geo.Inside(c.Outline, c.tile().Frame(0).ToPlan(a.middle())) {
			if owner, err := s.LivesWith(ctx, who.ID); err != nil {
				return err
			} else if owner != who.ID {
				return web.Refuse(http.StatusUnprocessableEntity, "Your own house stands here, for when you move back")
			}
			return web.Refuse(http.StatusUnprocessableEntity, "You live here. Move out first")
		}
		t, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM world.claims WHERE plot = $1 AND account = $2", plot, who.ID)
		if err != nil {
			return err
		}
		if t.RowsAffected() == 0 {
			return web.Refuse(http.StatusNotFound, "That lot is not yours")
		}
		if who.Home == nil || *who.Home != plot {
			return nil
		}
		return s.livesAt(ctx, who.ID, nil)
	})
}

// holders is whose the lots on a tile are: whoever claimed them, or has a house on them. Lots that a new map doesn't know any more are
// added. knows: who whoever asks may know the home of.
func (s *Service) holders(ctx context.Context, plots []land.Plot, lots []Lot, claims []claim, knows map[string]bool) ([]land.Plot, []Held, error) {
	var order []string
	all, since, stands := map[string]string{}, map[string]int64{}, map[string]Lot{}
	set := func(plot, who string) {
		if _, had := all[plot]; !had {
			order = append(order, plot)
		}
		all[plot] = who
	}
	under := func(p Point) string {
		for _, q := range plots {
			if geo.Inside(q.Outline, p) {
				return q.ID
			}
		}
		return ""
	}
	for _, l := range lots {
		if plot := under(geo.Middle(l.Outline)); plot != "" && l.Who != nil {
			set(plot, *l.Who)
			stands[plot] = l
		}
	}
	taken := func(id string) bool { return slices.ContainsFunc(claims, func(c claim) bool { return c.Plot == id }) }
	for _, c := range claims {
		if !slices.ContainsFunc(plots, func(p land.Plot) bool { return p.ID == c.Plot }) {
			// a better map can draw its house a little elsewhere, and with it a lot of another name on the same ground: whoever claimed it keeps it
			plots = append(slices.DeleteFunc(plots, func(p land.Plot) bool { return !taken(p.ID) && same(p.Outline, c.Outline) }), land.Plot{ID: c.Plot, Outline: c.Outline})
		}
		set(c.Plot, c.Account)
		since[c.Plot] = c.Created.Unix()
	}
	held := []Held{}
	names := map[string]string{}
	// nor does the order say who came first
	slices.Sort(order)
	for _, plot := range order {
		var made *homes.Made
		l, built := stands[plot]
		if !knows[all[plot]] {
			if built {
				made = &homes.Made{Credit: l.credit.Outside()}
			}
			held = append(held, Held{Plot: plot, Made: made})
			continue
		}
		if built {
			by, err := s.nameOf(ctx, l.builder, names)
			if err != nil {
				return nil, nil, err
			}
			made = &homes.Made{By: by, Credit: l.credit}
		}
		who, err := s.who.Get(ctx, all[plot])
		if err != nil {
			return nil, nil, err
		}
		if who != nil {
			held = append(held, Held{Plot: plot, Who: who.ID, Name: who.Name, Since: since[plot], Made: made})
		}
	}
	return plots, held, nil
}

// same says whether two lots are the same ground: the middle of one lies on the other.
func same(a, b []Point) bool { return geo.Inside(a, geo.Middle(b)) || geo.Inside(b, geo.Middle(a)) }

// About is what somebody is told of a lot before they do anything about it. Made is whose work the house is that stands there, for whoever may
// know who lives in it. At is where it is on earth, for whoever would move there.
type About struct {
	Terms
	Made *homes.Made `json:"made,omitzero"`
	At   LatLon      `json:"at"`
	// Why nobody can live there, in words.
	Why string `json:"why,omitzero"`
}

func (s *Service) about(ctx context.Context, who *accounts.Account, l *lot) (*About, error) {
	in := l.tile.Frame(l.turn)
	out := &About{At: in.ToEarth(geo.Middle(l.plot.Outline))}
	err := s.mayLive(out.At)
	if web.IsRefused(err) {
		out.Why = err.Error()
	}
	if who.Minor() && out.Why == "" {
		if err := s.mayTry(ctx, who, out.At); web.IsRefused(err) {
			out.Why = offerLine
		} else if err != nil {
			return nil, err
		}
	}
	if out.Terms, _, _, err = s.terms(ctx, who, l.plot, in); err != nil || l.held == nil || l.held.Who == "" {
		return out, err
	}
	houses, err := s.lotsOn(ctx, l.tile, l.turn)
	if err != nil {
		return nil, err
	}
	for _, h := range houses {
		if h.Who != nil && *h.Who == l.held.Who && geo.Inside(l.plot.Outline, geo.Middle(h.Outline)) {
			var made homes.Made
			made, err = s.madeBy(ctx, h.ID)
			out.Made = &made
			break
		}
	}
	return out, err
}

type lot struct {
	tile Tile
	turn float64 // of the map it was drawn on
	plot land.Plot
	held *Held
}

// lotOf is the lot at a spot, and whose it is; nil where there is none.
func (s *Service) lotOf(ctx context.Context, at Where) (*lot, error) {
	w, err := s.tile(ctx, at.E, at.S)
	if err != nil {
		return nil, err
	}
	for _, p := range w.Plots {
		if !geo.Inside(p.Outline, Point{at.X, at.Z}) {
			continue
		}
		l := &lot{tile: w.at, turn: w.turn, plot: p}
		for _, h := range w.Held {
			if h.Plot == p.ID {
				l.held = &h
				break
			}
		}
		return l, nil
	}
	return nil, nil
}

// HomeOf is where somebody lives, as it is told to whoever asks.
func (s *Service) HomeOf(ctx context.Context, who *accounts.Account) (*Home, error) {
	if who.Home == nil {
		return nil, nil
	}
	// as good as none, until they have one that was picked for them
	if is, err := s.mustMove(ctx, who); err != nil || is {
		return nil, err
	}
	a, err := s.Anchor(ctx)
	if a == nil {
		return nil, err
	}
	yaw := func(turn float64) *float64 { v := turn * math.Pi / 180; return &v }
	if *who.Home == accounts.House {
		o, err := s.anchorOf(ctx, who.ID)
		if o == nil {
			return nil, err
		}
		start := o.House.Start
		return &Home{At: find(*a, o.ToEarth(Point{start[0], start[1]})), Yaw: yaw(start[2] + o.Turn - a.Turn), Plot: accounts.House}, nil
	}
	c, err := s.claimed(ctx, *who.Home)
	if err != nil || c == nil || c.Account != who.ID {
		return nil, err
	}
	c.turn(a.Turn)
	e, so := tileOf(*a).Steps(c.tile())
	lots, err := s.lotsOn(ctx, c.tile(), a.Turn)
	if err != nil {
		return nil, err
	}
	for _, l := range lots {
		if l.Who != nil && *l.Who == who.ID && geo.Inside(c.Outline, geo.Middle(l.Outline)) {
			return &Home{At: Where{E: e, S: so, X: l.door[0], Z: l.door[1]}, Yaw: yaw(l.yaw), Plot: c.Plot}, nil
		}
	}
	m := geo.Middle(c.Outline)
	return &Home{At: Where{E: e, S: so, X: m[0], Z: m[1]}, Plot: c.Plot}, nil
}
