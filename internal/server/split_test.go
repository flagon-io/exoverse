package server

import (
	"fmt"
	"log/slog"
	"math/rand/v2"
	"net"
	"net/http"
	"net/http/httptest"
	"net/http/httputil"
	"net/url"
	"os"
	"slices"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/calls"
	"github.com/flagon-io/exoverse/internal/config"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/testbucket"
)

const shared = "only for a test, and long enough for that"

// All of these tests run in the shape that EXOVERSE_TEST_SHAPE names: one program, if it is empty; far, which is one as well, but every call
// from one domain to another goes over the network; parts, with a server of its own for each domain and for the lines that stay open, and
// one in front that players come to; or twice, two whole ones behind one address that take turns with every request.
var (
	shape   = os.Getenv("EXOVERSE_TEST_SHAPE")
	inParts = shape == "parts"
)

// unsaved is what the host hears who wants a world in one file that is in several places.
func unsaved(host *somebody) {
	host.t.Helper()
	if said := host.ask(http.StatusNotImplemented, "GET", "/api/save", nil, nil); !strings.Contains(said, "database") {
		host.t.Errorf("it says %s", said)
	}
}

// cluster gives several servers one bus.
func cluster(t *testing.T, all ...*config.Config) {
	t.Helper()
	var at []string
	for range all {
		at = append(at, free(t))
	}
	for i, c := range all {
		c.ClusterSecret, c.ClusterHost = shared, "127.0.0.1" // open to nobody else, or the firewall of Windows asks about it after every build
		_, port, _ := net.SplitHostPort(at[i])
		c.ClusterPort, _ = strconv.Atoi(port)
		c.ClusterRoutes = slices.Delete(slices.Clone(at), i, i+1)
	}
}

// apart runs every domain by itself. What a test looks at from the inside is what the one has that it belongs to.
func apart(t *testing.T, c config.Config) *place {
	t.Helper()
	names := append([]string{"gateway"}, config.Domains...)
	all, at := map[string]*config.Config{}, map[string]string{}
	front := c
	front.Roles, front.DatabaseMost = "api", 2
	list := []*config.Config{&front}
	for _, d := range names {
		one := c
		one.InternalAddr, one.DatabaseMost = free(t), 3
		if one.Roles = d + ",worker"; d == "gateway" {
			one.Roles = d
		}
		all[d], at[d] = &one, "http://"+one.InternalAddr
		list = append(list, &one)
	}
	elsewhere := func(c *config.Config, but string) {
		e := &c.Elsewhere
		for d, to := range map[string]*string{"accounts": &e.Accounts, "apps": &e.Apps, "homes": &e.Homes, "ideas": &e.Ideas, "space": &e.Space, "story": &e.Story, "gateway": &e.Gateway} {
			if d != but {
				*to = at[d]
			}
		}
	}
	cluster(t, list...)
	elsewhere(&front, "")
	parts := map[string]*App{}
	for _, d := range names {
		elsewhere(all[d], d)
		if err := all[d].Validate(); err != nil {
			t.Fatal(d, err)
		}
		parts[d] = alone(t, *all[d]).app
	}
	if err := front.Validate(); err != nil {
		t.Fatal(err)
	}
	p := alone(t, front)
	p.more = []*App{p.app}
	for _, one := range parts {
		p.more = append(p.more, one)
	}
	a := parts["accounts"]
	p.app = &App{cfg: c, log: p.app.log, db: a.db, who: a.who, social: a.social, players: a.players, story: parts["story"].story, comics: parts["story"].comics,
		world: parts["homes"].world, house: parts["homes"].house, space: parts["space"].space, ideas: parts["ideas"].ideas, agent: parts["apps"].agent, play: parts["gateway"].play, live: parts["gateway"].live, homes: parts["gateway"].homes}
	return p
}

