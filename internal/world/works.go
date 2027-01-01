package world

import (
	"cmp"
	"context"
	"encoding/json/v2"
	"log/slog"
	"math"
	"net/http"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/hull"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// What Exoverse stands in the world for everybody comes with the release: landmarks, capitols, and buildings drawn from photos. Whoever
// runs this world can stand a model in the place of one, put one away, or add one (package sudo). Only that is written down here.

const (
	ownWork = "own-" // what the id of one begins with that was added
	// for how long it is taken as it was read last: every tile asks a few times
	shownFor = time.Second
)

func added(id string) bool { return strings.HasPrefix(id, ownWork) }

// put is one of them that isn't as the release has it. Without a model it was put away.
type put struct {
	ID                  string
	Model               *string
	Name, Near, Country string
	Lat, Lon, Turn      float64
	Credit              homes.Credit
	Who                 *string
	At                  int64
	Faces, Bytes        *int
	Low, High           []float64
}

func (p *put) size() (wide, high, deep float64) {
	return p.High[0] - p.Low[0], p.High[1] - p.Low[1], p.High[2] - p.Low[2]
}

// shown remembers them for a moment.
type shown struct {
	db  *database.DB
	log *slog.Logger

	mu   sync.Mutex
	all  []*put
	till time.Time
}

func (o *shown) now() []*put {
	if o == nil || o.db == nil {
		return nil
	}
	o.mu.Lock()
	defer o.mu.Unlock()
	if time.Now().Before(o.till) {
		return o.all
	}
	ctx, done := context.WithTimeout(context.Background(), 3*time.Second)
	defer done()
	all, err := database.All[put](ctx, o.db.Q(ctx), `SELECT w.id, w.model, w.name, w.near, w.country, w.lat, w.lon, w.turn, w.credit, w.who, (extract(epoch FROM w.at) * 1000)::bigint AS at, m.faces, length(m.body) AS bytes, m.low, m.high
		FROM world.works w LEFT JOIN world.models m ON m.id = w.model ORDER BY w.at, w.id`)
	if err != nil {
		// what was known before is better than a landmark that comes and goes
		o.log.Warn("what stands there for everybody can't be read", "error", web.Kind(err))
	} else {
		o.all = make([]*put, len(all))
		for i := range all {
			o.all[i] = &all[i]
		}
	}
	o.till = time.Now().Add(shownFor)
	return o.all
}
func (o *shown) forget() {
	o.mu.Lock()
	defer o.mu.Unlock()
	o.till = time.Time{}
}
func (o *shown) of(id string) *put {
	all := o.now()
	if i := slices.IndexFunc(all, func(p *put) bool { return p.ID == id }); i >= 0 {
		return all[i]
	}
	return nil
}
func (o *shown) away(id string) bool { p := o.of(id); return p != nil && p.Model == nil }

// onto gives those among all that have another model the room it needs, and adds what was added.
func (o *shown) onto(all []land.Landmark) []land.Landmark {
	for _, p := range o.now() {
		if p.Model == nil {
			continue
		}
		wide, _, deep := p.size()
		if added(p.ID) {
			all = append(all, land.Landmark{ID: p.ID, Name: p.Name, Lat: p.Lat, Lon: p.Lon, Turn: p.Turn, Clear: land.RoomFor(wide, deep)})
		} else if i := slices.IndexFunc(all, func(l land.Landmark) bool { return l.ID == p.ID }); i >= 0 {
			all[i].Clear, all[i].Bare = land.RoomFor(wide, deep), false
		}
	}
	return all
}

// Work is such a model for whoever stands in front of it: what it is called, the room it takes, and whose work it is.
type Work struct {
	Model  string       `json:"model"`
	Name   string       `json:"name,omitzero"`
	Clear  [][3]float64 `json:"clear"`
	Pad    [2]float64   `json:"pad"`
	Credit homes.Credit `json:"credit"`
	By     string       `json:"by,omitzero"`
	Since  int64        `json:"since"`
}

func (s *Service) workOf(p *put) *Work {
	wide, _, deep := p.size()
	by, _ := s.nameOf(context.Background(), p.Who, map[string]string{}) // without it nobody is named
	return &Work{Model: *p.Model, Name: p.Name, Clear: land.RoomFor(wide, deep), Pad: [2]float64{wide/2 + 20, deep/2 + 20}, Credit: p.Credit, By: by, Since: p.At}
}

// Room is the ground that something takes on the map, or gives back.
type Room struct {
	ID    string       `json:"id"`
	Lat   float64      `json:"lat"`
	Lon   float64      `json:"lon"`
	Turn  float64      `json:"turn"`
	Clear [][3]float64 `json:"clear"`
}

// standIn is where that isn't as the release has it. One that was put away needs no room.
func (s *Service) standIn() []Room {
	out := []Room{}
	for _, l := range s.everything() {
		if p := s.works.of(l.ID); p != nil {
			r := Room{l.ID, l.Lat, l.Lon, l.Turn, l.Clear}
			if p.Model == nil {
				r.Clear = [][3]float64{}
			}
			out = append(out, r)
		}
	}
	return out
}

// ---------- for the console ----------

// Works are all of them: what was added first, and then ours.
func (s *Service) Works(ctx context.Context) ([]homes.Work, error) {
	s.works.forget()
	var ours, more []homes.Work
	add := func(w homes.Work) { ours = append(ours, w) }
	for _, l := range content.Earth().Landmarks {
		add(homes.Work{ID: l.ID, Kind: "landmark", Name: l.Name, At: &LatLon{Lat: l.Lat, Lon: l.Lon}, Turn: l.Turn, Stays: l.Stays})
	}
	for _, c := range s.capitals() {
		if l, ok := land.CapitolOf(c); ok {
			raw, err := json.Marshal(c.Building)
			if err != nil {
				return nil, err
			}
			add(homes.Work{ID: l.ID, Kind: "capitol", Name: l.Name, Near: c.City + ", " + c.Name, At: &LatLon{Lat: l.Lat, Lon: l.Lon}, Turn: l.Turn, Draw: raw})
		}
	}
	for _, m := range s.maps.Modeled {
		add(homes.Work{ID: m.ID, Kind: "building", Name: m.Name, Near: cmp.Or(s.maps.Capitals[m.Region].Name, m.Region), Draw: m.Raw})
	}
	known := map[string]string{}
	for _, p := range s.works.now() {
		w := homes.Work{ID: p.ID, Kind: "added", Name: p.Name, Near: p.Near, At: &LatLon{Lat: p.Lat, Lon: p.Lon}, Turn: p.Turn}
		into := &w
		if !added(p.ID) {
			i := slices.IndexFunc(ours, func(w homes.Work) bool { return w.ID == p.ID })
			if i < 0 {
				continue // a release without it
			}
			into = &ours[i]
			into.State = "away"
		}
		by, err := s.nameOf(ctx, p.Who, known)
		if err != nil {
			return nil, err
		}
		into.By, into.Since = by, p.At
		if p.Model != nil {
			into.Model, into.Faces, into.Bytes, into.Credit, into.State = *p.Model, *p.Faces, *p.Bytes, p.Credit, "new"
			into.Size[0], into.Size[1], into.Size[2] = p.size()
			for k := range into.Size {
				into.Size[k] = geo.Round(into.Size[k]*10) / 10
			}
		}
		if into == &w {
			if p.Country != "" {
				w.Near = strings.TrimPrefix(w.Near+", "+p.Country, ", ")
			}
			more = append(more, w)
		}
	}
	slices.Reverse(more)
	slices.SortStableFunc(ours, func(a, b homes.Work) int {
		order := []string{"landmark", "building", "capitol"}
		return cmp.Or(cmp.Compare(slices.Index(order, a.Kind), slices.Index(order, b.Kind)), strings.Compare(a.Name, b.Name))
	})
	return append(more, ours...), nil
}

// ourWork is one of ours that may be changed.
func (s *Service) ourWork(id string) (spot *LatLon, building bool, err error) {
	for _, l := range content.Earth().Landmarks {
		if l.ID == id {
			if l.Stays {
				return nil, false, web.Refuse(http.StatusUnprocessableEntity, "The story goes inside of this one, so it stays as it is")
			}
			return &LatLon{Lat: l.Lat, Lon: l.Lon}, false, nil
		}
	}
	for _, c := range s.capitals() {
		if l, ok := land.CapitolOf(c); ok && l.ID == id {
			return &LatLon{Lat: l.Lat, Lon: l.Lon}, false, nil
		}
	}
	for _, m := range s.maps.Modeled {
		if m.ID == id {
			return nil, true, nil
		}
	}
	return nil, false, errNone
}

// PutWork stands a model in the place of one of ours or on a spot of its own, or changes what is said about one. It says what it goes by.
func (s *Service) PutWork(ctx context.Context, in homes.Putting) (string, error) {
	if lacks := in.Credit.Lacks(); lacks != "" {
		return "", web.Refuse(http.StatusUnprocessableEntity, "%s", lacks)
	}
	own := in.ID == "" || added(in.ID)
	p := put{ID: cmp.Or(in.ID, ownWork+secret.ID()), Turn: in.Turn, Credit: in.Credit}
	s.works.forget()
	was := s.works.of(p.ID)
	if own {
		if in.ID != "" && was == nil {
			return "", errNone
		}
		var err error
		if p.Name, err = web.Text("name", in.Name, 2, 80); err != nil {
			return "", err
		}
		if in.At == nil || !(math.Abs(in.At.Lat) <= 84) || !(math.Abs(in.At.Lon) <= 180) || !(math.Abs(in.Turn) <= 360) {
			return "", web.Refuse(http.StatusUnprocessableEntity, "Where does it stand?")
		}
		p.Lat, p.Lon = in.At.Lat, in.At.Lon
	} else {
		_, building, err := s.ourWork(p.ID)
		if err != nil {
			return "", err
		}
		if building {
			return "", web.Refuse(http.StatusUnprocessableEntity, "Add a model on its spot instead. That makes room for itself")
		}
		p.Turn = 0
	}
	if len(in.GLB) > 0 {
		facts, err := hull.Check(in.GLB, hull.Work)
		if err != nil {
			return "", bad(err)
		}
		p.Model, p.Low, p.High = new(printOf(in.GLB)), facts.Low[:], facts.High[:]
		p.Faces = new(facts.Faces)
	} else if was != nil && was.Model != nil {
		p.Model, p.Low, p.High = was.Model, was.Low, was.High
	} else {
		return "", web.Refuse(http.StatusUnprocessableEntity, "There is no model in it")
	}
	if own {
		if err := s.freeFor(ctx, &p); err != nil {
			return "", err
		}
		s.placed(&p)
	}
	// what somebody brought stays theirs when an admin puts it right
	if p.Who = &in.By; own && was != nil {
		p.Who = was.Who
	}
	defer s.works.forget()
	return p.ID, s.db.Do(ctx, func(ctx context.Context) error {
		q := s.db.Q(ctx)
		if p.Faces != nil {
			if _, err := q.Exec(ctx, "INSERT INTO world.models (id, body, faces, low, high, who, state) VALUES ($1, $2, $3, $4, $5, $6, 'in') ON CONFLICT (id) DO UPDATE SET state = 'in' WHERE models.state = 'waiting'",
				*p.Model, in.GLB, *p.Faces, p.Low, p.High, in.By); err != nil {
				return err
			}
			if err := s.known(ctx, *p.Model); err != nil {
				return err
			}
		}
		if err := s.setUp(ctx, &p); err != nil {
			return err
		}
		return s.dropped(ctx, was)
	})
}

// setUp writes down that something stands there for everybody.
func (s *Service) setUp(ctx context.Context, p *put) error {
	_, err := s.db.Q(ctx).Exec(ctx, `INSERT INTO world.works (id, model, name, near, country, lat, lon, turn, credit, who) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
		ON CONFLICT (id) DO UPDATE SET model = excluded.model, name = excluded.name, near = excluded.near, country = excluded.country, lat = excluded.lat, lon = excluded.lon, turn = excluded.turn, credit = excluded.credit, who = excluded.who, at = now()`,
		p.ID, p.Model, p.Name, p.Near, p.Country, p.Lat, p.Lon, p.Turn, p.Credit, p.Who)
	return err
}

// dropped lets go of the model that something had, if nothing else has it.
func (s *Service) dropped(ctx context.Context, was *put) error {
	if was == nil || was.Model == nil {
		return nil
	}
	_, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM world.models m WHERE id = $1 AND "+unused, *was.Model)
	return err
}

// placed says which town it is in. The map may not know, or not answer: then it goes by its name alone.
func (s *Service) placed(p *put) {
	if c, err := s.maps.NamesAt(p.Lat, p.Lon); err == nil && c != nil {
		p.Near, p.Country = c.Name, or(c.Of)
	}
}

// freeFor refuses a spot where somebody lives, or where something else stands for everybody.
func (s *Service) freeFor(ctx context.Context, p *put) error {
	at := LatLon{Lat: p.Lat, Lon: p.Lon}
	t := geo.TileOf(at)
	frame := t.Frame(0)
	mid := frame.ToPlan(at)
	var box []Point
	for _, c := range []Point{{p.Low[0], p.Low[2]}, {p.High[0], p.Low[2]}, {p.High[0], p.High[2]}, {p.Low[0], p.High[2]}} {
		box = append(box, geo.Turned(mid[0], mid[1], p.Turn, c))
	}
	for i := -1; i <= 1; i++ {
		for j := -1; j <= 1; j++ {
			n, ok := t.Step(i, j)
			if !ok {
				continue
			}
			lots, err := s.theirs(ctx, n)
			if err != nil {
				return err
			}
			from := n.Frame(0)
			for _, q := range lots {
				if geo.Close(box, geo.Map(q, func(p Point) Point { return frame.ToPlan(from.ToEarth(p)) }), 0) {
					return web.Refuse(http.StatusConflict, "There is a home on that spot")
				}
			}
			offices, err := s.bureausOn(ctx, n)
			if err != nil {
				return err
			}
			for _, b := range offices {
				if o := frame.ToPlan(b.At); geo.Close(box, land.BureauOn(Spot{X: o[0], Z: o[1], Turn: b.Turn}, 6), 0) {
					return web.Refuse(http.StatusConflict, "There is a bureau on that spot")
				}
			}
		}
	}
	for _, l := range s.nearby(at, famousFar) {
		if l.ID == p.ID {
			continue
		}
		o := frame.ToPlan(LatLon{Lat: l.Lat, Lon: l.Lon})
		for _, c := range l.Clear {
			if m := geo.Turned(o[0], o[1], l.Turn, Point{c[0], c[1]}); geo.Dist(m, mid) < c[2] {
				return web.Refuse(http.StatusConflict, "%s stands there", l.Name)
			}
		}
	}
	return nil
}

// ShowWork puts one of them away, or has it stand there as the release has it. What was added is gone after that, and so is a model that
// nothing else has.
func (s *Service) ShowWork(ctx context.Context, by, id string, show bool) error {
	s.works.forget()
	was := s.works.of(id)
	gone := show || added(id)
	if gone && was == nil {
		return errNone
	}
	if !gone {
		if _, _, err := s.ourWork(id); err != nil {
			return err
		}
	}
	defer s.works.forget()
	return s.db.Do(ctx, func(ctx context.Context) error {
		sql, args := "DELETE FROM world.works WHERE id = $1", []any{id}
		if !gone {
			sql, args = "INSERT INTO world.works (id, who) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET model = NULL, credit = '{}', who = excluded.who, at = now()", []any{id, by}
		}
		if _, err := s.db.Q(ctx).Exec(ctx, sql, args...); err != nil {
			return err
		}
		return s.dropped(ctx, was)
	})
}
