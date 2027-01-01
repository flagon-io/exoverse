package server

import (
	"bytes"
	"encoding/json/v2"
	"maps"
	"net/http"
	"os"
	"slices"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/world"
)

// modeled is a home with a 3D model around it, as the Editor writes it into a file: 0 is a cottage, 1 a castle.
func modeled(t *testing.T, which int) (form map[string]any, glb []byte) {
	t.Helper()
	raw, err := os.ReadFile("../hull/testdata/homes.json")
	if err != nil {
		t.Fatal(err)
	}
	var all []struct {
		Form map[string]any `json:"form"`
		GLB  []byte         `json:"glb"`
	}
	if err := json.Unmarshal(raw, &all); err != nil {
		t.Fatal(err)
	}
	form, glb = all[which].Form, all[which].GLB
	m := maps.Clone(form["model"].(map[string]any))
	m["glb"] = glb
	form["model"] = m
	form["credit"] = homes.Credit{What: "A house", By: "Carla", At: "https://example.com/house", License: "CC BY 4.0"}
	return form, glb
}

func TestAModelAroundAHome(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ada, ben := p.enter("Host"), p.enter("Ada"), p.enter("Ben")
	host.settle(9, 0)
	form, glb := modeled(t, 0)
	id := form["model"].(map[string]any)["id"].(string)
	ada.settle(0, 0)
	in := func(form map[string]any) (d draft) {
		t.Helper()
		ada.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"form": form}, &d)
		return
	}
	d := in(form)
	if d = ada.draft(d.ID); !strings.Contains(string(d.Form), id) || strings.Contains(string(d.Form), `"glb"`) || !strings.Contains(string(d.Plan), id) {
		t.Fatalf("it came in as %.300s", d.Form)
	}
	if got := ada.ask(http.StatusOK, "GET", "/api/models/"+id, nil, nil); !bytes.Equal([]byte(got), glb) {
		t.Error("another model comes out than went in")
	}
	ada.ask(http.StatusNotFound, "GET", "/api/models/"+strings.Repeat("0", 64), nil, nil)
	ada.ask(http.StatusNotFound, "GET", "/api/models/..", nil, nil)

	// on the street it is the drawn house for strangers, until somebody looked at it
	ada.makeHome(d.ID)
	sees := func(who *somebody, home string) bool {
		t.Helper()
		return strings.Contains(who.ask(http.StatusOK, "GET", "/api/blueprints/"+home, nil, nil), `"model"`)
	}
	if !sees(ada, d.ID) || sees(ben, d.ID) {
		t.Errorf("before it was looked at: they %v, a stranger %v", sees(ada, d.ID), sees(ben, d.ID))
	}
	var wait []world.Around
	for _, who := range []*somebody{ada, ben} {
		who.ask(http.StatusNotFound, "GET", "/api/models", nil, nil)
		who.ask(http.StatusNotFound, "POST", "/api/models/"+id, map[string]string{"state": "in"}, nil)
	}
	host.ask(http.StatusOK, "GET", "/api/models", nil, &wait)
	if len(wait) != 1 || wait[0].ID != id || wait[0].State != "waiting" || wait[0].Home != d.ID || wait[0].Who != "Ada" || wait[0].Credit.By != "Carla" {
		t.Fatalf("waiting are %+v", wait)
	}
	host.ask(http.StatusBadRequest, "POST", "/api/models/"+id, map[string]string{"state": "maybe"}, nil)
	host.ask(http.StatusNoContent, "POST", "/api/models/"+id, map[string]string{"state": "in"}, nil)
	if !sees(ben, d.ID) {
		t.Error("it was let in, and a stranger doesn’t see it")
	}
	// one is enough: the next one of hers is seen at once, and the first one of somebody else is not
	castle, _ := modeled(t, 1)
	big := in(castle)
	ada.makeHome(big.ID)
	if !sees(ben, big.ID) {
		t.Error("the second model of somebody waits as well")
	}
	host.ask(http.StatusOK, "GET", "/api/models", nil, &wait)
	if len(wait) != 1 || wait[0].State != "in" || wait[0].Home != big.ID {
		t.Errorf("around homes are %+v", wait)
	}

	if n := p.count("SELECT count(*) FROM accounts.log WHERE did = 'let in a model of' AND name = 'Host' AND whose = 'Ada'"); n != 1 {
		t.Errorf("it is written down %d times", n)
	}
	// taken out it is gone from the home and from its versions, and doesn't come back
	towers := castle["model"].(map[string]any)["id"].(string)
	ada.ask(http.StatusNoContent, "POST", "/api/drafts/"+big.ID+"/versions", nil, nil)
	host.ask(http.StatusNoContent, "POST", "/api/models/"+towers, map[string]string{"state": "out", "why": "Not theirs"}, nil)
	if sees(ada, big.ID) || sees(ben, big.ID) || strings.Contains(string(ada.draft(big.ID).Form), towers) {
		t.Error("it was taken out, and is still there")
	}
	ada.ask(http.StatusNotFound, "GET", "/api/models/"+towers, nil, nil)
	if said := ada.ask(http.StatusUnprocessableEntity, "POST", "/api/drafts", map[string]any{"form": castle}, nil); !strings.Contains(said, "taken out") {
		t.Errorf("bringing it again they hear %s", said)
	}
	if n := p.count("SELECT count(*) FROM world.versions WHERE data::text LIKE '%' || $1 || '%' OR whole::text LIKE '%' || $1 || '%'", towers); n != 0 {
		t.Errorf("%d versions still have it", n)
	}

	// for a while it can come back, and is where it was
	host.ask(http.StatusUnprocessableEntity, "POST", "/api/models/"+towers, map[string]string{"state": "out"}, nil)
	host.ask(http.StatusNoContent, "POST", "/api/models/"+towers, map[string]string{"state": "in"}, nil)
	if !sees(ada, big.ID) || !sees(ben, big.ID) || !strings.Contains(string(ada.draft(big.ID).Form), towers) {
		t.Error("it was brought back, and isn’t there")
	}
	if got := ben.ask(http.StatusOK, "GET", "/api/models/"+towers, nil, nil); len(got) < 1000 {
		t.Errorf("of its file %d bytes are left", len(got))
	}
	const versions = "SELECT count(*) FROM world.versions WHERE data #>> '{house,model,id}' = $1"
	if n := p.count(versions, towers); n == 0 {
		t.Error("the versions don’t have it back")
	}
	if n := p.count("SELECT count(*) FROM world.removed"); n != 0 {
		t.Errorf("%d places of it are still written down", n)
	}

	// after that only its fingerprint is left
	tidy := func(days int) int {
		t.Helper()
		if _, err := p.app.db.Q(t.Context()).Exec(t.Context(), "UPDATE world.models SET looked_at = now() - make_interval(days => $2) WHERE id = $1", towers, days); err != nil {
			t.Fatal(err)
		}
		if err := p.app.world.Tidy(t.Context()); err != nil {
			t.Fatal(err)
		}
		return p.count("SELECT count(*) FROM world.models WHERE id = $1 AND length(body) > 0", towers)
	}
	if tidy(90) != 1 {
		t.Error("one that everybody sees has run out")
	}
	host.ask(http.StatusNoContent, "POST", "/api/models/"+towers, map[string]string{"state": "out"}, nil)
	if tidy(59) != 1 || tidy(61) != 0 || p.count("SELECT count(*) FROM world.removed") != 0 {
		t.Error("it isn’t kept for 60 days")
	}
	host.ask(http.StatusUnprocessableEntity, "POST", "/api/models/"+towers, map[string]string{"state": "in"}, nil)
	ada.ask(http.StatusUnprocessableEntity, "POST", "/api/drafts", map[string]any{"form": castle}, nil)
}

