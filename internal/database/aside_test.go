package database

import (
	"context"
	"io"
	"log/slog"
	"os"
	"regexp"
	"slices"
	"strings"
	"testing"

	"github.com/jackc/pgx/v5"
)

var (
	tables   = regexp.MustCompile(`(?s)CREATE (?:UNLOGGED )?TABLE (\w+\.\w+) \((.*?)\);\n`)
	somebody = regexp.MustCompile(`(?m)\b(account|who|asker|LIKE accounts\.owed INCLUDING ALL|agent) `)
)

// leftBehind are the tables with somebody in them that a world which is thrown away takes along: what is under way, what others said, and
// what is written down about everybody.
var leftBehind = []string{"accounts.bans", "accounts.letters", "accounts.log", "accounts.owed", "accounts.pairings", "accounts.tries", "agent.codes", "ideas.ideas", "social.bids", "social.members", "social.reports", "social.said", "space.owed", "world.brought", "world.offers", "world.owed"}

// Whoever adds a table with an account in it has to say what becomes of it.
func TestEveryTableWithSomebodyInItIsKeptOrLeftOnPurpose(t *testing.T) {
	raw, err := migrations.ReadFile("migrations/00001_start.sql")
	if err != nil {
		t.Fatal(err)
	}
	for _, m := range tables.FindAllStringSubmatch(string(raw), -1) {
		if !somebody.MatchString(m[2]) {
			continue
		}
		kept := slices.ContainsFunc(aside, func(a struct{ table, where string }) bool { return a.table == m[1] })
		if left := slices.Contains(leftBehind, m[1]); kept == left {
			t.Errorf("%s: kept %v, left behind %v", m[1], kept, left)
		}
	}
}

// fill makes a host, an admin and a stranger, each with a house and a few things.
func fill(t *testing.T, c *pgx.Conn) {
	t.Helper()
	do(t, c, `
		INSERT INTO accounts.accounts (id, name, looks, host, admin, home, kept) SELECT a, n, '{"hair":"long"}', n = 'host', n = 'admin', 'house', '{"a":[1,"x"]}'
			FROM (VALUES ('00000000-0000-7000-8000-000000000001'::uuid, 'host'), ('00000000-0000-7000-8000-000000000002', 'admin'), ('00000000-0000-7000-8000-000000000003', 'stranger')) v (a, n);
		INSERT INTO accounts.logins (account, email, password) SELECT id, name || '@example.com', 'hash of ' || name FROM accounts.accounts;
		INSERT INTO accounts.sessions (id, hash, name, account) SELECT gen_random_uuid(), 'cookie of ' || name, 'browser', id FROM accounts.accounts;
		INSERT INTO accounts.log (id, who, name, did) SELECT gen_random_uuid(), id, name, 'something' FROM accounts.accounts;
		INSERT INTO world.claims (plot, tile, outline, account) SELECT 'lot ' || name, '1-1', '[[0.1,2.5e-7],[3,4]]', id FROM accounts.accounts;
		INSERT INTO world.blueprints (id, name, data, off, tile, x, z, turn, account, builder) SELECT id, 'house of ' || name, '{"rooms":[1,2]}', '{shed,"a, b"}', '1-1', 0.1, 1e-9, 1.0/3, id, '00000000-0000-7000-8000-000000000003' FROM accounts.accounts;
		INSERT INTO world.versions (blueprint, n, note, data) SELECT id, 1, 'before', '{}' FROM accounts.accounts;
		INSERT INTO world.models (id, body, faces, low, high, who, state) SELECT 'model of ' || name, '\x00ff10', 2, '{0,0.1,-3}', '{1,2,3}', id, 'in' FROM accounts.accounts;
		INSERT INTO world.homes (account, blueprint) SELECT id, id FROM accounts.accounts;
		INSERT INTO world.keys (owner, account) SELECT a.id, b.id FROM accounts.accounts a, accounts.accounts b WHERE a.id <> b.id;
		INSERT INTO house.layouts (id, account, home, chosen, name, data) SELECT gen_random_uuid(), id, id, true, 'mine', '{"sofa":1}' FROM accounts.accounts;
		INSERT INTO story.stories (account, story, bundles) SELECT id, '{"money":200,"left":""}', '{one,two}' FROM accounts.accounts;
		INSERT INTO story.receipts (id, account, change, had, paid) SELECT gen_random_uuid(), id, -9007199254740993, 5, true FROM accounts.accounts;
		INSERT INTO agent.clients (id, name, redirects) VALUES ('app', 'An app', '{http://localhost/}'), ('other', 'Another', '{}');
		INSERT INTO agent.agents (id, account, name, client, host, resource, may) SELECT id, id, 'An app', CASE name WHEN 'stranger' THEN 'other' ELSE 'app' END, 'h', 'r', '{build}' FROM accounts.accounts;
		INSERT INTO agent.tokens (hash, agent, kind, expires_at) SELECT name, id, 'refresh', now() FROM accounts.accounts;
		INSERT INTO social.friends (asker, asked, since) VALUES ('00000000-0000-7000-8000-000000000001', '00000000-0000-7000-8000-000000000002', now()), ('00000000-0000-7000-8000-000000000003', '00000000-0000-7000-8000-000000000001', now())`)
}
func do(t *testing.T, c *pgx.Conn, sql string) {
	t.Helper()
	if _, err := c.Exec(t.Context(), sql); err != nil {
		t.Fatal(err)
	}
}

