package world

import (
	"cmp"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"math"
	"net/http"
	"regexp"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/live"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/form"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/hull"
	"github.com/flagon-io/exoverse/internal/web"
)

// A 3D model can stand around a home. In a file it is all there; here it is kept once, by its fingerprint, and the home only names it.
// Whoever lives in it, has a key or looks after the world sees it at once. The street sees the house that is drawn inside of it, until an
// admin had a look at the model. One is enough: after that, all that somebody brings is seen right away, until one of theirs is taken out. What an admin brings needs nobody else's look.

const (
	letIn    = "in"
	takenOut = "out"
	// what is done to one that is out, if nobody may keep it: the file goes, and the fingerprint stays out
	forGood = "gone"
	// for how long one that is out can come back: whoever objects to that has to be heard (docs/sudo.md)
	backFor = "interval '60 days'"
	// how much of all theirs is kept for somebody, and how far a model may reach over the walls inside of it
	mostModels = 60
	overhang   = 16
)

var (
	print_   = regexp.MustCompile(`^[0-9a-f]{64}$`)
	errTaken = web.Refuse(http.StatusUnprocessableEntity, "This model was taken out of this world, so it can’t come back")
	errLost  = web.Refuse(http.StatusUnprocessableEntity, "The model of this home isn’t on this server. Bring the file it was exported to, which has the model in it")
)

// stored takes the model out of a form, keeps it, and leaves its fingerprint there. A form that names one that is known stays as it is.
func (s *Service) stored(ctx context.Context, who string, raw jsontext.Value) (jsontext.Value, error) {
	var all map[string]jsontext.Value
	if err := json.Unmarshal(raw, &all); err != nil {
		return nil, bad(err)
	}
	if all["model"] == nil {
		return raw, nil
	}
	m := form.Model{}
	if err := json.Unmarshal(all["model"], &m); err != nil {
		return nil, bad(err)
	}
	if m.GLB == nil {
		return raw, s.known(ctx, m.ID)
	}
	facts, err := hull.Check(m.GLB, hull.Home)
	if err != nil {
		return nil, bad(err)
	}
	id := printOf(m.GLB)
	if m.ID != "" && m.ID != id {
		return nil, web.Refuse(http.StatusUnprocessableEntity, "The model in this file isn’t the one it says")
	}
	if err := s.spareModels(ctx, who); err != nil {
		return nil, err
	}
	admin, err := s.runs(ctx, who)
	if err != nil {
		return nil, err
	}
	if _, err := s.db.Q(ctx).Exec(ctx, `INSERT INTO world.models (id, body, faces, low, high, who, state)
		SELECT $1, $2, $3, $4, $5, $6, CASE WHEN $7 OR EXISTS (SELECT 1 FROM world.models WHERE who = $6 AND state = 'in') AND NOT EXISTS (SELECT 1 FROM world.models WHERE who = $6 AND state = 'out') THEN 'in' ELSE 'waiting' END
		ON CONFLICT (id) DO NOTHING`, id, m.GLB, facts.Faces, facts.Low[:], facts.High[:], who, admin); err != nil {
		return nil, err
	}
	if !admin {
		if err := s.toTell(ctx, who); err != nil {
			return nil, err
		}
	}
	if err := s.known(ctx, id); err != nil {
		return nil, err
	}
	m.ID, m.GLB = id, nil
	if all["model"], err = json.Marshal(m); err != nil {
		return nil, err
	}
	return json.Marshal(all)
}

func printOf(glb []byte) string {
	sum := sha256.Sum256(glb)
	return hex.EncodeToString(sum[:])
}

// unused is a model m that nothing names any more: no home, no draft, no older version of one, and nothing that stands there for everybody
// or waits to.
const unused = `state <> 'out' AND NOT EXISTS (SELECT 1 FROM world.works WHERE model = m.id) AND NOT EXISTS (SELECT 1 FROM world.brought WHERE model = m.id AND state = 'waiting')
		AND NOT EXISTS (SELECT 1 FROM world.blueprints WHERE m.id IN (data #>> '{house,model,id}', whole #>> '{house,model,id}', ahead #>> '{house,model,id}', ahead_whole #>> '{house,model,id}'))
		AND NOT EXISTS (SELECT 1 FROM world.versions WHERE m.id IN (data #>> '{house,model,id}', whole #>> '{house,model,id}'))`

