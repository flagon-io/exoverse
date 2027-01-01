package maps

import (
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"strings"
	"testing"
)

// asked answers like a server that isn't there, and writes down who was asked.
type asked struct {
	log    []string
	answer func(url string) (int, []byte)
}

func (a *asked) RoundTrip(r *http.Request) (*http.Response, error) {
	a.log = append(a.log, r.URL.String())
	code, body := a.answer(r.URL.String())
	var from, to int
	if n, _ := fmt.Sscanf(r.Header.Get("Range"), "bytes=%d-%d", &from, &to); code == http.StatusOK && n == 2 {
		code, body = http.StatusPartialContent, body[min(from, len(body)):min(to+1, len(body))]
	}
	return &http.Response{StatusCode: code, Body: io.NopCloser(strings.NewReader(string(body)))}, nil
}

func TestWhichReleaseOfTheGreatMap(t *testing.T) {
	const bucket = `<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><CommonPrefixes><Prefix>tiles/2031-01-15.0/</Prefix></CommonPrefixes><CommonPrefixes><Prefix>tiles/2031-02-19.0/</Prefix></CommonPrefixes><CommonPrefixes><Prefix>tiles/test/</Prefix></CommonPrefixes></ListBucketResult>`
	for name, c := range map[string]struct {
		bucket, list string // what they answer, or nothing where they are busy
		kept, there  string
		want         string
	}{
		"the bucket says so":                 {bucket: bucket, there: "2031-02-19.0", want: "2031-02-19.0"},
		"the newest is still on its way":     {bucket: bucket, there: "2031-01-15.0", want: "2031-01-15.0"},
		"the bucket keeps it to itself":      {list: `{"latest":"2031-02-19.0"}`, there: "2031-02-19.0", want: "2031-02-19.0"},
		"nobody says anything":               {kept: "2030-12-18.0", there: "2030-12-18.0", want: "2030-12-18.0"},
		"nobody ever has":                    {there: overtureLast, want: overtureLast},
		"nobody has any map":                 {},
		"what was written down is long gone": {kept: "2030-12-18.0", there: overtureLast, want: overtureLast},
	} {
		t.Run(name, func(t *testing.T) {
			m := New(Config{Dir: t.TempDir()}, slog.New(slog.DiscardHandler))
			if c.kept != "" {
				if err := m.save(m.releaseFile(), []byte(c.kept+"\n")); err != nil {
					t.Fatal(err)
				}
			}
			a := &asked{answer: func(url string) (int, []byte) {
				say := func(s string) (int, []byte) {
					if s == "" {
						return http.StatusTooManyRequests, nil
					}
					return http.StatusOK, []byte(s)
				}
				switch {
				case strings.Contains(url, "list-type=2"):
					return say(c.bucket)
				case url == overtureList:
					return say(c.list)
				case c.there != "" && strings.Contains(url, "/"+c.there+"/"):
					return http.StatusOK, oneFile()
				}
				return http.StatusNotFound, nil
			}}
			m.http = &http.Client{Transport: a}
			_, err := m.greatTile("buildings", 1, 1, 0)
			if (err == nil) != (c.want != "") {
				t.Fatalf("%v, after %v", err, a.log)
			}
			if err != nil {
				return
			}
			if _, got, err := m.theme("buildings"); err != nil || got != c.want {
				t.Errorf("%q, %v, want %q", got, err, c.want)
			}
		})
	}
}

func TestNoPlacesIsNoReasonToGiveUpOnTheMap(t *testing.T) {
	m := New(Config{Dir: t.TempDir(), Overture: "https://example.test/{theme}.pmtiles"}, slog.New(slog.DiscardHandler))
	m.http = &http.Client{Transport: &asked{answer: func(url string) (int, []byte) {
		if strings.Contains(url, "buildings") {
			return http.StatusOK, oneFile()
		}
		return http.StatusForbidden, nil
	}}}
	if _, err := m.greatTile(placesTheme, 1, 1, 0); err == nil {
		t.Error("there are no places, and nobody says so")
	}
	if _, err := m.greatTile("buildings", 1, 1, 0); err != nil {
		t.Errorf("the buildings are gone with them: %v", err)
	}
}
