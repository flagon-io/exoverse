package world

import (
	"cmp"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"math"
	"slices"

	"github.com/flagon-io/exoverse/internal/form"
	"github.com/flagon-io/exoverse/internal/geo"
)

// A house has to fit on its lot. A fence or a tree that doesn't is left out there, and is still in the home: it comes back on a lot with
// room for it.

// spared is what of a yard is left out where a home stands now.
type spared struct {
	// Bare: only the house was wanted there, and nothing of its yard, whether it had room or not.
	Bare bool `json:"bare,omitzero"`
	// Fences are the stretches of each, by its id: from and to, in feet along it.
	Fences map[string][][2]float64 `json:"fences,omitempty"`
	// Plants are the spots of those that are left out, by the list on the plan they are in.
	Plants map[string][]Point `json:"plants,omitempty"`
	// Beds are the middles of those that are left out, by what they are: border or garden.
	Beds map[string][]Point `json:"beds,omitempty"`
}

func (l *spared) none() bool {
	return l == nil || !l.Bare && len(l.Fences)+len(l.Plants)+len(l.Beds) == 0
}

const (
	stub = 3.0 // feet; a shorter piece of a fence by itself isn't one
	curb = 1.6 // beside a street: the gutter and its edge
	near = 6.0 // how far over the line something may be that is on it by nature, on top of how inexact the map is
)

// room is whether something out in the yard may stand at a spot.
func (g *ground) room(p Point) bool {
	if g.lot != nil && !geo.Inside(g.lot, p) && beyond(g.lot, p) > g.slack()+near {
		return false
	}
	for _, b := range g.others {
		if geo.Inside(b.Outline, p) {
			return false
		}
	}
	return true
}

// paved is whether a spot is on a street or a sidewalk, for a plan that stands somewhere. A lot ends before them. Where nobody knows the
// lot this is what keeps a fence off them. What leads up to a house is no matter, nor is a bridge.
func (g *ground) paved(plan *drawn, spot Spot) func(Point) bool {
	if g.lot != nil {
		return func(Point) bool { return false }
	}
	var all []Point
	for _, f := range plan.Site.Fencing {
		all = append(all, f.Path...)
	}
	for _, l := range plan.plants() {
		all = append(all, l...)
	}
	for _, b := range plan.beds() {
		all = append(append(all, b.corners...), b.at)
	}
	mid, far := geo.Middle(plan.Site.House), 0.0
	for _, p := range all {
		far = max(far, geo.Dist(mid, p))
	}
	type stretch struct {
		a, b Point
		half float64
	}
	var close []stretch
	mid = spot.Put(mid)
	for _, r := range g.all {
		half := r.Width / 2
		switch {
		case r.Over != nil || r.Kind == "lane" && r.Name == "":
			continue
		case r.Kind != "walk":
			half += curb
		}
		for i := 1; i < len(r.Line); i++ {
			a, b := r.Line[i-1], r.Line[i]
			if at, _ := geo.OnLine(a, b, mid); geo.Dist(at, mid) < far+half {
				close = append(close, stretch{a, b, half})
			}
		}
	}
	return func(p Point) bool {
		return slices.ContainsFunc(close, func(s stretch) bool {
			at, _ := geo.OnLine(s.a, s.b, p)
			return geo.Dist(at, p) < s.half
		})
	}
}

// spares is what of a yard has no room with the home at a spot.
func (g *ground) spares(plan *drawn, spot Spot) *spared {
	out := &spared{Fences: map[string][][2]float64{}, Plants: map[string][]Point{}, Beds: map[string][]Point{}}
	paved := g.paved(plan, spot)
	bad := func(p Point) bool { p = spot.Put(p); return g.bare || !g.room(p) || paved(p) }
	out.Bare = g.bare
	for _, f := range plan.Site.Fencing {
		if cut := taken(f, bad); len(cut) > 0 {
			out.Fences[f.ID] = cut
		}
	}
	for list, all := range plan.plants() {
		for _, p := range all {
			if bad(p) {
				out.Plants[list] = append(out.Plants[list], p)
			}
		}
	}
	for _, b := range plan.beds() {
		if slices.ContainsFunc(append(b.corners, b.at), bad) {
			out.Beds[b.kind] = append(out.Beds[b.kind], b.at)
		}
	}
	if out.none() {
		return nil
	}
	return out
}

func long(path []Point) (feet float64) {
	for i, p := range path[1:] {
		feet += geo.Dist(path[i], p)
	}
	return
}

