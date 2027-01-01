package story

import (
	"fmt"
	"regexp"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/content"
)

// What a season has left lying around, and what comes of finding it. The same as in src/rules/season.

// Season is what somebody has found in the one it was last: how much in all, and where on that day.
type Season struct {
	Of    string   `json:"of"`
	All   int      `json:"all"`
	Day   int64    `json:"day"`
	Spots []string `json:"spots"`
}

// foundAt is a square of the world, and which of the finds in it.
var foundAt = regexp.MustCompile(`^-?\d{1,7} -?\d{1,7} [0-3]$`)

// during says which one of its kind it is on a day, by the year it began in.
func during(s content.Season, on time.Time) (string, bool) {
	today, from, to := int(on.Month())*100+on.Day(), s.From[0]*100+s.From[1], s.To[0]*100+s.To[1]
	year := on.Year()
	if from > to {
		if today < from && today > to {
			return "", false
		}
		if today <= to {
			year--
		}
	} else if today < from || today > to {
		return "", false
	}
	return fmt.Sprintf("%s %d", s.ID, year), true
}

// seasonSomewhere is the same for wherever on earth it is that day right now: the server doesn't know which clock somebody lives by.
func seasonSomewhere(id string, now int64) (content.Season, string, bool) {
	r := content.Get().Seasons
	for _, s := range r.All {
		if s.ID != id {
			continue
		}
		for _, ahead := range r.Lags {
			if of, ok := during(s, time.Unix(now+int64(ahead)*3600, 0).UTC()); ok {
				return s, of, true
			}
		}
	}
	return content.Season{}, "", false
}

// find is one of them, somewhere.
func (s Story) find(id, spot string, now int64) (Story, bool) {
	r := content.Get().Seasons
	season, of, ok := seasonSomewhere(id, now)
	if !ok || !s.Begun || !foundAt.MatchString(spot) {
		return s, false
	}
	next := Season{Of: of, Day: now / 86_400, Spots: []string{}}
	if s.Season.Of == of {
		next.All = s.Season.All
		if s.Season.Day == next.Day {
			next.Spots = slices.Clone(s.Season.Spots)
		}
	}
	if slices.Contains(next.Spots, spot) || len(next.Spots) >= r.Day {
		return s, false
	}
	next.All++
	next.Spots = append(next.Spots, spot)
	s.Season, s.Cash = next, s.Cash+r.Pays
	s.Tally = with(s.Tally, "finds", s.Tally["finds"]+1)
	for _, g := range season.Gifts {
		if g.Many == next.All && !slices.Contains(s.Bought, g.What) {
			s.Bought = append(slices.Clone(s.Bought), g.What)
			if worn, ok := s.wear(g.What, true); ok {
				s = worn
			}
		}
	}
	return s, true
}