func TestAModelHasToBeOneOfOurs(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host := p.enter("Host")
	host.settle(9, 0)
	ada := p.enter("Ada")
	try := func(want int, name, hears string, change func(form, model map[string]any)) {
		t.Helper()
		form, _ := modeled(t, 0)
		change(form, form["model"].(map[string]any))
		if said := ada.ask(want, "POST", "/api/drafts", map[string]any{"form": form}, nil); !strings.Contains(said, hears) {
			t.Errorf("%s: they hear %s", name, said)
		}
	}
	try(http.StatusBadRequest, "another file", "the Editor", func(_, m map[string]any) {
		m["glb"] = []byte("glTF and nothing after it, whatever it says")
		delete(m, "id")
	})
	try(http.StatusUnprocessableEntity, "another name", "isn’t the one", func(_, m map[string]any) { m["id"] = strings.Repeat("0", 64) })
	try(http.StatusUnprocessableEntity, "only a name", "isn’t on this server", func(_, m map[string]any) { delete(m, "glb") })
	try(http.StatusUnprocessableEntity, "no credit", "credit.", func(f, _ map[string]any) { delete(f, "credit") })
	// one that would stand on the street stays a draft
	ada.settle(0, 0)
	far, _ := modeled(t, 0)
	far["model"].(map[string]any)["at"] = []float64{90, 0, 0}
	var d draft
	ada.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"form": far}, &d)
	if said := ada.ask(http.StatusUnprocessableEntity, "POST", "/api/drafts/"+d.ID+"/home", map[string]int{"revision": 1}, nil); !strings.Contains(said, "reaches more than") {
		t.Errorf("far away: they hear %s", said)
	}
	// what an admin brings needs nobody's look
	towers, _ := modeled(t, 1)
	host.ask(http.StatusCreated, "POST", "/api/drafts", map[string]any{"form": towers}, nil)
	if n := p.count("SELECT count(*) FROM world.models WHERE state = 'in'"); n != 1 {
		t.Errorf("%d models of the host are let in", n)
	}
	// the same one of two people is kept once, and a draft of one is nobody's business
	form, _ := modeled(t, 0)
	ada.brings(form)
	ben := p.enter("Ben")
	ben.brings(form)
	if n := p.count("SELECT count(*) FROM world.models WHERE state = 'waiting'"); n != 1 {
		t.Errorf("%d are kept", n)
	}
	if slices.ContainsFunc(ben.all(), func(b world.Blueprint) bool { return b.By == "Ada" }) {
		t.Error("a stranger has a draft of hers in their list")
	}
}

// count is how many rows there are.
func (p *place) count(sql string, args ...any) (n int) {
	p.t.Helper()
	if err := p.app.db.Q(p.t.Context()).QueryRow(p.t.Context(), sql, args...).Scan(&n); err != nil {
		p.t.Fatal(err)
	}
	return
}
