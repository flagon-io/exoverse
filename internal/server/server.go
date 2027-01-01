// Package server puts the modules together into one program. Which of them do their work here is a setting: all of them, which is one
// container, or some, with the others in processes of their own that share the database and the bus.
package server

import (
	"cmp"
	"context"
	"encoding/json/v2"
	"errors"
	"fmt"
	"log/slog"
	"net"
	"net/http"
	"os"
	"strings"
	"time"

	share "github.com/flagon-io/exoverse/content"
	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/agent"
	"github.com/flagon-io/exoverse/internal/bus"
	"github.com/flagon-io/exoverse/internal/calls"
	players "github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	news "github.com/flagon-io/exoverse/internal/clients/live"
	told "github.com/flagon-io/exoverse/internal/clients/story"
	"github.com/flagon-io/exoverse/internal/comics"
	"github.com/flagon-io/exoverse/internal/config"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/house"
	"github.com/flagon-io/exoverse/internal/ideas"
	"github.com/flagon-io/exoverse/internal/live"
	"github.com/flagon-io/exoverse/internal/maps"
	"github.com/flagon-io/exoverse/internal/owed"
	"github.com/flagon-io/exoverse/internal/play"
	"github.com/flagon-io/exoverse/internal/post"
	"github.com/flagon-io/exoverse/internal/saves"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/social"
	"github.com/flagon-io/exoverse/internal/space"
	"github.com/flagon-io/exoverse/internal/store"
	"github.com/flagon-io/exoverse/internal/story"
	"github.com/flagon-io/exoverse/internal/sudo"
	"github.com/flagon-io/exoverse/internal/telemetry"
	"github.com/flagon-io/exoverse/internal/web"
	"github.com/flagon-io/exoverse/internal/world"
)

// App is every module, ready to work.
type App struct {
	cfg config.Config
	log *slog.Logger
	db  *database.DB
	bus bus.Bus

	who    *accounts.Service
	live   *live.Service
	story  *story.Service
	world  *world.Service
	space  *space.Service
	house  *house.Service
	play   *play.Service
	social *social.Service
	agent  *agent.Service
	saves  *saves.Service
	ideas  *ideas.Service
	comics *comics.Service
	// bucket has the files that several servers share, if there is one
	bucket *store.Bucket
	awake  awake
	// blind ends what is reported of this one while it runs (package telemetry).
	blind []func()
	// line is where players come in, if a test has opened it already, and quiet where whoever runs this world does.
	line, quiet net.Listener

	// how everybody asks for what is another domain, in here or elsewhere. Those above are nil if they are elsewhere.
	ways    map[string]calls.Way
	desks   []*calls.Desk
	players *players.Client
	homes   *homes.Client
	told    *told.Client
}

// way is how one gets to a desk in the same program. A test takes the long way round, to see that it makes no difference.
var way = calls.Here

