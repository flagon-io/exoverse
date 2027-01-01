package world

import (
	"cmp"
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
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
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// The Editor. Somebody can have many homes and lives in one of them. The others are drafts: they stand nowhere, nobody else hears of
// them, and whatever is done to them changes nothing in the world. What is changed about the one that somebody lives in waits as well,
// until they put it on their land. Its furniture doesn't: that is the same for everybody who lives there.

const (
	mostHomes    = 40
	mostVersions = 20
)

// parts are what can be taken off a home. The yard is all of them, and everything else that is out there.
var parts = []string{"beds", "fences", "lot", "shed", "yard"}

// Furniture is what stands in the homes. It is kept elsewhere, by the id of the home.
type Furniture interface {
	// Furniture is how a home is furnished now, nil for the way it is on the plan.
	Furniture(ctx context.Context, home string) (jsontext.Value, error)
	// Furnish adds a way to furnish a home, and turns it on.
	Furnish(ctx context.Context, account, home, name string, data jsontext.Value) error
	// Refurnish writes over the way it is furnished now, if that has this name, and Furnishing refuses what is none.
	Refurnish(ctx context.Context, account, home, name string, data jsontext.Value) error
	Furnishing(data jsontext.Value) error
	// Adopt gives a home what somebody made while they had none.
	Adopt(ctx context.Context, account, home string) error
	// Furnished says whether anybody ever did anything in there.
	Furnished(ctx context.Context, home string) (bool, error)
	// Clear is for a home that is gone.
	Clear(ctx context.Context, home string) error
	// Leave takes away what somebody has in there who goes for good.
	Leave(ctx context.Context, account string) error
	// FurnitureOf is every way that somebody has saved to furnish a home of theirs, and DevicesOf what is on in the one they live in, for
	// themselves to keep.
	FurnitureOf(ctx context.Context, account, home string) (jsontext.Value, error)
	DevicesOf(ctx context.Context, account string) (jsontext.Value, error)
	// LabOf is the same about their lab, which is in no home.
	LabOf(ctx context.Context, account string) (jsontext.Value, error)
}

var (
	errStale = web.Refuse(http.StatusConflict, "This home was just changed in another window. Here is how it is now")
	errFar   = web.Refuse(http.StatusConflict, "You have no land yet. Pick a place to live first")
)

// drawnAs is a home as it was left in the Editor, with all that was taken off.
const drawnAs = "CASE WHEN coalesce(ahead, data) ? 'craft' THEN coalesce(ahead, data) ELSE coalesce(ahead_whole, whole, data) END"

// Draft is all there is to know about a home for whoever works on it. Plan is without anything taken off. Form is what it was made of, if
// its walls were ever changed; the browser makes one of the plan if they weren't.
type Draft struct {
	ID       string         `json:"id"`
	Name     string         `json:"name"`
	Revision int            `json:"revision"`
	Off      []string       `json:"off"`
	Craft    bool           `json:"craft"`
	Home     bool           `json:"home"`
	Placed   bool           `json:"placed"`
	Ahead    bool           `json:"ahead"`
	Plan     jsontext.Value `json:"plan"`
	Form     jsontext.Value `json:"form,omitzero"`
	// By is who built it, by their name, and Credit whose work it is.
	By     string       `json:"by,omitzero"`
	Credit homes.Credit `json:"credit,omitzero"`
	// On is the home that a copy to take apart began with.
	On jsontext.Value `json:"on,omitzero"`
	// Missing is what the story will look for in it and not find, in words. Only whoever has just brought it is told.
	Missing []string `json:"missing,omitzero"`
}

// mine refuses whatever isn't somebody's own, and doesn't say whether it is there.
func (s *Service) mine(ctx context.Context, id, who string) error {
	own, err := s.OwnsHome(ctx, id, who)
	if err == nil && !own {
		err = errNone
	}
	return err
}

// OwnsHome says whether a blueprint is somebody's.
func (s *Service) OwnsHome(ctx context.Context, id, who string) (is bool, err error) {
	err = s.db.Q(ctx).QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM world.blueprints WHERE id = $1 AND account = $2)", id, who).Scan(&is)
	return
}

// LivesIn is the blueprint of somebody's own house, or nothing.
func (s *Service) LivesIn(ctx context.Context, owner string) (string, error) {
	r, _, err := database.One[struct{ ID string }](ctx, s.db.Q(ctx), "SELECT blueprint FROM world.homes WHERE account = $1", owner)
	return r.ID, err
}

// Draft is one's own home the way it was left in the Editor.
func (s *Service) Draft(ctx context.Context, id string) (*Draft, error) {
	type row struct {
		Name                       string
		Revision                   int
		Off                        []string
		Craft, Home, Placed, Ahead bool
		Plan, Form                 jsontext.Value
		Based                      *string
	}
	r, ok, err := database.One[row](ctx, s.db.Q(ctx), `SELECT name, revision, coalesce(ahead_off, off), coalesce(ahead, data) ? 'craft', EXISTS (SELECT 1 FROM world.homes WHERE blueprint = b.id), tile IS NOT NULL, ahead IS NOT NULL,
		(`+drawnAs+`) - 'form', (`+drawnAs+`)->'form', based FROM world.blueprints b WHERE id = $1`, id)
	if err != nil || !ok {
		return nil, cmp.Or(err, errNone)
	}
	d := &Draft{ID: id, Name: r.Name, Revision: r.Revision, Off: r.Off, Craft: r.Craft, Home: r.Home, Placed: r.Placed, Ahead: r.Ahead, Plan: r.Plan, Form: r.Form}
	if d.Off == nil {
		d.Off = []string{}
	}
	made, err := s.madeBy(ctx, id)
	if err != nil {
		return nil, err
	}
	d.By, d.Credit = made.By, made.Credit
	if r.Based != nil {
		if d.On, err = s.Blueprint(ctx, *r.Based); web.IsRefused(err) {
			d.On, err = nil, nil
		}
	}
	return d, err
}

