package world

import (
	"cmp"
	"context"
	"encoding/json/jsontext"
	"errors"
	"fmt"
	"math"
	"net/http"
	"net/url"
	"strings"
	"time"
	"uuid"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/hull"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/owed"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/sketch"
	"github.com/flagon-io/exoverse/internal/web"
)

// Players bring models of real buildings for everybody (docs/bring-a-building.md). Each one waits until an admin has looked at it. Then it
// stands there like one that an admin added (works.go), and whoever brought it is named next to its author.

const (
	// how many of somebody's can wait, and how often they can send one
	mostWaiting = 5
	mostSent    = 20
	// the admins get a letter at once, and what comes within the hour after that comes in one
	letterEach = time.Hour
	// how many of them a letter shows, and how long one that was sent back is kept for whoever brought it
	inLetter = 4
	backKept = "interval '60 days'"

	tellAdmins = "tell the admins what waits"
)

const broughtRow = `SELECT b.id, b.state, b.who, b.name, b.near, b.country, b.lat, b.lon, b.turn, b.model, b.credit, b.why, b.work, (extract(epoch FROM b.came) * 1000)::bigint AS came,
	m.faces, length(m.body) AS bytes, m.low, m.high FROM world.brought b LEFT JOIN world.models m ON m.id = b.model AND m.state <> 'out' `

type carried struct {
	ID, State           string
	Who                 *string
	Name, Near, Country string
	Lat, Lon, Turn      float64
	Model               *string
	Credit              homes.Credit
	Why                 string
	Work                *string
	Came                int64
	Faces, Bytes        *int
	Low, High           []float64
}

func (c *carried) put() *put {
	return &put{ID: ownWork + secret.ID(), Model: c.Model, Name: c.Name, Near: c.Near, Country: c.Country, Lat: c.Lat, Lon: c.Lon, Turn: c.Turn, Credit: c.Credit, Who: c.Who, Low: c.Low, High: c.High}
}
func (c *carried) town() string { return strings.Trim(c.Near+", "+c.Country, ", ") }

// Mine is a building that somebody brought, for themselves. Work is what it goes by once it stands there.
type Mine struct {
	ID    string `json:"id"`
	State string `json:"state"`
	Name  string `json:"name"`
	Near  string `json:"near,omitzero"`
	At    Where  `json:"at"`
	Came  int64  `json:"came"`
	Why   string `json:"why,omitzero"`
	Work  string `json:"work,omitzero"`
}

func (s *Service) broughtBy(ctx context.Context, who string) ([]Mine, error) {
	all, err := database.All[carried](ctx, s.db.Q(ctx), broughtRow+"WHERE b.who = $1 ORDER BY b.came DESC LIMIT 60", who)
	if err != nil || len(all) == 0 {
		return []Mine{}, err
	}
	a, err := s.here(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]Mine, len(all))
	for i, c := range all {
		out[i] = Mine{c.ID, c.State, c.Name, c.town(), find(a, LatLon{Lat: c.Lat, Lon: c.Lon}), c.Came, c.Why, or(c.Work)}
	}
	return out, nil
}

// Bringing is a building as it comes out of the browser: where it stands on the plan of the home of whoever brings it, and how far it is
// turned there.
type Bringing struct {
	Name   string       `json:"name"`
	At     Where        `json:"at"`
	Turn   float64      `json:"turn"`
	GLB    []byte       `json:"glb"`
	Credit homes.Credit `json:"credit"`
}

