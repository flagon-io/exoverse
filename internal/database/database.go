// Package database opens Postgres: the one it is told about, or one of its own in the data folder, for whoever plays at home.
package database

import (
	"cmp"
	"context"
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"path/filepath"
	"regexp"
	"time"

	embedded "github.com/fergusstrange/embedded-postgres/v2"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/stdlib"
	"github.com/pressly/goose/v3"
	"github.com/pressly/goose/v3/lock"

	"github.com/flagon-io/exoverse/internal/telemetry"
)

//go:embed migrations/*.sql
var migrations embed.FS

// Tables is a name for the tables as they are now. It is another one after any change to the migrations.
func Tables() string {
	sum := sha256.New()
	all, _ := fs.Glob(migrations, "migrations/*.sql")
	for _, name := range all {
		raw, _ := migrations.ReadFile(name)
		fmt.Fprintln(sum, name, len(raw))
		sum.Write(raw)
	}
	return hex.EncodeToString(sum.Sum(nil))[:16]
}

type Config struct {
	URL string
	// Direct is the same database without a PgBouncer in between, for the migrations: they hold a lock for as long as they are connected.
	// Without one URL has to do.
	Direct  string
	DataDir string
	Port    uint32
	Most    int32
	// Bin is the folder of a Postgres that is installed here, the one with bin in it.
	Bin string
	// Supervisor is the program that looks after it.
	Supervisor string
}

type DB struct {
	pool *pgxpool.Pool
	own  *embedded.EmbeddedPostgres
}

// Querier is what one can ask of the database, in a transaction or outside of any.
type Querier interface {
	Exec(ctx context.Context, sql string, args ...any) (pgconn.CommandTag, error)
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
}
type within struct{}

// open is a transaction, and what is to happen once it has gone through.
type open struct {
	tx    pgx.Tx
	after []func(ctx context.Context)
}

// Q is the transaction that the context is in, or else the database itself. So a module can take part in what another one began.
func (db *DB) Q(ctx context.Context) Querier {
	if t, ok := ctx.Value(within{}).(*open); ok {
		return t.tx
	}
	return db.pool
}

// Do does everything in one go or nothing at all. Within another one it is a part of that.
func (db *DB) Do(ctx context.Context, work func(ctx context.Context) error) error {
	if Within(ctx) {
		return work(ctx)
	}
	t := &open{}
	if err := pgx.BeginFunc(ctx, db.pool, func(tx pgx.Tx) error {
		t.tx = tx
		return work(context.WithValue(ctx, within{}, t))
	}); err != nil {
		return err
	}
	for _, do := range t.after {
		do(ctx)
	}
	return nil
}

// Within says whether a transaction is open in this context.
func Within(ctx context.Context) bool { _, ok := ctx.Value(within{}).(*open); return ok }

// Carry gives a bare context the transaction of another one, if that has one: for reading, which then needs no second connection.
func Carry(from, to context.Context) context.Context {
	if t, ok := from.Value(within{}).(*open); ok {
		return context.WithValue(to, within{}, t)
	}
	return to
}

// After has something done once the transaction has gone through, before Do is over: at once if there is none, and never if it fails.
func (db *DB) After(ctx context.Context, do func(ctx context.Context)) {
	if t, ok := ctx.Value(within{}).(*open); ok {
		t.after = append(t.after, do)
		return
	}
	do(ctx)
}

// Turn waits until nobody else is at the thing with that name, and keeps it until the transaction is over.
func (db *DB) Turn(ctx context.Context, name string) error {
	_, err := db.Q(ctx).Exec(ctx, "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", name)
	return err
}

// Ping says whether the database is there.
func (db *DB) Ping(ctx context.Context) error { return db.pool.Ping(ctx) }

// All reads every row into a struct of its own, by the order of its fields. There is always a list, if an empty one.
func All[T any](ctx context.Context, q Querier, sql string, args ...any) ([]T, error) {
	rows, err := q.Query(ctx, sql, args...)
	if err != nil {
		return nil, err
	}
	all, err := pgx.CollectRows(rows, pgx.RowToStructByPos[T])
	if all == nil {
		all = []T{}
	}
	return all, err
}

