package story

import (
	"encoding/json/v2"
	"os"
	"slices"
	"testing"

	"github.com/flagon-io/exoverse/internal/content"
)

// played is the story of somebody who did all of it by themselves.
func played(t *testing.T) Story {
	raw, err := os.ReadFile("testdata/mainline.json")
	if err != nil {
		t.Fatal(err)
	}
	var run struct{ Story Story }
	if err := json.Unmarshal(raw, &run, json.MatchCaseInsensitiveNames(true)); err != nil {
		t.Fatal(err)
	}
	return run.Story
}

// asked is whether a quest wants that part made.
func asked(part string) bool {
	return slices.ContainsFunc(content.Get().Quests, func(q content.Quest) bool {
		return slices.ContainsFunc(q.Steps, func(s content.Step) bool { return slices.Contains(s.On, "made:"+part) })
	})
}

func TestAChapterMarkedDoneGivesWhatPlayingItWould(t *testing.T) {
	s, want := New(), played(t)
	for _, a := range content.Get().Acts {
		s = s.jump(jumpDone, a.Episodes, 1_800_000_000)
	}
	for _, id := range want.Done {
		if q, _ := questOf(id); !s.Past(id) && !q.Hush {
			t.Errorf("%s is not done", id)
		}
	}
	for _, id := range want.Kit {
		// what somebody only made because they felt like it isn't part of it
		if p, _ := content.Get().Part(id); !slices.Contains(s.Kit, id) && (p.Quest != "" || asked(id)) {
			t.Errorf("%s is missing", id)
		}
	}
	if s.Ring < want.Ring || s.Mine.Built < want.Mine.Built || s.Jetpack != want.Jetpack || s.Mother.Here != want.Mother.Here || s.Cash == 0 {
		t.Errorf("got ring %d, mine %+v, jetpack %v, mother %+v, cash %d; want %d, %+v, %v, %+v", s.Ring, s.Mine, s.Jetpack, s.Mother, s.Cash, want.Ring, want.Mine, want.Jetpack, want.Mother)
	}
	for _, id := range want.Ideas {
		if !slices.Contains(s.Ideas, id) {
			t.Errorf("the idea %s is missing", id)
		}
	}
}

func TestAnEpisodeCanBeBegunFromAnywhere(t *testing.T) {
	for from, s := range map[string]Story{"the beginning": New(), "the end": played(t)} {
		for _, a := range content.Get().Acts {
			for _, e := range a.Episodes {
				its := questsBy(func(q content.Quest) bool { return q.Chapter == e })
				if len(its) == 0 {
					continue
				}
				now := s.jump(jumpStart, []string{e}, 1_800_000_000)
				if !slices.ContainsFunc(now.Open(), func(q content.Quest) bool { return its[q.ID] }) {
					t.Errorf("from %s: nothing to do in %q", from, e)
				}
				for id := range its {
					if now.Past(id) {
						t.Errorf("from %s: %s of %q is done already", from, id, e)
					}
				}
			}
		}
	}
}

func TestAnEpisodeOpenedAgainTakesBackWhatItGave(t *testing.T) {
	for _, a := range content.Get().Acts {
		for _, e := range a.Episodes {
			before := New().jump(jumpStart, []string{e}, 1_800_000_000)
			after := before.jump(jumpDone, []string{e}, 1_800_000_000).jump(jumpUndone, []string{e}, 1_800_000_000)
			// where another episode runs in between, that one stays done
			between := len(after.Done) > len(before.Done)
			if !between && after.Cash != before.Cash || after.Ring != before.Ring || after.Mine.Built != before.Mine.Built || after.Jetpack != before.Jetpack {
				t.Errorf("%q leaves something behind: cash %d, ring %d, mine %d; before it %d, %d, %d", e, after.Cash, after.Ring, after.Mine.Built, before.Cash, before.Ring, before.Mine.Built)
			}
			for _, id := range after.Kit {
				if !slices.Contains(before.Kit, id) {
					t.Errorf("%q leaves %s behind", e, id)
				}
			}
			for id := range questsBy(func(q content.Quest) bool { return q.Chapter == e }) {
				if after.Past(id) {
					t.Errorf("%s of %q is still done", id, e)
				}
			}
		}
	}
}

func TestTheColorsSomebodyMixedComeAndGoWithTheirEpisode(t *testing.T) {
	for _, mark := range []string{"mix:orange", "mix:purple"} {
		past := New().jump(jumpStart, []string{"Do not descale"}, 1_800_000_000)
		if !slices.Contains(past.Seen, mark) {
			t.Errorf("whoever begins at the gold is missing %s", mark)
		}
		if back := past.jump(jumpStart, []string{"An ordinary day"}, 1_800_000_000); slices.Contains(back.Seen, mark) {
			t.Errorf("the first morning knows about %s", mark)
		}
	}
	// nobody is given a color that they get to know later
	if s := New().jump(jumpStart, []string{"Downstairs"}, 1_800_000_000); slices.Contains(s.Seen, "mix:true-green") {
		t.Error("the lab gives true green away")
	}
}