// spareModels lets go of what no home of anybody names any more, and refuses the one too many.
func (s *Service) spareModels(ctx context.Context, who string) error {
	q := s.db.Q(ctx)
	if _, err := q.Exec(ctx, `DELETE FROM world.models m WHERE who = $1 AND came < now() - interval '1 day' AND `+unused, who); err != nil {
		return err
	}
	var n int
	if err := q.QueryRow(ctx, "SELECT count(*) FROM world.models m WHERE who = $1 AND state <> 'out' AND NOT EXISTS (SELECT 1 FROM world.works WHERE model = m.id) AND NOT EXISTS (SELECT 1 FROM world.brought WHERE model = m.id)", who).Scan(&n); err != nil {
		return err
	}
	if n >= mostModels {
		return web.Refuse(http.StatusConflict, "You have %d models already. Delete a home with one, and come back tomorrow", n)
	}
	return nil
}

// known refuses a model that isn't here, or that was taken out.
func (s *Service) known(ctx context.Context, id string) error {
	r, ok, err := database.One[struct{ State string }](ctx, s.db.Q(ctx), "SELECT state FROM world.models WHERE id = $1", id)
	switch {
	case err != nil:
		return err
	case !ok:
		return errLost
	case r.State == takenOut:
		return errTaken
	}
	return nil
}

// fitsAround refuses a model that reaches far over the walls inside of it: a lot is found for the walls, and the street is next to that.
func (s *Service) fitsAround(ctx context.Context, m *form.Model, house []Point) error {
	if m == nil || len(house) == 0 {
		return nil
	}
	r, ok, err := database.One[struct{ Low, High []float64 }](ctx, s.db.Q(ctx), "SELECT low, high FROM world.models WHERE id = $1 AND state <> 'out'", m.ID)
	if err != nil || !ok {
		return cmp.Or(err, errLost)
	}
	at, turn := [3]float64{}, 0.0
	if m.At != nil {
		at = *m.At
	}
	if m.Turn != nil {
		turn = *m.Turn * math.Pi / 180
	}
	box := [4]float64{math.Inf(1), math.Inf(1), math.Inf(-1), math.Inf(-1)}
	for _, p := range house {
		box = [4]float64{min(box[0], p[0]), min(box[1], p[1]), max(box[2], p[0]), max(box[3], p[1])}
	}
	for _, x := range []float64{r.Low[0], r.High[0]} {
		for _, z := range []float64{r.Low[2], r.High[2]} {
			u, v := x*math.Cos(turn)-z*math.Sin(turn)+at[0], x*math.Sin(turn)+z*math.Cos(turn)+at[2]
			if u < box[0]-overhang || u > box[2]+overhang || v < box[1]-overhang || v > box[3]+overhang {
				return web.Refuse(http.StatusUnprocessableEntity, "The model reaches more than %d feet over the walls inside of it. Move the walls out, or bring it without what stands around the house", overhang)
			}
		}
	}
	return nil
}

// modelOf is what a plan names, and how that stands with everybody else.
func (s *Service) modelOf(ctx context.Context, plan jsontext.Value) (raw jsontext.Value, state string, err error) {
	if raw, err = named(plan); err != nil || raw == nil {
		return nil, "", err
	}
	state, err = s.stateOf(ctx, raw)
	return raw, state, err
}

// named is the model that a plan names, or nil.
func named(plan jsontext.Value) (jsontext.Value, error) {
	var p struct {
		House struct {
			Model jsontext.Value `json:"model"`
		} `json:"house"`
	}
	err := json.Unmarshal(plan, &p)
	return p.House.Model, err
}
func (s *Service) stateOf(ctx context.Context, model jsontext.Value) (string, error) {
	r, _, err := database.One[struct{ State string }](ctx, s.db.Q(ctx), "SELECT state FROM world.models WHERE id = $1", as[form.Model](model).ID)
	return r.State, err
}

// Around is a model that stands around somebody's home, and whether everybody sees it: "waiting" is one that no admin looked at.
type Around struct {
	ID     string       `json:"id"`
	State  string       `json:"state"`
	Home   string       `json:"home"`
	Name   string       `json:"name"`
	Who    string       `json:"who"`
	Faces  int          `json:"faces"`
	Came   int64        `json:"came"`
	At     LatLon       `json:"at"`
	Credit homes.Credit `json:"credit"`
}

