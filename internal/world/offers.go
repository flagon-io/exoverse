package world

import (
	"context"
	"math"
	"math/rand/v2"
	"net/http"
	"slices"
	"time"

	share "github.com/flagon-io/exoverse/content"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/web"
)

// Whoever is under 18 doesn't say where they live. They get a street that was picked for them, somewhere around a capital, and another one
// as often as they like. What was picked is kept in here, so that no browser can ask for a lot of its own choosing. A lot remembers that it
// was offered: somebody under 18 whose own home stands on any other one has to move before they play.

// offerLine is what somebody under 18 is told who asks for an address.
const offerLine = "We pick the street while you’re under 18, so that nobody can find your real home through the game"

var (
	errOffered = web.Refuse(http.StatusForbidden, offerLine)
	errNoOffer = web.Refuse(http.StatusServiceUnavailable, "We found no street for you just now. Try again")
)

// Offer is a lot that was picked for somebody, and the streets around it.
type Offer struct {
	At     LatLon  `json:"at"`
	Name   string  `json:"name"`
	Town   string  `json:"town"`
	Street *Street `json:"street"`
}

// byAddress refuses whoever is under 18: for everything that leads from an address to a lot.
func byAddress(who *accounts.Account) error {
	if who.Minor() {
		return errOffered
	}
	return nil
}

// pending is the lot that was picked for somebody who hasn't moved there yet.
type pending struct {
	Plot     string
	Lat, Lon float64
}

func (s *Service) pending(ctx context.Context, who string) (pending, bool, error) {
	return database.One[pending](ctx, s.db.Q(ctx), "SELECT plot, lat, lon FROM world.offers WHERE account = $1", who)
}

// ownOffered is the lot that somebody has, if it was picked for them.
func (s *Service) ownOffered(ctx context.Context, who string) (*claim, error) {
	c, ok, err := database.One[claim](ctx, s.db.Q(ctx), claimColumns+"WHERE account = $1 AND offered", who)
	if !ok {
		return nil, err
	}
	return &c, err
}

// mayTry refuses whoever is under 18 and asks about any spot but what was picked for them: the lot they have, or the one that waits.
func (s *Service) mayTry(ctx context.Context, who *accounts.Account, at LatLon) error {
	if !who.Minor() {
		return nil
	}
	if o, ok, err := s.pending(ctx, who.ID); err != nil {
		return err
	} else if p := (geo.Anchor{Lat: at.Lat, Lon: at.Lon}).ToPlan(LatLon{Lat: o.Lat, Lon: o.Lon}); ok && math.Hypot(p[0], p[1]) < 1 {
		return nil
	}
	if c, err := s.ownOffered(ctx, who.ID); err != nil || c != nil && c.holds(at) {
		return err
	}
	return errOffered
}

