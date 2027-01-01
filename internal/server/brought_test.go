package server

import (
	"math"
	"net/http"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/config"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/world"
)

// A player brings a building. The admins get a letter with a picture of it, and only they let it in.
func TestAPlayerBringsABuilding(t *testing.T) {
	var mail chan string
	p, a, in := running(t, func(c *config.Config) {
		c.SMTP, mail = letterbox(t)
		c.MailFrom, c.Sudo.URL = "Exoverse <noreply@example.com>", "https://console.example"
	})
	host, ada, ben := p.enter("Host"), p.enter("Ada"), p.enter("Ben")
	host.login("host@example.com", true)
	in.pass = a.pass("host@example.com", nil)
	ada.settle(0, 1) // the plan of her home is turned, and that of the world isn't
	host.settle(9, 0)
	_, glb := modeled(t, 0)
	_, other := modeled(t, 1)
	credit := homes.Credit{What: "A tower", By: "Carla", At: "https://models.example.com/tower?of=secrets", License: "CC BY 4.0"}

	// where a spot is, as the browser of somebody has it
	from := func(who *somebody, at geo.LatLon) world.Where {
		t.Helper()
		home, err := p.app.world.Anchor(accounts.As(t.Context(), who.id))
		if err != nil || home == nil {
			t.Fatal(err)
		}
		e, s := geo.TileOf(geo.LatLon{Lat: home.Lat, Lon: home.Lon}).Steps(geo.TileOf(at))
		q := geo.TileOf(at).Frame(home.Turn).ToPlan(at)
		return world.Where{E: e, S: s, X: q[0], Z: q[1]}
	}
	bring := func(who *somebody, want int, at geo.LatLon, glb []byte, credit homes.Credit) string {
		t.Helper()
		return who.ask(want, "POST", "/api/brought", map[string]any{"name": "The Tower", "at": from(who, at), "turn": 40, "glb": glb, "credit": credit}, nil)
	}
	mine := func(who *somebody) (all []world.Mine) {
		t.Helper()
		who.ask(http.StatusOK, "GET", "/api/brought", nil, &all)
		return
	}
	queue := func() (all []homes.Brought) {
		t.Helper()
		in.ask(http.StatusOK, "GET", "/api/buildings", nil, &all)
		return
	}
	count := func(table string) (n int) {
		t.Helper()
		if err := p.app.db.Q(t.Context()).QueryRow(t.Context(), "SELECT count(*) FROM "+table).Scan(&n); err != nil {
			t.Fatal(err)
		}
		return
	}
	// far from the street, where the map has nothing
	field := func(n float64) geo.LatLon { return geo.TileOf(sea).Frame(0).ToEarth(geo.Point{200 + n*250, 1100}) }
	spot, next := field(0), field(1)

	// nothing without a credit, or that we couldn't pass on, or that is no model, or on top of somebody
	bring(ada, http.StatusUnprocessableEntity, spot, glb, homes.Credit{})
	bring(ada, http.StatusUnprocessableEntity, spot, glb, homes.Credit{By: "Ada", License: "Not for others"})
	bring(ada, http.StatusUnprocessableEntity, spot, glb, homes.Credit{What: "A tower", By: "Carla", License: "With permission"})
	bring(ada, http.StatusBadRequest, spot, []byte("glTF"), credit)
	if said := bring(ada, http.StatusConflict, along(9), glb, credit); strings.Contains(said, "Host") {
		t.Errorf("she hears whose home it is: %s", said)
	}
	if said := bring(ada, http.StatusUnprocessableEntity, along(5), glb, credit); !strings.Contains(said, "people live there") {
		t.Errorf("on a house that nobody claimed: %s", said)
	}
	if count("world.models")+count("world.brought") != 0 {
		t.Fatal("something stayed that was refused")
	}

	if said := bring(ada, http.StatusCreated, spot, glb, credit); !strings.Contains(said, "waiting") {
		t.Errorf("it is %s", said)
	}
	m := mine(ada)
	if at := from(ada, spot); len(m) != 1 || m[0].State != "waiting" || m[0].Name != "The Tower" || math.Hypot(m[0].At.X-at.X, m[0].At.Z-at.Z) > 0.5 || m[0].At.E != at.E {
		t.Fatalf("her list: %+v", m)
	}
	if len(mine(ben)) != 0 {
		t.Error("somebody else sees it")
	}
	var letter string
	select {
	case letter = <-mail:
	case <-time.After(10 * time.Second):
		t.Fatal("no letter came")
	}
	flat := strings.ReplaceAll(letter, "=\n", "")
	for _, want := range []string{"Subject: To look at: The Tower", "https://console.example/buildings/" + m[0].ID, "Author: Carla", "from models.example.com", "CC BY 4.0", "cid:shown-0@exoverse", "Content-ID: <shown-0@exoverse>"} {
		if !strings.Contains(flat, want) {
			t.Errorf("the letter has no %q", want)
		}
	}
	for _, not := range []string{"Ada", "secrets", "ada@"} {
		if strings.Contains(flat, not) {
			t.Errorf("the letter says %q", not)
		}
	}

	all := queue()
	if len(all) != 1 || all[0].By != "Ada" || all[0].State != "waiting" || all[0].Credit.By != "Carla" || all[0].Faces == 0 {
		t.Fatalf("the admins see %+v", all)
	}
	if d := geo.TileOf(spot).Frame(0).ToPlan(all[0].At); geo.Dist(d, geo.TileOf(spot).Frame(0).ToPlan(spot)) > 0.5 {
		t.Errorf("it stands at %v, and not at %v", all[0].At, spot)
	}
	home, _ := p.app.world.Anchor(accounts.As(t.Context(), ada.id))
	if off := math.Mod(all[0].Turn+home.Turn-40+720, 360); off > 0.01 && off < 359.99 {
		t.Errorf("it is turned %v on the earth, and her plan %v", all[0].Turn, home.Turn)
	}
	if home.Turn == 0 {
		t.Error("this tests nothing: her plan isn’t turned")
	}
	in.ask(http.StatusOK, "GET", "/buildings/"+m[0].ID, nil, nil)
	in.ask(http.StatusOK, "GET", "/api/models/"+all[0].Model+"/file", nil, nil)
	// it is in one queue, and not in two
	var models []homes.Model
	if in.ask(http.StatusOK, "GET", "/api/models", nil, &models); len(models) != 0 {
		t.Errorf("it is among the models around homes: %+v", models)
	}
	marks := func() string {
		at := from(ben, spot)
		return ben.ask(http.StatusOK, "GET", "/api/world/landmarks?e="+strconv.Itoa(at.E)+"&s="+strconv.Itoa(at.S), nil, nil)
	}
	ben.settle(2, 0)
	if strings.Contains(marks(), "The Tower") {
		t.Error("everybody sees it before an admin did")
	}

	// players have no say in it
	ada.ask(http.StatusNotFound, "POST", "/api/buildings/"+m[0].ID+"/in", nil, nil)
	in.ask(http.StatusNoContent, "POST", "/api/buildings/"+m[0].ID+"/in", nil, nil)
	in.ask(http.StatusConflict, "POST", "/api/buildings/"+m[0].ID+"/in", nil, nil)
	if got := marks(); !strings.Contains(got, "The Tower") || !strings.Contains(got, `"by":"Ada"`) || !strings.Contains(got, "Carla") {
		t.Errorf("whoever stands there sees %s", got)
	}
	m = mine(ada)
	if len(m) != 1 || m[0].State != "in" || m[0].Work == "" {
		t.Errorf("her list after that: %+v", m)
	}
	ada.ask(http.StatusNotFound, "DELETE", "/api/brought/"+m[0].ID, nil, nil)
	// an admin who puts it right doesn't take it from her
	in.ask(http.StatusOK, "POST", "/api/works/"+m[0].Work, map[string]any{"name": "The Old Tower", "at": spot, "turn": 0, "credit": credit}, nil)
	if got := marks(); !strings.Contains(got, `"by":"Ada"`) || !strings.Contains(got, "The Old Tower") {
		t.Errorf("after that it is %s", got)
	}

	// one that is sent back says why, and its model is gone. The letter about it waits for its hour
	bring(ada, http.StatusConflict, spot, other, credit)
	bring(ada, http.StatusCreated, next, other, credit)
	id := queue()[0].ID
	in.ask(http.StatusNoContent, "POST", "/api/buildings/"+id+"/back", map[string]string{"why": "It is upside down"}, nil)
	if m = mine(ada); m[0].State != "back" || m[0].Why != "It is upside down" || count("world.models") != 1 {
		t.Errorf("sent back it is %+v, with %d models", m[0], count("world.models"))
	}
	if q := queue(); q[0].Before != [2]int{1, 1} {
		t.Errorf("before that there were %v", q[0].Before)
	}
	ada.ask(http.StatusNoContent, "DELETE", "/api/brought/"+id, nil, nil)
	select {
	case l := <-mail:
		t.Errorf("a second letter within the hour: %.200s", l)
	default:
	}

	// no more than five wait, and what is taken back leaves nothing
	for range 5 {
		bring(ada, http.StatusCreated, next, other, credit)
	}
	bring(ada, http.StatusConflict, next, other, credit)
	for _, b := range mine(ada) {
		if b.State == "waiting" {
			ben.ask(http.StatusNotFound, "DELETE", "/api/brought/"+b.ID, nil, nil)
			ada.ask(http.StatusNoContent, "DELETE", "/api/brought/"+b.ID, nil, nil)
		}
	}
	if count("world.models") != 1 || count("world.brought") != 1 {
		t.Errorf("%d models and %d buildings are left", count("world.models"), count("world.brought"))
	}

	// what an admin brings stands there at once
	if said := bring(host, http.StatusCreated, next, other, credit); !strings.Contains(said, `"in"`) {
		t.Errorf("that of an admin is %s", said)
	}

	// what was let in outlives the account, without its name
	bring(ada, http.StatusCreated, field(2), glb, credit)
	p.put("UPDATE accounts.accounts SET leaves_at = now() WHERE id = $1", ada.id)
	p.overdue(ada)
	soon(t, "nothing of her is left", func() bool { return len(p.where(ada.id)) == 0 })
	if got := marks(); !strings.Contains(got, "The Old Tower") || strings.Contains(got, `"by":"Ada"`) || !strings.Contains(got, "Carla") {
		t.Errorf("after she left it is %s", got)
	}
	if count("world.brought") != 1 {
		t.Errorf("%d are left", count("world.brought"))
	}
}

