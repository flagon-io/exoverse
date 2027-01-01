package world

import (
	"cmp"
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"hash/fnv"
	"math"
	"net/http"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/form"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/sketch"
	"github.com/flagon-io/exoverse/internal/web"
)

// What the AI of a player does: it builds homes, in the same drafts and by the same rules as the Editor, while its player plays. Nothing it
// does shows in the world by itself. When it says that a home is ready, the game asks the player, and they are the ones to put it there.

const (
	// byApp is what a home was before the first change of a row of them, and what the furniture is called that came with one.
	byApp     = "Before your AI changed it"
	furnished = "From your AI"
	// reads is how long to wait until the game of the player has read a home, see File.
	reads = 9 * time.Second
	// about how much an offer may say
	mostNote = 200
)

var errUnread = web.Refuse(http.StatusConflict, "This home was never opened with the tools for walls, and only the game can take it apart. Ask the player to open the game in their browser, and try again")

// HousesOf are all the homes somebody has, for their AI. The one they live in is first.
func (s *Service) HousesOf(ctx context.Context, who string) ([]homes.House, error) {
	all, err := s.Blueprints(ctx)
	out := []homes.House{}
	for _, b := range all {
		if b.Who != nil && *b.Who == who {
			out = append(out, homes.House{ID: b.ID, Name: b.Name, Lives: b.Home, Waits: b.Ahead, Elsewhere: b.Placed && !b.Home, Size: b.Size, Floors: b.Floors})
		}
	}
	slices.SortStableFunc(out, func(a, b homes.House) int {
		if a.Lives == b.Lives {
			return 0
		} else if a.Lives {
			return -1
		}
		return 1
	})
	return out, err
}

// inside is how a home is furnished, or will be once what waits is put on the land.
func (s *Service) inside(ctx context.Context, id string) (jsontext.Value, error) {
	r, _, err := database.One[struct{ Inside jsontext.Value }](ctx, s.db.Q(ctx), "SELECT ahead_inside FROM world.blueprints WHERE id = $1", id)
	if err != nil || r.Inside != nil {
		return r.Inside, err
	}
	return s.Inside.Furniture(ctx, id)
}

// seenAs names how a home is right now, furniture included, so that nobody writes over what they haven't seen.
func seenAs(revision int, inside jsontext.Value) string {
	h := fnv.New32a()
	_, _ = h.Write(inside)
	return fmt.Sprintf("%d-%x", revision, h.Sum32())
}

// HouseOf is a home as a file, furniture included. The server can't take a home apart that only ever was a plan: the game of the player
// does that, in the background, and this waits for it for a moment.
func (s *Service) HouseOf(ctx context.Context, who, id string) (*homes.File, error) {
	if err := s.mine(ctx, id, who); err != nil {
		return nil, err
	}
	asked := false
	for until := time.Now().Add(reads); ; {
		f, err := s.file(ctx, id)
		if err != nil || f != nil {
			return f, err
		}
		if !asked {
			asked = true
			if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET unread = true WHERE id = $1", id); err != nil {
				return nil, err
			}
			s.live.ChangedFor(ctx, []string{who}, live.Unread)
		}
		if time.Now().After(until) {
			return nil, errUnread
		}
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		case <-time.After(250 * time.Millisecond):
		}
	}
}

// file is that, or nil if nobody has read it yet.
func (s *Service) file(ctx context.Context, id string) (*homes.File, error) {
	d, err := s.Draft(ctx, id)
	if err != nil {
		return nil, err
	}
	raw := d.Form
	if raw == nil || len(d.Off) > 0 {
		type row struct {
			Reading jsontext.Value
			Of      *int
		}
		r, _, err := database.One[row](ctx, s.db.Q(ctx), "SELECT reading, reading_of FROM world.blueprints WHERE id = $1", id)
		if err != nil || r.Reading == nil || r.Of == nil || *r.Of != d.Revision {
			return nil, err
		}
		raw = r.Reading
	}
	in, err := s.inside(ctx, id)
	if err != nil {
		return nil, err
	}
	var all map[string]jsontext.Value
	if err := json.Unmarshal(raw, &all); err != nil {
		return nil, err
	}
	if all["name"], err = json.Marshal(d.Name); err != nil {
		return nil, err
	}
	if all["credit"], err = json.Marshal(d.Credit); err != nil {
		return nil, err
	}
	delete(all, "furniture")
	if in != nil {
		all["furniture"] = in
	}
	out, err := json.Marshal(all, json.Deterministic(true))
	return &homes.File{ID: id, Seen: seenAs(d.Revision, in), Home: out}, err
}