// edit is what somebody changes about a home: any of these. Plan is what is left when Off is taken off; the browser works that out, and it
// is checked like any other plan.
type edit struct {
	Revision *int           `json:"revision,omitzero"`
	Name     *string        `json:"name,omitzero"`
	Off      *[]string      `json:"off,omitzero"`
	Plan     jsontext.Value `json:"plan,omitzero"`
	Craft    jsontext.Value `json:"craft,omitzero"`
	// Form is the home itself, to be built anew. With something taken off, Plan is what is left of that.
	Form jsontext.Value `json:"form,omitzero"`
}

const renamed = "jsonb_set(CASE WHEN %[1]s ? 'craft' THEN jsonb_set(%[1]s, '{craft,name}', to_jsonb($2::text)) WHEN %[1]s ? 'form' THEN jsonb_set(%[1]s, '{form,name}', to_jsonb($2::text)) ELSE %[1]s END, '{name}', to_jsonb($2::text))"

// write changes a home, unless somebody else was first. What stands on somebody's land as their home stays as it is until it is put there.
func (s *Service) write(ctx context.Context, id string, e edit) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		type row struct {
			Revision    int
			Craft, Home bool
			Form        bool
			Based       *string
			House       []Point
			Off         []string
		}
		q := s.db.Q(ctx)
		r, ok, err := database.One[row](ctx, q, "SELECT revision, coalesce(ahead, data) ? 'craft', EXISTS (SELECT 1 FROM world.homes WHERE blueprint = b.id), ("+drawnAs+") ? 'form', based, ("+drawnAs+")->'site'->'house', coalesce(ahead_off, off) FROM world.blueprints b WHERE id = $1 FOR UPDATE", id)
		if err != nil || !ok {
			return cmp.Or(err, errNone)
		}
		if e.Revision != nil && *e.Revision != r.Revision {
			return errStale
		}
		if e.Craft != nil {
			if !r.Craft {
				return web.Refuse(http.StatusUnprocessableEntity, "This home wasn’t built in the game, so it can’t be built on")
			}
			made, on, err := s.compile(ctx, e.Craft, r.Based)
			if err != nil {
				return err
			}
			p, err := read(made)
			if err != nil {
				return err
			}
			into := "data"
			if r.Home {
				into = "ahead"
			}
			if _, err := q.Exec(ctx, "UPDATE world.blueprints SET name = $2, "+into+" = $3, based = $4 WHERE id = $1", id, p.Name, made, on); err != nil {
				return err
			}
		}
		if e.Form != nil {
			if e.Craft != nil {
				return web.Refuse(http.StatusBadRequest, "Send one of craft and form")
			}
			made, house, err := forming(e.Form)
			if err != nil {
				return err
			}
			if m, _, err := s.modelOf(ctx, made); err != nil {
				return err
			} else if m != nil {
				if err := s.known(ctx, as[form.Model](m).ID); err != nil {
					return err
				}
			}
			if !r.Form { // whatever it was is still there
				if err := s.keep(ctx, id, "Before its walls were changed", false); err != nil {
					return err
				}
			}
			// from here on it may be the house somebody really lives in, and what is in it is nobody else's business
			how := "whole = $2, data = $2"
			if r.Home {
				how = "ahead_whole = $2, ahead = $2"
			}
			// and a starter home that nobody had built is that of whoever changes it
			if _, err := q.Exec(ctx, "UPDATE world.blueprints SET name = $2::jsonb->>'name', based = NULL, builder = CASE WHEN open AND NOT data ? 'craft' THEN coalesce(builder, account) ELSE builder END, open = false, "+how+" WHERE id = $1", id, made); err != nil {
				return err
			}
			if r.Craft, r.House = false, house; e.Off == nil && len(r.Off) > 0 {
				e.Off = &r.Off
			}
		}
		if e.Off != nil {
			if err := s.takeOff(ctx, id, *e.Off, e.Plan, r.Craft, r.Home, r.House); err != nil {
				return err
			}
		}
		if e.Name != nil {
			name, err := web.Text("name", *e.Name, 1, 60)
			if err != nil {
				return err
			}
			if _, err := q.Exec(ctx, "UPDATE world.blueprints SET name = $2, data = "+fmt.Sprintf(renamed, "data")+", whole = "+fmt.Sprintf(renamed, "whole")+", ahead = "+fmt.Sprintf(renamed, "ahead")+", ahead_whole = "+fmt.Sprintf(renamed, "ahead_whole")+" WHERE id = $1", id, name); err != nil {
				return err
			}
		}
		_, err = q.Exec(ctx, "UPDATE world.blueprints SET revision = revision + 1, updated_at = now() WHERE id = $1", id)
		return err
	})
}

// brought is what somebody brings: the home itself, how it is furnished, and whose work it is.
type brought struct {
	drawing, inside jsontext.Value
	credit          homes.Credit
	// address is the lot it is meant for, or nil if the file doesn't say.
	address *string
}

// unpacked takes the furniture, the credit and the address out of a file. The first is kept as a layout, like that of any other home, the
// others next to the home, and the form has none of them: what everybody is sent is made from it.
func unpacked(raw jsontext.Value) (f brought, err error) {
	var all map[string]jsontext.Value
	if err := json.Unmarshal(raw, &all); err != nil {
		return f, bad(err)
	}
	inside, furnished := all["furniture"]
	credit, credited := all["credit"]
	address, addressed := all["address"]
	if !furnished && !credited && !addressed {
		return brought{drawing: raw}, nil
	}
	if _, err := form.Read(raw); err != nil {
		return f, bad(err)
	}
	if credited {
		if err := json.Unmarshal(credit, &f.credit); err != nil {
			return f, bad(err)
		}
	}
	if addressed {
		var text string
		if err := json.Unmarshal(address, &text); err != nil {
			return f, bad(err)
		}
		if text = strings.TrimSpace(text); text != "" {
			if text, err = web.Text("address", text, 2, 200); err != nil {
				return f, err
			}
		}
		f.address = &text
	}
	delete(all, "furniture")
	delete(all, "credit")
	delete(all, "address")
	f.inside = inside
	f.drawing, err = json.Marshal(all)
	return f, err
}