// New opens the database and the bus, and builds the modules on top. Nothing works yet.
func New(ctx context.Context, cfg config.Config, log *slog.Logger) (*App, error) {
	a := &App{cfg: cfg, log: log}
	var err error
	if a.db, err = database.Open(ctx, database.Config{URL: cfg.DatabaseURL, Direct: cfg.DatabaseDirect, DataDir: cfg.DataDir, Port: cfg.DatabasePort, Most: cfg.DatabaseMost, Bin: cfg.PostgresBin, Supervisor: cfg.PostgresSupervisor}, log); err != nil {
		return nil, err
	}
	if a.bus, err = bus.Start(bus.Config{ClusterHost: cfg.ClusterHost, ClusterPort: cfg.ClusterPort, Routes: cfg.ClusterRoutes, Secret: cfg.ClusterSecret}); err != nil {
		a.db.Close()
		return nil, err
	}
	office, err := post.Open(cfg.SMTP, cfg.MailFrom, os.Stdout)
	if err != nil {
		a.Close()
		return nil, err
	}
	a.live = live.NewService(a.bus, log)
	tell := a.live.Teller
	a.ways = map[string]calls.Way{}
	for _, d := range config.Domains {
		if at := cfg.Where(d); at != "" {
			a.ways[d] = calls.There(at, cfg.ClusterSecret)
		}
	}
	in := func(domain string) bool { return cfg.Where(domain) == "" }
	open := func(domain string, d *calls.Desk) {
		a.desks = append(a.desks, d)
		a.ways[domain] = way(d)
	}

	if in("accounts") {
		a.who = accounts.NewService(a.db, accounts.Config{Open: cfg.Open, Dev: cfg.Dev, PublicURL: cfg.PublicURL, Addr: cfg.Addr, Post: office, IPHeader: cfg.IPHeader, Admin: cfg.Admin, Console: cfg.Sudo.URL}, log)
		a.who.Changed = func(ctx context.Context) { tell.Changed(ctx, news.People) }
		open("accounts", a.who.Desk())
	}
	a.players = players.NewClient(a.ways["accounts"], cfg.Dev, cfg.IPHeader, log)
	if in("story") {
		a.story = story.NewService(a.db, log)
		a.story.Seen = func(ctx context.Context) { tell.Changed(ctx, news.People) }
		open("story", a.story.Desk())
		if a.comics, err = comics.NewService(a.players, a.story); err != nil {
			a.Close()
			return nil, err
		}
	}
	a.told = told.NewClient(a.ways["story"])
	if in("homes") {
		if cfg.Bucket.Name != "" {
			b, err := store.OpenBucket(ctx, store.Place{Endpoint: cfg.Bucket.Endpoint, Region: cfg.Bucket.Region, Bucket: cfg.Bucket.Name, Key: cfg.Bucket.Key, Secret: cfg.Bucket.Secret})
			if errors.Is(err, store.ErrSilent) {
				log.Warn("the object storage doesn't answer; the server goes on without it until it does", "error", web.Kind(err))
			} else if err != nil {
				a.Close()
				return nil, err
			}
			a.bucket = b
		} else if cfg.ClusterPort != 0 {
			log.Warn("no BUCKET_NAME: if several servers have the homes, they need one DATA_DIR for all of them")
		}
		earth, err := a.maps()
		if err != nil {
			a.Close()
			return nil, err
		}
		a.world = world.NewService(a.db, a.players, earth, tell, a.told, log)
		a.world.HomesIn = cfg.HomesIn
		a.house = house.NewService(a.db, a.players, tell, a.world, a.files(), log)
		a.world.Handing(a.house.HandOver)
		a.world.Inside = a.house
		open("homes", a.world.Desk(a.house.Now))
	}
	a.homes = homes.NewClient(a.ways["homes"])
	if in("space") {
		a.space = space.NewService(a.db, a.players, a.told, tell, log)
		open("space", a.space.Desk())
	}
	if in("ideas") {
		a.ideas = ideas.NewService(a.db, a.players, log)
		open("ideas", a.ideas.Desk())
	}
	if in("apps") {
		a.agent = agent.NewService(a.db, a.players, a.told, a.homes, cfg.PublicURL, cfg.MCPURL, log)
		open("apps", a.agent.Desk())
		if err := a.agent.Share(a.bus); err != nil {
			a.Close()
			return nil, err
		}
	}
	a.play = play.NewService(a.bus, a.players, tell, a.frame, log)
	a.play.Apart = a.players.Apart
	a.play.Most, a.play.Crowd = cfg.MaxPlayers, cfg.Crowd
	a.play.Ties = func(ctx context.Context, who string) (play.Ties, error) {
		at, err := a.players.Seat(ctx, who)
		if err != nil {
			return play.Ties{}, err
		}
		friends, err := a.players.Friends(ctx, who)
		if err != nil {
			return play.Ties{}, err
		}
		mates, err := a.homes.Household(ctx, who)
		if err != nil {
			return play.Ties{}, err
		}
		home, err := a.homes.Shared(ctx, who)
		if err != nil {
			return play.Ties{}, err
		}
		return play.Ties{Party: at.Party, Lead: at.Lead, Close: append(friends, mates...), Sees: home.Sees, SeenBy: home.SeenBy, Yards: home.Yards}, nil
	}
	a.play.Meeting = a.homes.Meeting
	if a.who != nil {
		a.together()
	}
	if !cfg.Split() {
		a.saves = saves.NewService(a.db, a.who, a.story, tell, a.world, a.house, a.space, a.social)
	}
	return a, nil
}