// taken is where along a fence it can't stand. A gate goes as a whole, and so does what would be left of a fence as a stub.
func taken(f form.Fence, bad func(Point) bool) (out [][2]float64) {
	all := long(f.Path)
	add := func(from, to float64) {
		if n := len(out); n > 0 && from-out[n-1][1] < stub {
			out[n-1][1] = max(out[n-1][1], to)
			return
		}
		out = append(out, [2]float64{from, to})
	}
	at := 0.0
	fine := along(f.Path, 0.5)
	was := bad(fine[0])
	from := 0.0
	for i, p := range fine[1:] {
		next := at + geo.Dist(fine[i], p)
		if is := bad(p); is != was {
			if is {
				from = at
			} else {
				add(from, next)
			}
			was = is
		}
		at = next
	}
	if was {
		add(from, all)
	}
	if len(out) == 0 {
		return nil
	}
	for i := range out {
		for _, g := range f.Gates {
			if a, b := g.At-g.Width/2, g.At+g.Width/2; a < out[i][1] && b > out[i][0] {
				out[i] = [2]float64{min(a, out[i][0]), max(b, out[i][1])}
			}
		}
	}
	joined := out
	out = nil
	for _, c := range joined {
		add(c[0], c[1])
	}
	if out[0][0] < stub {
		out[0][0] = 0
	}
	if last := &out[len(out)-1]; last[1] > all-stub {
		last[1] = all
	}
	for i := range out {
		out[i] = [2]float64{math.Round(out[i][0]*100) / 100, math.Round(out[i][1]*100) / 100}
	}
	return out
}

// piece is the part of a line from so far along it to so far, with the corners it has there.
func piece(path []Point, from, to float64) (out []Point) {
	at := 0.0
	for i, b := range path[1:] {
		a := path[i]
		l := geo.Dist(a, b)
		if l == 0 {
			continue
		}
		if lo, hi := max(from, at), min(to, at+l); hi-lo > 0.01 {
			if len(out) == 0 {
				out = append(out, between(a, b, (lo-at)/l))
			}
			out = append(out, between(a, b, (hi-at)/l))
		}
		at += l
	}
	return
}

// left are the fences without what was taken out of them. The first piece of each is still called the same.
func (l *spared) left(all []form.Fence) []form.Fence {
	if l.none() {
		return all
	}
	out := []form.Fence{}
	for _, f := range all {
		cut, some := l.Fences[f.ID]
		if !some {
			out = append(out, f)
			continue
		}
		from, n := 0.0, 0
		for _, c := range append(slices.Clone(cut), [2]float64{math.Inf(1), 0}) {
			to := min(c[0], long(f.Path))
			if path := piece(f.Path, from, to); len(path) > 1 {
				part := f
				part.Path, part.Gates = path, nil
				if n++; n > 1 {
					part.ID = fmt.Sprintf("%s part %d", f.ID, n)
				}
				for _, g := range f.Gates {
					if g.At > from && g.At < to {
						g.At -= from
						part.Gates = append(part.Gates, g)
					}
				}
				out = append(out, part)
			}
			from = c[1]
		}
	}
	return out
}

// off is the plan of a home the way it stands there.
func (l *spared) off(raw jsontext.Value) (jsontext.Value, error) {
	if l.none() {
		return raw, nil
	}
	var all, site map[string]jsontext.Value
	if err := json.Unmarshal(raw, &all); err != nil {
		return nil, err
	}
	if err := json.Unmarshal(all["site"], &site); err != nil {
		return nil, err
	}
	set := func(m map[string]jsontext.Value, key string, v any) (err error) {
		m[key], err = json.Marshal(v)
		return
	}
	if len(l.Fences) > 0 {
		var fences []form.Fence
		if err := json.Unmarshal(site["fencing"], &fences); err != nil {
			return nil, err
		}
		if err := set(site, "fencing", l.left(fences)); err != nil {
			return nil, err
		}
	}
	for list, gone := range l.Plants {
		var plants [][]float64
		if err := json.Unmarshal(site[list], &plants); err != nil {
			return nil, err
		}
		plants = slices.DeleteFunc(plants, func(p []float64) bool {
			return len(p) > 1 && slices.Contains(gone, Point{p[0], p[1]})
		})
		if err := set(site, list, plants); err != nil {
			return nil, err
		}
	}
	if l.Bare {
		if err := unyard(site, set); err != nil {
			return nil, err
		}
	}
	if len(l.Beds) > 0 {
		if err := l.unbed(all, set); err != nil {
			return nil, err
		}
	}
	if err := set(all, "site", site); err != nil {
		return nil, err
	}
	return json.Marshal(all)
}

