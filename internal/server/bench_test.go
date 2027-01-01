package server

import (
	"bytes"
	"cmp"
	"encoding/json/v2"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"

	"github.com/flagon-io/exoverse/internal/accounts"
)

// How long players wait for an answer, from the outside: make bench. EXOVERSE_BENCH names programs that were built, with commas in between
// and "here" for one made of the source as it is. They take turns request by request, each with a database and a world of its own, so
// that whatever else the computer does slows all of them down alike. That is what to compare: the time by itself says little.
func TestHowLongPlayersWait(t *testing.T) {
	names := os.Getenv("EXOVERSE_BENCH")
	if names == "" {
		t.Skip("only for make bench")
	}
	var all []*runner
	for name := range strings.SplitSeq(names, ",") {
		all = append(all, run(t, strings.TrimSpace(name)))
	}
	const warm, rounds = 30, 400
	fmt.Printf("%-22s", "milliseconds")
	for _, r := range all {
		fmt.Printf("  %28s", r.name)
	}
	fmt.Printf("\n%-22s", "")
	for range all {
		fmt.Printf("  %8s  %8s  %8s", "p50", "p95", "best")
	}
	fmt.Println()
	for i, w := range all[0].work {
		took := make([][]time.Duration, len(all))
		for n := range warm + rounds {
			for k := range all {
				k = (k + n) % len(all) // nobody is always first
				if d := all[k].work[i].do(); n >= warm {
					took[k] = append(took[k], d)
				}
			}
		}
		fmt.Printf("%-22s", w.name)
		for _, d := range took {
			slices.Sort(d)
			ms := func(d time.Duration) float64 { return float64(d.Microseconds()) / 1000 }
			fmt.Printf("  %8.2f  %8.2f  %8.2f", ms(d[len(d)/2]), ms(d[len(d)*95/100]), ms(d[0]))
		}
		fmt.Println()
	}
}

type task struct {
	name string
	do   func() time.Duration
}
type runner struct {
	name string
	work []task
}

// run starts a program, and has two players move in.
func run(t *testing.T, name string) *runner {
	t.Helper()
	program := name
	if name == "here" {
		program = filepath.Join(t.TempDir(), "exoverse")
		if runtime.GOOS == "windows" {
			program += ".exe"
		}
		if out, err := exec.Command("go", "build", "-trimpath", "-o", program, "../../cmd/exoverse").CombinedOutput(); err != nil {
			t.Fatalf("%v\n%s", err, out)
		}
	}
	c, at := conf(t), free(t)
	s := c.Sources
	p := exec.Command(program, "serve")
	p.Env = append(os.Environ(), "EXOVERSE_ROLES=all", "EXOVERSE_ADDR="+at, "DATABASE_URL="+c.DatabaseURL, "DATABASE_DIRECT_URL="+c.DatabaseDirect, "DATA_DIR="+c.DataDir, "EXOVERSE_CLIENT="+c.Client, "OPEN=true", "OVERTURE_URL=none",
		"EXOVERSE_LOG_LEVEL=error", "HOMES_IN=anywhere", "OVERPASS_URL="+s.Overpass, "CANOPY_URL="+s.Canopy, "TERRAIN_URL="+s.Terrain, "LIDAR_URL="+s.Lidar, "FLIGHTS_URL=none", "AERIAL_URL=none", "WEATHER_URL="+s.Weather, "ORBITS_URL="+s.Orbits,
		"SEARCH_URL="+s.Search, "VECTOR_URL="+s.Vector, "PICTURES_URL="+s.Canopy)
	p.Stderr = os.Stderr
	if err := p.Start(); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = p.Process.Kill(); _ = p.Wait() })
	url := "http://" + at
	soon(t, "the program is up", func() bool {
		r, err := http.Get(url + "/readyz")
		if err != nil {
			return false
		}
		_ = r.Body.Close()
		return r.StatusCode == http.StatusOK
	})
	client := &http.Client{Transport: &http.Transport{MaxIdleConnsPerHost: 4}}
	t.Cleanup(client.CloseIdleConnections)
	ask := func(cookie string, want int, method, path string, body, out any) ([]*http.Cookie, time.Duration) {
		t.Helper()
		var raw []byte
		if body != nil {
			raw, _ = json.Marshal(body)
		}
		q, _ := http.NewRequest(method, url+path, bytes.NewReader(raw))
		q.Header.Set("Content-Type", "application/json")
		if cookie != "" {
			q.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: cookie})
		}
		begin := time.Now()
		r, err := client.Do(q)
		if err != nil {
			t.Fatal(err)
		}
		got, err := io.ReadAll(r.Body)
		took := time.Since(begin)
		_ = r.Body.Close()
		if err != nil || r.StatusCode != want {
			t.Fatalf("%s: %s %s: %d %.200s %v", name, method, path, r.StatusCode, got, err)
		}
		if out != nil {
			if err := json.Unmarshal(got, out, json.MatchCaseInsensitiveNames(true)); err != nil {
				t.Fatal(err)
			}
		}
		return r.Cookies(), took
	}
	enter := func(name string, house int) string {
		in, _ := ask("", http.StatusNoContent, "POST", "/api/signup", map[string]string{"name": name, "born": "1990-05-17", "email": name + "@example.com", "password": "a boat full of bees"}, nil)
		ask(in[0].Value, http.StatusOK, "POST", "/api/settle", map[string]any{"at": along(house), "plan": "starter", "quarters": 0}, nil)
		return in[0].Value
	}
	enter("Ada", 0)
	ben := enter("Ben", 1)
	db, err := pgx.Connect(t.Context(), c.DatabaseDirect)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(t.Context(), `INSERT INTO story.stories (account, story) SELECT id, '{"cash": 900000000}' FROM accounts.accounts ON CONFLICT (account) DO UPDATE SET story = story.stories.story || excluded.story`); err != nil {
		t.Fatal(err)
	}
	_ = db.Close(t.Context())

	house := 2
	get := func(path string) task {
		return task{"GET " + path, func() time.Duration { _, d := ask(ben, http.StatusOK, "GET", path, nil, nil); return d }}
	}
	return &runner{cmp.Or(strings.TrimSuffix(filepath.Base(name), ".exe"), name), []task{
		get("/api/me"), get("/api/people"), get("/api/me/story"), get("/api/world/0/0"), get("/api/household"), get("/api/outposts"),
		// for a day it costs nothing, and older programs know of no price
		{"move to another lot", func() time.Duration {
			house = 5 - house
			_, d := ask(ben, http.StatusOK, "POST", "/api/settle", map[string]any{"at": along(house), "plan": "starter", "quarters": 0}, nil)
			return d
		}},
		{"rename", func() time.Duration {
			_, d := ask(ben, http.StatusNoContent, "PATCH", "/api/me", map[string]string{"name": "Ben"}, nil)
			return d
		}},
	}}
}