// forming builds a home from its form, and puts the form into the plan of it. What is wrong with it is said where it is, by the browser as
// well, and keeps nobody from saving.
func forming(raw jsontext.Value) (made jsontext.Value, house []Point, err error) {
	f, err := form.Read(raw)
	if err != nil {
		return nil, nil, bad(err)
	}
	if f.Furniture != nil {
		return nil, nil, web.Refuse(http.StatusBadRequest, "furniture: only a home that is being brought has it in its file")
	}
	if f.Address != "" {
		return nil, nil, web.Refuse(http.StatusBadRequest, "address: only a home that is being brought has it in its file")
	}
	if f.Model != nil && f.Model.GLB != nil {
		return nil, nil, web.Refuse(http.StatusBadRequest, "model: only a home that is being brought has it in its file")
	}
	plan, _, err := f.Compile()
	if err != nil {
		return nil, nil, err
	}
	if err := content.Check("blueprint", plan); err != nil {
		return nil, nil, bad(err)
	}
	p, err := read(plan)
	if err != nil {
		return nil, nil, err
	}
	var all map[string]jsontext.Value
	if err := json.Unmarshal(plan, &all); err != nil {
		return nil, nil, err
	}
	all["form"] = raw
	made, err = json.Marshal(all)
	return made, p.Site.House, err
}

// sound refuses a home that something is still wrong with: one can go on working on it, but not live there.
func (s *Service) sound(ctx context.Context, id string) error {
	r, _, err := database.One[struct{ Form jsontext.Value }](ctx, s.db.Q(ctx), "SELECT ("+drawnAs+")->'form' FROM world.blueprints WHERE id = $1", id)
	if err != nil || r.Form == nil {
		return err
	}
	f, err := form.Read(r.Form)
	if err != nil {
		return bad(err)
	}
	plan, wrong, err := f.Compile()
	if err != nil {
		return err
	}
	if len(wrong) == 0 {
		p, err := read(plan)
		if err != nil {
			return err
		}
		return s.fitsAround(ctx, f.Model, p.Site.House)
	}
	return web.Refuse(http.StatusUnprocessableEntity, "Something has to be put right first. %s: %s", wrong[0].At, wrong[0].Say)
}

func (s *Service) takeOff(ctx context.Context, id string, off []string, plan jsontext.Value, craft, home bool, house []Point) error {
	slices.Sort(off)
	off = slices.Compact(off)
	for _, o := range off {
		if !slices.Contains(parts, o) {
			return web.Refuse(http.StatusBadRequest, "off: one of beds, fences, lot, shed and yard")
		}
	}
	if craft {
		return web.Refuse(http.StatusUnprocessableEntity, "This home was built in the game. Take out by hand what you don’t want")
	}
	if len(off) > 0 {
		if err := content.Check("blueprint", plan); err != nil {
			return bad(err)
		}
		p, err := read(plan)
		if err != nil {
			return err
		}
		if !slices.EqualFunc(p.Site.House, house, func(a, b Point) bool { return geo.Dist(a, b) < 0.01 }) {
			return web.Refuse(http.StatusUnprocessableEntity, "That is another house")
		}
	} else {
		plan = nil // all of it, which is here already
	}
	how := "data = coalesce($3, whole, data), off = $2"
	if home {
		how = "ahead = coalesce($3, ahead_whole, whole, data), ahead_off = $2"
	}
	_, err := s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET whole = coalesce(whole, data), "+how+" WHERE id = $1", id, off, plan)
	if err == nil && home {
		err = s.nothingNew(ctx, id)
	}
	return err
}

// nothingNew forgets what waits if it is what stands there anyway.
func (s *Service) nothingNew(ctx context.Context, id string) error {
	_, err := s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET ahead = NULL, ahead_off = NULL, ahead_whole = NULL WHERE id = $1 AND ahead = data AND coalesce(ahead_off, off) = off AND coalesce(ahead_whole, whole, data) = coalesce(whole, data) AND ahead_inside IS NULL", id)
	return err
}

// spare refuses one home too many.
func (s *Service) spare(ctx context.Context, who string) error {
	var n int
	if err := s.db.Q(ctx).QueryRow(ctx, "SELECT count(*) FROM world.blueprints WHERE account = $1 AND tile IS NULL", who).Scan(&n); err != nil {
		return err
	}
	if n >= mostHomes {
		return web.Refuse(http.StatusUnprocessableEntity, "You have %d drafts, and there is no room for more. Delete one first", n)
	}
	return nil
}

// origin is how a drawing comes in: begun in the Editor, written by an app, or neither, which is a file. An app is called what it signed in as.
type origin struct {
	begun, app string
	// own: the app says that it drew it after nobody else's plan.
	own bool
}

// creditOf is what is written down about a drawing, and who its builder is. Nothing that wasn't begun in the game comes in without credit.
func (s *Service) creditOf(ctx context.Context, who string, c homes.Credit, how origin) (homes.Credit, *string, error) {
	lacks := ""
	switch {
	case how.begun == "shared":
		owner, err := s.LivesWith(ctx, who)
		if err != nil {
			return c, nil, err
		}
		if owner == "" {
			return c, nil, web.Refuse(http.StatusConflict, "You don’t live with anybody whose house this could be")
		}
		id, err := s.LivesIn(ctx, owner)
		if err != nil {
			return c, nil, err
		}
		type row struct {
			Builder *string
			Credit  homes.Credit
		}
		r, _, err := database.One[row](ctx, s.db.Q(ctx), "SELECT builder, credit FROM world.blueprints WHERE id = $1", id)
		return r.Credit, r.Builder, err
	case how.begun == "new":
		return homes.Credit{}, &who, nil
	case how.begun != "":
		return c, nil, web.Refuse(http.StatusBadRequest, "begun: new or shared")
	case how.app != "" && c.What == "":
		if !how.own {
			return c, nil, web.Refuse(http.StatusUnprocessableEntity, "Whose plan is it? Set own to true if you drew it for this player, after nobody else’s plan or model. Otherwise put credit into the home: what, by, at and license")
		}
		return homes.Credit{}.Used(how.app), &who, nil
	default:
		lacks = c.Lacks()
	}
	if lacks != "" {
		return c, nil, web.Refuse(http.StatusUnprocessableEntity, "%s", lacks)
	}
	if how.app != "" {
		c = c.Used(how.app)
	}
	return c, &who, nil
}