// around are those that wait, the oldest first, and after them the newest of the others.
func (s *Service) around(ctx context.Context) ([]Around, error) {
	type row struct {
		ID, State, Home, Name string
		Account               *string
		Faces                 int
		Came                  int64
		Tile                  string
		X, Z                  float64
		Credit                homes.Credit
	}
	all, err := database.All[row](ctx, s.db.Q(ctx), `SELECT m.id, m.state, b.id AS home, b.name, b.account, m.faces, (extract(epoch FROM m.came) * 1000)::bigint AS came, b.tile, b.x, b.z, b.credit
		FROM world.models m JOIN world.blueprints b ON b.data #>> '{house,model,id}' = m.id WHERE m.state <> 'out' AND b.tile IS NOT NULL ORDER BY m.state = 'in', CASE WHEN m.state = 'in' THEN -extract(epoch FROM m.came) ELSE extract(epoch FROM m.came) END LIMIT 60`)
	if err != nil {
		return nil, err
	}
	known := map[string]string{}
	out := make([]Around, 0, len(all))
	for _, r := range all {
		name, err := s.nameOf(ctx, r.Account, known)
		if err != nil {
			return nil, err
		}
		t, ok := geo.ParseTile(r.Tile)
		if !ok {
			continue
		}
		out = append(out, Around{ID: r.ID, State: r.State, Home: r.Home, Name: r.Name, Who: name, Faces: r.Faces, Came: r.Came, At: t.Frame(0).ToEarth(Point{r.X, r.Z}), Credit: r.Credit})
	}
	return out, nil
}

// decide lets the street see a model, or takes it out of this world: out of every home that has it, and whatever they were before. For a
// while it can be let in again, and is back where it was. It is written down first: that is in another domain, and nothing is taken out that nobody can read about.
func (s *Service) decide(ctx context.Context, by, id, state, why string) error {
	r, ok, err := database.One[struct {
		Who   *string
		State string
		Kept  bool
	}](ctx, s.db.Q(ctx), "SELECT who, state, length(body) > 0 AS kept FROM world.models WHERE id = $1", id)
	out := r.State == takenOut
	did := map[string]string{letIn: "let in a model of", takenOut: "took out a model of", forGood: "deleted a model of"}[state]
	switch {
	case err != nil || !ok || did == "":
		return cmp.Or(err, errNone)
	case out && (!r.Kept || state == takenOut):
		return errTaken // nothing is left of it that one could let in
	case !out && state == forGood:
		return web.Refuse(http.StatusConflict, "Remove it first")
	case out && state == letIn:
		did = "brought back a model of"
	}
	if err := s.who.Note(ctx, by, did, r.Who, why); err != nil {
		return err
	}
	return s.db.Do(ctx, func(ctx context.Context) error {
		q := s.db.Q(ctx)
		if state == forGood {
			return s.emptied(ctx, "id = $1", id)
		}
		// two admins at once: the second one finds it done
		if n, err := q.Exec(ctx, "UPDATE world.models SET state = $2, looked = $3, why = $4, looked_at = now() WHERE id = $1 AND state = $5", id, state, by, why, r.State); err != nil {
			return err
		} else if n.RowsAffected() == 0 {
			return web.Refuse(http.StatusConflict, "Somebody else was faster. Load this page anew")
		}
		if out {
			return s.backIn(ctx, id)
		}
		// whoever kept such a home has to ask for it anew
		if _, err := q.Exec(ctx, "UPDATE world.blueprints SET id = id WHERE tile IS NOT NULL AND data #>> '{house,model,id}' = $1", id); err != nil {
			return err
		}
		if state == takenOut {
			const has = " #>> '{house,model,id}' = $1"
			without := func(c string) string {
				return c + " = CASE WHEN " + c + has + " THEN " + c + " #- '{house,model}' #- '{form,model}' ELSE " + c + " END"
			}
			from := func(table, n, ahead, data, whole string) string {
				return "INSERT INTO world.removed (model, blueprint, n, ahead, house, form) SELECT $1, " + n + ", " + ahead + ", d #> '{house,model}', d #> '{form,model}' FROM (SELECT *, CASE WHEN " + data + has + " THEN " + data + " ELSE " + whole + " END AS d FROM " + table + " WHERE " + data + has + " OR " + whole + has + ") t"
			}
			for _, sql := range []string{
				from("world.blueprints", "id, NULL::integer", "false", "data", "whole"),
				from("world.blueprints", "id, NULL::integer", "true", "ahead", "ahead_whole"),
				from("world.versions", "blueprint, n", "false", "data", "whole"),
				"UPDATE world.blueprints SET " + without("data") + ", " + without("whole") + ", " + without("ahead") + ", " + without("ahead_whole") + ", revision = revision + 1, updated_at = now() WHERE data" + has + " OR whole" + has + " OR ahead" + has + " OR ahead_whole" + has,
				"UPDATE world.versions SET " + without("data") + ", " + without("whole") + " WHERE data" + has + " OR whole" + has,
				"UPDATE world.brought SET state = 'back', model = NULL, looked_at = now() WHERE model = $1 AND state = 'waiting'",
				"DELETE FROM world.works WHERE model = $1", // one of ours stands there as we drew it again
			} {
				if _, err := q.Exec(ctx, sql, id); err != nil {
					return err
				}
			}
		}
		return nil
	})
}

