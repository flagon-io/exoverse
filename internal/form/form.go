// Package form is a home as somebody edits it, `exoverse-home`, and the blueprint that the game draws of it. Walls share corners, openings
// belong to a wall, and a room is a spot with a name. docs/bring-your-home.md has the why, and web/play/src/rules/home/form.ts every field.
// The browser builds the same to show it at once; the server decides. A test holds the two against each other.
package form

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"slices"
	"strings"

	"github.com/flagon-io/exoverse/internal/content"
)

type Level struct {
	ID       string  `json:"id"`
	Name     string  `json:"name,omitzero"`
	Floor    float64 `json:"floor"`
	Height   float64 `json:"height"`
	Basement bool    `json:"basement,omitzero"`
}
type Wall struct {
	ID    string     `json:"id"`
	Level string     `json:"level"`
	Path  []string   `json:"path"`
	Thick float64    `json:"thick"`
	High  float64    `json:"high,omitzero"`
	Short [2]float64 `json:"short,omitzero"`
	Left  *Skin      `json:"left,omitzero"`
	Right *Skin      `json:"right,omitzero"`
}

// Skin is what one side of a wall is painted and made of, if not like the rest.
type Skin struct {
	Color string `json:"color,omitzero"`
	Made  string `json:"made,omitzero"`
}
type Line struct {
	ID    string   `json:"id"`
	Level string   `json:"level"`
	Path  []string `json:"path"`
}
type Leaf struct {
	Name  string   `json:"name"`
	Hinge string   `json:"hinge"`
	Swing string   `json:"swing"`
	Open  *float64 `json:"open,omitzero"`
	Shut  *bool    `json:"shut,omitzero"`
	// It looks like any other, and doesn't open.
	Jammed bool     `json:"jammed,omitzero"`
	Inset  *float64 `json:"inset,omitzero"`
	Off    float64  `json:"off,omitzero"`
	Width  *float64 `json:"width,omitzero"`
	Up     *float64 `json:"up,omitzero"`
}
type Shape struct {
	Thick  float64   `json:"thick"`
	Around []Point   `json:"around"`
	Panes  [][]Point `json:"panes"`
}
type Opening struct {
	ID    string   `json:"id"`
	Wall  string   `json:"wall"`
	At    float64  `json:"at"`
	Width float64  `json:"width"`
	Kind  string   `json:"kind"`
	Sill  *float64 `json:"sill,omitzero"`
	Head  *float64 `json:"head,omitzero"`
	Doors []Leaf   `json:"doors,omitzero"`
	Shape *Shape   `json:"shape,omitzero"`
	Porch *Porch   `json:"porch,omitzero"`
}

// Porch is what stands in front of a door. porches.go has what is usual for each kind.
type Porch struct {
	Kind  string   `json:"kind"`
	Width *float64 `json:"width,omitzero"`
	Depth *float64 `json:"depth,omitzero"`
	Shift float64  `json:"shift,omitzero"`
	Down  string   `json:"down,omitzero"`
	Rails *bool    `json:"rails,omitzero"`
	Roof  *bool    `json:"roof,omitzero"`
	Top   string   `json:"top,omitzero"`
	Made  string   `json:"made,omitzero"`
}

