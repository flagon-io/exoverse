// Package house is what goes on in the homes of the players: what is on and lit in there, and how each is furnished. For the host also
// what there is to change about theirs, and what other systems tell about it.
package house

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"log/slog"
	"maps"
	"math"
	"net/http"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/store"
	"github.com/flagon-io/exoverse/internal/telemetry"
	"github.com/flagon-io/exoverse/internal/web"
)

// Homes knows who lives where. What is in a home is kept under whoever it belongs to, and is the same for everybody who lives there.
type Homes interface {
	// LivesWith is whose home somebody lives in.
	LivesWith(ctx context.Context, who string) (string, error)
	// Everybody is who lives in the home of somebody.
	Everybody(ctx context.Context, owner string) ([]string, error)
	// PlanOf is the plan of somebody's own house.
	PlanOf(ctx context.Context, owner string) (jsontext.Value, error)
	// LivesIn is the id of somebody's own house, or nothing.
	LivesIn(ctx context.Context, owner string) (string, error)
	// OwnsHome says whether a home is somebody's, also one that nobody lives in.
	OwnsHome(ctx context.Context, id, who string) (bool, error)
	// Paid refuses furniture that isn't paid for. home: nothing for what is in none.
	Paid(ctx context.Context, owner, home string, layout jsontext.Value) error
}
type Service struct {
	db    *database.DB
	who   *accounts.Client
	live  *live.Teller
	homes Homes
	log   *slog.Logger
	// files has the photos and videos.
	files store.Store
}

func NewService(db *database.DB, who *accounts.Client, l *live.Teller, homes Homes, files store.Store, log *slog.Logger) *Service {
	return &Service{db, who, l, homes, log, files}
}

// Leave takes away what somebody has in here who goes for good.
func (s *Service) Leave(ctx context.Context, id string) error {
	for _, sql := range []string{"DELETE FROM house.layouts WHERE account = $1", "DELETE FROM house.labs WHERE account = $1", "DELETE FROM house.devices WHERE account = $1"} {
		if _, err := s.db.Q(ctx).Exec(ctx, sql, id); err != nil {
			return err
		}
	}
	return nil
}

// Now is what every device in the home of somebody does, for the other domains.
func (s *Service) Now(ctx context.Context, who string) (jsontext.Value, error) {
	all, err := s.States(ctx, who)
	if err != nil {
		return nil, err
	}
	return json.Marshal(all)
}

// HandOver is for a home that goes to somebody else who lives in it, with everything in there.
func (s *Service) HandOver(ctx context.Context, from, to string) error {
	for _, sql := range []string{"DELETE FROM house.devices WHERE account = $2 AND $1 <> $2", "UPDATE house.devices SET account = $2 WHERE account = $1"} {
		if _, err := s.db.Q(ctx).Exec(ctx, sql, from, to); err != nil {
			return err
		}
	}
	// the furniture goes with the home, and that of the others they had stays with those
	home, err := s.homes.LivesIn(ctx, to)
	if err != nil {
		return err
	}
	if home == "" {
		return nil
	}
	_, err = s.db.Q(ctx).Exec(ctx, "UPDATE house.layouts SET account = $2 WHERE account = $1 AND home = $3", from, to, home)
	return err
}

// lived is for what anybody can ask for who lives in a home. of: whose it is.
func (s *Service) lived(do func(w http.ResponseWriter, r *http.Request, of string) error) http.Handler {
	return s.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		of, err := s.homes.LivesWith(r.Context(), me.ID)
		if err != nil {
			return err
		}
		return do(w, r, of)
	})
}

// ---------- devices ----------

// State is what a device does, as far as anybody said: see State in src/rules/home/hub.ts.
type State map[string]any
type device struct {
	ID   string `json:"id"`
	Kind string `json:"kind"`
}

