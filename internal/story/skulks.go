package story

import "slices"

// Skulks are thought to be extinct. The same as in src/rules/people/skulks.ts.

// spied is how many a day can be looked in the eye.
const spied = 6

// Spied is where somebody saw one, on the last day that they did.
type Spied struct {
	Day   int64    `json:"day"`
	Spots []string `json:"spots"`
}

// spy is having seen one, behind something.
func (s Story) spy(spot string, now int64) (Story, bool) {
	next := Spied{Day: now / 86_400, Spots: []string{}}
	if s.Spied.Day == next.Day {
		next.Spots = slices.Clone(s.Spied.Spots)
	}
	if !s.Begun || !foundAt.MatchString(spot) || slices.Contains(next.Spots, spot) || len(next.Spots) >= spied {
		return s, false
	}
	next.Spots = append(next.Spots, spot)
	s.Spied, s.Tally = next, with(s.Tally, "skulks", s.Tally["skulks"]+1)
	return s, true
}