// unyard takes everything off a plan that lies around the house and was no fence, plant or bed by itself: the ground, the way to the street
// and what stands out there. What touches the house belongs to it, like a step.
func unyard(site map[string]jsontext.Value, set func(map[string]jsontext.Value, string, any) error) error {
	for _, key := range []string{"lot", "sidewalk", "apron", "grounds", "mailbox"} {
		delete(site, key)
	}
	for _, key := range []string{"fences", "gates", "swing"} {
		if site[key] != nil {
			site[key] = jsontext.Value("[]")
		}
	}
	if site["solids"] == nil {
		return nil
	}
	var house []Point
	var solids [][]jsontext.Value
	if err := cmp.Or(json.Unmarshal(site["house"], &house), json.Unmarshal(site["solids"], &solids)); err != nil {
		return err
	}
	stays := make([][]jsontext.Value, 0, len(solids))
	for _, o := range solids {
		var outline []Point
		if len(o) < 2 || json.Unmarshal(o[1], &outline) != nil {
			continue
		}
		if !slices.ContainsFunc(outline, func(p Point) bool { return !geo.Inside(house, p) && beyond(house, p) > 3 }) {
			stays = append(stays, o)
		}
	}
	return set(site, "solids", stays)
}

// unbed takes the beds off the main floor, and writes down which they were: whatever else stands there is still called the same.
func (l *spared) unbed(all map[string]jsontext.Value, set func(map[string]jsontext.Value, string, any) error) error {
	var floors, main map[string]jsontext.Value
	if err := json.Unmarshal(all["floors"], &floors); err != nil {
		return err
	}
	if err := json.Unmarshal(floors["main"], &main); err != nil {
		return err
	}
	var things [][]jsontext.Value
	if err := json.Unmarshal(main["things"], &things); err != nil {
		return err
	}
	type nth struct {
		kind string
		n    int
	}
	var off [][2]jsontext.Value
	if main["gone"] != nil {
		if err := json.Unmarshal(main["gone"], &off); err != nil {
			return err
		}
	}
	before := map[nth]bool{}
	for _, g := range off {
		var k nth
		if err := cmp.Or(json.Unmarshal(g[0], &k.kind), json.Unmarshal(g[1], &k.n)); err != nil {
			return err
		}
		before[k] = true
	}
	seen := map[string]int{}
	var err error
	things = slices.DeleteFunc(things, func(t []jsontext.Value) bool {
		b, ok := bedOf(t)
		if !ok {
			return false
		}
		for seen[b.kind]++; before[nth{b.kind, seen[b.kind]}]; seen[b.kind]++ {
		}
		if !slices.Contains(l.Beds[b.kind], b.at) {
			return false
		}
		kind, e := json.Marshal(b.kind)
		n, f := json.Marshal(seen[b.kind])
		err = cmp.Or(err, e, f)
		off = append(off, [2]jsontext.Value{kind, n})
		return true
	})
	return cmp.Or(err, set(main, "things", things), set(main, "gone", off), set(floors, "main", main), set(all, "floors", floors))
}

// say is what is left out, in words, and where around the house it would be.
func (l *spared) say(plan *drawn) []string {
	out := []string{}
	if l.none() {
		return out
	}
	low, high := plan.Site.House[0], plan.Site.House[0]
	for _, p := range plan.Site.House {
		low, high = Point{min(low[0], p[0]), min(low[1], p[1])}, Point{max(high[0], p[0]), max(high[1], p[1])}
	}
	side := func(p Point) string {
		ways := []struct {
			far  float64
			name string
		}{{low[1] - p[1], "at the back"}, {p[1] - high[1], "at the front"}, {low[0] - p[0], "on the left"}, {p[0] - high[0], "on the right"}}
		best := ways[0]
		for _, w := range ways[1:] {
			if w.far > best.far {
				best = w
			}
		}
		return best.name
	}
	sides := []string{"at the front", "at the back", "on the left", "on the right"}
	for _, kind := range []string{"fence", "hedge"} {
		feet := map[string]float64{}
		for _, f := range plan.Site.Fencing {
			if (f.Kind == "hedge") != (kind == "hedge") {
				continue
			}
			for _, c := range l.Fences[f.ID] {
				line := piece(f.Path, c[0], c[1])
				for i, b := range line[min(1, len(line)):] {
					feet[side(between(line[i], b, 0.5))] += geo.Dist(line[i], b)
				}
			}
		}
		for _, s := range sides {
			if feet[s] >= 0.5 {
				out = append(out, fmt.Sprintf("%.0f feet of the %s %s", math.Ceil(feet[s]), kind, s))
			}
		}
	}
	for _, k := range []struct{ list, one, more string }{{"border", "a flower bed", "flower beds"}, {"garden", "a raised bed", "raised beds"}, {"trees", "a tree", "trees"}, {"spruces", "a spruce", "spruces"}, {"shrubs", "a bush", "bushes"}, {"junipers", "a juniper", "junipers"}} {
		n := map[string]int{}
		for _, p := range slices.Concat(l.Plants[k.list], l.Beds[k.list]) {
			n[side(p)]++
		}
		for _, s := range sides {
			switch {
			case n[s] == 1:
				out = append(out, k.one+" "+s)
			case n[s] > 1:
				out = append(out, fmt.Sprintf("%d %s %s", n[s], k.more, s))
			}
		}
	}
	return out
}