// twice runs two whole servers. Each request goes to the other one than the last did, which is worse than any balancer.
func twice(t *testing.T, c config.Config) *place {
	t.Helper()
	// as on machines that share nothing but the database and a bucket
	at := testbucket.Place(t)
	c.Bucket.Name, c.Bucket.Endpoint, c.Bucket.Key, c.Bucket.Secret = at.Bucket, at.Endpoint, at.Key, at.Secret
	one, two := c, c
	two.DataDir = data(t)
	cluster(t, &one, &two)
	a, b := alone(t, one), alone(t, two)
	var to []*url.URL
	for _, p := range []*place{a, b} {
		u, err := url.Parse(p.url)
		if err != nil {
			t.Fatal(err)
		}
		to = append(to, u)
	}
	var turn atomic.Int32
	front := httptest.NewServer(&httputil.ReverseProxy{FlushInterval: -1, ErrorLog: slog.NewLogLogger(slog.DiscardHandler, slog.LevelError), Rewrite: func(r *httputil.ProxyRequest) {
		r.SetURL(to[turn.Add(1)%2])
		r.Out.Host = r.In.Host
	}})
	t.Cleanup(front.Close)
	return &place{t, front.URL, a.app, c, []*App{b.app}}
}

func TestMain(m *testing.M) {
	switch shape {
	case "", "parts", "twice":
	default:
		fmt.Println("EXOVERSE_TEST_SHAPE: want far, parts or twice")
		os.Exit(1)
	case "far":
		way = func(d *calls.Desk) calls.Way {
			return calls.There(httptest.NewServer(calls.Handler(slog.New(slog.DiscardHandler), shared, d)).URL, shared)
		}
	}
	os.Exit(m.Run())
}

// ports are handed out one after the other, from a block that belongs to this run of the tests alone: whoever holds its first port has all
// of it. They are below those that a computer gives to whoever asks for any, so what is free now still is in a moment.
const block = 500

var (
	ports atomic.Int32
	mine  = sync.OnceValues(func() (net.Listener, int) {
		for _, n := range rand.Perm(24) {
			first := 20_000 + n*block
			if l, err := net.Listen("tcp", net.JoinHostPort("127.0.0.1", strconv.Itoa(first))); err == nil {
				return l, first
			}
		}
		return nil, 0
	})
)

func free(t testing.TB) string {
	t.Helper()
	guard, first := mine()
	if guard == nil {
		t.Fatal("no block of ports is free")
	}
	for range block {
		at := first + 1 + int(ports.Add(1))%(block-1)
		l, err := net.Listen("tcp", net.JoinHostPort("127.0.0.1", strconv.Itoa(at)))
		if err == nil {
			defer l.Close()
			return l.Addr().String()
		}
	}
	t.Fatal("no port is free")
	return ""
}

// Two servers, of which one has the money and the bases, and the other one everything else.
func TestDomainsWorkApart(t *testing.T) {
	aside(t)
	c := conf(t)
	// as on machines that share nothing but the database and a bucket
	at := testbucket.Place(t)
	c.Bucket.Name, c.Bucket.Endpoint, c.Bucket.Key, c.Bucket.Secret = at.Bucket, at.Endpoint, at.Key, at.Secret
	one, two := c, c
	two.DataDir = data(t)
	cluster(t, &one, &two)
	one.InternalAddr, two.InternalAddr = free(t), free(t)
	one.Roles, two.Roles = "api,gateway,worker", "story,space,worker"
	here, there := "http://"+one.InternalAddr, "http://"+two.InternalAddr
	one.Elsewhere.Story, one.Elsewhere.Space = there, there
	two.Elsewhere.Accounts, two.Elsewhere.Homes, two.Elsewhere.Apps, two.Elsewhere.Ideas = here, here, here, here
	for _, c := range []config.Config{one, two} {
		if err := c.Validate(); err != nil {
			t.Fatal(err)
		}
	}
	b := start(t, two)
	a := start(t, one)
	host, ben := a.enter("Host"), a.enter("Ben")
	host.settle(0, 0)
	ben.settle(1, 0)
	cash := func() int {
		t.Helper()
		var out struct {
			Story struct {
				Cash int `json:"cash"`
			} `json:"story"`
		}
		ben.at(b).ask(http.StatusOK, "GET", "/api/me/story", nil, &out)
		return out.Story.Cash
	}
	if _, _, err := b.app.story.Pay(t.Context(), secret.ID(), ben.id, 50_000); err != nil {
		t.Fatal(err)
	}
	start := cash()
	// another lot costs money, which is on the other server
	a.aged(ben)
	price := ben.moves(3)
	if now := cash(); price <= 0 || now != start-price {
		t.Errorf("%d left of %d for a lot of %d", now, start, price)
	}

	// what is told to the others, is for them alone
	for _, u := range []string{a.url, b.url} {
		r, err := http.Post(u+"/call/story.pay", "application/json", strings.NewReader(`{}`))
		if err != nil {
			t.Fatal(err)
		}
		_ = r.Body.Close()
		if r.StatusCode == http.StatusOK || r.Header.Get("Exoverse-Answer") != "" {
			t.Errorf("players can call the domains: %d", r.StatusCode)
		}
	}
	r, err := http.Get(there + "/call/story.pay")
	if err != nil {
		t.Fatal(err)
	}
	_ = r.Body.Close()
	if r.StatusCode == http.StatusOK {
		t.Error("answers whoever doesn't sign")
	}

	// whoever goes for good is forgotten on both
	host.ask(http.StatusNoContent, "DELETE", "/api/people/"+ben.id, nil, nil)
	soon(t, "the other server forgets them", func() bool {
		_, there, err := b.app.story.Told(t.Context(), ben.id)
		return err == nil && !there
	})
}