// One reads the only row there is, and says whether there was one.
func One[T any](ctx context.Context, q Querier, sql string, args ...any) (T, bool, error) {
	var none T
	rows, err := q.Query(ctx, sql, args...)
	if err != nil {
		return none, false, err
	}
	one, err := pgx.CollectOneRow(rows, pgx.RowToStructByPos[T])
	if errors.Is(err, pgx.ErrNoRows) {
		return none, false, nil
	}
	return one, err == nil, err
}

func marshal(v any) ([]byte, error)     { return json.Marshal(v) }
func unmarshal(raw []byte, v any) error { return json.Unmarshal(raw, v) }

// Ms is a time the way clients have it.
func Ms(t time.Time) int64 { return t.UnixMilli() }

func Open(ctx context.Context, cfg Config, log *slog.Logger) (*DB, error) {
	db := &DB{}
	url := cfg.URL
	if url == "" {
		var err error
		if url, db.own, err = home(ctx, cfg, log); err != nil {
			return nil, err
		}
	}
	if err := migrate(ctx, cmp.Or(cfg.Direct, url), log); err != nil {
		db.Close()
		return nil, err
	}
	pc, err := pgxpool.ParseConfig(url)
	if err == nil {
		// A PgBouncer in transaction mode gives every question to whichever connection is free, so none may lean on what an earlier one
		// left behind, as a statement with a name does. Only what the answer looks like is remembered, and that on this side.
		pc.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeCacheDescribe
		pc.AfterConnect = func(_ context.Context, c *pgx.Conn) error {
			for name, oid := range map[string]uint32{"json": pgtype.JSONOID, "jsonb": pgtype.JSONBOID} {
				as := pgtype.Codec(&pgtype.JSONCodec{Marshal: marshal, Unmarshal: unmarshal})
				if name == "jsonb" {
					as = &pgtype.JSONBCodec{Marshal: marshal, Unmarshal: unmarshal}
				}
				c.TypeMap().RegisterType(&pgtype.Type{Name: name, OID: oid, Codec: as})
			}
			return nil
		}
		pc.MaxConnIdleTime = 5 * time.Minute // a database that sleeps while nobody plays waits for the last one to hang up
		if t := telemetry.Queries(); t != nil {
			pc.ConnConfig.Tracer = t
		}
		if cfg.Most > 0 {
			pc.MaxConns = cfg.Most
		}
		if db.pool, err = pgxpool.NewWithConfig(ctx, pc); err == nil {
			err = db.Ping(ctx)
		}
	}
	if err != nil {
		db.Close()
		return nil, fmt.Errorf("database: %w", err)
	}
	return db, nil
}

// home runs a Postgres of its own. One that is still there, from a server that was cut off, is taken as it is.
func home(ctx context.Context, cfg Config, log *slog.Logger) (string, *embedded.EmbeddedPostgres, error) {
	dir, err := filepath.Abs(filepath.Join(cfg.DataDir, "postgres"))
	if err != nil {
		return "", nil, fmt.Errorf("database: %w", err)
	}
	set := embedded.DefaultConfig().Port(cfg.Port).Database("exoverse").Logger(io.Discard).
		Storage(embedded.Storage{DataDir: filepath.Join(dir, "data")})
	if cfg.Bin != "" {
		set = set.BinariesPath(cfg.Bin)
	}
	if cfg.Supervisor != "" {
		set = set.Supervisor(cfg.Supervisor)
	}
	pg := embedded.NewDatabase(set)
	url := set.GetConnectionURL() // it has none by itself before it runs
	soon, stop := context.WithTimeout(ctx, 2*time.Second)
	defer stop()
	if conn, err := pgx.Connect(soon, url); err == nil {
		var at string
		err = conn.QueryRow(soon, "SHOW data_directory").Scan(&at)
		_ = conn.Close(ctx)
		if err != nil || filepath.Clean(at) != filepath.Join(dir, "data") {
			return "", nil, fmt.Errorf("database: port %d belongs to another database, at %s: set EXOVERSE_DATABASE_PORT", cfg.Port, at)
		}
		log.Info("the database is still running", "folder", dir)
		return url, nil, nil
	}
	log.Info("starting the database", "folder", dir)
	if err := pg.StartContext(ctx); err != nil {
		return "", nil, fmt.Errorf("database: start: %w", err)
	}
	return url, pg, nil
}

