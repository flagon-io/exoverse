package homes

import (
	"context"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/calls"
	"github.com/flagon-io/exoverse/internal/geo"
)

// Meeting says where on a tile strangers can meet: in front of a landmark, a capitol or a Visitors' Bureau. All of it is in feet as the tile
// lies on the map, and all of it is what the server knows by itself.
type Meeting struct {
	// Known: everything that is needed was there. As long as it isn't, nothing here is anybody's to meet at.
	Known bool `json:"known"`
	// Rounds are circles, by their middle and how far they reach, and Areas are outlines.
	// Names are those of the landmarks that the rounds belong to, one each.
	Rounds [][3]float64  `json:"rounds,omitempty"`
	Names  []string      `json:"names,omitempty"`
	Areas  [][]geo.Point `json:"areas,omitempty"`
	// Lots are what somebody lives on, or could. They count for more than anything public around them.
	Lots [][]geo.Point `json:"lots,omitempty"`
}

// Public says whether a spot is one where strangers meet. Without an answer it is not. name is that of the landmark, and empty for a Visitors'
// Bureau: there is one for every town, so which one it is would say too much.
func (g *Meeting) Public(p geo.Point) (name string, is bool) {
	if g == nil || !g.Known {
		return "", false
	}
	on := func(q []geo.Point) bool { return geo.Inside(q, p) }
	i := slices.IndexFunc(g.Rounds, func(r [3]float64) bool { return geo.Dist(geo.Point{r[0], r[1]}, p) < r[2] })
	if i < 0 && !slices.ContainsFunc(g.Areas, on) || slices.ContainsFunc(g.Lots, on) {
		return "", false
	}
	if i >= 0 && i < len(g.Names) {
		name = g.Names[i]
	}
	return name, true
}

// Yard is the ground of a home: its lot, and its house if that reaches further.
type Yard struct {
	// Of is whose home it is. No page is told.
	Of       string        `json:"of"`
	On       geo.Tile      `json:"on"`
	Outlines [][]geo.Point `json:"outlines"`
	// Mine: whoever asked lives there.
	Mine bool `json:"mine,omitzero"`
}

// Holds says whether a spot is on it, by its tile on the map and the feet from the corner of that one.
func (y *Yard) Holds(t geo.Tile, p geo.Point) bool {
	e, s := y.On.Steps(t)
	if max(e, -e, s, -s) > 1 {
		return false
	}
	if t != y.On {
		p = y.On.Frame(0).ToPlan(t.Frame(0).ToEarth(p))
	}
	return slices.ContainsFunc(y.Outlines, func(q []geo.Point) bool { return geo.Inside(q, p) })
}

// Shared is who may know where who lives.
type Shared struct {
	// Sees are those whose home somebody may know: their own, their household, and whoever gave them a key. SeenBy are those who may know
	// theirs.
	Sees   []string `json:"sees"`
	SeenBy []string `json:"seenBy"`
	// Yards are the grounds of those homes.
	Yards []Yard `json:"yards"`
}

var (
	meeting = calls.Reading[geo.Tile, *Meeting]("homes.meeting").Within(60 * time.Second)
	shared  = calls.Reading[string, *Shared]("homes.shared")
)

// Meeting is where on a tile strangers can meet.
func (c *Client) Meeting(ctx context.Context, t geo.Tile) (*Meeting, error) {
	return calls.Ask(ctx, c.to, meeting, t)
}

// Shared is who may know where somebody lives, and whose home they may know.
func (c *Client) Shared(ctx context.Context, who string) (*Shared, error) {
	return calls.Ask(ctx, c.to, shared, who)
}