// together is what accounts have to do with the others.
func (a *App) together() {
	a.who.Homes(a.homes)
	a.who.Apps(a.ways["apps"])
	for _, d := range config.Domains {
		if d != "accounts" {
			a.who.Forgets(d, a.ways[d])
		}
	}
	a.social = social.NewService(a.db, a.who, social.Others{
		Near: a.play.Near, Playing: a.play.Playing, Split: a.play.Split, Anew: a.play.Anew, Parted: a.who.Part, Mates: a.homes.Household, LivedOn: a.homes.LivedOn,
		Jump: a.told.Jump, Stands: a.told.Stands, Told: func(ctx context.Context, who string) { a.live.ChangedFor(ctx, []string{who}, news.Story) },
		Say: func(ctx context.Context, to []string, l social.Line) {
			raw, err := json.Marshal(l)
			if err != nil {
				a.log.Warn("a line got lost", "error", web.Kind(err))
				return
			}
			a.live.Said(ctx, to, raw)
		},
		Changed: func(ctx context.Context, who ...string) { a.live.ChangedFor(ctx, who, news.People, news.World) },
		Joined:  func(ctx context.Context, who ...string) { a.live.ChangedFor(ctx, who, news.People) },
		Where: func(ctx context.Context, who string, of []string) (map[string]any, error) {
			here, _, err := a.whereabouts(ctx, who)
			out := map[string]any{}
			for _, id := range of {
				if at, ok := here[id]; ok {
					out[id] = at
				}
			}
			return out, err
		},
		Out: func(ctx context.Context, who string) {
			a.live.Out(ctx, who)
			a.play.Out(ctx, who)
		},
	}, a.log)
	a.who.Tell = a.social.News
	players.AnswerTogether(a.who.Desk(), a.social)
}

// maps is where homes have the earth from. It keeps nothing that can't be asked for again, so it is a part of whoever needs it.
func (a *App) maps() (*maps.Maps, error) {
	src, countries := a.cfg.Sources, ""
	if a.cfg.HomesIn == "us" {
		countries = "us,pr"
	}
	var turn func() (func(), error)
	if a.cfg.ClusterPort != 0 {
		turn = a.searching
	}
	// whoever writes a file tells the others, by a name that is good for as long as this program runs
	me := secret.ID()
	var far store.Store
	var say func(string)
	if a.cfg.ClusterPort != 0 {
		say = func(file string) {
			if err := a.bus.Publish(context.Background(), mapped, []byte(me+" "+file)); err != nil {
				a.log.Warn("the others don't know of a file", "error", web.Kind(err))
			}
		}
	}
	if a.bucket != nil {
		far = a.bucket
	}
	m := maps.New(maps.Config{Far: far, Tell: say, Turn: turn, Countries: countries, Dir: a.cfg.DataDir, Overpass: src.Overpass, Vector: src.Vector, Overture: src.Overture, Parcels: src.Parcels, Canopy: src.Canopy, Terrain: src.Terrain, Lidar: src.Lidar, Flights: src.Flights, Aerial: src.Aerial, Weather: src.Weather, Orbits: src.Orbits, Pictures: src.Pictures, Search: src.Search, Content: a.cfg.ContentDir}, a.log)
	if n, err := m.Carry(share.Places); err != nil {
		a.log.Warn("the places of the story are not all here", "error", web.Kind(err))
	} else if n > 0 {
		a.log.Info("brought the places of the story", "files", n)
	}
	if a.cfg.ClusterPort == 0 {
		return m, nil
	}
	_, err := a.bus.Subscribe(mapped, func(_ context.Context, raw []byte) {
		if who, file, ok := strings.Cut(string(raw), " "); ok && who != me {
			m.Written(file)
		}
	})
	return m, err
}

