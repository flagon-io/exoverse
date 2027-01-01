package social

import (
	"context"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
)

// Whole is what is kept in here about somebody, for themselves. The others in it are there by the names that everybody may see, and with
// none of their words. That there are reports about them isn't said.
type Whole struct {
	Friends []Known  `json:"friends"`
	Asked   []Known  `json:"asked_to_be_friends"`
	Asks    []Known  `json:"would_like_to_be_friends"`
	Refused []Known  `json:"said_no_to"`
	Blocked []Known  `json:"blocked"`
	Said    []Wrote  `json:"written_in_the_last_day"`
	Reports []Sorrow `json:"reported"`
}
type Known struct {
	Username string    `json:"username"`
	At       time.Time `json:"since"`
}
type Wrote struct {
	To    string    `json:"to"`
	Whom  string    `json:"whom,omitzero"`
	Words string    `json:"text"`
	At    time.Time `json:"at"`
}
type Sorrow struct {
	Whom string    `json:"whom"`
	Why  string    `json:"why"`
	At   time.Time `json:"at"`
}

// Whole puts that together.
func (s *Service) Whole(ctx context.Context, id string) (*Whole, error) {
	q, names := s.db.Q(ctx), s.names(ctx, "somebody who left")
	w := &Whole{Said: []Wrote{}, Reports: []Sorrow{}}
	for _, k := range []struct {
		into *[]Known
		sql  string
	}{
		{&w.Friends, "SELECT CASE WHEN asker = $1 THEN asked ELSE asker END, since FROM social.friends WHERE (asker = $1 OR asked = $1) AND since IS NOT NULL ORDER BY 2"},
		// that somebody said no is theirs to tell
		{&w.Asked, "SELECT asked, created_at FROM social.friends WHERE asker = $1 AND since IS NULL AND NOT withdrawn ORDER BY 2"},
		{&w.Asks, "SELECT asker, created_at FROM social.friends WHERE asked = $1 AND since IS NULL AND declined_at IS NULL ORDER BY 2"},
		{&w.Refused, "SELECT asker, declined_at FROM social.friends WHERE asked = $1 AND declined_at IS NOT NULL ORDER BY 2"},
		{&w.Blocked, "SELECT other, created_at FROM social.blocks WHERE account = $1 ORDER BY 2"},
	} {
		all, err := database.All[Known](ctx, q, k.sql, id)
		if err != nil {
			return nil, err
		}
		for i := range all {
			if all[i].Username, err = names(all[i].Username); err != nil {
				return nil, err
			}
		}
		*k.into = append([]Known{}, all...)
	}
	said, err := database.All[struct {
		Place string
		Whom  *string
		Words string
		At    time.Time
	}](ctx, q, "SELECT place, whom, words, created_at FROM social.said WHERE account = $1 ORDER BY id", id)
	if err != nil {
		return nil, err
	}
	for _, l := range said {
		one := Wrote{To: l.Place, Words: l.Words, At: l.At}
		if l.Whom != nil {
			if one.Whom, err = names(*l.Whom); err != nil {
				return nil, err
			}
		}
		w.Said = append(w.Said, one)
	}
	reports, err := database.All[Sorrow](ctx, q, "SELECT whom, why, created_at FROM social.reports WHERE account = $1 ORDER BY id", id)
	if err != nil {
		return nil, err
	}
	for _, r := range reports {
		if r.Whom, err = names(r.Whom); err != nil {
			return nil, err
		}
		w.Reports = append(w.Reports, r)
	}
	return w, nil
}
