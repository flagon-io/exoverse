// Command exoverse is the server of the game, and what one needs to look after it.
package main

import (
	"cmp"
	"context"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"syscall"
	"time"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/config"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/saved"
	"github.com/flagon-io/exoverse/internal/server"
	"github.com/flagon-io/exoverse/internal/telemetry"
	"github.com/flagon-io/exoverse/internal/web"
	"github.com/flagon-io/exoverse/internal/world"
	"github.com/urfave/cli/v3"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := command().Run(ctx, os.Args); err != nil {
		fmt.Fprintln(os.Stderr, "exoverse:", err)
		stop()
		os.Exit(1)
	}
}

// command is everything one can ask of the server from a terminal. Without a name it runs the game.
func command() *cli.Command {
	return &cli.Command{
		Name:                  "exoverse",
		Usage:                 "the server of the game, and what one needs to look after it",
		Description:           "Every setting is an environment variable: see docs/server.md.",
		DefaultCommand:        "serve",
		Suggest:               true,
		EnableShellCompletion: true,
		Commands: []*cli.Command{
			{Name: "serve", Usage: "runs the game; EXOVERSE_ROLES says which parts of it", Action: with(serve)},
			{Name: "pair", Usage: "makes a link for another browser of the host's", Action: with(pair), Commands: []*cli.Command{
				{Name: "friend", Usage: "makes one for somebody new", Action: with(invite)},
			}},
			{Name: "account", Usage: "makes an account, or gives one a new password, and prints it. Whoever signs in with that chooses their own first", ArgsUsage: "<name>", Flags: []cli.Flag{
				&cli.StringFlag{Name: "email", Usage: "the address letters go to; one that is there already keeps its own"},
				&cli.BoolFlag{Name: "host", Usage: "this world is theirs from now on, and nobody else's"},
				&cli.BoolFlag{Name: "admin", Usage: "they look after this world as well"},
			}, Action: with(account)},
			{Name: "world", Usage: "writes the whole world into one file, or reads it from one", Commands: []*cli.Command{
				{Name: "save", Usage: "writes it into a new file", ArgsUsage: "<file>", Action: with(save)},
				{Name: "load", Usage: "puts the one in a file in the place of this one", ArgsUsage: "<file>", Action: with(load)},
			}},
			{Name: "places", Usage: "writes down what the map says about the places the story goes to, for whoever works on the game", ArgsUsage: "<folder> [id...]", Action: with(places)},
			{Name: "map", Usage: "says what the map has at a public spot, how sure that is, and what is left out. South or west of zero: map -- -33.86 151.21", ArgsUsage: "<lat> <lon>", Action: with(mapped)},
			{Name: "followups", Usage: "what is open, with the photos and videos as file paths", Action: with(list), Commands: []*cli.Command{
				{Name: "list", Usage: "what is open", Action: with(list)},
				{Name: "open", Usage: "opens one again", ArgsUsage: "<id> [what changed]", Action: with(mark)},
				{Name: "doing", Usage: "says that somebody is at it", ArgsUsage: "<id> [what changed]", Action: with(mark)},
				{Name: "done", Usage: "says that it is done", ArgsUsage: "<id> [what changed]", Action: with(mark)},
			}},
			{Name: "migrate", Usage: "brings the tables up to this version and ends, for doing that before the servers are replaced", Flags: []cli.Flag{
				&cli.BoolFlag{Name: "afresh", Usage: "throws away everybody and everything first; refused where OPEN is true"},
			}, Action: func(ctx context.Context, c *cli.Command) error {
				cfg, err := config.Load()
				if err != nil {
					return err
				}
				if cfg.DatabaseURL == "" {
					fmt.Println("No DATABASE_URL: a server with a database of its own does this as it starts.")
					return nil
				}
				if c.Bool("afresh") {
					if cfg.Open {
						return errors.New("strangers may have accounts here (OPEN is true), so nothing is thrown away: leave out --afresh")
					}
					if err := database.Wipe(ctx, cmp.Or(cfg.DatabaseDirect, cfg.DatabaseURL)); err != nil {
						return err
					}
				}
				db, err := database.Open(ctx, database.Config{URL: cfg.DatabaseURL, Direct: cfg.DatabaseDirect, Most: 1}, slog.New(slog.NewTextHandler(os.Stderr, nil)))
				if err != nil {
					return err
				}
				db.Close()
				return nil
			}},
			{Name: "healthcheck", Usage: "whether the server on this computer answers", Action: func(ctx context.Context, _ *cli.Command) error {
				cfg, err := config.Load()
				if err != nil {
					return err
				}
				return healthy(ctx, cfg)
			}},
		},
	}
}