// SaveHouse writes a home, or a new one without an id. seen is how it was when the app read it, app what that is called, and own whether it
// says that a new one is after nobody else's plan.
func (s *Service) SaveHouse(ctx context.Context, who, id, seen string, file jsontext.Value, app string, own bool) (*homes.Saved, error) {
	if id == "" {
		err := s.db.Do(ctx, func(ctx context.Context) (err error) {
			if id, err = s.begin(ctx, who, "", "", nil, file, origin{app: cmp.Or(app, "an AI"), own: own}); err != nil {
				return err
			}
			// what costs money doesn't come with a home because an app wrote it into one
			return s.begunWith(ctx, id, nil)
		})
		if err != nil {
			return nil, err
		}
	} else if err := s.rewrite(ctx, who, id, seen, file, app); err != nil {
		return nil, err
	}
	s.live.ChangedFor(ctx, []string{who}, live.World, live.Layouts, live.Offer)
	return s.saved(ctx, who, id)
}
func (s *Service) rewrite(ctx context.Context, who, id, seen string, file jsontext.Value, app string) error {
	f, err := unpacked(file)
	if err != nil {
		return err
	}
	inside := f.inside
	return s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.mine(ctx, id, who); err != nil {
			return err
		}
		drawing, err := s.stored(ctx, who, f.drawing)
		if err != nil {
			return err
		}
		f.drawing = drawing
		n, _, _ := strings.Cut(seen, "-")
		revision, err := strconv.Atoi(n)
		if err != nil {
			return web.Refuse(http.StatusBadRequest, "seen: what get_home or the last save said")
		}
		now, err := s.inside(ctx, id)
		if err != nil {
			return err
		}
		if seen != seenAs(revision, now) {
			return errStale
		}
		// one version for a row of changes, or they would push out all the others
		var last string
		if err := s.db.Q(ctx).QueryRow(ctx, "SELECT coalesce((SELECT note FROM world.versions WHERE blueprint = $1 ORDER BY n DESC LIMIT 1), '')", id).Scan(&last); err != nil {
			return err
		}
		if last != byApp {
			if err := s.keep(ctx, id, byApp, false); err != nil {
				return err
			}
		}
		if inside != nil && !alike(inside, now) {
			lives, err := s.livesIn(ctx, id)
			if err != nil {
				return err
			}
			// nothing moves around whoever lives in it
			if lives {
				if err := s.Inside.Furnishing(inside); err != nil {
					return err
				}
				if now, err := s.Inside.Furniture(ctx, id); err != nil {
					return err
				} else if alike(inside, now) {
					inside = nil
				}
				_, err = s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET ahead_inside = $2 WHERE id = $1", id, inside)
			} else {
				err = s.Inside.Refurnish(ctx, who, id, furnished, inside)
			}
			if err != nil {
				return err
			}
		}
		if err := s.signed(ctx, id, f, app); err != nil {
			return err
		}
		if err := s.addressed(ctx, id, f.address); err != nil {
			return err
		}
		// what was taken off is not in the file, so it is gone from the home as well. The version before has it
		if err := s.write(ctx, id, edit{Revision: &revision, Form: drawing, Off: &[]string{}}); err != nil {
			return err
		}
		// an offer is for what the player was told about
		_, err = s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET offered = NULL WHERE id = $1", id)
		return err
	})
}

// signed writes down that an app worked on a home. It can name whose plan it went by, and never take that out again.
func (s *Service) signed(ctx context.Context, id string, f brought, app string) error {
	made, err := s.madeBy(ctx, id)
	if err != nil {
		return err
	}
	c := made.Credit
	if c.What == "" && f.credit.What != "" {
		if lacks := f.credit.Lacks(); lacks != "" {
			return web.Refuse(http.StatusUnprocessableEntity, "%s", lacks)
		}
		f.credit.With, c = c.With, f.credit
	}
	d, err := s.Draft(ctx, id)
	if err != nil {
		return err
	}
	if !alike(d.Form, f.drawing) { // who only moves a chair didn't build it
		c = c.Used(app)
	}
	return s.credits(ctx, id, c)
}

// saved says what came of it: what is wrong with it, and what is in the way of living there.
func (s *Service) saved(ctx context.Context, who, id string) (*homes.Saved, error) {
	d, err := s.Draft(ctx, id)
	if err != nil {
		return nil, err
	}
	in, err := s.inside(ctx, id)
	if err != nil {
		return nil, err
	}
	f, err := form.Read(d.Form)
	if err != nil {
		return nil, bad(err)
	}
	_, wrong, err := f.Compile()
	if err != nil {
		return nil, err
	}
	out := &homes.Saved{ID: id, Seen: seenAs(d.Revision, in)}
	for _, r := range f.Measure() {
		out.Rooms = append(out.Rooms, homes.Room(r))
	}
	for _, w := range wrong {
		out.Wrong = append(out.Wrong, w.At+": "+w.Say)
	}
	if out.Missing, err = content.Missing(d.Plan, in); err != nil {
		return nil, err
	}
	if out.Unpaid, err = said(s.paid(ctx, who, id, d.Plan, in)); err != nil {
		return nil, err
	}
	c, _, err := s.tryOn(ctx, who, id)
	if out.Fits, err = said(err); err != nil || c == nil {
		return out, err
	}
	out.Fits, out.Left = c.Why, c.Left
	return out, nil
}

