// Package saved is what a saved world looks like in its file, so that every module can write down its own part and read it again. What
// is JSON in the database is text in there.
package saved

import (
	"encoding/json/jsontext"
	"errors"
	"fmt"
	"time"
)

const (
	House   = "world"
	Version = 1
)

type World struct {
	House      string      `json:"house"`
	Version    int         `json:"version"`
	Saved      string      `json:"saved"`
	Accounts   []Account   `json:"accounts"`
	Claims     []Claim     `json:"claims"`
	Blueprints []Blueprint `json:"blueprints"`
	Homes      []Home      `json:"homes"`
	Versions   []Earlier   `json:"versions"`
	Housemates []Housemate `json:"housemates"`
	Friends    []Pair      `json:"friends"`
	Blocks     []Pair      `json:"blocks"`
	Keys       []Pair      `json:"keys"`
	Layouts    []Layout    `json:"layouts"`
	Labs       []Lab       `json:"labs"`
	Goods      []Good      `json:"goods"`
	Outposts   []Outpost   `json:"outposts"`
	Finds      []Find      `json:"finds"`
}
type Account struct {
	ID    string  `json:"id"`
	Name  string  `json:"name"`
	Looks *string `json:"looks"`
	Host  int     `json:"host"`
	Home  *string `json:"home"`
	Kept  string  `json:"kept"`
	// Story is how far they are, and nothing for whoever hasn't begun.
	Story   *string `json:"story"`
	Created int64   `json:"created_at"`
}
type Claim struct {
	Plot    string `json:"plot"`
	Tile    string `json:"tile"`
	Outline string `json:"outline"`
	Account string `json:"account"`
	Created int64  `json:"created_at"`
}
type Blueprint struct {
	ID      string   `json:"id"`
	Name    string   `json:"name"`
	Data    string   `json:"data"`
	Tile    *string  `json:"tile"`
	X       *float64 `json:"x"`
	Z       *float64 `json:"z"`
	Turn    *float64 `json:"turn"`
	Account *string  `json:"account"`
	Created int64    `json:"created_at"`
	Open    bool     `json:"open,omitzero"`
	// What the Editor knows about it: see the columns of world.blueprints.
	Whole    *string  `json:"whole,omitzero"`
	Off      []string `json:"off,omitempty"`
	Ahead    *string  `json:"ahead,omitzero"`
	AheadOff []string `json:"ahead_off,omitzero"`
	Revision int      `json:"revision"`
	Built    int      `json:"built,omitzero"`
	Stood    *string  `json:"stood,omitzero"`
	Based    *string  `json:"based,omitzero"`
	Updated  int64    `json:"updated_at"`
	// AheadWhole is what waits without anything taken off.
	AheadWhole *string `json:"ahead_whole,omitzero"`
	// AheadInside is how it will be furnished then.
	AheadInside *string `json:"ahead_inside,omitzero"`
	// Spared is what of its yard has no room where it stands.
	Spared *string `json:"spared,omitzero"`
	// Builder is who built it.
	Builder *string `json:"builder,omitzero"`
	// Credit is whose work it is.
	Credit string `json:"credit"`
	// Came is what costs money and came with it, and how many of each.
	Came string `json:"came"`
	// Address is the lot its owner means it for.
	Address string `json:"address,omitzero"`
}

// Good is something for a home that somebody has bought, and how many of them.
type Good struct {
	Account string `json:"account"`
	Good    string `json:"good"`
	Many    int    `json:"many"`
	Created int64  `json:"created_at"`
}

// Earlier is what a home was once.
type Earlier struct {
	Blueprint string   `json:"blueprint"`
	N         int      `json:"n"`
	Note      string   `json:"note"`
	Data      string   `json:"data"`
	Off       []string `json:"off,omitempty"`
	Furniture *string  `json:"furniture,omitzero"`
	Created   int64    `json:"created_at"`
	Whole     *string  `json:"whole,omitzero"`
}

// Home is the blueprint that somebody lives in.
type Home struct {
	Account   string `json:"account"`
	Blueprint string `json:"blueprint"`
	Created   int64  `json:"created_at"`
}