// devices are those on the plan of somebody's own house. No house has a hub to ask: nothing here reaches anything real.
func (s *Service) devices(ctx context.Context, of string) ([]device, error) {
	raw, err := s.homes.PlanOf(ctx, of)
	if err != nil {
		return nil, err
	}
	var plan struct {
		Floors map[string]struct {
			Devices []device `json:"devices"`
		} `json:"floors"`
	}
	if err := json.Unmarshal(raw, &plan); err != nil {
		return nil, fmt.Errorf("house: the plan: %w", err)
	}
	var all []device
	for _, f := range []string{"base", "main", "up"} {
		all = append(all, plan.Floors[f].Devices...)
	}
	return all, nil
}

// start is what each does before anybody touches it.
func start(all []device) map[string]State {
	from := content.Earth().Devices
	out := map[string]State{}
	for _, d := range all {
		if d.Kind == "fan" {
			continue
		}
		s := State{"online": true}
		maps.Copy(s, from.Start[d.Kind])
		out[d.ID] = s
	}
	for _, id := range from.Evening {
		if out[id] != nil {
			out[id]["on"] = true
		}
	}
	return out
}

// States is what everything does now in the home that somebody lives in.
func (s *Service) States(ctx context.Context, who string) (map[string]State, error) {
	of, err := s.homes.LivesWith(ctx, who)
	if err != nil {
		return nil, err
	}
	all, err := s.devices(ctx, of)
	if err != nil {
		return nil, err
	}
	return s.states(ctx, of, all)
}
func (s *Service) states(ctx context.Context, of string, all []device) (map[string]State, error) {
	type row struct {
		ID    string
		State State
	}
	said, err := database.All[row](ctx, s.db.Q(ctx), "SELECT id, state FROM house.devices WHERE account = $1", of)
	out := start(all)
	for _, r := range said {
		// what was said about one that is no longer there doesn't matter
		if out[r.ID] != nil {
			maps.Copy(out[r.ID], r.State)
		}
	}
	return out, err
}

// report writes down what some devices do now.
func (s *Service) report(ctx context.Context, of string, changes map[string]jsontext.Value) error {
	if len(changes) == 0 {
		return nil
	}
	for id, to := range changes {
		if _, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO house.devices (account, id, state) VALUES ($1, $2, $3) ON CONFLICT (account, id) DO UPDATE SET state = house.devices.state || excluded.state", of, id, to); err != nil {
			return err
		}
	}
	return nil
}

// tell has everybody hear of it who lives in the home of somebody.
func (s *Service) tell(ctx context.Context, of string, changes map[string]jsontext.Value) {
	raw, err := json.Marshal(changes)
	if err != nil || len(changes) == 0 {
		return
	}
	all, err := s.homes.Everybody(ctx, of)
	if err != nil {
		s.log.Warn("nobody hears of a light", "error", web.Kind(err))
	}
	for _, who := range all {
		s.live.States(ctx, who, raw)
	}
}

const beat = 8 * time.Second