// backIn puts a model around every home again that it was taken from, but for those that have another one since.
func (s *Service) backIn(ctx context.Context, id string) error {
	again := func(c string) string {
		was := "t." + c
		return c + " = CASE WHEN " + was + " ? 'house' AND " + was + " #> '{house,model}' IS NULL THEN jsonb_set(CASE WHEN r.form IS NULL THEN " + was + " ELSE jsonb_set(" + was + ", '{form,model}', r.form) END, '{house,model}', r.house) ELSE " + was + " END"
	}
	for _, sql := range []string{
		"UPDATE world.blueprints t SET " + again("data") + ", " + again("whole") + ", revision = t.revision + 1, updated_at = now() FROM world.removed r WHERE r.model = $1 AND r.blueprint = t.id AND r.n IS NULL AND NOT r.ahead AND t.data #> '{house,model}' IS NULL",
		"UPDATE world.blueprints t SET " + again("ahead") + ", " + again("ahead_whole") + ", revision = t.revision + 1, updated_at = now() FROM world.removed r WHERE r.model = $1 AND r.blueprint = t.id AND r.n IS NULL AND r.ahead AND t.ahead #> '{house,model}' IS NULL",
		"UPDATE world.versions t SET " + again("data") + ", " + again("whole") + " FROM world.removed r WHERE r.model = $1 AND r.blueprint = t.blueprint AND r.n = t.n",
		"DELETE FROM world.removed WHERE model = $1",
	} {
		if _, err := s.db.Q(ctx).Exec(ctx, sql, id); err != nil {
			return err
		}
	}
	return nil
}

// emptied deletes the files of those among the ones that are out. Their fingerprints stay, so that nobody can bring them again.
func (s *Service) emptied(ctx context.Context, which string, args ...any) error {
	_, err := s.db.Q(ctx).Exec(ctx, "WITH e AS (UPDATE world.models SET body = '' WHERE state = 'out' AND length(body) > 0 AND "+which+" RETURNING id) DELETE FROM world.removed WHERE model IN (SELECT id FROM e)", args...)
	return err
}

// Tidy deletes the files of models that have been out for so long that nobody can ask for them back, and what was sent back a while ago.
func (s *Service) Tidy(ctx context.Context) error {
	return errors.Join(s.emptied(ctx, "looked_at < now() - "+backFor), s.TidyBrought(ctx))
}

func (s *Service) modelRoutes(api func(string, accounts.Handler)) {
	// whoever knows the fingerprint was told it by a home they may see
	api("GET /api/models/{id}", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		id := r.PathValue("id")
		if !print_.MatchString(id) {
			return errNone
		}
		m, ok, err := database.One[struct{ Body []byte }](r.Context(), s.db.Q(r.Context()), "SELECT body FROM world.models WHERE id = $1 AND state <> 'out'", id)
		if err != nil || !ok {
			return cmp.Or(err, errNone)
		}
		w.Header().Set("Content-Type", "model/gltf-binary")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Cache-Control", "private, max-age=2592000, immutable") // its name is what is in it
		_, err = w.Write(m.Body)
		return err
	})
	admins := func(path string, do accounts.Handler) {
		api(path, func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
			if runs, err := s.runs(r.Context(), me.ID); err != nil || !runs {
				return cmp.Or(err, errNone)
			}
			return do(w, r, me)
		})
	}
	admins("GET /api/models", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		all, err := s.around(r.Context())
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	})
	admins("POST /api/models/{id}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			State string `json:"state"`
			Why   string `json:"why,omitzero"`
		}
		if err := web.Read(w, r, 4096, &in); err != nil {
			return err
		}
		if in.State != letIn && in.State != takenOut {
			return web.Refuse(http.StatusBadRequest, "state: in or out")
		}
		why, err := web.Text("why", in.Why, 0, 200)
		if err != nil {
			return err
		}
		if err := s.decide(r.Context(), me.ID, r.PathValue("id"), in.State, why); err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.World)
		w.WriteHeader(http.StatusNoContent)
		return nil
	})
}