// Housemate is somebody who lives in the home of somebody else. Aside is what they left at their own house.
type Housemate struct {
	Account string `json:"account"`
	Owner   string `json:"owner"`
	Aside   string `json:"aside"`
	Created int64  `json:"created_at"`
}

// Pair is something between two: they are friends, the first one blocked the second, or gave them a key.
type Pair struct {
	Of      string `json:"of"`
	To      string `json:"to"`
	Created int64  `json:"created_at"`
}
type Layout struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Data     string `json:"data"`
	Revision int    `json:"revision"`
	Account  string `json:"account"`
	Created  int64  `json:"created_at"`
	Updated  int64  `json:"updated_at"`
	// Home is the blueprint it is for, if it is for one. Chosen: that is furnished by it.
	Home   *string `json:"home"`
	Lab    bool    `json:"lab"`
	Chosen bool    `json:"chosen"`
}

// Lab is what somebody has changed about theirs.
type Lab struct {
	Account string `json:"account"`
	Data    string `json:"data"`
}
type Outpost struct {
	Site    string  `json:"site"`
	Body    string  `json:"body"`
	Lat     float64 `json:"lat"`
	Lon     float64 `json:"lon"`
	Name    string  `json:"name"`
	Account string  `json:"account"`
	Modules string  `json:"modules"`
	Created int64   `json:"created_at"`
	X       float64 `json:"x"`
	Z       float64 `json:"z"`
}
type Find struct {
	ID      string `json:"id"`
	Account string `json:"account"`
	Created int64  `json:"created_at"`
}

// Session is never in a file. Whoever is signed in stays so while another world is loaded.
type Session struct {
	ID, Hash, Name string
	Created, Seen  int64
	Account        string
}

// Check finds what belongs to somebody who isn't in it. The modules keep their things apart, so none of them would notice.
func (w *World) Check() error {
	here := map[string]bool{}
	for _, a := range w.Accounts {
		here[a.ID] = true
	}
	of := func(what, name string, who *string) error {
		if who == nil || here[*who] {
			return nil
		}
		return fmt.Errorf("%s %q belongs to nobody in it", what, name)
	}
	var errs []error
	for _, c := range w.Claims {
		errs = append(errs, of("the lot", c.Plot, &c.Account))
	}
	for _, b := range w.Blueprints {
		errs = append(errs, of("the house", b.Name, b.Account))
	}
	for _, l := range w.Layouts {
		errs = append(errs, of("the layout", l.Name, &l.Account))
	}
	plans := map[string]bool{}
	for _, b := range w.Blueprints {
		plans[b.ID] = true
	}
	for _, v := range w.Versions {
		if !plans[v.Blueprint] {
			errs = append(errs, fmt.Errorf("a version of %q, which is not in it", v.Blueprint))
		}
	}
	for _, l := range w.Labs {
		errs = append(errs, of("the lab", l.Account, &l.Account))
	}
	for _, o := range w.Outposts {
		errs = append(errs, of("the base", o.Name, &o.Account))
	}
	homes, mates := map[string]bool{}, map[string]bool{}
	for _, h := range w.Homes {
		errs = append(errs, of("the home", h.Blueprint, &h.Account))
		homes[h.Account] = true
	}
	for _, m := range w.Housemates {
		mates[m.Account] = true
	}
	for _, m := range w.Housemates {
		errs = append(errs, of("the place of a housemate", m.Account, &m.Account))
		if !homes[m.Owner] || mates[m.Owner] {
			errs = append(errs, fmt.Errorf("%q lives with somebody who has no home", m.Account))
		}
	}
	for what, all := range map[string][]Pair{"the friend": w.Friends, "the block": w.Blocks, "the key": w.Keys} {
		for _, p := range all {
			errs = append(errs, of(what, p.Of, &p.Of), of(what, p.To, &p.To))
		}
	}
	for _, f := range w.Finds {
		errs = append(errs, of("the find", f.ID, &f.Account))
	}
	return errors.Join(errs...)
}

// When is a time that was written down in milliseconds.
func When(ms int64) time.Time { return time.UnixMilli(ms) }

// Raw is JSON that was written down as text; nil stays nil.
func Raw(s *string) jsontext.Value {
	if s == nil {
		return nil
	}
	return jsontext.Value(*s)
}
