// Package config reads every setting once, as the program starts, and says at once what is wrong with any of them. Nothing else in the
// server reads the environment, but for the libraries of OpenTelemetry (Telemetry).
package config

import (
	"errors"
	"fmt"
	"net"
	"net/url"
	"slices"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/caarlos0/env/v11"
)

type Config struct {
	Addr string `env:"EXOVERSE_ADDR" envDefault:":3000"`
	// Roles is what this process does: all, or some of api, gateway and worker. In the place of api, which has the ways in to all domains,
	// it can name some of the Domains. sudo is the console, which has to be named: all has it not.
	Roles string `env:"EXOVERSE_ROLES" envDefault:"all"`
	// Name is what this server calls itself to whoever looks for one to join, and MaxPlayers how many can be around at once: 0 is as many as come.
	Name       string `env:"EXOVERSE_NAME" envDefault:"Exoverse"`
	MaxPlayers int    `env:"EXOVERSE_MAX_PLAYERS"`
	// Crowd is how many players see each other in one place, before there is another copy of it: 0 is as many as come.
	Crowd int `env:"EXOVERSE_CROWD" envDefault:"60"`
	// PublicURL is the address players use, if it isn't the one that arrives here.
	PublicURL string `env:"PUBLIC_URL"`
	// MCPURL is an address of their own for the apps that players connect, like https://mcp.exoverse.io. Without one it is PublicURL with /mcp
	// at its end.
	MCPURL string `env:"MCP_URL"`
	// Site is where the website about the game stands, which the logo at the door leads to, or none.
	Site string `env:"SITE_URL" envDefault:"https://exoverse.io"`
	// Client is where the game for the browser is: the folder it was built into, or the address of its development server.
	Client string `env:"EXOVERSE_CLIENT" envDefault:"web/play/out"`
	// Open lets anybody make an account. Without it they need an invitation from somebody who is in.
	Open bool `env:"OPEN"`
	// Admin is the email address of whoever runs this world. Without it there is no host until one is made at the terminal: exoverse account <name> --host.
	Admin string `env:"ADMIN_EMAIL"`
	// HomesIn is where homes may stand: us, or anywhere. Everybody may travel everywhere, whichever it is.
	HomesIn string `env:"HOMES_IN" envDefault:"us"`
	// DevAccount has accounts that are always there, as name:email:password with commas in between. The first is the host. Only together with Dev.
	DevAccount string `env:"DEV_ACCOUNT"`
	// Dev is for whoever works on the game: everybody may switch on god mode.
	Dev bool `env:"EXOVERSE_DEV"`

	// SMTP is the mail server: smtp://name:password@host:587. Without one letters are shown where the server runs.
	SMTP string `env:"SMTP_URL"`
	// MailFrom is who letters are from. Without one it is noreply at the host of PublicURL.
	MailFrom string `env:"MAIL_FROM"`
	// IPHeader is where the proxy in front says who asks, like Fly-Client-IP. Only name one that the proxy always writes itself.
	IPHeader string `env:"CLIENT_IP_HEADER"`

	// DatabaseURL is a Postgres. Without one the server runs its own, in DataDir.
	DatabaseURL string `env:"DATABASE_URL"`
	// DatabaseDirect is the same one past its PgBouncer, for migrations. Without one they go by DatabaseURL.
	DatabaseDirect string `env:"DATABASE_DIRECT_URL"`
	DataDir        string `env:"DATA_DIR" envDefault:"data"`
	// MapDisk is how many gigabytes of the earth are kept on the disk. Whatever is over that is asked for again when somebody goes there.
	MapDisk float64 `env:"MAP_DISK_GB" envDefault:"5"`
	// Bucket is an object storage that speaks S3, for what several servers share: the map, photos and videos. These are the names that
	// fly storage create sets. Without one all of it is in DataDir.
	Bucket struct {
		Name     string `env:"BUCKET_NAME"`
		Endpoint string `env:"AWS_ENDPOINT_URL_S3"`
		Region   string `env:"AWS_REGION" envDefault:"auto"`
		Key      string `env:"AWS_ACCESS_KEY_ID"`
		Secret   string `env:"AWS_SECRET_ACCESS_KEY"`
	}
	DatabasePort uint32 `env:"EXOVERSE_DATABASE_PORT" envDefault:"15433"`
	DatabaseMost int32  `env:"EXOVERSE_DATABASE_MAX_CONNS" envDefault:"20"`
	// PostgresBin is the folder of a Postgres that is installed, the one with bin in it, for the server's own. Without it one is downloaded, once.
	PostgresBin string `env:"EXOVERSE_POSTGRES_BIN"`
	// PostgresSupervisor is the program that ends the server's own Postgres when the server is gone, whatever happened to it. It is part of
	// the embedded-postgres module, and downloaded like the rest if nothing is said.
	PostgresSupervisor string `env:"EXOVERSE_POSTGRES_SUPERVISOR"`

	// With a port for the cluster and the addresses of the others, several of these act as one. The secret is the same for all of them. A
	// name stands for every address it has, now and later, so one is enough for servers that come and go.
	ClusterHost   string   `env:"EXOVERSE_CLUSTER_HOST"`
	ClusterPort   int      `env:"EXOVERSE_CLUSTER_PORT"`
	ClusterRoutes []string `env:"EXOVERSE_CLUSTER_ROUTES" envSeparator:","`
	ClusterSecret string   `env:"EXOVERSE_CLUSTER_SECRET"`

	// Elsewhere is where a domain is that isn't in this process: the address that the process which has it listens on for the others, as in
	// InternalAddr there. Without one it is in here. The secret is that of the cluster.
	Elsewhere struct {
		Accounts string `env:"ACCOUNTS_URL"`
		Apps     string `env:"APPS_URL"`
		Homes    string `env:"HOMES_URL"`
		Ideas    string `env:"IDEAS_URL"`
		Space    string `env:"SPACE_URL"`
		Story    string `env:"STORY_URL"`
		// Gateway is no domain: it has the lines that stay open. The api passes them on to it.
		Gateway string `env:"GATEWAY_URL"`
	}
	// Sudo is the console for whoever runs this world (docs/sudo.md). It only is there if EXOVERSE_ROLES names sudo, on an address of its own.
	Sudo struct {
		Addr string `env:"SUDO_ADDR" envDefault:":3100"`
		// Team is the address of the Cloudflare Access in front of it, like https://somebody.cloudflareaccess.com, and Audience what Access
		// calls this application. Who comes in has a token that says both.
		Team     string `env:"SUDO_ACCESS_TEAM"`
		Audience string `env:"SUDO_ACCESS_AUDIENCE"`
		// Client is the folder that its pages were built into, or the address of their development server.
		Client string `env:"SUDO_CLIENT" envDefault:"web/sudo/out"`
		// URL is the address that admins open it at, for the letters that they get.
		URL string `env:"SUDO_URL"`
	}
	// InternalAddr is where the other processes ask the domains in here. Nobody outside is to reach it. Without one nobody can ask.
	InternalAddr string `env:"EXOVERSE_INTERNAL_ADDR"`

	// Sources can name others for the maps than those that are free for everybody.
	Sources struct {
		Overpass string `env:"OVERPASS_URL"`
		Vector   string `env:"VECTOR_URL"`
		Overture string `env:"OVERTURE_URL"`
		Parcels  string `env:"PARCELS_URL"`
		Canopy   string `env:"CANOPY_URL"`
		Terrain  string `env:"TERRAIN_URL"`
		Lidar    string `env:"LIDAR_URL"`
		// Flights is the list of the laser surveys that roofs are read from. "none" for none.
		Flights string `env:"FLIGHTS_URL"`
		// Aerial are the pictures that the colors of roofs are read from, with {z}, {x} and {y} in the address. "none" for none.
		Aerial   string `env:"AERIAL_URL"`
		Weather  string `env:"WEATHER_URL"`
		Orbits   string `env:"ORBITS_URL"`
		Pictures string `env:"PICTURES_URL"`
		Search   string `env:"SEARCH_URL"`
	}
	// ContentDir has capitals and the like in the place of those that are built in, for whoever is adding some.
	ContentDir string `env:"CONTENT_DIR"`

	// Telemetry goes over OTLP to this address, or nowhere without one. These are the names OpenTelemetry has for them, and what else it
	// knows by name, like OTEL_EXPORTER_OTLP_HEADERS and OTEL_RESOURCE_ATTRIBUTES, it reads by itself.
	Telemetry struct {
		Endpoint string `env:"OTEL_EXPORTER_OTLP_ENDPOINT"`
		Protocol string `env:"OTEL_EXPORTER_OTLP_PROTOCOL"`
		Off      bool   `env:"OTEL_SDK_DISABLED"`
	}

	LogFormat string        `env:"EXOVERSE_LOG_FORMAT" envDefault:"text"`
	LogLevel  string        `env:"EXOVERSE_LOG_LEVEL" envDefault:"info"`
	Shutdown  time.Duration `env:"EXOVERSE_SHUTDOWN_TIMEOUT" envDefault:"15s"`
}

