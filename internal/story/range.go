package story

import (
	"slices"
	"strings"

	"github.com/flagon-io/exoverse/internal/content"
)

// How far somebody can have got. Each engine has a ring, and behind it nothing of the story happens. The same as in src/rules/space/range.ts.

// ringOf is the ring that something with a name lies in. What nobody knows by name belongs to some star, or is no place out there at all.
func ringOf(on string) (ring int, known bool) {
	c := content.Get().Calling
	league, known := c.Of[on]
	if !known {
		league = "star"
	}
	return c.Rings[league], known
}

// reach is how far out they can have got by themselves: with the ship, or with a door of their own. -1 for whoever has neither.
func (s Story) reach() int {
	far := -1
	if s.Past("ship") {
		far = s.engine()
	}
	for ring, part := range content.Get().Calling.Doors {
		if slices.Contains(s.Kit, part) {
			far = max(far, ring+1)
		}
	}
	return far
}

// placed are the things one can only have done out there.
var placed = []string{"near", "sight", "eye", "real", "deep", "clear", "gap", "slow", "through"}

// reached says whether somebody could have got to where that happened. A friend may take them farther: they see it then, and the story waits.
func (s Story) reached(what string) bool {
	if slices.Contains(content.Get().Calling.Carried, what) {
		return true
	}
	if ring, is := content.Get().Calling.Far[what]; is {
		return ring <= s.reach()
	}
	verb, on, _ := strings.Cut(what, ":")
	if verb == "land" {
		i := slices.IndexFunc(content.Earth().Sites, func(o content.Site) bool { return o.ID == on })
		if i < 0 {
			return true
		}
		on = content.Earth().Sites[i].On
	} else if !slices.Contains(placed, verb) {
		return true
	} else {
		on = on[strings.LastIndex(on, ":")+1:]
	}
	ring, known := ringOf(on)
	return !known || ring <= s.reach()
}

// sails says whether their own ship can be there: where its engine goes, where it already is, and behind a black hole for whoever comes
// out again.
func (s Story) sails(on string) bool {
	ring, _ := ringOf(on)
	if ring <= s.engine() || slices.Contains(s.Kit, "lens") {
		return true
	}
	if s.Ship == nil {
		return false
	}
	now, _ := ringOf(s.Ship.At.On)
	return ring <= now
}