// begin makes a draft: of a starter home, of another home of theirs, or of what somebody put down on an empty lot.
func (s *Service) begin(ctx context.Context, who, from, name string, craft, drawing jsontext.Value, how origin) (id string, err error) {
	err = s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.spare(ctx, who); err != nil {
			return err
		}
		q := s.db.Q(ctx)
		switch h, starter := starterOf(from); {
		case craft != nil:
			made, on, err := s.compile(ctx, craft, nil)
			if err != nil {
				return err
			}
			b, err := s.AddBlueprint(ctx, made, &who)
			if err != nil {
				return err
			}
			id = b.ID
			if _, err := q.Exec(ctx, "UPDATE world.blueprints SET based = $2 WHERE id = $1", id, on); err != nil {
				return err
			}
			if err := s.begunWith(ctx, id, on); err != nil {
				return err
			}
		case drawing != nil:
			f, err := unpacked(drawing)
			if err != nil {
				return err
			}
			builder := &who
			if f.credit, builder, err = s.creditOf(ctx, who, f.credit, how); err != nil {
				return err
			}
			inside := f.inside
			if f.drawing, err = s.stored(ctx, who, f.drawing); err != nil {
				return err
			}
			made, _, err := forming(f.drawing)
			if err != nil {
				return err
			}
			b, err := s.AddBlueprint(ctx, made, &who)
			if err != nil {
				return err
			}
			id = b.ID
			if err := s.credits(ctx, id, f.credit); err != nil {
				return err
			}
			if _, err := q.Exec(ctx, "UPDATE world.blueprints SET builder = $2 WHERE id = $1", id, builder); err != nil {
				return err
			}
			if err := s.addressed(ctx, id, f.address); err != nil {
				return err
			}
			if inside != nil {
				if err := s.Inside.Furnish(ctx, who, id, "Furniture", inside); err != nil {
					return err
				}
			}
		case starter:
			b, err := s.AddBlueprint(ctx, h.Plan, &who)
			if err != nil {
				return err
			}
			id = b.ID
			if _, err := q.Exec(ctx, "UPDATE world.blueprints SET open = true, builder = NULL WHERE id = $1", id); err != nil {
				return err
			}
		default:
			if err := s.mine(ctx, from, who); err != nil {
				return err
			}
			if id, err = s.copied(ctx, from, who); err != nil {
				return err
			}
		}
		if name == "" {
			return nil
		}
		if err := s.write(ctx, id, edit{Name: &name}); err != nil {
			return err
		}
		_, err := q.Exec(ctx, "UPDATE world.blueprints SET revision = 1 WHERE id = $1", id)
		return err
	})
	return
}

// addressed keeps which lot a home is meant for, if its file says so, and not for whoever is under 18.
func (s *Service) addressed(ctx context.Context, id string, address *string) error {
	if address == nil {
		return nil
	}
	r, _, err := database.One[struct{ Account *string }](ctx, s.db.Q(ctx), "SELECT account FROM world.blueprints WHERE id = $1", id)
	if err != nil {
		return err
	}
	if r.Account != nil {
		if of, err := s.who.Get(ctx, *r.Account); err != nil || of == nil || of.Minor() {
			return err
		}
	}
	_, err = s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints SET address = $2 WHERE id = $1", id, *address)
	return err
}

// copied makes a draft for somebody that is what a home is in the Editor, furniture included.
func (s *Service) copied(ctx context.Context, from, who string) (string, error) {
	id := secret.ID()
	if _, err := s.db.Q(ctx).Exec(ctx, `INSERT INTO world.blueprints (id, name, data, whole, off, account, open, based, builder, credit, came, address, barred)
		SELECT $2, name, coalesce(ahead, data), CASE WHEN coalesce(ahead, data) ? 'craft' THEN NULL ELSE coalesce(ahead_whole, whole) END, coalesce(ahead_off, off), $3, open AND NOT data ? 'craft', based, builder, credit, came, CASE WHEN account = $3 THEN address ELSE '' END, CASE WHEN account = $3 THEN barred END FROM world.blueprints WHERE id = $1`, from, id, who); err != nil {
		return "", err
	}
	in, err := s.inside(ctx, from)
	if err != nil || in == nil {
		return id, err
	}
	return id, s.Inside.Furnish(ctx, who, id, "Furniture", in)
}

// ---------- what a home was before ----------

// Version is a home as it was once.
type Version struct {
	N    int      `json:"n"`
	Note string   `json:"note"`
	Off  []string `json:"off"`
	At   int64    `json:"at"`
}

func (s *Service) versions(ctx context.Context, id string) ([]Version, error) {
	return database.All[Version](ctx, s.db.Q(ctx), "SELECT n, note, off, (extract(epoch FROM created_at) * 1000)::bigint FROM world.versions WHERE blueprint = $1 ORDER BY n DESC", id)
}

