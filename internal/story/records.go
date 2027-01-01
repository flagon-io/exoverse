package story

import (
	"context"
	"fmt"

	"github.com/flagon-io/exoverse/internal/clients/story"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
)

// The numbers by which players are compared. What is counted is in web/play/src/rules/story/records.ts. They are kept apart from the stories,
// since nobody can be given a place by opening everybody's.

// numbers is how somebody does in each of them, without those they have none of.
func (s Story) numbers() (stats []string, many []int64) {
	been := s.beenTo()
	for _, r := range content.Get().Records {
		n := 0
		for _, f := range r.Of {
			n += s.fact(been, f)
		}
		if n > 0 {
			stats, many = append(stats, r.ID), append(many, int64(n))
		}
	}
	return
}

// rank writes down the numbers of a story that is being saved. What is the same as before isn't written again, which is most of it, most of
// the time.
func (s *Service) rank(ctx context.Context, account string, now Story) error {
	stats, many := now.numbers()
	_, err := s.db.Q(ctx).Exec(ctx, `WITH now AS (SELECT * FROM unnest($2::text[], $3::bigint[]) AS x (stat, n)),
		gone AS (DELETE FROM story.records r WHERE r.account = $1 AND NOT EXISTS (SELECT 1 FROM now WHERE now.stat = r.stat))
		INSERT INTO story.records (account, stat, n)
		SELECT $1, stat, n FROM now WHERE NOT EXISTS (SELECT 1 FROM story.records r WHERE r.account = $1 AND r.stat = now.stat AND r.n = now.n)
		ON CONFLICT (account, stat) DO UPDATE SET n = excluded.n`, account, stats, many)
	if err != nil {
		return fmt.Errorf("story: the numbers: %w", err)
	}
	return nil
}

// Card is what anybody may know of how far somebody is.
func (s *Service) Card(ctx context.Context, who string) (story.Card, error) {
	now, err := s.Of(ctx, who)
	if err != nil {
		return story.Card{}, err
	}
	type line struct {
		Stat string
		story.Number
	}
	all, err := database.All[line](ctx, s.db.Q(ctx), `SELECT stat, n, (SELECT count(*) FROM story.records o WHERE o.stat = r.stat AND o.n > r.n) + 1, (SELECT count(*) FROM story.records o WHERE o.stat = r.stat)
		FROM story.records r WHERE account = $1`, who)
	out := story.Card{Won: now.Won, Title: now.Title, Numbers: make(map[string]story.Number, len(all))}
	for _, l := range all {
		out.Numbers[l.Stat] = l.Number
	}
	return out, err
}

// Best is who has the most of something. Those with the same number share a place.
func (s *Service) Best(ctx context.Context, stat string, without []string, most int) ([]story.Ranked, error) {
	if without == nil {
		without = []string{}
	}
	all, err := database.All[story.Ranked](ctx, s.db.Q(ctx), "SELECT account, n, 0 FROM story.records WHERE stat = $1 AND account::text <> ALL($2::text[]) ORDER BY n DESC, account LIMIT $3", stat, without, most)
	for i := range all {
		all[i].Place = i + 1
		if i > 0 && all[i].N == all[i-1].N {
			all[i].Place = all[i-1].Place
		}
	}
	return all, err
}