// said is why something can't be, in words, for whoever goes on without it.
func said(err error) (string, error) {
	if web.IsRefused(err) {
		return err.Error(), nil
	}
	return "", err
}

// PlotOf is the land under a home, on the plan of that home: how large it is and which way north is, and never where on earth.
func (s *Service) PlotOf(ctx context.Context, who, id string) (*homes.Plot, error) {
	if id == "" {
		var err error
		if id, err = s.LivesIn(ctx, who); err != nil {
			return nil, err
		} else if id == "" {
			return nil, errFar
		}
	}
	c, w, err := s.tryOn(ctx, who, id)
	if err != nil {
		return nil, err
	}
	p := &homes.Plot{Home: id, Lot: c.Land, House: c.plan.Site.House, Turn: geo.Round(math.Mod(math.Mod(c.to.spot.Turn, 360)+360, 360)*10) / 10, Why: c.Why, Left: c.Left, Road: c.Road}
	p.More = c.plan.apart()
	p.Lives = w.Home
	if len(p.Lot) > 2 {
		p.Feet = int(geo.Area(p.Lot))
	}
	return p, nil
}

// toDraw is everything of a home that one sees, how high each of its floors is, and what they are called, from the ground up.
func toDraw(file *homes.File) (all []form.Seen, floors map[string]float64, names []string, err error) {
	f, err := unpacked(file.Home)
	if err != nil {
		return nil, nil, nil, err
	}
	drawn, err := form.Read(f.drawing)
	if err != nil {
		return nil, nil, nil, bad(err)
	}
	plan, _, err := drawn.Compile()
	if err != nil {
		return nil, nil, nil, err
	}
	if all, err = drawn.Seen(plan); err != nil {
		return nil, nil, nil, err
	}
	floors = map[string]float64{}
	for _, b := range drawn.Buildings {
		for _, l := range b.Levels {
			floors[l.ID] = l.Floor
			names = append(names, l.ID)
		}
	}
	return all, floors, names, nil
}

// SketchOf draws a home, for whoever can look at a picture and has no game to look at.
func (s *Service) SketchOf(ctx context.Context, who, id string, v homes.View) (*homes.Sketch, error) {
	file, err := s.HouseOf(ctx, who, id)
	if err != nil {
		return nil, err
	}
	all, floors, names, err := toDraw(file)
	if err != nil {
		return nil, err
	}
	if _, ok := floors[v.Level]; v.Level != "" && !ok {
		return nil, web.Refuse(http.StatusBadRequest, "level: one of %s", strings.Join(names, ", "))
	}
	look := sketch.View{From: v.From, Level: v.Level, At: v.At, Toward: v.Toward, Up: v.Up, Lens: v.Lens}
	var lot []Point
	plot, err := s.PlotOf(ctx, who, id)
	if _, err := said(err); err != nil {
		return nil, err
	}
	if plot != nil {
		lot = plot.Lot
		if v.North {
			look.Turn = plot.Turn
		}
	} else if v.North {
		return nil, web.Refuse(http.StatusConflict, "Nobody knows which way north is until they have a lot. Leave out north_up")
	}
	if v.From == "above" && v.Level == "" {
		look.Of = lot
	}
	d, err := sketch.Draw(all, lot, floors, look)
	if err != nil {
		return nil, err
	}
	return &homes.Sketch{PNG: d.PNG, Scale: d.Scale, Grid: d.Grid}, nil
}

// OfferHouse is an app saying that a home is worth a look. It keeps a version, and has the game ask the player.
func (s *Service) OfferHouse(ctx context.Context, who, id, note string) error {
	if err := s.mine(ctx, id, who); err != nil {
		return err
	}
	note, err := web.Text("say", note, 1, mostNote)
	if err != nil {
		return err
	}
	if err := s.owns(ctx, who, "can put another house there. The player has to move out first, or finish it as a draft"); err != nil {
		return err
	}
	if err := s.sound(ctx, id); err != nil {
		return err
	}
	c, w, err := s.tryOn(ctx, who, id)
	if err != nil {
		return err
	}
	if c.Why != "" {
		return web.Refuse(http.StatusConflict, "%s", c.Why)
	}
	if err := s.readyToLive(ctx, who, id); err != nil {
		return err
	}
	if w.Home {
		if d, err := s.Draft(ctx, id); err != nil {
			return err
		} else if !d.Ahead {
			return web.Refuse(http.StatusConflict, "Nothing about it has changed since they last walked in")
		}
	}
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.keep(ctx, id, "From your AI: "+short(note, 60), false); err != nil {
			return err
		}
		// one at a time, or the player is asked about houses that nobody works on any more
		if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET offered = NULL WHERE account = $1 AND id <> $2", who, id); err != nil {
			return err
		}
		_, err := s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET offered = $2 WHERE id = $1", id, note)
		return err
	})
	if err != nil {
		return err
	}
	s.live.ChangedFor(ctx, []string{who}, live.Offer)
	return nil
}
func short(s string, most int) string {
	if r := []rune(s); len(r) > most {
		return strings.TrimSpace(string(r[:most-1])) + "…"
	}
	return s
}