// keep writes down what a home is like with its furniture, unless that is what was written down last. standing: what stands on the land,
// and not what waits.
func (s *Service) keep(ctx context.Context, id, note string, standing bool) error {
	furniture := s.inside
	if standing {
		furniture = s.Inside.Furniture
	}
	in, err := furniture(ctx, id)
	if err != nil {
		return err
	}
	from := "coalesce(ahead, data) AS data, coalesce(ahead_off, off) AS off, coalesce(ahead_whole, whole) AS whole"
	if standing {
		from = "data, off, whole"
	}
	q := s.db.Q(ctx)
	// the name isn't a part of it
	_, err = q.Exec(ctx, `WITH now AS (SELECT `+from+` FROM world.blueprints WHERE id = $1), last AS (SELECT * FROM world.versions WHERE blueprint = $1 ORDER BY n DESC LIMIT 1)
		INSERT INTO world.versions (blueprint, n, note, data, off, furniture, whole) SELECT $1, coalesce((SELECT n FROM last), 0) + 1, $2, data, off, $3::jsonb, CASE WHEN off = '{}' THEN NULL ELSE whole END FROM now
		WHERE NOT EXISTS (SELECT 1 FROM last WHERE last.data - 'name' #- '{craft,name}' #- '{form,name}' = now.data - 'name' #- '{craft,name}' #- '{form,name}' AND last.off = now.off AND last.furniture IS NOT DISTINCT FROM $3::jsonb)`, id, note, in)
	if err != nil {
		return err
	}
	_, err = q.Exec(ctx, "DELETE FROM world.versions WHERE blueprint = $1 AND n <= (SELECT max(n) FROM world.versions WHERE blueprint = $1) - $2", id, mostVersions)
	return err
}

// restore goes back to a version. What there was until now is one more version, so that nothing is ever lost by it.
func (s *Service) restore(ctx context.Context, who, id string, n int, revision *int) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		// first, so that whoever is late changes nothing at all
		if err := s.write(ctx, id, edit{Revision: revision}); err != nil {
			return err
		}
		type row struct {
			Off       []string
			Furniture jsontext.Value
			At        time.Time
		}
		v, ok, err := database.One[row](ctx, s.db.Q(ctx), "SELECT off, furniture, created_at FROM world.versions WHERE blueprint = $1 AND n = $2", id, n)
		if err != nil || !ok {
			return cmp.Or(err, web.Refuse(http.StatusNotFound, "No such version"))
		}
		home, err := s.livesIn(ctx, id)
		if err != nil {
			return err
		}
		now, err := s.Inside.Furniture(ctx, id)
		if err != nil {
			return err
		}
		how, whole := "data = v.data, off = v.off", "whole"
		if home {
			how, whole = "ahead = v.data, ahead_off = v.off", "ahead_whole"
		}
		// before the version that is kept now may push this one out
		type held struct {
			Data, Whole jsontext.Value
		}
		old, _, err := database.One[held](ctx, s.db.Q(ctx), "SELECT data, whole FROM world.versions WHERE blueprint = $1 AND n = $2", id, n)
		if err != nil {
			return err
		}
		if err := s.keep(ctx, id, "Before going back", false); err != nil {
			return err
		}
		if _, err := s.db.Q(ctx).Exec(ctx, "UPDATE world.blueprints b SET ahead_inside = NULL, offered = NULL, "+whole+" = CASE WHEN v.data ? 'craft' THEN NULL ELSE coalesce(v.whole, v.data) END, "+how+" FROM (SELECT $2::jsonb AS data, $3::text[] AS off, $4::jsonb AS whole) v WHERE id = $1", id, old.Data, v.Off, old.Whole); err != nil {
			return err
		}
		// it is still called what it is called now
		var name string
		if err := s.db.Q(ctx).QueryRow(ctx, "SELECT name FROM world.blueprints WHERE id = $1", id).Scan(&name); err != nil {
			return err
		}
		if err := s.write(ctx, id, edit{Name: &name}); err != nil {
			return err
		}
		if home {
			if err := s.nothingNew(ctx, id); err != nil {
				return err
			}
		}
		if v.Furniture == nil || alike(v.Furniture, now) {
			return nil
		}
		if home { // its furniture doesn't wait
			if err := s.Paid(ctx, who, id, v.Furniture); err != nil {
				return err
			}
		}
		return s.Inside.Furnish(ctx, who, id, "As of "+v.At.UTC().Format("Jan 2"), v.Furniture)
	})
}

// alike says whether two pieces of JSON say the same, in whatever order.
func alike(a, b jsontext.Value) bool {
	if a == nil || b == nil {
		return a == nil && b == nil
	}
	a, b = a.Clone(), b.Clone()
	return a.Canonicalize() == nil && b.Canonicalize() == nil && string(a) == string(b)
}

// ---------- on one's land ----------

// Change is how one's land would look with another home on it, in feet with north up from the middle of the home that stands there.
type Change struct {
	Lot  []Point `json:"lot,omitzero"`
	Was  []Point `json:"was"`
	Will []Point `json:"will"`
	// Had and More are the garages and sheds that stand by themselves, now and then.
	Had  [][]Point `json:"had,omitempty"`
	More [][]Point `json:"more,omitempty"`
	// Why it can't stand there, in words; empty if it can. Yard: the house would fit, and what stands around it doesn't.
	Why  string `json:"why,omitzero"`
	Yard bool   `json:"yard,omitzero"`
	// Left is what of its fences and plants has no room there and is left out, in words.
	Left []string `json:"left,omitempty"`
	// Road: it would stand on a street.
	Road bool `json:"road,omitzero"`
	// Plan is all of it without that, for whoever draws it there.
	Plan jsontext.Value `json:"plan,omitzero"`
	// Land is the lot on the plan of this home, for whoever puts a fence around it.
	Land []Point `json:"land,omitzero"`
	to   *place
	old  *Anchor
	plan *drawn
}

// premises is one's own land, for whoever asks what fits on it.
type premises struct {
	*ground
	old    *Anchor
	others []Lot
}

// siteOf is the land that a home of somebody would stand on: the lot under their house.
func (s *Service) siteOf(ctx context.Context, who string) (*premises, error) {
	old, err := s.StandsAt(ctx, who)
	if err != nil || old == nil {
		return nil, cmp.Or(err, errFar)
	}
	g, err := s.groundAt(ctx, old.middle())
	if err != nil {
		return nil, err
	}
	lots, err := s.housesBy(ctx, g.tile)
	return &premises{g, old, lots}, err
}