// with gives a command the server to work on, and closes it afterwards.
func with(do func(context.Context, *server.App, *cli.Command) error) cli.ActionFunc {
	return func(ctx context.Context, c *cli.Command) error {
		// whoever mistypes the name of a command ends up at the one above it, with that name as an argument
		if c.Args().Present() && c.ArgsUsage == "" {
			return fmt.Errorf("%s knows no %q; see exoverse help", c.FullName(), c.Args().First())
		}
		if strings.HasPrefix(c.ArgsUsage, "<") && !c.Args().Present() {
			return fmt.Errorf("%s %s", c.FullName(), c.ArgsUsage)
		}
		cfg, err := config.Load()
		if err != nil {
			return err
		}
		if c.Name != "serve" && cfg.Split() {
			return errors.New("this needs everything in one program: leave out the addresses of the other domains, and give it the database")
		}
		if c.Name != "serve" && cfg.ClusterPort != 0 {
			cfg.ClusterPort = -1 // any: the server that runs next to this has the one that is written down
		}
		level := slog.LevelInfo
		if err := level.UnmarshalText([]byte(cfg.LogLevel)); err != nil {
			return fmt.Errorf("EXOVERSE_LOG_LEVEL: %w", err)
		}
		if c.Name != "serve" && level < slog.LevelWarn {
			level = slog.LevelWarn
		}
		var h slog.Handler = slog.NewTextHandler(os.Stderr, &slog.HandlerOptions{Level: level})
		if cfg.LogFormat == "json" {
			h = slog.NewJSONHandler(os.Stderr, &slog.HandlerOptions{Level: level})
		}
		if c.Name == "serve" {
			t := cfg.Telemetry
			stop, err := telemetry.Open(ctx, telemetry.Config{Endpoint: t.Endpoint, Protocol: t.Protocol, Off: t.Off, Roles: cfg.Roles}, slog.New(h))
			if err != nil {
				return err
			}
			defer stop()
		}
		app, err := server.New(ctx, cfg, slog.New(h))
		if err != nil {
			return err
		}
		defer app.Close()
		return do(ctx, app, c)
	}
}

func serve(ctx context.Context, app *server.App, _ *cli.Command) error { return app.Serve(ctx) }

func healthy(ctx context.Context, cfg config.Config) error {
	_, port, err := net.SplitHostPort(cfg.Addr)
	if err != nil {
		return err
	}
	ctx, stop := context.WithTimeout(ctx, 4*time.Second)
	defer stop()
	r, err := http.NewRequestWithContext(ctx, http.MethodGet, "http://127.0.0.1:"+port+"/readyz", nil)
	if err != nil {
		return err
	}
	got, err := http.DefaultClient.Do(r)
	if err != nil {
		return err
	}
	defer func() { _ = got.Body.Close() }()
	if got.StatusCode != http.StatusOK {
		return fmt.Errorf("it says %s", got.Status)
	}
	return nil
}

func pair(ctx context.Context, app *server.App, _ *cli.Command) error {
	host, err := app.Accounts().Host(ctx)
	if err != nil {
		return err
	}
	if host == nil {
		return errors.New("nobody runs this world yet: exoverse account <name> --email <address> --host")
	}
	return links(ctx, app, &host.ID)
}

// account has one made, whoever is at the terminal being the one who may say so.
func account(ctx context.Context, app *server.App, c *cli.Command) error {
	a, word, err := app.Accounts().Make(ctx, accounts.Making{Name: c.Args().First(), Email: c.String("email"), Host: c.Bool("host"), Admin: c.Bool("admin")})
	if err != nil {
		return err
	}
	is := ""
	switch {
	case a.Host:
		is = ", who runs this world"
	case a.Admin:
		is = ", who is an admin"
	}
	fmt.Printf("%s%s. Sign in with this password, and choose your own. It is shown only now:\n  %s\n", a.Name, is, word)
	return nil
}