// Domains are what can run in a process of its own.
var Domains = []string{"accounts", "apps", "homes", "ideas", "space", "story"}

// Where is the address of a domain, or of the gateway, or nothing if it is in here.
func (c Config) Where(domain string) string {
	return map[string]string{"accounts": c.Elsewhere.Accounts, "apps": c.Elsewhere.Apps, "homes": c.Elsewhere.Homes, "ideas": c.Elsewhere.Ideas, "space": c.Elsewhere.Space, "story": c.Elsewhere.Story, "gateway": c.Elsewhere.Gateway}[domain]
}

// Serves says whether players come to this process for a domain.
func (c Config) Serves(domain string) bool {
	return c.Where(domain) == "" && (c.Has("api") || c.Has(domain))
}

// Split says whether any domain is elsewhere.
func (c Config) Split() bool {
	return slices.ContainsFunc(Domains, func(d string) bool { return c.Where(d) != "" })
}

func Load() (Config, error) {
	c, err := env.ParseAs[Config]()
	if err != nil {
		return Config{}, fmt.Errorf("config: %w", err)
	}
	c.Sudo.Team = strings.TrimSuffix(c.Sudo.Team, "/")
	c.Sudo.URL = strings.TrimSuffix(c.Sudo.URL, "/")
	c.PublicURL, c.MCPURL = strings.TrimSuffix(c.PublicURL, "/"), strings.ToLower(strings.TrimSuffix(c.MCPURL, "/"))
	c.Name = strings.TrimSpace(c.Name)
	if c.MailFrom == "" {
		c.MailFrom = "Exoverse <noreply@" + c.host() + ">"
	}
	return c, c.Validate()
}

