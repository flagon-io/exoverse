// Package testdb gives each test a database of its own. TEST_DATABASE_URL names a Postgres that may make some; without it, tests that
// need one are left out, except where CI is set: there they fail, so that nobody takes silence for a yes.
package testdb

import (
	"context"
	"errors"
	"net/url"
	"os"
	"strings"
	"sync"
	"testing"
	"time"
	"uuid"

	"github.com/jackc/pgx/v5"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/secret"
)

const (
	prefix = "test_"
	// what begins with this has all the tables and nothing in them, to be copied: that is much faster than making them for every test
	made = "tables_"
	// the address of a PgBouncer in front of that Postgres, like 127.0.0.1:15498
	pooler = "TEST_DATABASE_POOLER"
)

// Pooled is the way to a test's database that servers take: by way of the PgBouncer, if there is one. In CI there has to be.
func Pooled(t testing.TB, direct string) string {
	t.Helper()
	by := os.Getenv(pooler)
	if by == "" {
		if os.Getenv("CI") != "" {
			t.Fatal(pooler + " is not set")
		}
		return direct
	}
	at, err := url.Parse(direct)
	if err != nil {
		t.Fatal(err)
	}
	at.Host = by
	return at.String()
}

var swept sync.Once

// sweep drops what runs that were cut off have left behind, once for each run. Whatever is younger than a day may still be in use. How
// old one is stands in its name: an id begins with the time it was made.
func sweep(t testing.TB, from string) {
	ctx := context.Background()
	c, err := pgx.Connect(ctx, from)
	if err != nil {
		t.Fatal(err)
	}
	defer c.Close(ctx)
	rows, err := c.Query(ctx, "SELECT datname FROM pg_database WHERE starts_with(datname, $1) OR starts_with(datname, $2)", prefix, made)
	if err != nil {
		t.Fatal(err)
	}
	all, err := pgx.CollectRows(rows, pgx.RowTo[string])
	if err != nil {
		t.Fatal(err)
	}
	for _, name := range all {
		if !stale(name, time.Now()) {
			continue
		}
		// without force: one that somebody is still connected to stays
		if _, err := c.Exec(ctx, "DROP DATABASE IF EXISTS "+pgx.Identifier{name}.Sanitize()); err != nil {
			t.Logf("%s stays: %v", name, err)
		}
	}
}

// stale is one to sweep: old, and not what the tests copy now.
func stale(name string, now time.Time) bool {
	if rest, is := strings.CutPrefix(name, made); is {
		tables, id, _ := strings.Cut(rest, "_")
		return tables != database.Tables() && old(prefix+id, now)
	}
	return old(name, now)
}

// old says whether a database is one of ours, and from more than a day ago.
func old(name string, now time.Time) bool {
	id, ours := strings.CutPrefix(name, prefix)
	u, err := uuid.Parse(id)
	if !ours || err != nil || u[6]>>4 != 7 {
		return false
	}
	ms := int64(0)
	for _, b := range u[:6] {
		ms = ms<<8 | int64(b)
	}
	return now.Sub(time.UnixMilli(ms)) > 24*time.Hour
}

var tables = sync.OnceValue(func() string {
	name, err := template(context.Background(), os.Getenv("TEST_DATABASE_URL"))
	if err != nil {
		return "" // each test makes its own
	}
	return name
})

// template is the database to copy, made if nobody has yet. Tests of several packages run at once, so they take turns.
func template(ctx context.Context, from string) (string, error) {
	c, err := pgx.Connect(ctx, from)
	if err != nil {
		return "", err
	}
	defer c.Close(ctx)
	const turn = 0x7465737464
	if _, err := c.Exec(ctx, "SELECT pg_advisory_lock($1)", turn); err != nil {
		return "", err
	}
	var name string
	begins := made + database.Tables() + "_"
	err = c.QueryRow(ctx, "SELECT datname FROM pg_database WHERE starts_with(datname, $1) LIMIT 1", begins).Scan(&name)
	if !errors.Is(err, pgx.ErrNoRows) {
		return name, err
	}
	// it only gets its name once it is whole
	id := secret.ID()
	making := pgx.Identifier{prefix + id}.Sanitize()
	if _, err := c.Exec(ctx, "CREATE DATABASE "+making); err != nil {
		return "", err
	}
	at, err := url.Parse(from)
	if err != nil {
		return "", err
	}
	at.Path = "/" + prefix + id
	db, err := database.Open(ctx, database.Config{URL: at.String(), Most: 1}, Quiet())
	if err != nil {
		return "", err
	}
	db.Close()
	_, err = c.Exec(ctx, "ALTER DATABASE "+making+" RENAME TO "+pgx.Identifier{begins + id}.Sanitize())
	return begins + id, err
}

// Empty is the address of a database without any tables, which is gone after the test.
func Empty(t testing.TB) string { t.Helper(); return address(t, func() string { return "" }) }

// URL is the address of a database with all the tables and nothing in them, which is gone after the test.
func URL(t testing.TB) string { t.Helper(); return address(t, tables) }

func address(t testing.TB, like func() string) string {
	t.Helper()
	from := os.Getenv("TEST_DATABASE_URL")
	if from == "" {
		if os.Getenv("CI") != "" {
			t.Fatal("TEST_DATABASE_URL is not set")
		}
		t.Skip("needs a Postgres: set TEST_DATABASE_URL")
	}
	at, err := url.Parse(from)
	if err != nil {
		t.Fatal("TEST_DATABASE_URL is not an address")
	}
	swept.Do(func() { sweep(t, from) })
	name := prefix + secret.ID()
	do := func(sql, more string) error {
		ctx := context.Background()
		c, err := pgx.Connect(ctx, from)
		if err != nil {
			return err
		}
		defer c.Close(ctx)
		_, err = c.Exec(ctx, sql+pgx.Identifier{name}.Sanitize()+more)
		return err
	}
	copied := false
	if from := like(); from != "" {
		copied = do("CREATE DATABASE ", " TEMPLATE "+pgx.Identifier{from}.Sanitize()) == nil
	}
	if !copied {
		if err := do("CREATE DATABASE ", ""); err != nil {
			t.Fatal(err)
		}
	}
	t.Cleanup(func() {
		more := ""
		if os.Getenv(pooler) != "" {
			more = " WITH (FORCE)" // a PgBouncer keeps its connections for a while after everybody has left
		}
		if err := do("DROP DATABASE IF EXISTS ", more); err != nil {
			t.Error(err)
		}
	})
	at.Path = "/" + name
	return at.String()
}
