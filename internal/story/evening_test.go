package story

import (
	"testing"

	"github.com/flagon-io/exoverse/internal/content"
)

// While the last evening is switched off nothing of it happens, but whoever has sung doesn't have to sing again.
func TestTheSongIsRememberedWhileTheRestIsOff(t *testing.T) {
	evening := &content.Get().Evening
	defer func(was bool) { evening.On = was }(evening.On)
	evening.On = false
	s := New()
	for _, q := range content.Get().Quests {
		s.Done = append(s.Done, q.ID)
	}
	for id := range content.Get().Lore {
		s.Lore[id] = 1
	}
	if !s.due("song") {
		t.Error("the song isn't remembered")
	}
	s.Evening = []string{"song"}
	for what := range evening.Hours {
		if s.due(what) {
			t.Errorf("%s can happen", what)
		}
	}
	evening.On = true
	if !s.due("bowl") {
		t.Error("whoever sang before has to sing again")
	}
}