func migrate(ctx context.Context, url string, log *slog.Logger) error {
	cfg, err := pgx.ParseConfig(url)
	if err != nil {
		return errors.New("database: DATABASE_URL or DATABASE_DIRECT_URL can't be read") // and not repeated, since a password may be in it
	}
	// A change that waits for a table has everybody else wait behind it, so it gives up soon, and is tried again with the next start.
	// Not as a parameter of the connection: a PgBouncer in between refuses those it doesn't know.
	conn := stdlib.OpenDB(*cfg, stdlib.OptionAfterConnect(func(ctx context.Context, c *pgx.Conn) error {
		_, err := c.Exec(ctx, "SET lock_timeout = '5s'")
		return err
	}))
	defer func() { _ = conn.Close() }()
	files, err := fs.Sub(migrations, "migrations")
	if err != nil {
		return err
	}
	// several that start together take turns
	turns, err := lock.NewPostgresSessionLocker()
	if err != nil {
		return fmt.Errorf("database: %w", err)
	}
	p, err := goose.NewProvider(goose.DialectPostgres, conn, files, goose.WithSessionLocker(turns))
	if err != nil {
		return fmt.Errorf("database: %w", err)
	}
	if err := same(ctx, conn, files); err != nil {
		return err
	}
	done, err := p.Up(ctx)
	if err != nil {
		return fmt.Errorf("database: migrate: %w", err)
	}
	for _, d := range done {
		log.Info("migrated the database", "file", d.Source.Path)
	}
	if err := keep(ctx, conn, p, files); err != nil {
		return err
	}
	// whatever outlived a world that was thrown away: see Wipe
	var left bool
	if err := conn.QueryRowContext(ctx, "SELECT to_regclass('public.kept_aside') IS NOT NULL").Scan(&left); err != nil || !left {
		return err
	}
	return putBack(ctx, cfg, log)
}

// Wipe throws away everything we keep in a database: the schemas that the migrations make, and the list of which of them ran. It is for the
// time before the first release, when the tables change in place. Whatever else is in there stays, and the host and the admins have everything
// of theirs back with the next start: see aside.go.
func Wipe(ctx context.Context, url string) error {
	c, err := pgx.Connect(ctx, url)
	if err != nil {
		return errors.New("database: it can't be reached to be emptied") // and not why, since a password may be in it
	}
	defer func() { _ = c.Close(context.WithoutCancel(ctx)) }()
	drop := []string{"DROP TABLE IF EXISTS public.goose_db_version, public.migration_files"}
	files, err := fs.Glob(migrations, "migrations/*.sql")
	if err != nil {
		return err
	}
	for _, f := range files {
		raw, err := migrations.ReadFile(f)
		if err != nil {
			return err
		}
		for _, made := range schemas.FindAllStringSubmatch(string(raw), -1) {
			drop = append(drop, "DROP SCHEMA IF EXISTS "+pgx.Identifier{made[1]}.Sanitize()+" CASCADE")
		}
	}
	return pgx.BeginFunc(ctx, c, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SET LOCAL lock_timeout = '20s'"); err != nil {
			return err
		}
		if err := putAside(ctx, tx); err != nil {
			return fmt.Errorf("database: what is to be kept: %w", err)
		}
		for _, sql := range drop {
			if _, err := tx.Exec(ctx, sql); err != nil {
				return fmt.Errorf("database: empty: %w", err)
			}
		}
		return nil
	})
}

var schemas = regexp.MustCompile(`(?m)^CREATE SCHEMA (\w+);`)

func (db *DB) Close() {
	if db.pool != nil {
		db.pool.Close()
	}
	if db.own != nil {
		_ = db.own.Close()
	}
}
