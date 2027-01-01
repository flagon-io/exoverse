package telemetry

import (
	"context"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/trace"
)

// Queries follows what the database is asked, by verb and table alone. What is asked with it is never looked at, and neither is the rest
// of the text. Nil while telemetry is off, so that a query costs what it did.
func Queries() pgx.QueryTracer {
	if !On() {
		return nil
	}
	return queries{}
}

type queries struct{}
type asked struct{}
type question struct {
	name  string
	begin time.Time
	span  trace.Span
}

func (queries) TraceQueryStart(ctx context.Context, _ *pgx.Conn, d pgx.TraceQueryStartData) context.Context {
	s := now.Load()
	if s == nil {
		return ctx
	}
	q := &question{name: named(d.SQL), begin: time.Now(), span: trace.SpanFromContext(ctx)}
	if in(ctx) {
		ctx, q.span = s.tracer.Start(ctx, q.name, trace.WithSpanKind(trace.SpanKindClient), trace.WithAttributes(attribute.String("db.system.name", "postgresql")))
	} else {
		q.span = trace.SpanFromContext(context.Background())
	}
	return context.WithValue(ctx, asked{}, q)
}

func (queries) TraceQueryEnd(ctx context.Context, _ *pgx.Conn, d pgx.TraceQueryEndData) {
	q, _ := ctx.Value(asked{}).(*question)
	s := now.Load()
	if q == nil {
		return
	}
	how := say(q.span, d.Err)
	q.span.End()
	if s != nil {
		s.time(s.queries, q.begin, attribute.String("db.query.summary", q.name), attribute.String("exoverse.result", how))
	}
}

// verbs are all that a query can begin with here.
var verbs = map[string]bool{"SELECT": true, "INSERT": true, "UPDATE": true, "DELETE": true, "WITH": true, "BEGIN": true, "COMMIT": true, "ROLLBACK": true, "SET": true, "LOCK": true, "SAVEPOINT": true, "TRUNCATE": true}

// named is the verb of a query and the first table of ours in it. Every table has a schema, and nothing else counts as one.
func named(sql string) string {
	verb, next := "", false
	for word := range strings.FieldsFuncSeq(sql, func(r rune) bool { return r <= ' ' || r == '(' || r == ')' || r == ',' || r == ';' }) {
		up := strings.ToUpper(word)
		if verb == "" {
			if !verbs[up] {
				return "other"
			}
			verb = up
			next = up == "UPDATE"
			continue
		}
		if next && table(word) {
			return verb + " " + word
		}
		next = up == "FROM" || up == "INTO" || up == "UPDATE" || up == "JOIN" || up == "TRUNCATE"
	}
	return verb
}

// schemas are where the domains keep their tables.
var schemas = map[string]bool{"accounts": true, "agent": true, "house": true, "ideas": true, "social": true, "space": true, "story": true, "world": true}

func table(word string) bool {
	schema, name, ok := strings.Cut(word, ".")
	if !ok || !schemas[schema] || name == "" {
		return false
	}
	for _, r := range name {
		if r != '_' && (r < 'a' || r > 'z') {
			return false
		}
	}
	return true
}
