package space

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"log/slog"
	"net/http"
	"slices"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/calls"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/leaving"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/clients/space"
	"github.com/flagon-io/exoverse/internal/clients/story"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/owed"
	"github.com/flagon-io/exoverse/internal/saved"
	"github.com/flagon-io/exoverse/internal/web"
)

const mostOutposts = 200

// Service knows who holds what off the earth. A famous place belongs to everybody; the rest belongs to whoever builds on it first.
type Service struct {
	db    *database.DB
	who   *accounts.Client
	story *story.Client
	live  *live.Teller
	log   *slog.Logger
	owes  *owed.Book
}

func NewService(db *database.DB, who *accounts.Client, told *story.Client, l *live.Teller, log *slog.Logger) *Service {
	owes := owed.New(db, "space.owed", log)
	owes.Paying(told)
	return &Service{db, who, told, l, log, owes}
}

// forget takes away what somebody holds who went for good.
func (s *Service) forget(ctx context.Context, id string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		for _, sql := range []string{"DELETE FROM space.outposts WHERE account = $1", "DELETE FROM space.finds WHERE account = $1"} {
			if _, err := s.db.Q(ctx).Exec(ctx, sql, id); err != nil {
				return err
			}
		}
		return s.owes.Forget(ctx, id)
	})
}

// Desk is where the other domains ask.
func (s *Service) Desk() *calls.Desk {
	d := calls.NewDesk("space")
	leaving.Answer(d, "space", s.forget)
	leaving.AnswerWhole(d, "space", s.whole)
	return d
}

// Owes is what space still owes the others.
func (s *Service) Owes() *owed.Book { return s.owes }

// Outpost is a place somebody holds.
type Outpost = space.Outpost

const outpostColumns = "SELECT site, body, lat, lon, name, account, '', x, z, modules FROM space.outposts "

// Outposts are all there are.
func (s *Service) Outposts(ctx context.Context) ([]Outpost, error) {
	all, err := database.All[Outpost](ctx, s.db.Q(ctx), outpostColumns+"ORDER BY created_at, site")
	if err != nil {
		return nil, err
	}
	names, err := s.who.Names(ctx)
	for i := range all {
		all[i].Owner = names[all[i].Who]
	}
	return all, err
}
func (s *Service) outpost(ctx context.Context, site, how string) (*Outpost, error) {
	o, ok, err := database.One[Outpost](ctx, s.db.Q(ctx), outpostColumns+"WHERE site = $1"+how, site)
	if err != nil || !ok {
		return nil, err
	}
	a, err := s.who.Get(ctx, o.Who)
	if a != nil {
		o.Owner = a.Name
	}
	return &o, err
}

// noBuild is why somebody can't put something up, or nothing if they can. Nobody arrives on their first planet with a house in the
// trunk. See src/rules/space/basekit.ts.
func noBuild(s story.Grown, kind string) string {
	for _, m := range content.Earth().Modules {
		if m.ID != kind {
			continue
		}
		name := strings.ToLower(m.Name)
		if !s.Has(m.Gear) {
			if m.Gear == "camp" {
				return "You have nothing to build with out here yet"
			}
			p, _ := content.Get().Part(m.Gear)
			return "A " + name + " needs the " + strings.ToLower(p.Name)
		}
		if m.Quest != "" && !s.Past(m.Quest) {
			return "First somewhere to come back to, then a " + name
		}
		return ""
	}
	return "There is no such thing"
}

type standing struct {
	Kind string `json:"kind"`
}

// tooSoon is about the first thing in a change to an outpost that somebody has nothing for. What stood there before stays theirs.
func tooSoon(s story.Grown, was, now jsontext.Value) (string, error) {
	count := func(raw jsontext.Value) (map[string]int, error) {
		var all []standing
		err := json.Unmarshal(raw, &all)
		n := map[string]int{}
		for _, m := range all {
			n[m.Kind]++
		}
		return n, err
	}
	a, err := count(was)
	if err != nil {
		return "", err
	}
	b, err := count(now)
	if err != nil {
		return "", err
	}
	for _, m := range content.Earth().Modules {
		if b[m.ID] > a[m.ID] {
			if not := noBuild(s, m.ID); not != "" {
				return not, nil
			}
		}
	}
	return "", nil
}