// all is everything that is in the kept tables, but for whoever built the houses.
func all(t *testing.T, c *pgx.Conn) []string {
	t.Helper()
	out := []string{}
	for _, a := range aside {
		rows, err := c.Query(t.Context(), "SELECT $1 || ' ' || (to_jsonb(t) - 'builder' - 'based')::text FROM "+a.table+" t WHERE "+a.where+" ORDER BY 1", a.table)
		if err != nil {
			t.Fatal(err)
		}
		these, err := pgx.CollectRows(rows, pgx.RowTo[string])
		if err != nil {
			t.Fatal(a.table, err)
		}
		out = append(out, these...)
	}
	return out
}

func start(t *testing.T, url string) error {
	t.Helper()
	db, err := Open(t.Context(), Config{URL: url, Most: 1}, slog.New(slog.NewTextHandler(io.Discard, nil)))
	if err == nil {
		db.Close()
	}
	return err
}

// empty is a database of its own. The helpers in testdb use this package, so a test inside of it can't use them.
func empty(t *testing.T) (string, *pgx.Conn) {
	t.Helper()
	from := os.Getenv("TEST_DATABASE_URL")
	if from == "" {
		t.Skip("needs TEST_DATABASE_URL")
	}
	name := "aside_" + strings.ToLower(regexp.MustCompile(`\W`).ReplaceAllString(t.Name(), ""))[:20]
	admin, err := pgx.Connect(t.Context(), from)
	if err != nil {
		t.Fatal(err)
	}
	do(t, admin, "DROP DATABASE IF EXISTS "+name+" WITH (FORCE)")
	do(t, admin, "CREATE DATABASE "+name)
	url := regexp.MustCompile(`/[^/?]*(\?|$)`).ReplaceAllString(from, "/"+name+"$1")
	c, err := pgx.Connect(t.Context(), url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		_ = c.Close(context.Background())
		_, _ = admin.Exec(context.Background(), "DROP DATABASE IF EXISTS "+name+" WITH (FORCE)")
		_ = admin.Close(context.Background())
	})
	return url, c
}

func TestTheHostAndTheAdminsOutliveAWorldThatIsThrownAway(t *testing.T) {
	url, c := empty(t)
	if err := start(t, url); err != nil {
		t.Fatal(err)
	}
	fill(t, c)
	// a table that has one column more than the next version, and one less
	do(t, c, "ALTER TABLE world.homes ADD COLUMN gone text DEFAULT 'x'; ALTER TABLE story.receipts DROP COLUMN undone_at")
	before := all(t, c)
	for range 2 {
		if err := Wipe(t.Context(), url); err != nil {
			t.Fatal(err)
		}
		if err := start(t, url); err != nil {
			t.Fatal(err)
		}
	}
	do(t, c, "ALTER TABLE world.homes ADD COLUMN gone text DEFAULT 'x'; ALTER TABLE story.receipts DROP COLUMN undone_at")
	after := all(t, c)
	if !slices.Equal(before, after) {
		t.Errorf("before:\n%s\nafter:\n%s", strings.Join(before, "\n"), strings.Join(after, "\n"))
	}
	if len(after) < 25 {
		t.Errorf("only %d rows", len(after))
	}
	var strangers, built, log int
	var aside bool
	if err := c.QueryRow(t.Context(), `SELECT (SELECT count(*) FROM accounts.accounts WHERE NOT host AND NOT admin) + (SELECT count(*) FROM world.blueprints WHERE name LIKE '%stranger') + (SELECT count(*) FROM agent.clients WHERE id = 'other') + (SELECT count(*) FROM world.keys) - 2,
		(SELECT count(*) FROM world.blueprints WHERE builder IS NOT NULL), (SELECT count(*) FROM accounts.log), to_regclass('public.kept_aside') IS NOT NULL`).Scan(&strangers, &built, &log, &aside); err != nil {
		t.Fatal(err)
	}
	if strangers != 0 || built != 0 || log != 0 || aside {
		t.Errorf("strangers %d, built by nobody %d, log %d, still aside %v", strangers, built, log, aside)
	}
}

func TestWhatCannotBePutBackStaysAside(t *testing.T) {
	url, c := empty(t)
	if err := start(t, url); err != nil {
		t.Fatal(err)
	}
	fill(t, c)
	before := all(t, c)
	if err := Wipe(t.Context(), url); err != nil {
		t.Fatal(err)
	}
	do(t, c, `INSERT INTO public.kept_aside (name, body) VALUES ('world.homes', '{"account": "no uuid"}')`)
	for range 2 {
		if err := start(t, url); err == nil || !strings.Contains(err.Error(), "world.homes can't be put back") {
			t.Fatal(err)
		}
		// another try throws away the empty tables, and not what is aside
		if err := Wipe(t.Context(), url); err != nil {
			t.Fatal(err)
		}
	}
	do(t, c, `DELETE FROM public.kept_aside WHERE body = '{"account": "no uuid"}'`)
	if err := start(t, url); err != nil {
		t.Fatal(err)
	}
	if after := all(t, c); !slices.Equal(before, after) {
		t.Errorf("before %d rows, after %d", len(before), len(after))
	}
}