// mapped is what the bus calls it when a server has written a file of the map.
const mapped = "map"

// files is where photos and videos are.
func (a *App) files() store.Store {
	if a.bucket != nil {
		return a.bucket
	}
	return store.Folder(a.cfg.DataDir)
}

// searching has several servers together ask the search service no more often than one would. Whoever's turn it is keeps it in the
// database until the pause after its question is over.
func (a *App) searching() (done func(), err error) {
	came, over := make(chan error, 2), make(chan struct{})
	ctx, stop := context.WithTimeout(context.Background(), 30*time.Second)
	go func() {
		defer stop()
		came <- a.db.Do(ctx, func(ctx context.Context) error {
			if err := a.db.Turn(ctx, "maps: search"); err != nil {
				return err
			}
			came <- nil
			select {
			case <-over:
				time.Sleep(maps.Politely)
			case <-ctx.Done():
			}
			return nil
		})
	}()
	if err := <-came; err != nil {
		return nil, err
	}
	return func() { close(over) }, nil
}

// watching reports who is on a line to this server. All servers together are the sum of it.
func (a *App) watching() {
	a.blind = append(a.blind,
		telemetry.Watch("exoverse.players", "Who walks around, on this server", a.play.Here),
		telemetry.Watch("exoverse.pages", "Pages that are open, on this server", a.live.Pages))
}

func (a *App) Close() {
	for _, stop := range a.blind {
		stop()
	}
	a.bus.Close()
	a.db.Close()
}

// owes are the books of the domains in here.
func (a *App) owes() (all []*owed.Book) {
	if a.who != nil {
		all = append(all, a.who.Owes())
	}
	if a.world != nil {
		all = append(all, a.world.Owes())
	}
	if a.space != nil {
		all = append(all, a.space.Owes())
	}
	return all
}

// work is what nobody asks for. Whoever has a domain makes good what it owes, whatever its roles: only it knows at once when a call has
// failed. The rest is for the worker.
func (a *App) work(ctx context.Context) {
	for _, b := range a.owes() {
		go b.Work(ctx)
	}
	go func() {
		a.tidy(ctx)
		a.rounds(ctx)
	}()
	if a.cfg.Has("worker") && a.world != nil {
		go a.house.Work(ctx, a.Anybody)
		go a.world.Ahead(ctx)
	}
}

// frame is what somebody tells places from, for those who play with them.
func (a *App) frame(ctx context.Context, who string) (*play.Frame, error) {
	l, err := a.homes.Lies(ctx, who)
	if l == nil {
		return nil, err
	}
	return &play.Frame{Tile: l.On, Turn: l.Turn, High: l.High}, nil
}

// whereabouts is where everybody is who plays, as somebody may know it, and whose home that is.
func (a *App) whereabouts(ctx context.Context, who string) (here map[string]play.Whereabouts, knows []string, err error) {
	f, err := a.frame(ctx, who)
	if err != nil {
		return nil, nil, err
	}
	s, err := a.homes.Shared(ctx, who)
	if err != nil {
		return nil, nil, err
	}
	return a.play.Present(f, who, s.Sees), s.Sees, nil
}

func (a *App) DataDir() string             { return a.cfg.DataDir }
func (a *App) Accounts() *accounts.Service { return a.who }
func (a *App) World() *world.Service       { return a.world }
func (a *App) House() *house.Service       { return a.house }
func (a *App) Saves() *saves.Service       { return a.saves }