// ShopOf is what costs money for a home, what of it is theirs already, and what stands in one of their homes.
func (s *Service) ShopOf(ctx context.Context, who, id string) ([]homes.Good, error) {
	own, err := s.owned(ctx, who)
	if err != nil {
		return nil, err
	}
	came, there := tally{}, tally{}
	if id != "" {
		if err := s.mine(ctx, id, who); err != nil {
			return nil, err
		}
		if came, err = s.came(ctx, id); err != nil {
			return nil, err
		}
		d, err := s.Draft(ctx, id)
		if err != nil {
			return nil, err
		}
		in, err := s.inside(ctx, id)
		if err != nil {
			return nil, err
		}
		plan := d.Plan
		if there, err = content.CountPriced(plan, in); err != nil {
			return nil, err
		}
	}
	out := []homes.Good{}
	for _, p := range content.Earth().Priced {
		out = append(out, homes.Good{ID: p.ID, Name: p.Name, Price: p.Price, Kinds: p.Kinds, Wide: p.Wide, Owned: own[p.ID], Came: came[p.ID], There: there[p.ID]})
	}
	return out, nil
}

// BuyFor buys somebody furniture with their own money, because their AI was allowed to.
func (s *Service) BuyFor(ctx context.Context, who *accounts.Account, own map[string]int, pay int) error {
	if len(own) == 0 {
		return web.Refuse(http.StatusBadRequest, "own: how many of each they should have in all")
	}
	if err := s.buyGoods(ctx, who, own, pay); err != nil {
		return err
	}
	s.live.ChangedFor(ctx, []string{who.ID}, live.Layouts, live.Story)
	return nil
}

// ---------- what the game of the player does about it ----------

// Offered is a home that somebody's AI has finished, and would like them to see.
type Offered struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Say      string `json:"say"`
	Revision int    `json:"revision"`
	Home     bool   `json:"home"`
}

func (s *Service) appRoutes(api func(string, accounts.Handler)) {
	api("GET /api/offer", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		o, ok, err := database.One[Offered](r.Context(), s.db.Q(r.Context()), "SELECT id, name, offered, revision, EXISTS (SELECT 1 FROM world.homes WHERE blueprint = b.id) FROM world.blueprints b WHERE account = $1 AND offered IS NOT NULL ORDER BY updated_at DESC LIMIT 1", me.ID)
		if err != nil {
			return err
		}
		if !ok {
			return web.Answer(w, http.StatusOK, nil)
		}
		return web.Answer(w, http.StatusOK, o)
	})
	// not now: it stays in the Editor
	api("DELETE /api/offer", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		if _, err := s.db.Q(r.Context()).Exec(r.Context(), "UPDATE world.blueprints SET offered = NULL WHERE account = $1 AND offered IS NOT NULL", me.ID); err != nil {
			return err
		}
		return web.Done(w)
	})
	// homes that an app wants to read, and that nobody has taken apart yet
	api("GET /api/unread", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		all, err := database.All[struct {
			ID string `json:"id"`
		}](r.Context(), s.db.Q(r.Context()), "SELECT id FROM world.blueprints WHERE account = $1 AND unread LIMIT 10", me.ID)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	})
	api("PUT /api/unread/{id}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			Revision int            `json:"revision"`
			Form     jsontext.Value `json:"form"`
		}
		if err := web.Read(w, r, 6*mb, &in); err != nil {
			return err
		}
		if err := s.mine(r.Context(), r.PathValue("id"), me.ID); err != nil {
			return err
		}
		f, err := unpacked(in.Form)
		if err != nil {
			return err
		}
		if _, err := form.Read(f.drawing); err != nil {
			return bad(err)
		}
		if _, err := s.db.Q(r.Context()).Exec(r.Context(), "UPDATE world.blueprints SET reading = $2, reading_of = $3, unread = false WHERE id = $1", r.PathValue("id"), f.drawing, in.Revision); err != nil {
			return err
		}
		return web.Done(w)
	})
}