// fit says how a home would stand there. now: it is the one that does. stood: where it stood when they last lived in it.
func (g *premises) fit(id string, plan *drawn, stood *place) *Change {
	var p *Placed
	// the house of somebody else that it would stand in
	taken := func(p *Placed) bool {
		all := append([][]Point{plan.Site.House}, plan.Site.More...)
		return slices.ContainsFunc(g.others, func(l Lot) bool {
			return l.ID != id && l.ID != g.old.id && slices.ContainsFunc(all, func(q []Point) bool { return geo.Close(l.Outline, geo.Map(q, p.to.spot.Put), 1) })
		})
	}
	if id == g.old.id {
		p = g.stays(plan, g.old)
	} else if stood != nil {
		at, mid := g.onto(*stood), geo.Middle(plan.Site.House)
		on := g.lot
		if on == nil { // nobody knows the lot, so it is where the house stands now
			on = geo.Map(g.old.Site.House, g.spotOf(g.old).Put)
		}
		if geo.Inside(on, at.Put(mid)) {
			if p = g.again(plan, stood); p != nil && taken(p) {
				p = nil
			}
		}
	}
	if p == nil {
		p = g.lay(plan, 0)
	}
	outline := geo.Map(plan.Site.House, p.to.spot.Put)
	if p.Why == "" && taken(p) {
		p.Why = "It would stand in the house of somebody next door."
	}
	mid := g.old.middle()
	from := geo.Anchor{Lat: mid.Lat, Lon: mid.Lon}
	onto := func(p Point) Point { return geo.Tenths(from.ToPlan(g.tile.Frame(0).ToEarth(p))) }
	c := &Change{Will: geo.Map(outline, onto), Why: p.Why, Yard: p.Yard, Left: p.Left, Road: p.Road, to: p.to, old: g.old, plan: plan}
	for _, q := range plan.apart() {
		c.More = append(c.More, geo.Map(q, func(q Point) Point { return onto(p.to.spot.Put(q)) }))
	}
	was := func(p Point) Point { return geo.Tenths(from.ToPlan(g.old.ToEarth(p))) }
	c.Was = geo.Map(g.old.Site.House, was)
	for _, q := range g.old.apart() {
		c.Had = append(c.Had, geo.Map(q, was))
	}
	if g.lot != nil {
		c.Lot = geo.Map(g.lot, onto)
		at := p.to.spot
		c.Land = geo.Map(g.lot, func(q Point) Point { return geo.Tenths(geo.Turned(0, 0, -at.Turn, Point{q[0] - at.X, q[1] - at.Z})) })
	}
	return c
}

// waiting is a home the way it would be put on one's land.
type waiting struct {
	ID       string
	Revision int
	Plan     jsontext.Value
	Craft    bool
	Stood    *stood
	Tile     *string
	Home     bool
}
type stood struct {
	Tile string  `json:"tile"`
	X    float64 `json:"x"`
	Z    float64 `json:"z"`
	Turn float64 `json:"turn"`
	Over *strays `json:"over"`
}

func (p *stood) place() *place {
	if p == nil {
		return nil
	}
	t, ok := geo.ParseTile(p.Tile)
	if !ok {
		return nil
	}
	return &place{tile: t, spot: Spot{X: p.X, Z: p.Z, Turn: p.Turn}, over: p.Over}
}

const waits = "SELECT id, revision, coalesce(ahead, data), coalesce(ahead, data) ? 'craft', stood, tile, EXISTS (SELECT 1 FROM world.homes WHERE blueprint = b.id) FROM world.blueprints b WHERE "

func (s *Service) tryOn(ctx context.Context, who, id string) (*Change, *waiting, error) {
	w, ok, err := database.One[waiting](ctx, s.db.Q(ctx), waits+"id = $1 AND account = $2", id, who)
	if err != nil || !ok {
		return nil, nil, cmp.Or(err, errNone)
	}
	if err := w.free(); err != nil {
		return nil, nil, err
	}
	g, err := s.siteOf(ctx, who)
	if err != nil {
		return nil, nil, err
	}
	plan, err := draw(w.Plan)
	if err != nil {
		return nil, nil, err
	}
	return g.fit(id, plan, w.Stood.place()), &w, nil
}

// free refuses a house that stands on another lot.
func (w *waiting) free() error {
	if w.Tile != nil && !w.Home {
		return web.Refuse(http.StatusConflict, "It stands on another lot. Make a copy, and live in that")
	}
	return nil
}

// fits says for every home of somebody whether it would fit on their land.
func (s *Service) fits(ctx context.Context, who string) (map[string]*Change, error) {
	out := map[string]*Change{}
	g, err := s.siteOf(ctx, who)
	if err != nil {
		return nil, err
	}
	all, err := database.All[waiting](ctx, s.db.Q(ctx), waits+"account = $1 ORDER BY created_at LIMIT 80", who)
	if err != nil {
		return nil, err
	}
	for _, w := range all {
		if w.free() != nil {
			continue
		}
		plan, err := draw(w.Plan)
		if err != nil {
			return nil, err
		}
		out[w.ID] = g.fit(w.ID, plan, w.Stood.place())
	}
	return out, nil
}