// Handler is everything this process answers.
func (a *App) Handler() (http.Handler, error) {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write([]byte("ok\n")) })
	mux.HandleFunc("GET /readyz", func(w http.ResponseWriter, r *http.Request) {
		ctx, stop := context.WithTimeout(r.Context(), 3*time.Second)
		defer stop()
		if err := a.awake.ready(ctx, a.db.Ping); err != nil {
			a.log.Warn("not ready", "error", web.Kind(err))
			http.Error(w, "the database doesn't answer", http.StatusServiceUnavailable)
			return
		}
		_, _ = w.Write([]byte("ok\n"))
	})
	if a.cfg.Has("gateway") {
		a.play.Routes(mux)
		a.live.Routes(mux, a.players, a.homes.States)
		a.watching()
	}
	if a.cfg.Serves("accounts") {
		a.who.Routes(mux)
		a.meRoutes(mux)
		a.playersRoutes(mux)
		a.social.Routes(mux)
	}
	if a.cfg.Serves("story") {
		a.story.Routes(mux, a.players)
		a.comics.Routes(mux)
	}
	if a.cfg.Serves("homes") {
		a.world.Routes(mux)
		a.house.Routes(mux)
	}
	if a.cfg.Serves("space") {
		a.space.Routes(mux)
	}
	if a.cfg.Serves("ideas") {
		a.ideas.Routes(mux)
	}
	var pages *pages
	if a.cfg.Has("api") || a.cfg.Serves("apps") {
		var err error
		if pages, err = client(a.cfg.Client, a.log); err != nil {
			return nil, fmt.Errorf("EXOVERSE_CLIENT: %w", err)
		}
		pages.apps = a.cfg.MCPURL
	}
	if a.cfg.Serves("apps") {
		// anybody may read how to connect an AI, with the address of this server in it
		a.agent.Routes(mux, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			doorway(pages, w, r, cmp.Or(a.cfg.PublicURL, web.Origin(r).String()), "")
		}))
	}
	if a.cfg.Has("api") {
		if err := a.passOn(mux); err != nil {
			return nil, err
		}
		if a.saves != nil {
			a.saves.Routes(mux)
		} else {
			mux.Handle("/api/save", a.players.HostAPI(func(http.ResponseWriter, *http.Request, *accounts.Player) error {
				return web.Refuse(http.StatusNotImplemented, "This world runs in several parts, and none of them has all of it. Back up its database instead")
			}))
		}
		a.aboutRoutes(mux)
		mux.HandleFunc("GET /site", func(w http.ResponseWriter, r *http.Request) {
			to := a.cfg.Site
			if to == "none" {
				to = "/"
			}
			w.Header().Set("Cache-Control", "no-store")
			http.Redirect(w, r, to, http.StatusFound)
		})
		// nobody sees the world without being let in. The scripts are no secret: no home is in them, that comes from the api
		mux.Handle("/", atTheDoor(a.log, pages, a.cfg.Open, a.cfg.PublicURL, func(r *http.Request) (bool, error) {
			me, err := a.players.Who(r.Context(), r)
			return me != nil, err
		}, func(r *http.Request) (bool, error) { return a.players.Awaited(r.Context()) }))
	}
	mux.Handle("/api/", web.Handle(a.log, func(http.ResponseWriter, *http.Request) error {
		return web.Refuse(http.StatusNotFound, "There is nothing here")
	}))
	pack, err := smaller()
	if err != nil {
		return nil, err
	}
	return a.awake.noticing(noted(a.log, atMost(a.log, a.players.From, safe(named(a.cfg.MCPURL, a.cfg.PublicURL, pack(mux)))))), nil
}

// Inside is what the other servers ask, and nobody else can: every call is signed.
// public is what players get here, for those requests that another server passes on.
func (a *App) Inside(public http.Handler) http.Handler {
	asked := a.awake.noticing(calls.Handler(a.log, a.cfg.ClusterSecret, a.desks...))
	return calls.Entry(a.log, a.cfg.ClusterSecret, a.cfg.IPHeader, asked, public)
}

// Console is what whoever runs this world sees, behind Cloudflare Access. Nothing of it is in Handler.
func (a *App) Console() (http.Handler, error) {
	pages, err := client(a.cfg.Sudo.Client, a.log)
	if err != nil {
		return nil, fmt.Errorf("SUDO_CLIENT: %w", err)
	}
	pack, err := smaller()
	if err != nil {
		return nil, err
	}
	s := sudo.NewService(sudo.Config{Team: a.cfg.Sudo.Team, Audience: a.cfg.Sudo.Audience}, a.who, a.social, a.homes, a.log)
	return noted(a.log, safe(pack(s.Handler(pages)))), nil
}