type spot struct {
	X float64 `json:"x"`
	Z float64 `json:"z"`
}

// settle makes a place somebody's, which happens with the first thing they build there.
func (s *Service) settle(ctx context.Context, who *accounts.Account, on Body, lat, lon float64, at spot) (*Outpost, error) {
	to := SiteAt(on, lat, lon)
	if !s.who.God(who) {
		told, err := s.story.Grown(ctx, who.ID)
		if err != nil {
			return nil, err
		}
		if not := noBuild(told, "dome"); not != "" {
			return nil, web.Refuse(http.StatusForbidden, "%s", not)
		}
	}
	if !to.Open {
		return nil, web.Refuse(http.StatusUnprocessableEntity, "%s belongs to everybody", to.Name)
	}
	var made *Outpost
	return made, s.db.Do(ctx, func(ctx context.Context) error {
		for _, turn := range []string{"outposts of " + who.ID, "outpost " + to.ID} {
			if err := s.db.Turn(ctx, turn); err != nil {
				return err
			}
		}
		old, err := s.outpost(ctx, to.ID, "")
		if err != nil {
			return err
		}
		if old != nil {
			if old.Who != who.ID {
				return web.Refuse(http.StatusConflict, "%s is %s’s", old.Name, old.Owner)
			}
			made = old
			return nil
		}
		var n int
		if err := s.db.Q(ctx).QueryRow(ctx, "SELECT count(*) FROM space.outposts WHERE account = $1", who.ID).Scan(&n); err != nil {
			return err
		}
		if n >= mostOutposts {
			return web.Refuse(http.StatusUnprocessableEntity, "Nobody can hold more than %d outposts", mostOutposts)
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO space.outposts (site, body, lat, lon, name, account, x, z, modules) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, '[]')", to.ID, on.ID, to.Lat, to.Lon, NameFor(to.ID), who.ID, at.X, at.Z); err != nil {
			return err
		}
		made, err = s.outpost(ctx, to.ID, "")
		return err
	})
}
func (s *Service) mine(ctx context.Context, who *accounts.Account, site string) (*Outpost, error) {
	o, err := s.outpost(ctx, site, " FOR UPDATE")
	if err != nil {
		return nil, err
	}
	if o == nil {
		return nil, web.Refuse(http.StatusNotFound, "There is no outpost here")
	}
	if o.Who != who.ID {
		return nil, web.Refuse(http.StatusForbidden, "%s is %s’s", o.Name, o.Owner)
	}
	return o, nil
}

// Change gives an outpost another name, or other things, or both.
func (s *Service) Change(ctx context.Context, who *accounts.Account, site string, name *string, modules jsontext.Value) (*Outpost, error) {
	if name != nil {
		n, err := web.Text("name", *name, 1, 40)
		if err != nil {
			return nil, err
		}
		name = &n
	}
	if modules != nil {
		if err := content.Check("modules", modules); err != nil {
			return nil, web.Refuse(http.StatusBadRequest, "%s", err)
		}
	}
	var now *Outpost
	at := float64(time.Now().UnixMilli())
	short := func(price, had int) error {
		return web.Refuse(http.StatusPaymentRequired, "That costs $%d, and you have $%d", price, had)
	}
	err := s.owes.Buy(ctx, who.ID, s.who.God(who), short, func(ctx context.Context, till *owed.Till) (err error) {
		if now, err = s.mine(ctx, who, site); err != nil {
			return err
		}
		if modules != nil && !s.who.God(who) {
			told, err := s.story.Grown(ctx, who.ID)
			if err != nil {
				return err
			}
			not, err := tooSoon(told, now.Modules, modules)
			if err != nil {
				return err
			}
			if not != "" {
				return web.Refuse(http.StatusForbidden, "%s", not)
			}
		}
		if name != nil {
			now.Name = *name
		}
		if modules != nil {
			next, change, err := bill(now.Modules, modules, at)
			if err != nil {
				return err
			}
			if err := till.Take(-change); err != nil {
				return err
			}
			if err := s.owes.Give(ctx, who.ID, change); err != nil {
				return err
			}
			now.Modules = next
		}
		_, err = s.db.Q(ctx).Exec(ctx, "UPDATE space.outposts SET name = $2, modules = $3 WHERE site = $1", site, now.Name, now.Modules)
		return err
	})
	if err != nil {
		return nil, err
	}
	s.live.Changed(ctx, live.Outposts)
	return now, nil
}

