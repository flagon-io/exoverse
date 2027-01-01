package database_test

import (
	"database/sql"
	"os"
	"testing"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/pressly/goose/v3"

	"github.com/flagon-io/exoverse/internal/database/testdb"
)

// The tables can come, go without leaving anything behind, and come again.
func TestTheTablesComeAndGo(t *testing.T) {
	conn, err := sql.Open("pgx", testdb.Empty(t))
	if err != nil {
		t.Fatal(err)
	}
	defer conn.Close()
	p, err := goose.NewProvider(goose.DialectPostgres, conn, os.DirFS("migrations"))
	if err != nil {
		t.Fatal(err)
	}
	look := func() (n int) {
		t.Helper()
		if err := conn.QueryRowContext(t.Context(), "SELECT count(*) FROM information_schema.schemata WHERE schema_name IN ('accounts', 'world', 'space', 'house', 'story', 'agent', 'ideas', 'social')").Scan(&n); err != nil {
			t.Fatal(err)
		}
		return n
	}
	for i, want := range []int{8, 0, 8} {
		if want > 0 {
			_, err = p.Up(t.Context())
		} else {
			_, err = p.DownTo(t.Context(), 0)
		}
		if err != nil {
			t.Fatal(err)
		}
		if got := look(); got != want {
			t.Fatalf("%d schemas after step %d, not %d", got, i+1, want)
		}
	}
}