// Serve works until the context is over, and then lets everybody finish.
func (a *App) Serve(ctx context.Context) error {
	if a.cfg.Serves("accounts") {
		if a.cfg.DevAccount != "" {
			for one := range strings.SplitSeq(a.cfg.DevAccount, ",") {
				if err := a.who.Seed(ctx, one); err != nil {
					return fmt.Errorf("DEV_ACCOUNT: %w", err)
				}
			}
		}
	}
	h, err := a.Handler()
	if err != nil {
		return err
	}
	work, stop := context.WithCancel(context.WithoutCancel(ctx))
	defer stop()
	deaf, err := a.live.Start()
	if err != nil {
		return err
	}
	defer deaf()
	if err := a.play.Start(work); err != nil {
		return err
	}
	a.work(work)
	var lc net.ListenConfig
	line := a.line
	if line == nil {
		if line, err = lc.Listen(ctx, "tcp", a.cfg.Addr); err != nil {
			return fmt.Errorf("listen: %w", err)
		}
	}
	srv := &http.Server{
		Handler:           h,
		ReadHeaderTimeout: 10 * time.Second,
		IdleTimeout:       2 * time.Minute,
		MaxHeaderBytes:    64 << 10,
		ErrorLog:          slog.NewLogLogger(a.log.Handler(), slog.LevelWarn),
		// what stays open for as long as somebody plays ends with this
		BaseContext: func(net.Listener) context.Context { return work },
	}
	over := make(chan error, 3)
	go func() { over <- srv.Serve(line) }()
	if a.cfg.InternalAddr != "" {
		inside, err := lc.Listen(ctx, "tcp", a.cfg.InternalAddr)
		if err != nil {
			return errors.Join(fmt.Errorf("listen for the other servers: %w", err), srv.Close())
		}
		// it answers for as long as this one still lets everybody finish
		asked := &http.Server{Handler: a.Inside(h), ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 2 * time.Minute, ErrorLog: srv.ErrorLog}
		go func() { over <- asked.Serve(inside) }()
		defer func() { _ = asked.Close() }()
	}
	if a.cfg.Console() {
		h, err := a.Console()
		if err != nil {
			return errors.Join(err, srv.Close())
		}
		quiet := a.quiet
		if quiet == nil {
			if quiet, err = lc.Listen(ctx, "tcp", a.cfg.Sudo.Addr); err != nil {
				return errors.Join(fmt.Errorf("listen for the console: %w", err), srv.Close())
			}
		}
		console := &http.Server{Handler: h, ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 2 * time.Minute, MaxHeaderBytes: 64 << 10, ErrorLog: srv.ErrorLog}
		go func() { over <- console.Serve(quiet) }()
		defer func() { _ = console.Close() }()
		a.log.Info("the console is up", "at", quiet.Addr().String())
	}
	a.log.Info("exoverse is up", "at", line.Addr().String(), "roles", a.cfg.Roles)
	if a.cfg.Serves("accounts") && a.cfg.DevAccount == "" {
		if err := a.greet(ctx); err != nil {
			a.log.Warn("no way in was made", "error", web.Kind(err))
		}
	}
	select {
	case err := <-over:
		return fmt.Errorf("serve: %w", err)
	case <-ctx.Done():
	}
	a.log.Info("closing")
	stop()
	soon, done := context.WithTimeout(context.WithoutCancel(ctx), a.cfg.Shutdown)
	defer done()
	if err := srv.Shutdown(soon); err != nil {
		return fmt.Errorf("closing: %w", err)
	}
	return nil
}

// greet shows the first way in, as long as nobody has one.
func (a *App) greet(ctx context.Context) error {
	none, err := a.who.Nobody(ctx)
	if err != nil || !none {
		return err
	}
	links, err := a.who.Links(ctx, 24*time.Hour, nil)
	if err != nil {
		return err
	}
	fmt.Println("\n  Nobody is in yet. Open one of these, within a day:")
	for _, l := range links {
		fmt.Println("    " + l)
	}
	fmt.Println()
	return nil
}