// Work is what goes on by itself: the house slowly warms up or cools down to what the thermostat asks for, and the grill to what it is
// set to. Of several servers one does it. While nobody is there to see it, it waits, and catches up with whoever comes back.
func (s *Service) Work(ctx context.Context, anybody func() bool) {
	t := time.NewTicker(beat)
	defer t.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
			if !anybody() {
				continue
			}
			done := telemetry.Beat("warm")
			err := s.warm(ctx)
			done()
			if err != nil && ctx.Err() == nil {
				s.log.Warn("the weather in the house stands still", "error", web.Kind(err))
			}
		}
	}
}
func (s *Service) warm(ctx context.Context) error {
	changes := map[string]map[string]jsontext.Value{}
	err := s.db.Do(ctx, func(ctx context.Context) error {
		var mine bool
		// whoever did it last is remembered, so that two servers don't warm it up twice as fast
		if err := s.db.Q(ctx).QueryRow(ctx, "SELECT pg_try_advisory_xact_lock(hashtextextended('house: warm', 0))").Scan(&mine); err != nil || !mine {
			return err
		}
		last, due, err := database.One[struct{ Past float64 }](ctx, s.db.Q(ctx), `INSERT INTO house.settings AS s (key, value) VALUES ('warmed', to_jsonb(extract(epoch FROM now()))) ON CONFLICT (key) DO UPDATE SET value = excluded.value
			WHERE (s.value)::float8 < extract(epoch FROM now()) - $1::float8 RETURNING coalesce(((new.value)::float8 - (old.value)::float8), 0)::float8`, beat.Seconds()*0.75)
		if err != nil || !due {
			return err
		}
		// after so many steps everything is as warm as it was to be
		steps := int(min(max(last.Past/beat.Seconds(), 1), 200))
		// only where somebody has ever touched something: everywhere else nothing is off from what it is set to
		of, err := database.All[struct{ Account string }](ctx, s.db.Q(ctx), "SELECT DISTINCT account FROM house.devices WHERE state ?| ARRAY['target', 'mode', 'on', 'temperature']")
		if err != nil {
			return err
		}
		for _, o := range of {
			all, err := s.devices(ctx, o.Account)
			if err != nil {
				return err
			}
			all = slices.DeleteFunc(all, func(d device) bool { return d.Kind != "grill" && d.Kind != "thermostat" })
			states, err := s.states(ctx, o.Account, all)
			if err != nil {
				return err
			}
			now := map[string]jsontext.Value{}
			for _, d := range all {
				if t, ok := after(steps, d.Kind, states[d.ID]); ok {
					raw, err := json.Marshal(State{"temperature": t})
					if err != nil {
						return err
					}
					now[d.ID] = raw
				}
			}
			if err := s.report(ctx, o.Account, now); err != nil {
				return err
			}
			changes[o.Account] = now
		}
		return nil
	})
	if err == nil {
		for of, now := range changes {
			s.tell(ctx, of, now)
		}
	}
	return err
}

// after is how warm something is after some of those moments, if that is any different.
func after(steps int, kind string, was State) (t float64, changed bool) {
	s := maps.Clone(was)
	for range steps {
		now, more := next(kind, s)
		if !more {
			break
		}
		t, changed = now, true
		s["temperature"] = now
	}
	return t, changed
}

// next is how warm something is a moment later, if that is any different.
func next(kind string, s State) (float64, bool) {
	num := func(key string, or float64) float64 {
		if v, ok := s[key].(float64); ok {
			return v
		}
		return or
	}
	now := num("temperature", 58)
	switch kind {
	case "grill":
		to, step := 58.0, 6.0
		if s["on"] == true {
			to, step = num("target", 225), 12
		}
		if now == to {
			return 0, false
		}
		return now + math.Copysign(min(math.Abs(to-now), step), to-now), true
	case "thermostat":
		if s["temperature"] == nil || s["target"] == nil {
			return 0, false
		}
		to, mode := num("target", now), s["mode"]
		if (mode == "heat" || mode == "auto") && now < to-0.5 {
			return geo.Round((now+0.5)*10) / 10, true
		}
		if (mode == "cool" || mode == "auto") && now > to+0.5 {
			return geo.Round((now-0.5)*10) / 10, true
		}
	}
	return 0, false
}

// ---------- the ways in ----------

func (s *Service) Routes(mux *http.ServeMux) {
	mux.Handle("POST /api/devices/{id}", s.lived(func(w http.ResponseWriter, r *http.Request, of string) error {
		id := r.PathValue("id")
		mine, err := s.devices(r.Context(), of)
		if err != nil {
			return err
		}
		if !slices.ContainsFunc(mine, func(d device) bool { return d.ID == id && d.Kind != "fan" }) {
			return web.Refuse(http.StatusBadRequest, "unknown device")
		}
		change, err := web.Body(w, r, 4096)
		if err != nil {
			return err
		}
		if err := content.Check("wanted", change); err != nil {
			return web.Refuse(http.StatusBadRequest, "%s", err)
		}
		all := map[string]jsontext.Value{id: change}
		if err := s.report(r.Context(), of, all); err != nil {
			return err
		}
		s.tell(r.Context(), of, all)
		return web.Done(w)
	}))
	s.layoutRoutes(mux)
	s.labRoutes(mux)
	s.followupRoutes(mux)
	s.webhookRoutes(mux)
}