// bring has it wait. What an admin brings stands there right away.
func (s *Service) bring(ctx context.Context, me *accounts.Account, in Bringing) (state string, err error) {
	name, err := web.Text("name", in.Name, 2, 80)
	if err != nil {
		return "", err
	}
	if lacks := in.Credit.Lacks(); lacks != "" {
		return "", web.Refuse(http.StatusUnprocessableEntity, "%s", lacks)
	}
	if !in.Credit.Shared() && !me.Runs() {
		return "", web.Refuse(http.StatusUnprocessableEntity, "Everybody gets to see it, so it needs a license that lets us pass it on")
	}
	// so far over the edge of its tile a spot may be, as the browser counts from the tile that its middle is on
	if !(math.Abs(in.At.X) <= 4000) || !(math.Abs(in.At.Z) <= 4000) || !(math.Abs(in.Turn) <= 720) || far(in.At.E, in.At.S) > edge {
		return "", web.Refuse(http.StatusUnprocessableEntity, "Where does it stand?")
	}
	a, t, err := s.at(ctx, in.At.E, in.At.S)
	if err != nil {
		return "", err
	}
	at := t.Frame(a.Turn).ToEarth(Point{in.At.X, in.At.Z})
	turn := math.Mod(math.Mod(in.Turn-a.Turn, 360)+360, 360)
	if me.Runs() {
		if _, err := s.PutWork(ctx, homes.Putting{By: me.ID, Name: name, At: &at, Turn: turn, GLB: in.GLB, Credit: in.Credit}); err != nil {
			return "", err
		}
		s.live.Changed(ctx, live.World)
		return letIn, nil
	}
	facts, err := hull.Check(in.GLB, hull.Work)
	if err != nil {
		return "", bad(err)
	}
	p := put{Model: new(printOf(in.GLB)), Name: name, Lat: at.Lat, Lon: at.Lon, Turn: turn, Credit: in.Credit, Low: facts.Low[:], High: facts.High[:]}
	if err := s.freeFor(ctx, &p); err != nil {
		return "", err
	}
	if s.livedIn(at) {
		return "", web.Refuse(http.StatusUnprocessableEntity, "The map says that people live there. Only buildings that anybody can visit can be brought")
	}
	if err := s.who.Slowly(ctx, "a building", me.ID, mostSent, time.Hour); err != nil {
		return "", err
	}
	s.placed(&p)
	return "waiting", s.db.Do(ctx, func(ctx context.Context) error {
		q := s.db.Q(ctx)
		if err := s.db.Turn(ctx, "brought by "+me.ID); err != nil {
			return err
		}
		var n int
		if err := q.QueryRow(ctx, "SELECT count(*) FROM world.brought WHERE who = $1 AND state = 'waiting'", me.ID).Scan(&n); err != nil {
			return err
		}
		if n >= mostWaiting {
			return web.Refuse(http.StatusConflict, "%d of yours are waiting already. Wait until somebody has looked at one, or take one back", n)
		}
		if _, err := q.Exec(ctx, "INSERT INTO world.models (id, body, faces, low, high, who, state) VALUES ($1, $2, $3, $4, $5, $6, 'waiting') ON CONFLICT (id) DO NOTHING",
			*p.Model, in.GLB, facts.Faces, p.Low, p.High, me.ID); err != nil {
			return err
		}
		if err := s.known(ctx, *p.Model); err != nil {
			return err
		}
		if _, err := q.Exec(ctx, "INSERT INTO world.brought (id, who, model, name, near, country, lat, lon, turn, credit) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
			secret.ID(), me.ID, *p.Model, p.Name, p.Near, p.Country, p.Lat, p.Lon, p.Turn, p.Credit); err != nil {
			return err
		}
		return s.toTell(ctx, me.ID)
	})
}

// livedIn says whether the map has a house on a spot, as far as it is here already.
func (s *Service) livedIn(at LatLon) bool {
	t := geo.TileOf(at)
	all, _, ok := s.maps.Kept(t, false)
	if !ok {
		return false
	}
	frame := t.Frame(0)
	p := frame.ToPlan(at)
	for _, b := range land.ReadTile(all, frame.ToPlan, func(Point) bool { return true }, square(t.Sides(0))).Buildings {
		if b.Kind == "house" && geo.Inside(b.Outline, p) {
			return true
		}
	}
	return false
}

// takeBack is for whoever brought it: one that waits comes to nothing, and one that was answered leaves their list.
func (s *Service) takeBack(ctx context.Context, who, id string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		r, ok, err := database.One[struct{ Model *string }](ctx, s.db.Q(ctx), "DELETE FROM world.brought WHERE id = $1 AND who = $2 AND state <> 'in' RETURNING model", id, who)
		if err != nil || !ok {
			return cmp.Or(err, errNone)
		}
		return s.dropped(ctx, &put{Model: r.Model})
	})
}

// ---------- for whoever runs this world ----------