// Trim is boards on the outside of a building.
type Trim struct {
	Corners bool   `json:"corners,omitzero"`
	Windows string `json:"windows,omitzero"`
	Foot    bool   `json:"foot,omitzero"`
	Band    bool   `json:"band,omitzero"`
}
type Room struct {
	ID      string         `json:"id"`
	Level   string         `json:"level"`
	At      Point          `json:"at"`
	Name    string         `json:"name,omitzero"`
	Finish  string         `json:"finish,omitzero"`
	Floor   float64        `json:"floor,omitzero"`
	Height  *float64       `json:"height,omitzero"`
	Paint   string         `json:"paint,omitzero"`
	Foot    jsontext.Value `json:"foot,omitzero"`
	Outline []Point        `json:"outline,omitzero"`
	Under   []Point        `json:"under,omitzero"`
}
type Stairs struct {
	ID     string   `json:"id"`
	Level  string   `json:"level"`
	To     string   `json:"to"`
	At     Point    `json:"at"`
	Turn   float64  `json:"turn"`
	Length float64  `json:"length"`
	Width  float64  `json:"width"`
	Steps  int      `json:"steps"`
	Low    float64  `json:"low,omitzero"`
	High   *float64 `json:"high,omitzero"`
	Open   bool     `json:"open,omitzero"`
	Rails  bool     `json:"rails,omitzero"`
	Bend   *Bend    `json:"bend,omitzero"`
	over   []Point
}
type Roof struct {
	ID      string         `json:"id"`
	Name    string         `json:"name,omitzero"`
	Level   string         `json:"level"`
	Kind    string         `json:"kind"`
	Corners []string       `json:"corners,omitzero"`
	Pitch   float64        `json:"pitch,omitzero"`
	Ridge   string         `json:"ridge,omitzero"`
	Eave    jsontext.Value `json:"eave,omitzero"`
	Up      *float64       `json:"up,omitzero"`
	Gables  jsontext.Value `json:"gables,omitzero"`
	Faces   []face         `json:"faces,omitzero"`
	Last    []face         `json:"last,omitzero"`
	Falls   string         `json:"falls,omitzero"`
	Meets   bool           `json:"meets,omitzero"`
	Gutters bool           `json:"gutters,omitzero"`
	Color   string         `json:"color,omitzero"`
	Made    string         `json:"made,omitzero"`
	On      []hung         `json:"on,omitzero"`
}
type Building struct {
	ID    string  `json:"id"`
	Name  string  `json:"name,omitzero"`
	At    Point   `json:"at"`
	Turn  float64 `json:"turn"`
	Usual struct {
		Sill float64 `json:"sill"`
		Head float64 `json:"head"`
		Door float64 `json:"door"`
	} `json:"usual"`
	Levels   []Level          `json:"levels"`
	Corners  map[string]Point `json:"corners"`
	Walls    []Wall           `json:"walls"`
	Lines    []Line           `json:"lines"`
	Openings []Opening        `json:"openings"`
	Rooms    []Room           `json:"rooms"`
	Stairs   []Stairs         `json:"stairs"`
	Roofs    []Roof           `json:"roofs"`
	Trim     *Trim            `json:"trim,omitzero"`
}
type Thing struct {
	Level string     `json:"level"`
	Kind  string     `json:"kind"`
	At    Point      `json:"at"`
	Size  [3]float64 `json:"size"`
	Turn  float64    `json:"turn"`
	Up    float64    `json:"up,omitzero"`
	Part  string     `json:"part"`
}
type Deck struct {
	Outline []Point  `json:"outline"`
	Height  float64  `json:"height"`
	Under   *float64 `json:"under,omitzero"`
	Made    string   `json:"made,omitzero"`
}
type Steps struct {
	Outline []Point `json:"outline"`
	Up      string  `json:"up"`
	Count   int     `json:"count"`
	Low     float64 `json:"low"`
	High    float64 `json:"high"`
}
type Post struct {
	At   Point   `json:"at"`
	Low  float64 `json:"low"`
	High float64 `json:"high"`
	Tone string  `json:"tone,omitzero"`
}
type Rail struct {
	Level string  `json:"level"`
	From  Point   `json:"from"`
	To    Point   `json:"to"`
	Low   float64 `json:"low"`
	High  float64 `json:"high"`
	Climb float64 `json:"climb"`
	Half  float64 `json:"half"`
}
type Solid struct {
	Level   string  `json:"level,omitzero"`
	Kind    string  `json:"kind"`
	Outline []Point `json:"outline"`
	Low     float64 `json:"low"`
	High    float64 `json:"high"`
}
type Site struct {
	Plants []struct {
		Kind   string  `json:"kind"`
		At     Point   `json:"at"`
		Radius float64 `json:"radius"`
	} `json:"plants"`
	Fences [][]Point `json:"fences"`
	Gates  []struct {
		From  Point  `json:"from"`
		To    Point  `json:"to"`
		Swing string `json:"swing,omitzero"`
	} `json:"gates"`
	Solids []Solid `json:"solids"`
	Ground *[]struct {
		Kind    string  `json:"kind"`
		Outline []Point `json:"outline"`
	} `json:"ground,omitzero"`
	House    []Point `json:"house,omitzero"`
	Shed     []Point `json:"shed,omitzero"`
	Planned  []Point `json:"planned,omitzero"`
	ShedDoor any     `json:"shed_door,omitzero"`
	Lot      any     `json:"lot,omitzero"`
	Sidewalk any     `json:"sidewalk,omitzero"`
	Apron    any     `json:"apron,omitzero"`
	Mailbox  any     `json:"mailbox,omitzero"`
	Walks    *[]Walk `json:"walks,omitzero"`
	Fencing  []Fence `json:"fencing,omitzero"`
}

