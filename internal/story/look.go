package story

import (
	"context"

	"github.com/flagon-io/exoverse/internal/clients/story"
	"github.com/flagon-io/exoverse/internal/content"
)

// Grown is how far somebody is, for other domains.
func (s *Service) Grown(ctx context.Context, who string) (story.Grown, error) {
	t, err := s.Of(ctx, who)
	g := story.Grown{Kit: t.Kit}
	for _, q := range content.Get().Quests {
		if t.Past(q.ID) {
			g.Quests = append(g.Quests, q.ID)
		}
	}
	return g, err
}

// HatchOf is where somebody has put the way down in one of their homes, for those whom they show it to.
func (s *Service) HatchOf(ctx context.Context, who, home string) (*story.Hatch, error) {
	t, err := s.Of(ctx, who)
	if err != nil {
		return nil, err
	}
	at, ok := t.Hatch[home]
	if !ok {
		return nil, nil
	}
	return new(story.Hatch(at)), nil
}

// Cash is how much money somebody has.
func (s *Service) Cash(ctx context.Context, who string) (int, error) {
	t, err := s.Of(ctx, who)
	return t.Cash, err
}