// Brought are those that wait, the oldest first, and then the newest of the others.
func (s *Service) Brought(ctx context.Context, q homes.Which) ([]homes.Brought, error) {
	all, err := database.All[carried](ctx, s.db.Q(ctx), broughtRow+`WHERE ($1 = '' OR b.id::text = $1) AND ($2 = '' OR b.who::text = $2)
		ORDER BY b.state <> 'waiting', CASE WHEN b.state = 'waiting' THEN b.came END, b.came DESC, b.id OFFSET $3 LIMIT $4`, q.ID, q.Who, q.Skip, q.Most)
	if err != nil {
		return nil, err
	}
	names, out := map[string]string{}, make([]homes.Brought, len(all))
	for i, c := range all {
		b := homes.Brought{ID: c.ID, State: c.State, Who: or(c.Who), Name: c.Name, Near: c.town(), At: LatLon{Lat: c.Lat, Lon: c.Lon}, Turn: c.Turn, Model: or(c.Model), Credit: c.Credit, Came: c.Came, Why: c.Why, Work: or(c.Work)}
		if b.By, err = s.nameOf(ctx, c.Who, names); err != nil {
			return nil, err
		}
		if c.Who != nil {
			if err := s.db.Q(ctx).QueryRow(ctx, "SELECT count(*) FILTER (WHERE state = 'in'), count(*) FILTER (WHERE state = 'back') FROM world.brought WHERE who = $1", *c.Who).Scan(&b.Before[0], &b.Before[1]); err != nil {
				return nil, err
			}
		}
		if c.Faces != nil {
			b.Faces, b.Bytes = *c.Faces, *c.Bytes
			for k := range b.Size {
				b.Size[k] = geo.Round((c.High[k]-c.Low[k])*10) / 10
			}
		} else {
			b.Model = ""
		}
		out[i] = b
	}
	return out, nil
}

// AnswerBrought lets one in, or sends it back.
func (s *Service) AnswerBrought(ctx context.Context, by, id string, in bool, why string) error {
	c, ok, err := database.One[carried](ctx, s.db.Q(ctx), broughtRow+"WHERE b.id = $1", id)
	if err != nil || !ok {
		return cmp.Or(err, errNone)
	}
	var errDone = web.Refuse(http.StatusConflict, "Somebody else was faster. Load this page anew")
	if c.State != "waiting" {
		return errDone
	}
	p := c.put()
	if in {
		if c.Faces == nil {
			return web.Refuse(http.StatusConflict, "Its model is gone")
		}
		s.works.forget()
		if err := s.freeFor(ctx, p); err != nil {
			return err
		}
		if c.Who != nil {
			of, err := s.who.Get(ctx, *c.Who)
			if err != nil {
				return err
			}
			if of == nil || of.Minor() {
				p.Who = nil // nobody is told the name of a minor
			}
		}
	}
	defer s.works.forget()
	if err := s.db.Do(ctx, func(ctx context.Context) error {
		q := s.db.Q(ctx)
		if !in {
			if n, err := q.Exec(ctx, "UPDATE world.brought SET state = 'back', why = $2, model = NULL, looked = $3, looked_at = now() WHERE id = $1 AND state = 'waiting'", id, why, by); err != nil {
				return err
			} else if n.RowsAffected() == 0 {
				return errDone
			}
			return s.dropped(ctx, p)
		}
		if err := s.known(ctx, *c.Model); err != nil {
			return err
		}
		if err := s.setUp(ctx, p); err != nil {
			return err
		}
		if _, err := q.Exec(ctx, "UPDATE world.models SET state = 'in', looked = $2, looked_at = now() WHERE id = $1 AND state = 'waiting'", *c.Model, by); err != nil {
			return err
		}
		n, err := q.Exec(ctx, "UPDATE world.brought SET state = 'in', why = '', work = $2, looked = $3, looked_at = now() WHERE id = $1 AND state = 'waiting'", id, p.ID, by)
		if err == nil && n.RowsAffected() == 0 {
			err = errDone
		}
		return err
	}); err != nil {
		return err
	}
	if in {
		s.live.Changed(ctx, live.World)
	}
	if c.Who != nil {
		s.live.ChangedFor(ctx, []string{*c.Who}, live.Brought)
	}
	return nil
}

// ---------- the letter ----------

// toTell has the admins told that something waits for them, within the transaction that it came in with.
func (s *Service) toTell(ctx context.Context, who string) error {
	return s.owes.Owe(ctx, owed.Debt{Account: who, About: "what waits", What: tellAdmins, Body: struct{}{}})
}