// mustMove says whether somebody under 18 lives in a home of their own that nobody picked for them: they had it before they said how old
// they are, or it became theirs when whoever they lived with left.
func (s *Service) mustMove(ctx context.Context, who *accounts.Account) (is bool, err error) {
	if !who.Minor() {
		return false, nil
	}
	err = s.db.Q(ctx).QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM world.homes WHERE account = $1) AND NOT EXISTS (SELECT 1 FROM world.housemates WHERE account = $1)
		AND NOT EXISTS (SELECT 1 FROM world.claims WHERE account = $1 AND offered)`, who.ID).Scan(&is)
	return
}

// offer picks a lot for somebody. What was picked before stays, unless it is somebody's by now or they want another one.
func (s *Service) offer(ctx context.Context, who string, another bool) (*Offer, error) {
	if o, ok, err := s.pending(ctx, who); err != nil {
		return nil, err
	} else if ok && !another {
		if c, err := s.claimed(ctx, o.Plot); err != nil {
			return nil, err
		} else if c == nil {
			return s.offered(ctx, LatLon{Lat: o.Lat, Lon: o.Lon})
		}
	}
	ctx, stop := context.WithTimeout(ctx, 40*time.Second)
	defer stop()
	towns := s.capitals()
	rand.Shuffle(len(towns), func(i, j int) { towns[i], towns[j] = towns[j], towns[i] })
	tries := 0
	for _, c := range towns {
		mid := LatLon{Lat: c.At[0], Lon: c.At[1]}
		if s.mayLive(mid) != nil {
			continue
		}
		if tries++; tries > 12 || ctx.Err() != nil {
			break
		}
		turn, far := rand.Float64()*2*math.Pi, math.Sqrt(rand.Float64())*s.OfferWithin
		at := (geo.Anchor{Lat: mid.Lat, Lon: mid.Lon}).ToEarth(Point{math.Cos(turn) * far, math.Sin(turn) * far})
		plot, spot, err := s.free(ctx, at)
		if err != nil {
			s.log.Warn("no street to offer there", "error", web.Kind(err))
			continue
		}
		if plot == "" {
			continue
		}
		out, err := s.offered(ctx, spot)
		if err != nil {
			continue
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO world.offers (account, plot, lat, lon) VALUES ($1, $2, $3, $4) ON CONFLICT (account) DO UPDATE SET plot = excluded.plot, lat = excluded.lat, lon = excluded.lon", who, plot, spot.Lat, spot.Lon); err != nil {
			return nil, err
		}
		return out, nil
	}
	return nil, errNoOffer
}

// free is some lot with a house on it on the tile around a spot that nobody has, and where one of the starter homes fits.
func (s *Service) free(ctx context.Context, at LatLon) (plot string, spot LatLon, err error) {
	t := geo.TileOf(at)
	s.measured(ctx, at, slices.Values([]Tile{t}))
	v, err := s.view(ctx, nil, t)
	if err != nil {
		return "", spot, err
	}
	looked := 0
	for _, i := range rand.Perm(len(v.Buildings)) {
		b := v.Buildings[i]
		if b.Kind != "house" {
			continue
		}
		mid := geo.Middle(b.Outline)
		n := slices.IndexFunc(v.Plots, func(p land.Plot) bool { return geo.Inside(p.Outline, mid) })
		if n < 0 || v.Plots[n].Why != "" || slices.ContainsFunc(v.Held, func(h Held) bool { return h.Plot == v.Plots[n].ID }) {
			continue
		}
		if looked++; looked > 6 {
			break
		}
		spot := t.Frame(0).ToEarth(mid)
		if s.mayLive(spot) != nil {
			continue
		}
		g, err := s.groundAt(ctx, spot)
		if err != nil {
			return "", spot, err
		}
		for _, h := range share.Starters {
			if p, _, err := g.layStarter(h, 0); err != nil {
				return "", spot, err
			} else if p.Why == "" {
				return v.Plots[n].ID, spot, nil
			}
		}
	}
	return "", spot, nil
}

// offered is what is told of a spot that was picked: the street it is on, and the town that is near.
func (s *Service) offered(ctx context.Context, at LatLon) (*Offer, error) {
	st, err := s.street(ctx, at)
	if err != nil {
		return nil, err
	}
	out := &Offer{At: at, Street: st}
	near := math.Inf(1)
	for _, r := range st.Roads {
		if r.Name == "" || r.Kind == "walk" {
			continue
		}
		for i := range len(r.Line) - 1 {
			if far := lineFar(r.Line[i], r.Line[i+1]); far < near {
				near, out.Name = far, r.Name
			}
		}
	}
	best := math.Inf(1)
	for _, c := range s.capitals() {
		p := (geo.Anchor{Lat: at.Lat, Lon: at.Lon}).ToPlan(LatLon{Lat: c.At[0], Lon: c.At[1]})
		if far := math.Hypot(p[0], p[1]); far < best {
			best, out.Town = far, c.City+", "+c.Name
		}
	}
	return out, nil
}

// lineFar is how far a line runs from where the plan begins.
func lineFar(a, b Point) float64 {
	on, _ := geo.OnLine(a, b, Point{})
	return geo.Dist(on, Point{})
}