// Fence is a fence or a hedge that somebody drew, with its gates. What stands there is worked out by the browser.
type Fence struct {
	ID    string  `json:"id"`
	Kind  string  `json:"kind"`
	Path  []Point `json:"path"`
	High  float64 `json:"high,omitzero"`
	Color string  `json:"color,omitzero"`
	Gates []struct {
		ID    string  `json:"id"`
		At    float64 `json:"at"`
		Width float64 `json:"width"`
		Gap   bool    `json:"gap,omitzero"`
		Swing string  `json:"swing,omitzero"`
	} `json:"gates,omitzero"`
}

// Walk is a way to a door. The browser knows what it looks like; here it only has to hang on something that is there.
type Walk struct {
	ID    string         `json:"id"`
	Path  []Point        `json:"path"`
	Width float64        `json:"width"`
	Made  string         `json:"made"`
	Edge  string         `json:"edge,omitzero"`
	Round *float64       `json:"round,omitzero"`
	Color string         `json:"color,omitzero"`
	From  jsontext.Value `json:"from,omitzero"`
	To    jsontext.Value `json:"to,omitzero"`
}

// Model is what one sees of a home from outside, by its fingerprint, and where that stands on the plan. GLB is the model itself, and only
// in a file.
type Model struct {
	ID   string      `json:"id,omitzero"`
	GLB  []byte      `json:"glb,omitzero"`
	At   *[3]float64 `json:"at,omitzero"`
	Turn *float64    `json:"turn,omitzero"`
}

// Form is a home that can be edited.
type Form struct {
	Name      string         `json:"name"`
	Buildings []Building     `json:"buildings"`
	Colors    map[string]any `json:"colors,omitzero"`
	// Model is a 3D model as the outside of the home. Whoever takes in a file keeps the model itself, and leaves its fingerprint.
	Model   *Model           `json:"model,omitzero"`
	Things  []Thing          `json:"things"`
	Devices []map[string]any `json:"devices"`
	Gone    [][3]any         `json:"gone,omitzero"`
	Decks   []Deck           `json:"decks"`
	Steps   []Steps          `json:"steps"`
	Posts   []Post           `json:"posts"`
	Rails   []Rail           `json:"rails"`
	Solids  []Solid          `json:"solids"`
	Site    Site             `json:"site"`
	Start   struct {
		At   Point   `json:"at"`
		Turn float64 `json:"turn"`
	} `json:"start"`
	Page []float64 `json:"page,omitzero"`
	// Address is the lot it is meant for. It is only in a file: whoever takes one in keeps it next to the home, for its owner alone.
	Address string `json:"address,omitzero"`
	// Furniture is a layout. Whoever takes in a file puts it with those of the home, and off the form.
	Furniture jsontext.Value `json:"furniture,omitzero"`
	Kept      struct {
		House  map[string]any            `json:"house,omitzero"`
		Site   map[string]any            `json:"site,omitzero"`
		Floors map[string]map[string]any `json:"floors,omitzero"`
	} `json:"kept,omitzero"`
}

var errNoHome = errors.New("this is not a home: it has to say “format”: “exoverse-home”")

// Read checks what came in, and reads it.
func Read(raw []byte) (*Form, error) {
	var is struct {
		Format any `json:"format"`
	}
	if err := json.Unmarshal(raw, &is); err == nil && is.Format != "exoverse-home" {
		return nil, errNoHome
	}
	if err := content.Check("form", raw); err != nil {
		return nil, err
	}
	f := &Form{}
	if err := json.Unmarshal(raw, f); err != nil {
		return nil, err
	}
	if f.Name = strings.TrimSpace(f.Name); f.Name == "" {
		return nil, fmt.Errorf("name: a home needs one")
	}
	return f, f.broken()
}

