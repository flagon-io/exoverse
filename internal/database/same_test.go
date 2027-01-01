package database_test

import (
	"strings"
	"testing"

	"github.com/jackc/pgx/v5"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/database/testdb"
)

func TestWipeLeavesNothingOfOursAndAllOfTheRest(t *testing.T) {
	url := testdb.Empty(t)
	start := func() {
		t.Helper()
		db, err := database.Open(t.Context(), database.Config{URL: url, Most: 1}, testdb.Quiet())
		if err != nil {
			t.Fatal(err)
		}
		db.Close()
	}
	if err := database.Wipe(t.Context(), url); err != nil {
		t.Fatal("with nothing in it:", err)
	}
	start()
	c, err := pgx.Connect(t.Context(), url)
	if err != nil {
		t.Fatal(err)
	}
	defer c.Close(t.Context())
	// tables of an older version, which a start by itself refuses
	if _, err := c.Exec(t.Context(), "CREATE TABLE public.theirs (a int); ALTER TABLE accounts.accounts DROP COLUMN looks; UPDATE migration_files SET sum = 'x'"); err != nil {
		t.Fatal(err)
	}
	if err := database.Wipe(t.Context(), url); err != nil {
		t.Fatal(err)
	}
	start()
	var looks, theirs bool
	if err := c.QueryRow(t.Context(), "SELECT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'accounts' AND table_name = 'accounts' AND column_name = 'looks'), to_regclass('public.theirs') IS NOT NULL").Scan(&looks, &theirs); err != nil {
		t.Fatal(err)
	}
	if !looks || !theirs {
		t.Errorf("made anew: %v, kept what isn't ours: %v", looks, theirs)
	}
}

func TestTablesFromAnotherVersionAreRefused(t *testing.T) {
	url := testdb.Empty(t)
	start := func() error {
		db, err := database.Open(t.Context(), database.Config{URL: url, Most: 1}, testdb.Quiet())
		if err == nil {
			db.Close()
		}
		return err
	}
	do := func(sql string) {
		t.Helper()
		c, err := pgx.Connect(t.Context(), url)
		if err != nil {
			t.Fatal(err)
		}
		defer c.Close(t.Context())
		if _, err := c.Exec(t.Context(), sql); err != nil {
			t.Fatal(err)
		}
	}
	for range 2 {
		if err := start(); err != nil {
			t.Fatal("the same version:", err)
		}
	}
	do("INSERT INTO goose_db_version (version_id, is_applied) VALUES (99999, true); INSERT INTO migration_files VALUES ('99999_later.sql', 'x')")
	if err := start(); err != nil {
		t.Fatal("tables from a newer server:", err)
	}
	do("UPDATE migration_files SET sum = 'x' WHERE file = '00001_start.sql'")
	if err := start(); err == nil || !strings.Contains(err.Error(), "00001_start.sql has changed") {
		t.Fatal("a file that has changed:", err)
	}
	do("DELETE FROM migration_files")
	if err := start(); err != nil {
		t.Fatal("changed by hand to match:", err)
	}
}
