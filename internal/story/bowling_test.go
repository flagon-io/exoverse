package story

import (
	"encoding/json/v2"
	"os"
	"testing"
)

// The same games as in web/play/src/rules/play/bowling.test.ts, and what they came to there.
func TestBowlingAsInTheBrowser(t *testing.T) {
	raw, err := os.ReadFile("testdata/bowling.json")
	if err != nil {
		t.Fatal(err)
	}
	var games []struct {
		Rolls []int `json:"rolls"`
		Total *int  `json:"total"`
		Pays  int   `json:"pays"`
	}
	if err := json.Unmarshal(raw, &games); err != nil {
		t.Fatal(err)
	}
	for _, g := range games {
		total, ok := totalOf(g.Rolls)
		if ok != (g.Total != nil) || (ok && (total != *g.Total || paysFor(total) != g.Pays)) {
			t.Errorf("%v came to %d (%v), $%d", g.Rolls, total, ok, paysFor(total))
		}
	}
}

func TestBowlingPaysFiveGamesADay(t *testing.T) {
	s := New()
	spare := make([]int, 21)
	for i := range spare {
		spare[i] = 5
	}
	const noon = 1_800_000_000
	play := func(at int64) int {
		out, ok := After(s, Deed{Do: "bowl", Rolls: spare}, at)
		if !ok {
			t.Fatal("a game of 150 is a game")
		}
		by := out.Story.Cash - s.Cash
		s = out.Story
		return by
	}
	for n := range 7 {
		if by, want := play(noon), 30; (n < paidGames && by != want) || (n >= paidGames && by != 0) {
			t.Fatalf("game %d paid $%d", n+1, by)
		}
	}
	if by := play(noon + 86_400); by != 30 {
		t.Fatalf("the next day paid $%d", by)
	}
}