// broken says what makes a file no home at all: names that nothing has, or that two things have.
func (f *Form) broken() error {
	levels := map[string]bool{}
	for _, b := range f.Buildings {
		own, ids, used := map[string]bool{}, map[string]bool{}, map[string]string{}
		for i, l := range b.Levels {
			if levels[l.ID] {
				return fmt.Errorf("two levels are called %s", l.ID)
			}
			levels[l.ID], own[l.ID] = true, true
			if i > 0 && l.Basement {
				return fmt.Errorf("%s: only the lowest level can be a basement", b.ID)
			}
		}
		named := func(id string) error {
			if ids[id] {
				return fmt.Errorf("two things are called %s", id)
			}
			ids[id] = true
			return nil
		}
		on := func(id, level string) error {
			if !own[level] {
				return fmt.Errorf("%s is on %s, and there is no such level", id, level)
			}
			return named(id)
		}
		path := func(id, level string, corners []string) error {
			if err := on(id, level); err != nil {
				return err
			}
			for _, c := range corners {
				if _, ok := b.Corners[c]; !ok {
					return fmt.Errorf("%s goes to the corner %s, and there is none", id, c)
				}
				if is, ok := used[c]; ok && is != level {
					return fmt.Errorf("the corner %s is on two levels", c)
				}
				used[c] = level
			}
			return nil
		}
		for _, o := range b.Walls {
			if err := path(o.ID, o.Level, o.Path); err != nil {
				return err
			}
		}
		for _, o := range b.Openings {
			if !slices.ContainsFunc(b.Walls, func(w Wall) bool { return w.ID == o.Wall }) {
				return fmt.Errorf("%s is in %s, and there is no such wall", o.ID, o.Wall)
			}
		}
		for _, o := range b.Lines {
			if err := path(o.ID, o.Level, o.Path); err != nil {
				return err
			}
		}
		for _, o := range b.Openings {
			if err := named(o.ID); err != nil {
				return err
			}
		}
		for _, o := range b.Rooms {
			if err := on(o.ID, o.Level); err != nil {
				return err
			}
		}
		for _, o := range b.Stairs {
			if err := on(o.ID, o.Level); err != nil {
				return err
			}
			if !own[o.To] {
				return fmt.Errorf("%s goes to %s, and there is no such level", o.ID, o.To)
			}
		}
		for _, o := range b.Roofs {
			if err := on(o.ID, o.Level); err != nil {
				return err
			}
			for _, u := range o.On {
				if err := named(u.ID); err != nil {
					return err
				}
			}
			if o.Kind == "faces" && len(o.Faces) == 0 {
				return fmt.Errorf("%s has no shape", o.ID)
			}
			for _, c := range o.Corners {
				if _, ok := b.Corners[c]; !ok {
					return fmt.Errorf("%s goes to the corner %s, and there is none", o.ID, c)
				}
			}
		}
	}
	there := func(level string) error {
		if !levels[level] {
			return fmt.Errorf("something is on %s, and there is no such level", level)
		}
		return nil
	}
	var all []string
	for _, o := range f.Things {
		all = append(all, o.Level)
	}
	for _, o := range f.Devices {
		all = append(all, o["level"].(string))
	}
	for _, o := range f.Rails {
		all = append(all, o.Level)
	}
	for _, o := range f.Solids {
		all = append(all, o.Level)
	}
	for _, o := range f.Gone {
		all = append(all, o[0].(string))
	}
	for _, l := range all {
		if err := there(l); err != nil {
			return err
		}
	}
	fences := map[string]bool{}
	for _, o := range f.Site.Fencing {
		if fences[o.ID] {
			return fmt.Errorf("two fences are called %s", o.ID)
		}
		fences[o.ID] = true
		gates := map[string]bool{}
		for _, g := range o.Gates {
			if gates[g.ID] {
				return fmt.Errorf("two gates of %s are called the same", o.ID)
			}
			gates[g.ID] = true
		}
	}
	return f.lost()
}

// lost says which walk hangs on something that isn't there.
func (f *Form) lost() error {
	if f.Site.Walks == nil {
		return nil
	}
	doors, ids := map[string]bool{}, map[string]bool{}
	for _, b := range f.Buildings {
		for _, o := range b.Openings {
			for _, d := range o.Doors {
				doors[d.Name] = true
			}
		}
	}
	for _, w := range *f.Site.Walks {
		if ids[w.ID] {
			return fmt.Errorf("two walks are called %s", w.ID)
		}
		ids[w.ID] = true
		for _, end := range []jsontext.Value{w.From, w.To} {
			if end.Kind() != '{' {
				continue
			}
			var on struct {
				Door string `json:"door"`
				Gate int    `json:"gate"`
			}
			if err := json.Unmarshal(end, &on); err != nil {
				return err
			}
			if on.Door != "" && !doors[on.Door] {
				return fmt.Errorf("%s goes to %s, and there is no such door", w.ID, on.Door)
			}
			if on.Door == "" && on.Gate >= len(f.Site.Gates) {
				return fmt.Errorf("%s goes to gate %d, and there is no such gate", w.ID, on.Gate)
			}
		}
	}
	return nil
}