// The server with the money is gone. Nobody gets a lot for nothing, nobody loses anything, and what waits is made good later.
func TestNothingIsSoldWhileTheMoneyIsAway(t *testing.T) {
	aside(t)
	c := conf(t)
	c.ClusterSecret, c.Elsewhere.Story = shared, "http://"+free(t)
	p := start(t, c)
	p.enter("Host")
	ben := p.enter("Ben")
	ben.settle(1, 0)
	p.aged(ben)
	was := p.lots(ben)
	wish := map[string]any{"at": along(3), "plan": "starter", "quarters": 0, "price": 100_000}
	if said := ben.ask(http.StatusServiceUnavailable, "POST", "/api/settle", wish, nil); strings.Contains(said, "127.0.0.1") || strings.Contains(said, "story") {
		t.Errorf("tells players how the servers stand: %s", said)
	}
	if now := p.lots(ben); now != was {
		t.Errorf("they had %q and have %q", was, now)
	}
	if lots, err := p.app.world.LotsOf(t.Context(), ben.id); err != nil || lots != 1 {
		t.Errorf("%d lots %v", lots, err)
	}
	var owed int
	if err := p.app.db.Q(t.Context()).QueryRow(t.Context(), "SELECT count(*) FROM world.owed WHERE account = $1 AND what = 'undo'", ben.id).Scan(&owed); err != nil || owed != 1 {
		t.Errorf("%d payments wait to be undone %v", owed, err)
	}
}

