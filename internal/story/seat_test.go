package story

import (
	"slices"
	"testing"

	"github.com/flagon-io/exoverse/internal/content"
)

// What is written on the chair is said once. Nothing asks for it as long as the next session isn't in the game, so the test brings a quest that does.
func TestTheChairKeepsWhatWasSaidFirst(t *testing.T) {
	r := content.Get()
	defer func(was []content.Quest) { r.Quests = was }(r.Quests)
	r.Quests = append(slices.Clone(r.Quests), content.Quest{ID: "asks", Steps: []content.Step{{On: []string{"chair:card"}}, {On: []string{"chair:map", "chair:blank"}}}})
	i := len(r.Quests) - 1
	for _, pick := range []string{"map", "blank"} {
		s := New()
		s.Begun = true
		for _, q := range r.Quests {
			if q.ID != "asks" {
				s.Done = append(s.Done, q.ID)
			}
		}
		if out, ok := After(s, Deed{Do: "tell", Tell: "chair:" + pick, Many: 1}, 0); ok && out.Story.Seat != "" {
			t.Errorf("%s was written before the card was turned", pick)
		}
		steps := r.Quests[i].Steps
		done := make([]int, len(steps)-1)
		for n := range done {
			done[n] = steps[n].Times()
		}
		s.At = map[string][]int{"asks": done}
		out, ok := After(s, Deed{Do: "tell", Tell: "chair:" + pick, Many: 1}, 0)
		if !ok || out.Story.Seat != pick || !slices.Contains(out.Story.Done, "asks") {
			t.Fatalf("chair:%s: %v, seat %q", pick, ok, out.Story.Seat)
		}
		for _, other := range []string{"map", "blank"} {
			if again, ok := After(out.Story, Deed{Do: "tell", Tell: "chair:" + other, Many: 1}, 0); ok && again.Story.Seat != pick {
				t.Errorf("%s was changed into %s afterwards", pick, again.Story.Seat)
			}
		}
	}
}