// ---------- who saw what first ----------

// Found is something that somebody was the first to see, on a world that nobody had been to.
type Found struct {
	ID    string `json:"id"`
	Who   string `json:"who"`
	Owner string `json:"owner"`
	At    int64  `json:"at"`
}

func (s *Service) finds(ctx context.Context) ([]Found, error) {
	type row struct {
		ID, Who string
		At      time.Time
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), "SELECT id, account, created_at FROM space.finds ORDER BY created_at, id")
	if err != nil {
		return nil, err
	}
	names, err := s.who.Names(ctx)
	out := make([]Found, len(all))
	for i, r := range all {
		out[i] = Found{r.ID, r.Who, names[r.Who], database.Ms(r.At)}
	}
	return out, err
}

// find writes them down for whoever comes with them, and says which of them nobody had seen before.
func (s *Service) find(ctx context.Context, who string, ids []string) ([]Find, error) {
	out := []Find{}
	return out, s.db.Do(ctx, func(ctx context.Context) error {
		slices.Sort(ids) // so that two who come with the same don't wait for each other
		for _, id := range ids {
			f, ok := FindOf(id)
			if !ok {
				return web.Refuse(http.StatusUnprocessableEntity, "There is no such thing out there")
			}
			t, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO space.finds (id, account) VALUES ($1, $2) ON CONFLICT DO NOTHING", id, who)
			if err != nil {
				return err
			}
			if t.RowsAffected() > 0 {
				out = append(out, f)
			}
		}
		pays, err := s.reward(ctx, out)
		if err != nil {
			return err
		}
		return s.owes.Give(ctx, who, pays)
	})
}

// reward is what new finds pay, with something on top for the last ones that were missing on a world.
func (s *Service) reward(ctx context.Context, all []Find) (sum int, err error) {
	worlds := map[string]bool{}
	for _, f := range all {
		sum += f.Worth
		on, _, _ := strings.Cut(f.ID, "/")
		worlds[on] = true
	}
	for on := range worlds {
		b, ok := BodyNamed(on)
		if !ok {
			continue
		}
		ids := []string{}
		for _, f := range findsOn(b) {
			ids = append(ids, f.ID)
		}
		var known int
		if err := s.db.Q(ctx).QueryRow(ctx, "SELECT count(*) FROM space.finds WHERE id = ANY($1)", ids).Scan(&known); err != nil {
			return 0, err
		}
		if known == len(ids) {
			sum += allOfIt
		}
	}
	return sum, nil
}

