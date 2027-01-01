package comics

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"maps"
	"os"
	"slices"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/story"
)

// TestIssues reads the real ones: each of them can be had, and has all of its pictures.
func TestIssues(t *testing.T) {
	all, err := Load(box)
	if err != nil {
		t.Fatal(err)
	}
	if len(all) < 3 || all[0].ID != "sit-down-first" || all[1].ID != "hello-next-door" {
		t.Fatalf("the shelf is short: %d", len(all))
	}
	site, err := os.ReadFile("../../web/www/lib/issues.ts")
	if err != nil {
		t.Fatal(err)
	}
	// somebody brand new has the ones that are on the site, and only hears of the others that somebody has them. The first of all comes last
	if shelf := Shelf(all, story.New(), "2027-01-01"); len(shelf) < 4 || shelf[0].Name != "" || shelf[0].Say == "" || !shelf[1].Scenes[0].Have || !shelf[2].Scenes[0].Have || shelf[3].Name != "" || shelf[3].Say == "" {
		t.Errorf("not what the site shows: %v", shelf)
	}
	for _, is := range all {
		// the site has a page for whatever everybody may read, and the other way around
		if public := slices.ContainsFunc(is.Scenes, func(s Scene) bool { return s.Public }); public != strings.Contains(string(site), "'"+is.ID+"'") {
			t.Errorf("%s: public in its file is %v, and web/www/lib/issues.ts says otherwise", is.ID, public)
		}
		if len(is.Scenes[0].Leaves) == 0 || !strings.Contains(string(is.Scenes[0].Leaves[0]), "pic") {
			t.Errorf("%s has no first page", is.ID)
		}
	}
}

func TestNothingLeaks(t *testing.T) {
	leaf := func(pic string) []jsontext.Value { return []jsontext.Value{jsontext.Value(`{"pic":"` + pic + `"}`)} }
	all := []Issue{
		{ID: "one", No: 1, of: Series{ID: "main"}, Name: "First", Scenes: []Scene{
			{Pages: 3, From: "2026-01-01", Get: Get{Quest: "layover"}, Say: "a", Leaves: leaf("one-1"), pics: []string{"one-1.avif"}},
			{Pages: 2, From: "2026-01-01", Get: Get{Learn: "place/vesper"}, Say: "Go there", Leaves: leaf("one-2"), pics: []string{"one-2.avif"}},
			{Pages: 4, From: "2026-03-01", Get: Get{Quest: "layover"}, Say: "SECRET", Leaves: leaf("one-SECRET"), pics: []string{"one-SECRET.avif"}},
			{Pages: 9},
		}},
		{ID: "SECRET", No: 2, of: Series{ID: "main"}, Name: "SECRET", Scenes: []Scene{{Pages: 3, From: "2026-01-01", Get: Get{Learn: "place/tuffet"}, Say: "Ask around", Leaves: leaf("SECRET"), pics: []string{"SECRET.avif"}}}},
		{ID: "later", No: 3, of: Series{ID: "main"}, Name: "SECRET", Scenes: []Scene{{Pages: 3, From: "2026-03-01", Get: Get{Quest: "layover"}, Say: "SECRET", Leaves: leaf("SECRET"), pics: []string{"SECRET.avif"}}}},
	}
	// another series, of which they have nothing before they have been there
	all = append(all, Issue{ID: "away", No: 1, of: Series{ID: "away", order: 1}, Name: "SECRET", Scenes: []Scene{{Pages: 3, From: "2026-01-01", Get: Get{Learn: "place/sugarfall"}, Say: "SECRET", Leaves: leaf("SECRET"), pics: []string{"SECRET.avif"}}}})
	s := story.New()
	if shelf := Shelf(all, s, "2026-02-01"); len(shelf) > 0 {
		t.Errorf("somebody new knows %v", shelf)
	}
	s.Done = append(s.Done, "layover")
	shelf := Shelf(all, s, "2026-02-01")
	raw, err := json.Marshal(shelf)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(raw), "SECRET") || strings.Contains(string(raw), "later") {
		t.Errorf("too much is said: %s", raw)
	}
	if len(shelf) != 2 || shelf[0].Next != "2026-03-01" || len(shelf[0].Scenes) != 2 || !shelf[0].Scenes[0].Have || shelf[0].Scenes[1].Say != "Go there" || shelf[1].No != 2 || shelf[1].Say != "Ask around" {
		t.Errorf("not the shelf that it should be: %s", raw)
	}
	scenes, pics := all[0].Read(s, "2026-02-01")
	if len(scenes) != 2 || len(scenes[1]) != 0 || slices.Contains(pics, "one-2.avif") || slices.Contains(pics, "one-SECRET.avif") {
		t.Errorf("pages that nobody has given out: %s %v", scenes, pics)
	}
	if scenes, _ := all[1].Read(s, "2026-02-01"); scenes != nil {
		t.Error("an issue that they haven't come across")
	}
	s.Lore["place/sugarfall"] = 1
	if shelf := Shelf(all, s, "2026-02-01"); len(shelf) != 3 || shelf[2].Series.ID != "away" || !shelf[2].Scenes[0].Have {
		t.Errorf("not the other series: %v", shelf)
	}
	s.Lore["place/vesper"] = 1
	if scenes, _ := all[0].Read(s, "2026-03-01"); len(scenes) != 3 || len(scenes[1]) != 1 || len(scenes[2]) != 1 {
		t.Errorf("not all of what is theirs: %s", scenes)
	}
}

// The one that belongs to the last evening is never spoken of: whoever has everything else hears no number of it, and no reason to look for one.
func TestTheLastOneIsSecret(t *testing.T) {
	all, err := Load(box)
	if err != nil {
		t.Fatal(err)
	}
	s := story.New()
	for _, q := range content.Get().Quests {
		s.Done = append(s.Done, q.ID)
	}
	maps.Copy(s.Lore, content.Get().Lore)
	secret := slices.DeleteFunc(slices.Clone(all), func(is Issue) bool {
		return !slices.ContainsFunc(is.Scenes, func(sc Scene) bool { return sc.Get.Evening != "" })
	})
	if len(secret) != 1 || secret[0].No != 9 {
		t.Fatalf("not the one that it should be: %d", len(secret))
	}
	is := secret[0]
	for _, who := range []story.Story{story.New(), s} {
		raw, err := json.Marshal(Shelf(all, who, "2030-01-01"))
		if err != nil {
			t.Fatal(err)
		}
		for _, word := range []string{is.ID, is.Name, is.Scenes[0].Say, `"no":9`} {
			if strings.Contains(string(raw), word) {
				t.Errorf("the shelf says %q", word)
			}
		}
		if scenes, _ := is.Read(who, "2030-01-01"); scenes != nil {
			t.Error("the pages are out")
		}
	}
	s.Evening = []string{"told"}
	if shelf := Shelf(all, s, "2030-01-01"); !slices.ContainsFunc(shelf, func(o Shown) bool { return o.ID == is.ID && o.Scenes[0].Have }) {
		t.Error("whoever was told it doesn't have it")
	}
}
