package maps

import (
	"encoding/json/v2"
	"encoding/xml"
	"net/url"
	"regexp"
	"slices"
	"strings"
	"time"
)

// Which release of the great map to ask for. There is a new one every month and only the last two are kept, so nobody can write one down
// for good. Whoever has the tiles is asked first, since a list elsewhere that is busy says nothing about them.

const (
	overtureList = "https://stac.overturemaps.org/catalog.json" // says which release is the newest
	overtureLast = "2026-12-16.0"                               // for when nobody says anything, and never has
	overtureGone = 24 * time.Hour                               // before a release that wasn't there is asked for again
)

var releaseName = regexp.MustCompile(`^\d{4}-\d{2}-\d{2}\.\d+$`)

func (m *Maps) releaseFile() string { return m.path("release.txt") }

// releases are those that could be there, the best guess first. Those that were missing a moment ago are left out: a new one may still
// be on its way up.
func (m *Maps) releases(gone map[string]time.Time) []string {
	var all []string
	add := func(some ...string) {
		for _, r := range some {
			if when, was := gone[r]; releaseName.MatchString(r) && !slices.Contains(all, r) && (!was || time.Since(when) > overtureGone) {
				all = append(all, r)
			}
		}
	}
	listed, err := m.listed()
	if add(listed...); err != nil || len(all) == 0 {
		raw, err := m.get(overtureName, overtureList, 8*time.Second, 4*mb)
		var about struct {
			Latest string `json:"latest"`
		}
		if err == nil && json.Unmarshal(raw, &about) == nil {
			add(about.Latest)
		}
	}
	if raw, err := m.read(m.releaseFile()); err == nil {
		add(strings.TrimSpace(string(raw)))
	}
	add(overtureLast)
	return all
}

// listed are the releases in the place the tiles come from, the newest first: a bucket says what is in it.
func (m *Maps) listed() ([]string, error) {
	before, _, _ := strings.Cut(m.cfg.Overture, "{release}")
	at, err := url.Parse(before)
	if err != nil {
		return nil, err
	}
	folder := strings.TrimPrefix(at.Path, "/")
	at.Path, at.RawQuery = "/", url.Values{"list-type": {"2"}, "delimiter": {"/"}, "prefix": {folder}}.Encode()
	raw, err := m.get(overtureName, at.String(), 8*time.Second, mb)
	if err != nil {
		return nil, err
	}
	var in struct {
		Folders []string `xml:"CommonPrefixes>Prefix"`
	}
	if err := xml.Unmarshal(raw, &in); err != nil {
		return nil, err
	}
	var out []string
	for _, f := range in.Folders {
		out = append(out, strings.Trim(strings.TrimPrefix(f, folder), "/"))
	}
	slices.Sort(out)
	slices.Reverse(out)
	return out, nil
}