// Routes are the ways in for clients.
func (s *Service) Routes(mux *http.ServeMux) {
	api := func(path string, do accounts.Handler) { mux.Handle(path, s.who.API(do)) }
	api("GET /api/outposts", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		all, err := s.Outposts(r.Context())
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	})
	api("POST /api/outposts", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			On   string         `json:"on"`
			Lat  float64        `json:"lat"`
			Lon  float64        `json:"lon"`
			Spot jsontext.Value `json:"spot,omitzero"`
		}
		if err := web.Read(w, r, 2048, &in); err != nil {
			return err
		}
		on, ok := BodyNamed(in.On)
		if !ok || on.ID == "earth" || on.Star || on.Gravity == 0 {
			return web.Refuse(http.StatusBadRequest, "There is no ground to stand on")
		}
		if err := web.Within("lat", in.Lat, -90, 90); err != nil {
			return err
		}
		if err := web.Within("lon", in.Lon, -180, 180); err != nil {
			return err
		}
		var at spot
		if in.Spot != nil {
			if err := content.Check("spot", in.Spot); err != nil {
				return web.Refuse(http.StatusBadRequest, "%s", err)
			}
			if err := json.Unmarshal(in.Spot, &at); err != nil {
				return err
			}
		}
		made, err := s.settle(r.Context(), &me.Account, on, in.Lat, in.Lon, at)
		if err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.Outposts)
		return web.Answer(w, http.StatusCreated, made)
	})
	api("PATCH /api/outposts/{site}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			Name    *string        `json:"name"`
			Modules jsontext.Value `json:"modules,omitzero"`
		}
		if err := web.Read(w, r, 512<<10, &in); err != nil {
			return err
		}
		now, err := s.Change(r.Context(), &me.Account, r.PathValue("site"), in.Name, in.Modules)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, now)
	})
	api("DELETE /api/outposts/{site}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		err := s.db.Do(r.Context(), func(ctx context.Context) error {
			o, err := s.mine(ctx, &me.Account, r.PathValue("site"))
			if err == nil {
				_, err = s.db.Q(ctx).Exec(ctx, "DELETE FROM space.outposts WHERE site = $1", o.Site)
			}
			return err
		})
		if err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.Outposts)
		return web.Done(w)
	})
	api("GET /api/finds", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		all, err := s.finds(r.Context())
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	})
	api("POST /api/finds", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var ids []string
		if err := web.Read(w, r, 4096, &ids); err != nil {
			return err
		}
		if len(ids) < 1 || len(ids) > 20 {
			return web.Refuse(http.StatusBadRequest, "From one to twenty at a time")
		}
		made, err := s.find(r.Context(), me.ID, ids)
		if err != nil {
			return err
		}
		if len(made) > 0 {
			s.live.Changed(r.Context(), live.Finds)
		}
		return web.Answer(w, http.StatusOK, made)
	})
	// forgets what somebody saw, for when they start over
	api("DELETE /api/finds", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		t, err := s.db.Q(r.Context()).Exec(r.Context(), "DELETE FROM space.finds WHERE account = $1", me.ID)
		if err != nil {
			return err
		}
		if t.RowsAffected() > 0 {
			s.live.Changed(r.Context(), live.Finds)
		}
		return web.Done(w)
	})
}

// ---------- saved worlds ----------

func (s *Service) Save(ctx context.Context, w *saved.World) (err error) {
	if w.Outposts, err = database.All[saved.Outpost](ctx, s.db.Q(ctx), "SELECT site, body, lat, lon, name, account, modules::text, (extract(epoch FROM created_at) * 1000)::bigint, x, z FROM space.outposts ORDER BY created_at, site"); err != nil {
		return err
	}
	w.Finds, err = database.All[saved.Find](ctx, s.db.Q(ctx), "SELECT id, account, (extract(epoch FROM created_at) * 1000)::bigint FROM space.finds ORDER BY created_at, id")
	return err
}

// Load puts what was saved in the place of what is here.
func (s *Service) Load(ctx context.Context, w *saved.World) error {
	q := s.db.Q(ctx)
	if _, err := q.Exec(ctx, "DELETE FROM space.outposts"); err != nil {
		return err
	}
	if _, err := q.Exec(ctx, "DELETE FROM space.finds"); err != nil {
		return err
	}
	if err := s.owes.Clear(ctx); err != nil {
		return err
	}
	for _, o := range w.Outposts {
		if _, err := q.Exec(ctx, "INSERT INTO space.outposts (site, body, lat, lon, name, account, x, z, modules, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::text::jsonb, $10)", o.Site, o.Body, o.Lat, o.Lon, o.Name, o.Account, o.X, o.Z, o.Modules, saved.When(o.Created)); err != nil {
			return err
		}
	}
	for _, f := range w.Finds {
		if _, err := q.Exec(ctx, "INSERT INTO space.finds (id, account, created_at) VALUES ($1, $2, $3)", f.ID, f.Account, saved.When(f.Created)); err != nil {
			return err
		}
	}
	return nil
}