// Nobody is told what a minor is called, and not where they live either way.
func TestAMinorIsNotNamedAtABuilding(t *testing.T) {
	p, a, in := running(t)
	host, ada, ben := p.enter("Host"), p.enter("Ada"), p.enter("Ben")
	host.login("host@example.com", true)
	in.pass = a.pass("host@example.com", nil)
	host.settle(9, 0)
	ada.settle(0, 0)
	ben.settle(2, 0)
	p.put("UPDATE accounts.accounts SET minor_until = now() + interval '1 year' WHERE id = $1", ada.id)
	_, glb := modeled(t, 0)
	credit := homes.Credit{By: "Somebody", License: "CC BY 4.0"}
	ada.ask(http.StatusCreated, "POST", "/api/brought", map[string]any{"name": "The Tower", "at": world.Where{X: 200, Z: 1100}, "turn": 0, "glb": glb, "credit": credit}, nil)
	var all []homes.Brought
	in.ask(http.StatusOK, "GET", "/api/buildings", nil, &all)
	in.ask(http.StatusNoContent, "POST", "/api/buildings/"+all[0].ID+"/in", nil, nil)
	got := ben.ask(http.StatusOK, "GET", "/api/world/landmarks?e=0&s=0", nil, nil)
	if !strings.Contains(got, "The Tower") || strings.Contains(got, "Ada") {
		t.Errorf("whoever stands there reads %s", got)
	}
}
