package maps

import (
	"strings"
	"testing"
	"testing/fstest"

	share "github.com/flagon-io/exoverse/content"
)

func TestModeledBuildings(t *testing.T) {
	all, wrong := ReadModeled(share.Files)
	for _, err := range wrong {
		t.Error(err)
	}
	if len(all) < 14 {
		t.Errorf("only %d of them", len(all))
	}
	for id, m := range all {
		if id%8 != 0 || m.Name == "" || m.High < 20 || strings.Contains(string(m.Raw), "\n") {
			t.Errorf("%d: %q, %v feet high", id, m.Name, m.High)
		}
	}
}

func TestModeledLeavesOutWhatIsWrong(t *testing.T) {
	good := `{"id":"w7","name":"A hall","added":{"by":"somebody","on":"2026-12-30"},"credit":[{"what":"Hall","by":"Somebody","license":"CC0","at":"https://commons.wikimedia.org/wiki/File:Hall.jpg"}],"fronts":{"plain":{"wall":"#ffffff"}},"masses":[{"to":40,"front":"plain","top":{"kind":"gable","rise":12}}]}`
	all, wrong := ReadModeled(fstest.MapFS{
		"buildings/a/hall.json":  {Data: []byte(good)},
		"buildings/a/twice.json": {Data: []byte(good)},
		"buildings/a/bad.json":   {Data: []byte(`{"id":"home"}`)},
	})
	if len(all) != 1 || all[56] == nil || all[56].High != 52 {
		t.Errorf("got %v", all)
	}
	if len(wrong) != 2 {
		t.Errorf("wrong: %v", wrong)
	}
}
