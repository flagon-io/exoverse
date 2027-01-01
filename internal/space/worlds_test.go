package space

import (
	"encoding/json/v2"
	"math"
	"os"
	"slices"
	"testing"
)

func TestTheSameWorldsAsTheClient(t *testing.T) {
	raw, err := os.ReadFile("testdata/finds.json")
	if err != nil {
		t.Fatal(err)
	}
	var want struct {
		Finds []struct {
			Star   string
			Worlds []struct {
				ID, Name        string
				Gravity, Radius float64
				Star            bool
				Finds           []Find
			}
		}
		None  []string
		Sites []struct {
			On       string
			Lat, Lon float64
			Site     struct {
				ID, Name string
				Lat, Lon float64
			}
			Name string
		}
	}
	if err := json.Unmarshal(raw, &want, json.MatchCaseInsensitiveNames(true)); err != nil {
		t.Fatal(err)
	}
	for _, s := range want.Finds {
		if len(s.Worlds) == 0 {
			if b, ok := madeBody(s.Star); ok {
				t.Errorf("%s: %v, want no such star", s.Star, b)
			}
			continue
		}
		for _, w := range s.Worlds {
			b, ok := madeBody(w.ID)
			if !ok || b.Name != w.Name || b.Star != w.Star || math.Abs(b.Gravity-w.Gravity) > 1e-9 || math.Abs(b.Radius/w.Radius-1) > 1e-9 {
				t.Fatalf("%s: %+v, want %+v", w.ID, b, w)
			}
			if got := findsOn(b); !slices.Equal(got, w.Finds) {
				t.Fatalf("%s: %v, want %v", w.ID, got, w.Finds)
			}
			for _, f := range w.Finds {
				if got, ok := FindOf(f.ID); !ok || got != f {
					t.Errorf("%s: %v", f.ID, got)
				}
			}
		}
	}
	for _, id := range append(want.None, "moon", "x1/p0", "") {
		if f, ok := FindOf(id); ok {
			t.Errorf("%q: %v, want nothing", id, f)
		}
	}
	for _, c := range want.Sites {
		on, ok := BodyNamed(c.On)
		if !ok {
			t.Fatalf("no %s", c.On)
		}
		s := SiteAt(on, c.Lat, c.Lon)
		if s.ID != c.Site.ID || s.Name != c.Site.Name || s.Lat != c.Site.Lat || s.Lon != c.Site.Lon || NameFor(s.ID) != c.Name {
			t.Errorf("%s %v %v: %+v %s, want %+v %s", c.On, c.Lat, c.Lon, s, NameFor(s.ID), c.Site, c.Name)
		}
	}
}