// MakeHome puts a home on the land of whoever it belongs to, in the place of the one that stands there, or what they changed about that
// one. The other goes back into the Editor as it was, so going back is the same thing once more. What they have and how far they are has
// nothing to do with it: that isn't in the house.
func (s *Service) MakeHome(ctx context.Context, who, id string, revision int) error {
	if err := s.owns(ctx, who, "can put another house there. To live in one of your own, move out first"); err != nil {
		return err
	}
	// what has to be asked of the map comes before anything is locked
	c, w, err := s.tryOn(ctx, who, id)
	if err != nil {
		return err
	}
	if w.Revision != revision {
		return errStale
	}
	if _, err := read(w.Plan); err != nil {
		return err
	}
	if c.Why != "" {
		return web.Refuse(http.StatusConflict, "%s", c.Why)
	}
	if err := s.sound(ctx, id); err != nil {
		return err
	}
	over, err := s.strayed(ctx, who, id)
	if err != nil {
		return err
	}
	return s.db.Do(ctx, func(ctx context.Context) error {
		if err := s.hold(ctx, who); err != nil {
			return err
		}
		if err := s.owns(ctx, who, "can put another house there. To live in one of your own, move out first"); err != nil {
			return err
		}
		q := s.db.Q(ctx)
		// both are as they were when it was looked at
		same, _, err := database.One[struct{ Revision int }](ctx, q, "SELECT revision FROM world.blueprints WHERE id = $1 FOR UPDATE", id)
		if err != nil {
			return err
		}
		old, err := s.StandsAt(ctx, who)
		if err != nil {
			return err
		}
		if same.Revision != revision {
			return errStale
		}
		if old == nil || old.id != c.old.id || old.Anchor != c.old.Anchor {
			return errBusy
		}
		if err := s.readyToLive(ctx, who, id); err != nil {
			return err
		}
		if err := s.keep(ctx, old.id, "Stood on your land", true); err != nil {
			return err
		}
		// what an app changed about the furniture has waited until now
		in, _, err := database.One[struct{ Inside jsontext.Value }](ctx, q, "SELECT ahead_inside FROM world.blueprints WHERE id = $1", id)
		if err != nil {
			return err
		}
		if in.Inside != nil {
			if err := s.Inside.Refurnish(ctx, who, id, furnished, in.Inside); err != nil {
				return err
			}
		}
		if _, err := q.Exec(ctx, "UPDATE world.blueprints SET data = coalesce(ahead, data), off = coalesce(ahead_off, off), whole = CASE WHEN coalesce(ahead, data) ? 'craft' THEN NULL ELSE coalesce(ahead_whole, whole) END, ahead = NULL, ahead_off = NULL, ahead_whole = NULL, ahead_inside = NULL, offered = NULL, open = open AND NOT data ? 'craft', built = built + 1, revision = revision + 1, updated_at = now() WHERE id = $1", id); err != nil {
			return err
		}
		if old.id == id {
			_, err := q.Exec(ctx, "UPDATE world.blueprints SET spared = $2 WHERE id = $1", id, c.to.left)
			return err
		}
		if err := s.unstand(ctx, old.id, over); err != nil {
			return err
		}
		if err := s.put(ctx, id, c.to); err != nil {
			return err
		}
		if _, err := q.Exec(ctx, "UPDATE world.homes SET blueprint = $2 WHERE account = $1", who, id); err != nil {
			return err
		}
		next, err := s.StandsAt(ctx, who)
		if err != nil {
			return err
		}
		all, err := s.Everybody(ctx, who)
		if err != nil {
			return err
		}
		tell := retell(*old, *next)
		for _, one := range all {
			kept, err := s.who.Kept(ctx, one)
			if err != nil {
				return err
			}
			told := accounts.Kept{}
			for key, t := range kept.Around() {
				if t.Value = tell(key, t.Value); t.Value != nil {
					told[key] = t
				}
			}
			if err := s.resettled(ctx, one, told); err != nil {
				return err
			}
		}
		return nil
	})
}

// retell tells what somebody kept from another front door: the places they marked, and the beds they put down. It is still where it was.
// Where they stood themselves is forgotten, or they might come to in a wall.
func retell(from, to Anchor) func(key string, v jsontext.Value) jsontext.Value {
	where := func(w Where, turn float64) (Where, float64, bool) {
		t, ok := tileOf(from).Step(w.E, w.S)
		at := turned(north(Spot{X: w.X, Z: w.Z, Turn: turn}, from.Turn), to.Turn)
		e, so := tileOf(to).Steps(t)
		return Where{E: e, S: so, X: at.X, Z: at.Z}, at.Turn, ok
	}
	list := func(raw jsontext.Value, do func(one map[string]jsontext.Value, w Where) bool) jsontext.Value {
		var all []map[string]jsontext.Value
		if json.Unmarshal(raw, &all) != nil {
			return nil
		}
		all = slices.DeleteFunc(all, func(one map[string]jsontext.Value) bool {
			var w Where
			return json.Unmarshal(one["at"], &w) != nil || !do(one, w)
		})
		out, err := json.Marshal(all)
		if err != nil {
			return nil
		}
		return out
	}
	set := func(one map[string]jsontext.Value, key string, v any) { one[key], _ = json.Marshal(v) }
	return func(key string, v jsontext.Value) jsontext.Value {
		switch key {
		case "house:places":
			return list(v, func(one map[string]jsontext.Value, w Where) bool {
				at, _, ok := where(w, 0)
				set(one, "at", at)
				return ok
			})
		case "house:garden":
			var g map[string]jsontext.Value
			if json.Unmarshal(v, &g) != nil || g == nil {
				return nil
			}
			if g["laid"] != nil {
				g["laid"] = list(g["laid"], func(one map[string]jsontext.Value, w Where) bool {
					var turn, wide, deep float64
					_, _, _ = json.Unmarshal(one["turn"], &turn), json.Unmarshal(one["w"], &wide), json.Unmarshal(one["d"], &deep)
					at, turn, ok := where(w, turn)
					if ok {
						at = to.beside(at, turn, wide, deep)
					}
					set(one, "at", at)
					set(one, "turn", turn)
					return ok
				})
			}
			out, err := json.Marshal(g)
			if err != nil {
				return nil
			}
			return out
		}
		return nil
	}
}

// beside is the spot for a garden bed, which steps aside if a house was put on top of it.
func (a Anchor) beside(w Where, turn, wide, deep float64) Where {
	t, ok := tileOf(a).Step(w.E, w.S)
	if !ok {
		return w
	}
	frame := t.Frame(a.Turn)
	mid := geo.Middle(a.Site.House)
	p := a.ToPlan(frame.ToEarth(Point{w.X, w.Z}))
	way := Point{p[0] - mid[0], p[1] - mid[1]}
	long := math.Hypot(way[0], way[1])
	if long < 0.1 {
		way, long = Point{0, 1}, 1
	}
	at := p
	for far := 0.0; far < 200; far += 2 {
		at = Point{p[0] + way[0]/long*far, p[1] + way[1]/long*far}
		var bed []Point
		for _, c := range []Point{{-wide / 2, -deep / 2}, {wide / 2, -deep / 2}, {wide / 2, deep / 2}, {-wide / 2, deep / 2}} {
			bed = append(bed, geo.Turned(at[0], at[1], turn, c))
		}
		if !geo.Close(bed, a.Site.House, 1.5) {
			if far == 0 {
				return w
			}
			break
		}
	}
	on := a.ToEarth(at)
	n := geo.TileOf(on)
	e, so := tileOf(a).Steps(n)
	q := n.Frame(a.Turn).ToPlan(on)
	return Where{E: e, S: so, X: q[0], Z: q[1]}
}

