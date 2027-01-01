package server

import (
	"context"
	"errors"
	"net/http"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
)

// A database that is paid by the minute is to sleep while nobody plays, however often somebody asks whether the server is well.
func TestNobodyPlaysAndTheDatabaseIsLeftAlone(t *testing.T) {
	aside(t)
	c := conf(t)
	p := start(t, c)
	p.enter("Host").settle(0, 0)
	watch, err := pgx.Connect(t.Context(), c.DatabaseDirect)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = watch.Close(context.Background()) }()
	last := func() (at time.Time) {
		t.Helper()
		if err := watch.QueryRow(t.Context(), "SELECT coalesce(max(query_start), 'epoch') FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid()").Scan(&at); err != nil {
			t.Fatal(err)
		}
		return at
	}
	well := func() {
		for _, at := range []string{"/healthz", "/readyz", "/icon.svg"} {
			r, err := http.Get(p.url + at)
			if err != nil {
				t.Fatal(err)
			}
			_ = r.Body.Close()
			if r.StatusCode != http.StatusOK && at != "/icon.svg" {
				t.Errorf("%s says %d", at, r.StatusCode)
			}
		}
	}
	well() // it may ask once after somebody was here
	time.Sleep(time.Second)
	was := last()
	for range 10 { // longer than the beat of the house
		time.Sleep(time.Second)
		well()
	}
	if now := last(); !now.Equal(was) {
		t.Errorf("something asked the database %s after the last player", now.Sub(was).Round(time.Millisecond))
	}
	// with somebody there the house goes on
	h := p.enter("Ada")
	h.settle(1, 0)
	line := h.play()
	line.stand(t, 0)
	was = last()
	soon(t, "the house goes on", func() bool { return last().After(was.Add(3 * time.Second)) })
}

func TestReadyAsksOnlyIfSomebodyWasHere(t *testing.T) {
	var a awake
	asked, broken := 0, error(nil)
	ready := func() error {
		time.Sleep(time.Millisecond) // the clock of Windows is a coarse one
		return a.ready(t.Context(), func(context.Context) error { asked++; return broken })
	}
	a.here()
	for range 3 {
		if err := ready(); err != nil {
			t.Error(err)
		}
	}
	if asked != 1 {
		t.Errorf("asked %d times for one visit", asked)
	}
	broken = errors.New("gone")
	time.Sleep(time.Millisecond)
	a.here()
	for range 2 {
		if ready() == nil {
			t.Error("well without a database")
		}
	}
	broken = nil
	if err := ready(); err != nil || asked != 4 {
		t.Errorf("%v after asking %d times: one that is gone has to be asked until it is back", err, asked)
	}
}

// What a house would have done while nobody was there is made up for in one go.
func TestTheHouseCatchesUp(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada := p.enter("Ada")
	ada.settle(0, 0)
	q := p.app.db.Q(t.Context())
	if _, err := q.Exec(t.Context(), "INSERT INTO house.settings (key, value) VALUES ('warmed', to_jsonb(extract(epoch FROM now() - interval '2 hours'))) ON CONFLICT (key) DO UPDATE SET value = excluded.value"); err != nil {
		t.Fatal(err)
	}
	states, err := p.app.house.States(t.Context(), ada.id)
	if err != nil {
		t.Fatal(err)
	}
	id := ""
	for d, s := range states {
		if _, ok := s["mode"]; ok {
			id = d
		}
	}
	if id == "" {
		t.Fatal("no thermostat in this home")
	}
	ada.ask(http.StatusNoContent, "POST", "/api/devices/"+id, map[string]any{"mode": "heat", "target": 80}, nil)
	line := ada.play()
	line.stand(t, 0)
	soon(t, "it is warm", func() bool {
		var now float64
		_ = q.QueryRow(t.Context(), "SELECT coalesce((state->>'temperature')::float8, 0) FROM house.devices WHERE account = $1 AND id = $2", ada.id, id).Scan(&now)
		return now >= 79
	})
}
