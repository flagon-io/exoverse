package database

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"fmt"
	"io/fs"
	"path"
	"strings"

	"github.com/pressly/goose/v3"
)

// sum is what a migration does, as a number. Comments, empty lines and the way lines end don't count.
func sum(raw []byte) string {
	h := sha256.New()
	for line := range strings.Lines(string(raw)) {
		if line = strings.TrimSpace(line); line != "" && !strings.HasPrefix(line, "--") {
			fmt.Fprintln(h, line)
		}
	}
	return hex.EncodeToString(h.Sum(nil))
}

// same refuses tables that were made from another version of a file than the one in here: such a file is not run twice, so the server
// would come up and fail later. A file that only the database knows is from a newer server, and fine: that is how a deploy is taken back.
func same(ctx context.Context, conn *sql.DB, files fs.FS) error {
	var there bool
	if err := conn.QueryRowContext(ctx, "SELECT to_regclass('public.migration_files') IS NOT NULL").Scan(&there); err != nil {
		return fmt.Errorf("database: %w", err)
	}
	if !there {
		return nil
	}
	rows, err := conn.QueryContext(ctx, "SELECT file, sum FROM public.migration_files")
	if err != nil {
		return fmt.Errorf("database: %w", err)
	}
	defer func() { _ = rows.Close() }()
	for rows.Next() {
		var file, was string
		if err := rows.Scan(&file, &was); err != nil {
			return fmt.Errorf("database: %w", err)
		}
		if raw, err := fs.ReadFile(files, file); err == nil && sum(raw) != was {
			return fmt.Errorf("database: %s has changed since the tables were made from it. Empty the database, or change the tables by hand and then DELETE FROM migration_files (docs/server.md)", file)
		}
	}
	return rows.Err()
}

// keep writes down what each file was that the tables are made from. What is written stays.
func keep(ctx context.Context, conn *sql.DB, p *goose.Provider, files fs.FS) error {
	tx, err := conn.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("database: %w", err)
	}
	defer func() { _ = tx.Rollback() }()
	// several that start together take turns: IF NOT EXISTS alone lets two of them make it at once
	for _, do := range []string{
		"SELECT pg_advisory_xact_lock(hashtextextended('migration files', 0))",
		"CREATE TABLE IF NOT EXISTS public.migration_files (file text PRIMARY KEY, sum text NOT NULL)",
	} {
		if _, err := tx.ExecContext(ctx, do); err != nil {
			return fmt.Errorf("database: %w", err)
		}
	}
	for _, s := range p.ListSources() {
		file := path.Base(s.Path)
		raw, err := fs.ReadFile(files, file)
		if err != nil {
			return fmt.Errorf("database: %w", err)
		}
		if _, err := tx.ExecContext(ctx, "INSERT INTO public.migration_files (file, sum) VALUES ($1, $2) ON CONFLICT DO NOTHING", file, sum(raw)); err != nil {
			return fmt.Errorf("database: %w", err)
		}
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("database: %w", err)
	}
	return nil
}
