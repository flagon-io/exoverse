package content

import (
	"cmp"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"math"
	"slices"
	"strings"
)

// Need is what one step of the story looks for in somebody's home: see web/play/src/rules/home/needs.ts, which is where they are written down.
type Need struct {
	ID    string   `json:"id"`
	What  string   `json:"what"`
	Kinds []string `json:"kinds"`
	Many  int      `json:"many"`
	Once  []string `json:"once"` // several of one of these are one
	By    *struct {
		Kinds []string `json:"kinds"`
		Feet  float64  `json:"feet"`
	} `json:"by"`
	Or *struct {
		Kinds []string `json:"kinds"`
		To    []string `json:"to"`
		Feet  float64  `json:"feet"`
	} `json:"or"`
	How     string      `json:"how"` // stops, better or itself
	Steps   [][2]string `json:"steps"`
	Instead string      `json:"instead"`
	Add     string      `json:"add"`
}

// Lack is something that a home doesn't have, and the quest that stops there, or looks odd.
type Lack struct {
	ID    string
	Stops bool
	Quest string
	Say   string
}

type thing struct {
	kind    string
	x, y, z float64
	wide    float64
}

// Lacks is what a home doesn't have of all that the story needs, what stops it first. layout is how it is furnished, or nil. The
// browser says the same: needs.ts.
func Lacks(plan, layout jsontext.Value) ([]Lack, error) {
	all, err := furnished(plan, layout)
	if err != nil {
		return nil, err
	}
	rules := Get()
	short := func(n Need) bool {
		var some []thing
		for _, t := range all {
			if slices.Contains(n.Kinds, t.kind) && (!slices.Contains(n.Once, t.kind) || !slices.ContainsFunc(some, func(o thing) bool { return o.kind == t.kind })) {
				some = append(some, t)
			}
		}
		of := func(kinds []string) (out []thing) {
			for _, t := range all {
				if slices.Contains(kinds, t.kind) {
					out = append(out, t)
				}
			}
			return out
		}
		near := func(from, to []thing, feet float64) bool {
			return slices.ContainsFunc(from, func(t thing) bool {
				return slices.ContainsFunc(to, func(o thing) bool { return math.Hypot(t.x-o.x, t.z-o.z) < feet && math.Abs(t.y-o.y) < 4 })
			})
		}
		if n.By != nil {
			to := of(n.By.Kinds)
			return len(to) > 0 && !near(some, to, n.By.Feet)
		}
		if n.Or != nil && near(of(n.Or.Kinds), of(n.Or.To), n.Or.Feet) {
			return false
		}
		return len(some) < max(n.Many, 1)
	}
	type found struct {
		Lack
		add string
		at  int
	}
	var out []found
	for _, n := range rules.Needs {
		if n.How == "itself" || !short(n) {
			continue
		}
		at := slices.IndexFunc(rules.Quests, func(q Quest) bool { return q.ID == n.Steps[0][0] })
		l := Lack{ID: n.ID, Stops: n.How == "stops", Quest: rules.Quests[at].ID}
		if l.Stops {
			l.Say = fmt.Sprintf("Missing: %s. Without it the story stops at “%s”.", n.What, rules.Quests[at].Name)
		} else {
			at += 1000
			l.Say = fmt.Sprintf("Better with %s, for “%s”. %s.", n.What, rules.Quests[at-1000].Name, n.Instead)
		}
		out = append(out, found{l, n.Add, at})
	}
	slices.SortStableFunc(out, func(a, b found) int { return cmp.Compare(a.at, b.at) })
	var lacks []Lack
	for i, l := range out {
		// one fridge is enough for all that a fridge is asked for
		if l.add == "" || slices.IndexFunc(out, func(o found) bool { return o.add == l.add }) == i {
			lacks = append(lacks, l.Lack)
		}
	}
	return lacks, nil
}

// Missing is the same in words.
func Missing(plan, layout jsontext.Value) ([]string, error) {
	all, err := Lacks(plan, layout)
	var out []string
	for _, l := range all {
		out = append(out, l.Say)
	}
	return out, err
}

// furnished is everything that counts in a home: its furniture, devices and doors, and the beds in the yard.
func furnished(plan, layout jsontext.Value) ([]thing, error) {
	var p struct {
		Floors map[string]struct {
			Things  [][]any `json:"things"`
			Gone    [][]any `json:"gone"`
			Devices []struct {
				Kind string     `json:"kind"`
				At   [2]float64 `json:"at"`
				Y    float64    `json:"y"`
			} `json:"devices"`
			Doors []jsontext.Value `json:"doors"`
		} `json:"floors"`
		Site struct {
			Solids [][]jsontext.Value `json:"solids"`
		} `json:"site"`
	}
	if plan != nil {
		if err := json.Unmarshal(plan, &p); err != nil {
			return nil, err
		}
	}
	type spot struct {
		Kind string  `json:"kind"`
		X    float64 `json:"x"`
		Y    float64 `json:"y"`
		Z    float64 `json:"z"`
		W    float64 `json:"w"`
	}
	var l struct {
		Moved   map[string]spot `json:"moved"`
		Removed []string        `json:"removed"`
		Added   []spot          `json:"added"`
	}
	if layout != nil {
		if err := json.Unmarshal(layout, &l); err != nil {
			return nil, err
		}
	}
	var all []thing
	put := func(kind string, x, y, z, wide float64) {
		if strings.HasPrefix(kind, "garden ") {
			kind = "garden"
		}
		all = append(all, thing{kind, x, y, z, wide})
	}
	for name, f := range p.Floors {
		// a thing is known by its floor, its kind, and which one of that kind it is; those taken off the plan keep their number
		off, seen := map[string]bool{}, map[string]int{}
		for _, g := range f.Gone {
			off[fmt.Sprint(g[0], " ", g[1])] = true
		}
		for _, t := range f.Things {
			kind, _ := t[0].(string)
			for seen[kind]++; off[fmt.Sprint(kind, " ", seen[kind])]; {
				seen[kind]++
			}
			x, _ := t[1].(float64)
			z, _ := t[2].(float64)
			y, _ := t[6].(float64)
			key := fmt.Sprintf("%s.%s.%d", name, kind, seen[kind])
			if slices.Contains(l.Removed, key) {
				continue
			}
			if to, ok := l.Moved[key]; ok {
				x, y, z = to.X, to.Y, to.Z
			}
			w, _ := t[3].(float64)
			if to := l.Moved[key].W; to > 0 {
				w = to
			}
			put(kind, x, y, z, w)
		}
		for _, d := range f.Devices {
			put(d.Kind, d.At[0], d.Y, d.At[1], 0)
		}
		for range f.Doors {
			put("door", 0, 0, 0, 0)
		}
	}
	for _, t := range l.Added {
		put(t.Kind, t.X, t.Y, t.Z, t.W)
	}
	for _, s := range p.Site.Solids {
		if len(s) > 0 && string(s[0]) == `"bed"` {
			put("garden", 0, 0, 0, 0)
		}
	}
	return all, nil
}
