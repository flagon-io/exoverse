package story

import (
	"encoding/json/v2"
	"maps"
	"os"
	"testing"

	"github.com/flagon-io/exoverse/internal/clients/story"
	"github.com/flagon-io/exoverse/internal/secret"
)

// The browser and the server count the same.
func TestTheNumbersAreThoseOfTheBrowser(t *testing.T) {
	raw, err := os.ReadFile("testdata/mainline.json")
	if err != nil {
		t.Fatal(err)
	}
	var run struct{ Numbers map[string]int64 }
	if err := json.Unmarshal(raw, &run, json.MatchCaseInsensitiveNames(true)); err != nil {
		t.Fatal(err)
	}
	stats, many := played(t).numbers()
	got := map[string]int64{}
	for i, s := range stats {
		got[s] = many[i]
	}
	if !maps.Equal(got, run.Numbers) || len(got) < 8 {
		t.Errorf("counted %v, the browser %v", got, run.Numbers)
	}
}

func TestPlayersAreComparedByTheirNumbers(t *testing.T) {
	s, a, _ := purse(t)
	b, c := secret.ID(), secret.ID()
	save := func(who string, errands, stamps int) {
		t.Helper()
		now := New()
		now.Errands, now.Stamps = errands, make([]string, stamps)
		if err := s.rank(t.Context(), who, now); err != nil {
			t.Fatal(err)
		}
	}
	places := func(stat string, without ...string) map[string]int {
		t.Helper()
		all, err := s.Best(t.Context(), stat, without, 10)
		if err != nil {
			t.Fatal(err)
		}
		out := map[string]int{}
		for _, r := range all {
			out[r.Account] = r.Place
		}
		return out
	}
	save(a, 5, 1)
	save(b, 9, 0)
	save(c, 5, 0)
	if got := places("errands"); !maps.Equal(got, map[string]int{b: 1, a: 2, c: 2}) {
		t.Errorf("the places are %v", got)
	}
	if got := places("errands", b); !maps.Equal(got, map[string]int{a: 1, c: 1}) {
		t.Errorf("without one of them they are %v", got)
	}
	card, err := s.Card(t.Context(), a)
	if err != nil {
		t.Fatal(err)
	}
	if want := map[string]story.Number{"errands": {N: 5, Place: 2, Of: 3}, "stamps": {N: 1, Place: 1, Of: 1}}; !maps.Equal(card.Numbers, want) {
		t.Errorf("their card says %v", card.Numbers)
	}
	// what somebody has none of any more leaves the list, and the rest goes up
	save(a, 11, 0)
	if got := places("stamps"); len(got) != 0 {
		t.Errorf("somebody without a stamp is on the list: %v", got)
	}
	if got := places("errands"); got[a] != 1 || got[b] != 2 || got[c] != 3 {
		t.Errorf("then the places are %v", got)
	}
	if err := s.Forget(t.Context(), a); err != nil {
		t.Fatal(err)
	}
	if got := places("errands"); len(got) != 2 {
		t.Errorf("who left is still there: %v", got)
	}
}