// host is the name in PublicURL, for mail. A number is no name that mail can come from.
func (c Config) host() string {
	if u, err := url.Parse(c.PublicURL); err == nil && u.Hostname() != "" && net.ParseIP(u.Hostname()) == nil {
		return u.Hostname()
	}
	return "localhost"
}

// Validate names everything that is wrong, and not only the first of it.
func (c Config) Validate() error {
	var errs []error
	if n := utf8.RuneCountInString(c.Name); n > 40 || strings.ContainsFunc(c.Name, unicode.IsControl) {
		errs = append(errs, errors.New("EXOVERSE_NAME: one line, of 40 letters at most"))
	}
	if c.MaxPlayers < 0 {
		errs = append(errs, errors.New("EXOVERSE_MAX_PLAYERS: a number, or 0 for as many as come"))
	}
	if c.Crowd < 0 || c.Crowd == 1 {
		errs = append(errs, errors.New("EXOVERSE_CROWD: how many see each other in one place, 2 at least, or 0 for as many as come"))
	}
	if u, err := url.Parse(c.Site); c.Site == "none" {
	} else if err != nil || u.Host == "" || (u.Scheme != "https" && u.Scheme != "http") {
		errs = append(errs, fmt.Errorf("SITE_URL: %q is not a whole address, nor none", c.Site))
	}
	if c.PublicURL != "" {
		if u, err := url.Parse(c.PublicURL); err != nil || u.Scheme == "" || u.Host == "" {
			errs = append(errs, fmt.Errorf("PUBLIC_URL: %q is not a whole address", c.PublicURL))
		}
	}
	if c.MCPURL != "" {
		if u, err := url.Parse(c.MCPURL); err != nil || u.Scheme != "https" && u.Scheme != "http" || u.Host == "" || c.MCPURL != u.Scheme+"://"+u.Host {
			errs = append(errs, fmt.Errorf("MCP_URL: %q, want a whole address with nothing after the host", c.MCPURL))
		} else if game, err := url.Parse(c.PublicURL); err != nil || c.PublicURL == "" || strings.EqualFold(game.Host, u.Host) {
			errs = append(errs, errors.New("MCP_URL: only together with PUBLIC_URL, and at another host"))
		}
	}
	if c.Admin != "" && !strings.Contains(c.Admin, "@") {
		errs = append(errs, errors.New("ADMIN_EMAIL: that is not an email address"))
	}
	if c.HomesIn != "" && c.HomesIn != "us" && c.HomesIn != "anywhere" {
		errs = append(errs, fmt.Errorf("HOMES_IN: %q, want us or anywhere", c.HomesIn))
	}
	if b := c.Bucket; b.Name != "" {
		if u, err := url.Parse(b.Endpoint); err != nil || u.Scheme != "https" && u.Scheme != "http" || u.Host == "" {
			errs = append(errs, errors.New("AWS_ENDPOINT_URL_S3: BUCKET_NAME needs the whole address of an object storage"))
		}
		if b.Key == "" || b.Secret == "" {
			errs = append(errs, errors.New("AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY: BUCKET_NAME needs both"))
		}
	}
	if c.DatabaseDirect != "" && c.DatabaseURL == "" {
		errs = append(errs, errors.New("DATABASE_DIRECT_URL: only together with DATABASE_URL"))
	}
	if c.DevAccount != "" {
		// what is wrong with it is not said with the password in it
		for one := range strings.SplitSeq(c.DevAccount, ",") {
			if parts := strings.SplitN(one, ":", 3); len(parts) != 3 || len(parts[0]) < 2 || !strings.Contains(parts[1], "@") || parts[2] == "" {
				errs = append(errs, errors.New("DEV_ACCOUNT: want name:email:password, with a comma between two of them"))
			}
		}
		if !c.Dev || c.PublicURL != "" {
			errs = append(errs, errors.New("DEV_ACCOUNT: only for working on the game, with EXOVERSE_DEV and without PUBLIC_URL"))
		}
	}
	for _, d := range slices.Concat(Domains, []string{"gateway"}) {
		at := c.Where(d)
		if at == "" {
			continue
		}
		if u, err := url.Parse(at); err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
			errs = append(errs, fmt.Errorf("%s_URL: that is not a whole address", strings.ToUpper(d)))
		}
		if slices.Contains(c.roles(), d) || d == "gateway" && c.Has(d) {
			errs = append(errs, fmt.Errorf("%s_URL: EXOVERSE_ROLES says that it is in here", strings.ToUpper(d)))
		}
	}
	if (c.ClusterPort != 0 || c.InternalAddr != "" || c.Split() || c.Elsewhere.Gateway != "") && len(c.ClusterSecret) < 24 {
		errs = append(errs, errors.New("EXOVERSE_CLUSTER_SECRET: at least 24 characters, and the same ones for every server of the cluster"))
	}
	if (c.ClusterPort != 0 || !c.Has("worker") || !c.Has("api") || !c.Has("gateway")) && c.DatabaseURL == "" {
		errs = append(errs, errors.New("DATABASE_URL: servers that share the work need one database for all of them"))
	}
	for _, r := range c.roles() {
		if r != "all" && r != "api" && r != "gateway" && r != "worker" && r != "sudo" && !slices.Contains(Domains, r) {
			errs = append(errs, fmt.Errorf("EXOVERSE_ROLES: %q, want all, or some of api, gateway, worker, sudo, %s", r, strings.Join(Domains, ", ")))
		}
	}
	if c.Console() {
		if u, err := url.Parse(c.Sudo.Team); err != nil || u.Host == "" || u.Path != "" || u.Scheme != "https" && (u.Scheme != "http" || !c.Dev || u.Hostname() != "127.0.0.1" && u.Hostname() != "localhost") {
			errs = append(errs, errors.New("SUDO_ACCESS_TEAM: the console needs the address of the Cloudflare Access in front of it, like https://somebody.cloudflareaccess.com"))
		}
		if c.Sudo.Audience == "" {
			errs = append(errs, errors.New("SUDO_ACCESS_AUDIENCE: the console needs the audience that Cloudflare Access has for it"))
		}
		if c.Where("accounts") != "" {
			errs = append(errs, errors.New("EXOVERSE_ROLES: sudo needs the accounts in the same process, so without ACCOUNTS_URL"))
		}
	}
	if c.LogFormat != "text" && c.LogFormat != "json" {
		errs = append(errs, fmt.Errorf("EXOVERSE_LOG_FORMAT: %q, want text or json", c.LogFormat))
	}
	return errors.Join(errs...)
}

// Console says whether the console for whoever runs this world is in here. all doesn't bring it: it is named, or it isn't there.
func (c Config) Console() bool { return slices.Contains(c.roles(), "sudo") }

func (c Config) roles() []string {
	all := strings.Split(c.Roles, ",")
	for i := range all {
		all[i] = strings.TrimSpace(all[i])
	}
	return all
}

// Has says whether this process does a part of the work.
func (c Config) Has(role string) bool {
	return slices.ContainsFunc(c.roles(), func(r string) bool { return r == role || r == "all" })
}