// told writes to the admins about everything that they haven't heard of yet.
func (s *Service) told(ctx context.Context, _ jsontext.Value) error {
	q := s.db.Q(ctx)
	all, err := database.All[carried](ctx, q, broughtRow+"WHERE b.state = 'waiting' AND b.told_at IS NULL AND m.id IS NOT NULL ORDER BY b.came")
	if err != nil {
		return err
	}
	// the models around homes: how many, and never where
	around, err := database.All[struct{ ID string }](ctx, q, "SELECT id FROM world.models m WHERE state = 'waiting' AND told_at IS NULL AND NOT EXISTS (SELECT 1 FROM world.brought WHERE model = m.id)")
	if err != nil || len(all)+len(around) == 0 {
		return err
	}
	if err := s.who.Slowly(ctx, "a letter to the admins", "all", 1, letterEach); err != nil {
		if _, no := errors.AsType[*web.Refused](err); !no {
			return err
		}
		return s.owes.Owe(ctx, owed.Debt{Account: secret.ID(), About: "what waits", What: tellAdmins, Body: struct{}{}, In: letterEach / 4})
	}
	l := accounts.Waits{Path: "/buildings"}
	if len(all) == 1 {
		l.Path += "/" + all[0].ID
	} else if len(all) == 0 {
		l.Path = "/models"
	}
	var ids, prints []string
	for i, c := range all {
		ids = append(ids, c.ID)
		if i >= inLetter {
			continue
		}
		x, err := s.exhibit(ctx, &c)
		if err != nil {
			return err
		}
		l.Shown = append(l.Shown, x)
	}
	for _, m := range around {
		prints = append(prints, m.ID)
	}
	l.Buildings, l.Homes = len(all), len(around)
	if err := s.who.TellAdmins(ctx, l); err != nil {
		return err
	}
	if _, err := q.Exec(ctx, "UPDATE world.brought SET told_at = now() WHERE id = ANY($1::uuid[])", ids); err != nil {
		return err
	}
	_, err = q.Exec(ctx, "UPDATE world.models SET told_at = now() WHERE id = ANY($1)", prints)
	return err
}

// exhibit is what a letter says about one of them, and a picture that is drawn in here: one from the player could show something else. Who
// brought it is for the console to say, and not for a letter.
func (s *Service) exhibit(ctx context.Context, c *carried) (accounts.Exhibit, error) {
	x := accounts.Exhibit{Name: c.Name, Facts: [][2]string{{"Where", cmp.Or(c.town(), "The map has no name for it")}}}
	from := "Their own work"
	if c.Credit.What != "" {
		from = c.Credit.What
		// the host alone: the whole address is in the console, and a mail program would make a link out of it
		if u, err := url.Parse(c.Credit.At); err == nil && u.Host != "" {
			from += ", from " + u.Hostname()
		}
	}
	x.Facts = append(x.Facts, [2]string{"Author", c.Credit.By}, [2]string{"Work", from}, [2]string{"License", c.Credit.License},
		[2]string{"Size", fmt.Sprintf("%.0f feet high, %.0f by %.0f, %d faces, %d kB", c.High[1]-c.Low[1], c.High[0]-c.Low[0], c.High[2]-c.Low[2], *c.Faces, *c.Bytes/1000)})
	m, ok, err := database.One[struct{ Body []byte }](ctx, s.db.Q(ctx), "SELECT body FROM world.models WHERE id = $1", *c.Model)
	if err != nil || !ok {
		return x, err
	}
	faces, err := hull.Faces(m.Body, hull.Work)
	if err != nil {
		return x, err
	}
	x.Picture, err = sketch.Model(faces)
	return x, err
}

// TidyBrought lets go of what was sent back a while ago.
func (s *Service) TidyBrought(ctx context.Context) error {
	_, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM world.brought WHERE state = 'back' AND looked_at < now() - "+backKept)
	return err
}

func (s *Service) broughtRoutes(api func(string, accounts.Handler)) {
	api("GET /api/brought", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		all, err := s.broughtBy(r.Context(), me.ID)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	})
	api("POST /api/brought", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in Bringing
		if err := web.Read(w, r, 2<<20, &in); err != nil {
			return err
		}
		state, err := s.bring(r.Context(), &me.Account, in)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusCreated, map[string]string{"state": state})
	})
	api("DELETE /api/brought/{id}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		id, err := uuid.Parse(r.PathValue("id"))
		if err != nil {
			return errNone
		}
		if err := s.takeBack(r.Context(), me.ID, id.String()); err != nil {
			return err
		}
		return web.Done(w)
	})
}
