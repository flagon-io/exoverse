package maps

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/web"
)

// Where the things around the earth are, as radar saw them last: from CelesTrak, which hands out what the people who watch the sky
// publish. One copy is kept for everybody who plays here, and asked for again only after some hours, as they ask one to. All they get
// to know is which lists we want.

// Orbit is the time, and then the numbers that make an orbit: turns a day, how far from round, how tilted, and so on. See
// src/rules/space/orbiters.ts.
type Orbit [8]float64

// named: whom to look for in a list. most: how many of the others to pass on.
type list struct {
	name, ask string
	good      time.Duration
	named     map[int]string
	most      int
}

var lists = []list{
	{"stations", "GROUP=stations", 3 * time.Hour, map[int]string{25544: "iss", 48274: "tiangong"}, 0},
	{"hubble", "CATNR=20580", 6 * time.Hour, map[int]string{20580: "hubble"}, 0},
	{"chandra", "CATNR=25867", 12 * time.Hour, map[int]string{25867: "chandra"}, 0},
	{"gps", "GROUP=gps-ops", 12 * time.Hour, nil, 40},
	{"starlink", "GROUP=starlink", 24 * time.Hour, nil, 1100},
}

type named struct {
	id string
	Orbit
}

func (n named) MarshalJSON() ([]byte, error) { return json.Marshal([]any{n.id, n.Orbit}) }
func (n *named) UnmarshalJSON(raw []byte) error {
	var pair [2]jsontext.Value
	if err := json.Unmarshal(raw, &pair); err != nil {
		return err
	}
	return errors.Join(json.Unmarshal(pair[0], &n.id), json.Unmarshal(pair[1], &n.Orbit))
}

type orbitList struct {
	Named []named `json:"named"`
	Rest  []Orbit `json:"rest"`
}

// Orbits is what a page gets: the ones with a name, and the two swarms.
type Orbits struct {
	Named    map[string]Orbit `json:"named"`
	GPS      []Orbit          `json:"gps"`
	Starlink []Orbit          `json:"starlink"`
}

type tracked struct {
	Number jsontext.Value `json:"NORAD_CAT_ID"` // a number, or one in quotes
	Epoch  string         `json:"EPOCH"`
	Motion *float64       `json:"MEAN_MOTION"`
	Out    *float64       `json:"ECCENTRICITY"`
	Tilt   *float64       `json:"INCLINATION"`
	Node   *float64       `json:"RA_OF_ASC_NODE"`
	Close  *float64       `json:"ARG_OF_PERICENTER"`
	Where  *float64       `json:"MEAN_ANOMALY"`
	Drag   *float64       `json:"MEAN_MOTION_DOT"`
}

// noon of the first day of 2000, from which days are counted. See daysAt in src/rules/space/planets.ts.
var noon = time.Date(2000, 1, 1, 12, 0, 0, 0, time.UTC)

// orbit has the numbers in the order we have them in. Nothing for what can't be right. The time is that of Greenwich, and doesn't say so.
func (t tracked) orbit() (Orbit, bool) {
	at, err := time.Parse("2006-01-02T15:04:05.999999999Z", strings.TrimSuffix(t.Epoch, "Z")+"Z")
	if err != nil {
		return Orbit{}, false
	}
	o := Orbit{float64(at.UnixMilli()-noon.UnixMilli()) / 86_400_000}
	for i, v := range []*float64{t.Motion, t.Out, t.Tilt, t.Node, t.Close, t.Where, t.Drag} {
		if v == nil {
			return Orbit{}, false
		}
		o[i+1] = *v
	}
	return o, o[1] >= 0.1 && o[1] <= 18 && o[2] >= 0 && o[2] <= 0.95
}

// some is not more than that many of a list, from all over it.
func some[V any](all []V, most int) []V {
	if len(all) <= most {
		return all
	}
	out := make([]V, most)
	for i := range out {
		out[i] = all[i*len(all)/most]
	}
	return out
}

func (m *Maps) orbitsIn(l list) *orbitList {
	got, _ := m.orbits.get(l.name, func() (*orbitList, error) {
		file := m.path("orbits", l.name+".json")
		old, _ := loadJSON[*orbitList](m, file)
		if old == nil {
			old = &orbitList{}
		}
		if i, err := m.files.About(file); err == nil && time.Since(i.When) < l.good {
			return old, nil
		}
		// nor is somebody who doesn't answer asked again right away
		if last, ok := m.tried.Load(l.name); ok && time.Since(last.(time.Time)) < time.Hour {
			return old, nil
		}
		m.tried.Store(l.name, time.Now())
		fresh, err := m.fetchOrbits(l)
		if err == nil {
			err = m.saveJSON(file, fresh)
		}
		if err != nil {
			m.log.Warn("no fresh orbits", "of", l.name, "error", web.Kind(err))
			return old, nil
		}
		return fresh, nil
	})
	return got
}
func (m *Maps) fetchOrbits(l list) (*orbitList, error) {
	raw, err := m.get("the watch of the sky", m.cfg.Orbits+"?"+l.ask+"&FORMAT=json", 45*time.Second, 64*mb)
	if err != nil {
		return nil, err
	}
	return readOrbits(raw, l)
}
func readOrbits(raw []byte, l list) (*orbitList, error) {
	var each []jsontext.Value
	if err := json.Unmarshal(raw, &each); err != nil {
		return nil, web.Broke("that is no list", err)
	}
	out := &orbitList{Named: []named{}, Rest: []Orbit{}}
	var all []Orbit
	for _, one := range each {
		var t tracked
		if json.Unmarshal(one, &t) != nil {
			continue
		}
		o, ok := t.orbit()
		if !ok {
			continue
		}
		all = append(all, o)
		if n, err := strconv.Atoi(strings.Trim(string(t.Number), `"`)); err == nil && l.named[n] != "" {
			out.Named = append(out.Named, named{l.named[n], o})
		}
	}
	if len(all) == 0 {
		return nil, web.Broke("nothing in it", nil)
	}
	out.Rest = append(out.Rest, some(all, l.most)...)
	return out, nil
}

// OrbitsNow is where all of them are.
func (m *Maps) OrbitsNow() Orbits {
	got := make([]*orbitList, len(lists))
	var wait sync.WaitGroup
	for i, l := range lists {
		wait.Go(func() { got[i] = m.orbitsIn(l) })
	}
	wait.Wait()
	out := Orbits{Named: map[string]Orbit{}, GPS: []Orbit{}, Starlink: []Orbit{}}
	for _, g := range got {
		for _, n := range g.Named {
			out.Named[n.id] = n.Orbit
		}
	}
	out.GPS = append(out.GPS, got[3].Rest...)
	out.Starlink = append(out.Starlink, got[4].Rest...)
	return out
}
