package server

import (
	"io"
	"net/http"
	"os"
	"path/filepath"
	"testing"

	"github.com/flagon-io/exoverse/internal/accounts"
)

// Two servers on machines of their own share a database and a bucket. What was handed to one is there on the other, and nothing that
// counts is left on the disk of either.
func TestServersThatShareNoDisk(t *testing.T) {
	aside(t)
	p := twice(t, conf(t))
	host := p.enter("Host")
	var f, m struct{ ID string }
	host.ask(http.StatusCreated, "POST", "/api/followups", map[string]string{"text": "The lamp"}, &f)
	host.ask(http.StatusCreated, "POST", "/api/followups/"+f.ID+"/media", []byte("0123456789"), &m)
	// every request goes to the other server than the last did
	for range 4 {
		r, _ := http.NewRequest("GET", p.url+"/api/media/"+m.ID, nil)
		r.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: host.cookie})
		got, err := http.DefaultClient.Do(r)
		if err != nil {
			t.Fatal(err)
		}
		all, _ := io.ReadAll(got.Body)
		_ = got.Body.Close()
		if got.StatusCode != http.StatusOK || string(all) != "0123456789" {
			t.Errorf("%d, %q", got.StatusCode, all)
		}
	}
	if _, err := os.Stat(filepath.Join(p.conf.DataDir, "media")); err == nil {
		t.Error("the video is on the disk of a server")
	}
	// whoever can only open files gets one
	all, err := p.app.House().Followups(t.Context())
	if err != nil || len(all) != 1 || len(all[0].Media) != 1 {
		t.Fatal(all, err)
	}
	at, err := p.app.House().Fetch(t.Context(), all[0].Media[0], t.TempDir())
	if raw, _ := os.ReadFile(at); err != nil || string(raw) != "0123456789" {
		t.Errorf("fetched %q, %v", raw, err)
	}
	// of what is tidied up for all of them, one does it
	for range 2 {
		if _, err := p.app.world.TidyMap(t.Context(), 1e9); err != nil {
			t.Fatal(err)
		}
	}
}