// ---------- the ways in ----------

func (s *Service) drafts(mux *http.ServeMux) {
	own := func(path string, do accounts.Handler) {
		mux.Handle(path, s.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
			if err := s.mine(r.Context(), r.PathValue("id"), me.ID); err != nil {
				return err
			}
			return do(w, r, me)
		}))
	}
	tell := func(w http.ResponseWriter, r *http.Request, status int, id string) error {
		d, err := s.Draft(r.Context(), id)
		if err != nil {
			return err
		}
		return web.Answer(w, status, d)
	}
	mux.Handle("POST /api/drafts", s.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			From  string         `json:"from,omitzero"`
			Name  string         `json:"name,omitzero"`
			Craft jsontext.Value `json:"craft,omitzero"`
			Form  jsontext.Value `json:"form,omitzero"`
			// Begun is for a form that the Editor made: "new", or "shared" for a copy of the house that somebody lives in with its owner.
			Begun string `json:"begun,omitzero"`
		}
		if err := web.Read(w, r, 6*mb, &in); err != nil {
			return err
		}
		if n := len(slices.DeleteFunc([]bool{in.From != "", in.Craft != nil, in.Form != nil}, func(is bool) bool { return !is })); n != 1 {
			return web.Refuse(http.StatusBadRequest, "Send one of from, craft and form")
		}
		id, err := s.begin(r.Context(), me.ID, in.From, in.Name, in.Craft, in.Form, origin{begun: in.Begun})
		if err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.World)
		d, err := s.Draft(r.Context(), id)
		if err != nil {
			return err
		}
		if in.Form != nil {
			inside, err := s.Inside.Furniture(r.Context(), id)
			if err != nil {
				return err
			}
			if d.Missing, err = content.Missing(d.Plan, inside); err != nil {
				return err
			}
		}
		return web.Answer(w, http.StatusCreated, d)
	}))
	// which of one's homes fit on one's land
	mux.Handle("GET /api/drafts/fits", s.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		all, err := s.fits(r.Context(), me.ID)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	}))
	own("GET /api/drafts/{id}", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		return tell(w, r, http.StatusOK, r.PathValue("id"))
	})
	// saves over the revision that somebody has seen, and refuses when another window was first
	own("PUT /api/drafts/{id}", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		var e edit
		if err := web.Read(w, r, 8*mb, &e); err != nil {
			return err
		}
		if e.Revision == nil {
			return web.Refuse(http.StatusBadRequest, "revision is missing")
		}
		if err := s.write(r.Context(), r.PathValue("id"), e); err != nil {
			return err
		}
		if e.Craft == nil && e.Form == nil { // whoever builds saves all the time
			s.live.Changed(r.Context(), live.World)
		}
		return web.Answer(w, http.StatusOK, map[string]int{"revision": *e.Revision + 1})
	})
	own("GET /api/drafts/{id}/home", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		c, on, err := s.tryOn(r.Context(), me.ID, r.PathValue("id"))
		if err != nil {
			return err
		}
		if !c.to.left.none() {
			if c.Plan, err = c.to.left.off(on.Plan); err != nil {
				return err
			}
		}
		return web.Answer(w, http.StatusOK, c)
	})
	own("POST /api/drafts/{id}/home", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			Revision int `json:"revision"`
		}
		if err := web.Read(w, r, 1024, &in); err != nil {
			return err
		}
		if err := s.MakeHome(r.Context(), me.ID, r.PathValue("id"), in.Revision); err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.World, live.People, live.Layouts)
		return web.Done(w)
	})
	own("GET /api/drafts/{id}/versions", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		all, err := s.versions(r.Context(), r.PathValue("id"))
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, all)
	})
	own("POST /api/drafts/{id}/versions", func(w http.ResponseWriter, r *http.Request, _ *accounts.Player) error {
		if err := s.db.Do(r.Context(), func(ctx context.Context) error { return s.keep(ctx, r.PathValue("id"), "Kept by you", false) }); err != nil {
			return err
		}
		return web.Done(w)
	})
	own("POST /api/drafts/{id}/versions/{n}", func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		var in struct {
			Revision int `json:"revision"`
		}
		if err := web.Read(w, r, 1024, &in); err != nil {
			return err
		}
		n, err := strconv.Atoi(r.PathValue("n"))
		if err != nil {
			return web.Refuse(http.StatusNotFound, "No such version")
		}
		if err := s.restore(r.Context(), me.ID, r.PathValue("id"), n, &in.Revision); err != nil {
			return err
		}
		s.live.Changed(r.Context(), live.World, live.Layouts)
		return tell(w, r, http.StatusOK, r.PathValue("id"))
	})
}

// untouched says whether a home is a starter that nobody ever did anything to: there is another one like it whenever somebody wants one.
func (s *Service) untouched(ctx context.Context, id string) (bool, error) {
	var is bool
	if err := s.db.Q(ctx).QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM world.blueprints b WHERE id = $1 AND open AND NOT data ? 'craft' AND revision = 1 AND NOT EXISTS (SELECT 1 FROM world.versions WHERE blueprint = b.id) AND NOT EXISTS (SELECT 1 FROM world.blueprints WHERE based = b.id))", id).Scan(&is); err != nil || !is {
		return false, err
	}
	in, err := s.Inside.Furnished(ctx, id)
	return !in, err
}