func invite(ctx context.Context, app *server.App, _ *cli.Command) error { return links(ctx, app, nil) }

func links(ctx context.Context, app *server.App, as *string) error {
	all, err := app.Accounts().Links(ctx, 15*time.Minute, as)
	if err != nil {
		return err
	}
	fmt.Println("Open one of these within 15 minutes. It works once.")
	for _, l := range all {
		fmt.Println("  " + l)
	}
	return nil
}

func save(ctx context.Context, app *server.App, c *cli.Command) error {
	w, err := app.Saves().Save(ctx)
	if err != nil {
		return err
	}
	f, err := os.OpenFile(c.Args().First(), os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o600) // never over another one
	if err != nil {
		return err
	}
	return errors.Join(json.MarshalWrite(f, w), f.Close())
}

func load(ctx context.Context, app *server.App, c *cli.Command) error {
	f, err := os.Open(c.Args().First())
	if err != nil {
		return err
	}
	defer func() { _ = f.Close() }()
	raw, err := io.ReadAll(f)
	if err != nil {
		return err
	}
	var w saved.World
	if err := json.Unmarshal(raw, &w); err != nil {
		return fmt.Errorf("that is not a saved world: %w", err)
	}
	return app.Saves().Load(ctx, &w, "")
}

// places asks for each place that a quest leads to, or only for those named.
func places(ctx context.Context, app *server.App, c *cli.Command) error {
	only := c.Args().Tail()
	var missing error
	for _, l := range world.Visited() {
		if len(only) > 0 && !slices.Contains(only, l.ID) {
			continue
		}
		raw, err := app.World().Stock(ctx, geo.LatLon{Lat: l.Lat, Lon: l.Lon})
		if err != nil {
			// what came of it is kept, so the next time goes on from there
			missing = errors.Join(missing, fmt.Errorf("%s: %w", l.ID, err))
			continue
		}
		if err := os.WriteFile(filepath.Join(c.Args().First(), l.ID+".zip"), raw, 0o644); err != nil {
			return err
		}
		fmt.Printf("%-12s %6d kB\n", l.ID, len(raw)/1000)
	}
	return missing
}

// mapped is what the map has at a spot.
func mapped(ctx context.Context, app *server.App, c *cli.Command) error {
	lat, err := strconv.ParseFloat(strings.Trim(c.Args().Get(0), ","), 64)
	lon, wrong := strconv.ParseFloat(c.Args().Get(1), 64)
	if err := errors.Join(err, wrong); err != nil {
		return err
	}
	said, err := app.World().Report(ctx, geo.LatLon{Lat: lat, Lon: lon})
	fmt.Print(said)
	return err
}

// mark is followups open, doing and done.
func mark(ctx context.Context, app *server.App, c *cli.Command) error {
	var result *string
	if words := strings.Join(c.Args().Tail(), " "); words != "" {
		result = &words
	}
	return app.House().Mark(ctx, c.Args().First(), c.Name, result)
}

func list(ctx context.Context, app *server.App, _ *cli.Command) error {
	all, err := app.House().Followups(ctx)
	if err != nil {
		return err
	}
	n := 0
	for _, f := range all {
		if f.Status == "done" {
			continue
		}
		n++
		room, text := "No room", f.Text
		if f.Room != nil {
			room = *f.Room
		}
		if text == "" {
			text = "(no text)"
		}
		fmt.Printf("\n## %s  %s  (%s, from %s, %s)\n%s\n", f.ID, room, f.Status, f.Source, time.UnixMilli(f.Created).Format(time.DateTime), text)
		for _, m := range f.Media {
			at, err := app.House().Fetch(ctx, m, app.DataDir())
			if err != nil {
				at = "its file can't be had: " + web.Kind(err)
			}
			if m.Of != nil && m.At != nil {
				fmt.Printf("- still at %.1f s of %s: %s\n", *m.At, *m.Of, at)
			} else {
				fmt.Printf("- %s %s: %s\n", m.Type, m.ID, at)
			}
		}
	}
	if n == 0 {
		fmt.Println("Nothing to follow up.")
	}
	return nil
}
