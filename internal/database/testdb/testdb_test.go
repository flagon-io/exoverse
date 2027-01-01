package testdb

import (
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/secret"
)

func TestOnlyOurOwnFromMoreThanADayAgoAreSweptAway(t *testing.T) {
	made, now := prefix+secret.ID(), time.Now()
	for name, want := range map[string]bool{made: true, "exoverse": false, "test_mine": false, secret.ID(): false, prefix + secret.Passing(): false} {
		if got := old(name, now.Add(25*time.Hour)); got != want {
			t.Errorf("%s a day later: %v, want %v", name, got, want)
		}
	}
	copied, now2 := "tables_"+database.Tables()+"_"+secret.ID(), now.Add(48*time.Hour)
	if stale(copied, now2) || !stale("tables_other_"+secret.ID(), now2) || stale("tables_other_"+secret.ID(), now) || stale("tables_mine", now2) {
		t.Error("what tests copy goes too early or never")
	}
	if old(made, now.Add(23*time.Hour)) {
		t.Error("one from today goes as well")
	}
}
