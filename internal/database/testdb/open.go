package testdb

import (
	"io"
	"log/slog"
	"testing"

	"github.com/flagon-io/exoverse/internal/database"
)

// Quiet writes nothing down.
func Quiet() *slog.Logger { return slog.New(slog.NewTextHandler(io.Discard, nil)) }

// Open is an empty database with all the tables in it, which is gone after the test.
func Open(t testing.TB) *database.DB {
	t.Helper()
	direct := URL(t)
	db, err := database.Open(t.Context(), database.Config{URL: Pooled(t, direct), Direct: direct, Most: 12}, Quiet())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(db.Close)
	return db
}