// Two whole servers behind one address: it makes no difference who is on which.
func TestItMakesNoDifferenceWhichOfTwoServersOneIsOn(t *testing.T) {
	aside(t)
	c := conf(t)
	c.Open = true
	x, y := c, c
	cluster(t, &x, &y)
	one, two := alone(t, x), alone(t, y)
	one.meets(0)
	host, ann, ben, cleo := one.enter("Host"), one.enter("Ann"), one.enter("Ben"), one.enter("Cleo")
	for i, who := range []*somebody{ann, ben, cleo} {
		who.settle(i, 0)
	}
	cleo.ask(http.StatusNoContent, "PUT", "/api/blocks/"+ann.id, nil, nil)
	page, away := "a page of Ben's own", ben.at(two)
	page = strings.ReplaceAll(page, " ", "-")
	a, b, d := ann.play(), away.playAs(page), cleo.at(two).play()
	for _, l := range []*line{a, b, d} {
		l.stand(t, 0) // in front of the same Bureau
	}
	is := func(kind, name string) func(m map[string]any) bool {
		return func(m map[string]any) bool { return m["kind"] == kind && (name == "" || m["name"] == name) }
	}
	a.hear(t, "Ben, who is on the other server", is("here", "Ben"))
	soon(t, "both servers know that they play", func() bool {
		return one.app.play.Playing(ben.id) && two.app.play.Playing(ann.id) && len(one.near(ann)) == 2 && len(two.near(ben)) == 2
	})

	// what one says is heard on the other, by whoever it is for
	here, there, cut := ann.listen(), away.listen(), cleo.at(two).listen()
	ann.types(http.StatusOK, "near", "over the fence")
	waits(t, there, "over the fence")
	away.types(http.StatusOK, "", "/w Ann and back")
	waits(t, here, "and back")
	ann.befriend(ben)
	away.types(http.StatusOK, "friends", "for friends")
	waits(t, here, "for friends")
	quiet(t, cut, "fence")

	// a line that breaks is taken up on the other server, and nobody sees them go
	_ = b.CloseNow()
	b = ben.playAs(page)
	b.stand(t, 0)
	soon(t, "Ben is on the first one now", func() bool { return len(one.near(ben)) == 2 })
	for end := time.After(16 * time.Second); ; {
		select {
		case m := <-a.heard:
			if m["kind"] == "gone" {
				t.Error("Ann saw him go")
			}
			continue
		case <-end:
		}
		break
	}

	// whoever is blocked on one is gone on the other, and whoever is shown out as well
	b = away.playAs(page)
	b.stand(t, 0)
	soon(t, "Ben is back on the second one", func() bool { return two.app.play.Anybody() })
	away.ask(http.StatusNoContent, "PUT", "/api/blocks/"+ann.id, nil, nil)
	a.hear(t, "that Ben is gone", is("gone", ""))
	host.types(http.StatusOK, "", "/kick Ben")
	waits(t, there, `"kind":"out"`)
	soon(t, "his line is closed", func() bool {
		select {
		case _, open := <-b.heard:
			return !open
		default:
			return false
		}
	})

	// both count together how often somebody tries
	one.calm()
	tries, last := 0, 0
	for ; tries < 30 && last != http.StatusTooManyRequests; tries++ {
		last = []*place{one, two}[tries%2].post("/api/signin", map[string]string{"who": "ann", "password": "x"}).StatusCode
	}
	alone := 0
	one.calm()
	for last = 0; alone < 30 && last != http.StatusTooManyRequests; alone++ {
		last = one.post("/api/signin", map[string]string{"who": "ann", "password": "x"}).StatusCode
	}
	if tries != alone || last != http.StatusTooManyRequests {
		t.Errorf("%d tries on two servers, and %d on one", tries, alone)
	}
}

// The search service wants to be asked once a second at most, by all of our servers together.
func TestServersTakeTurnsAtTheSearch(t *testing.T) {
	aside(t)
	c := conf(t)
	var mu sync.Mutex
	var asked []time.Time
	search := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		mu.Lock()
		defer mu.Unlock()
		asked = append(asked, time.Now())
		_, _ = w.Write([]byte("[]"))
	}))
	defer search.Close()
	c.Sources.Search = search.URL
	x, y := c, c
	cluster(t, &x, &y)
	one, two := alone(t, x), alone(t, y)
	ann := one.enter("Ann")
	var all sync.WaitGroup
	for i, p := range []*place{one, two, one, two} {
		all.Go(func() {
			r, err := http.NewRequest("POST", p.url+"/api/settle/search", strings.NewReader(`{"text":"Sea Street `+strings.Repeat("a", i+1)+`"}`))
			if err != nil {
				t.Error(err)
				return
			}
			r.Header.Set("Content-Type", "application/json")
			r.AddCookie(&http.Cookie{Name: accounts.Cookie, Value: ann.cookie})
			got, err := http.DefaultClient.Do(r)
			if err != nil {
				t.Error(err)
				return
			}
			_ = got.Body.Close()
			if got.StatusCode != http.StatusOK {
				t.Errorf("the search says %d", got.StatusCode)
			}
		})
	}
	all.Wait()
	if len(asked) < 4 {
		t.Fatalf("asked %d times", len(asked))
	}
	for i := range asked[1:] {
		if d := asked[i+1].Sub(asked[i]); d < time.Second {
			t.Errorf("asked again after %s", d.Round(time.Millisecond))
		}
	}
}
