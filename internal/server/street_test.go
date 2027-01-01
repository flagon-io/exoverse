package server

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"net/http"
	"slices"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/web"
)

// The AI of an admin reads a street and builds on what is free of it. Nobody else is even asked whether theirs may.
func TestTheAIOfAnAdminBuildsAStreet(t *testing.T) {
	aside(t)
	p := connecting(t)
	host, ada := p.enter("Host"), p.enter("Ada")
	ada.settle(1, 0)
	app := p.introduce("App", home)
	offers := func(who *somebody) (q struct{ May []string }) {
		who.ask(http.StatusOK, "GET", "/api/connect?"+app.wants(), nil, &q)
		return
	}
	if !slices.Contains(offers(host).May, "street") || slices.Contains(offers(ada).May, "street") {
		t.Error("the wrong ones are asked about it")
	}
	ai := architect{p, app.in(host, "homes", "street").Access}
	hers := app.in(ada, "homes", "street")
	if _, _, said := p.tools(hers.Access); strings.Contains(said, "look_at_street") || strings.Contains(hers.Scope, "street") {
		t.Error("she ticked what isn't hers to give, and got it")
	}
	if _, _, said := p.tools(app.in(host, "homes").Access); strings.Contains(said, "look_at_street") {
		t.Error("it can do what wasn't ticked")
	}

	spot := func(house int) map[string]any {
		at := along(house)
		return map[string]any{"lat": at.Lat, "lon": at.Lon}
	}
	var found struct{ Found []homes.Spot }
	at := along(3)
	ai.does("find_address", map[string]any{"address": fmt.Sprintf("%.6f, %.6f", at.Lat, at.Lon)}, &found)
	if len(found.Found) != 1 || !found.Found[0].Exact {
		t.Errorf("it found %+v", found)
	}
	look := func(house int, home string) (v homes.Around) {
		t.Helper()
		args := map[string]any{"at": spot(house)}
		if home != "" {
			args["home"] = home
		}
		if text := ai.does("look_at_street", args, &v); strings.Contains(text, "Ada") || len(v.Lots) == 0 {
			t.Errorf("it is told %.300s", text)
		}
		return
	}
	if v := look(3, ""); v.Lots[0].Is != "free" || len(v.Lots[0].Buildings) == 0 || v.Lots[0].Home != nil || !geo.Inside(v.Lots[0].Outline, geo.Point{}) {
		t.Errorf("the lot is %+v", v.Lots[0])
	}
	if v := look(1, ""); v.Lots[0].Is != "claimed" || v.Lots[0].Home == nil || v.Lots[0].Home.ID != "" {
		t.Errorf("hers is %+v", v.Lots[0])
	}

	var made written
	ai.does("save_home", map[string]any{"home": cottage(t), "own": true}, &made)
	before := look(3, made.ID)
	if before.Why != "" || before.Lots[0].Home != nil {
		t.Errorf("it would stand there %+v", before)
	}
	var stood homes.Stood
	ai.does("put_on_lot", map[string]any{"at": spot(3), "home": made.ID}, &stood)
	after := look(3, made.ID)
	if after.Lots[0].Home == nil || after.Lots[0].Home.ID != stood.ID || after.Lots[0].Is != "free" || after.Turn != stood.Turn {
		t.Errorf("it stands there %+v, and was put %+v", after.Lots[0], stood)
	}
	// on its own plan it stands where it was drawn
	var plan struct {
		Site struct {
			House []geo.Point `json:"house"`
		} `json:"site"`
	}
	if err := json.Unmarshal(host.draft(made.ID).Plan, &plan); err != nil {
		t.Fatal(err)
	}
	drawn := plan.Site.House
	if geo.Dist(geo.Middle(drawn), geo.Middle(after.Lots[0].Home.Outline)) > 0.5 || geo.Dist(geo.Middle(before.Lots[0].Outline), geo.Middle(after.Lots[0].Outline)) > 0.5 {
		t.Errorf("drawn %v, and told %v", drawn, after.Lots[0].Home.Outline)
	}
	for _, view := range []map[string]any{{"at": spot(4)}, {"at": spot(3), "home": made.ID, "north_up": true}, {"at": spot(3), "home": made.ID, "from": "camera", "camera_at": []float64{0, 90}, "toward": []float64{0, 0}}} {
		if text := ai.does("see_street", view, nil); !strings.Contains(text, "[picture of true]") {
			t.Errorf("it sees %s", text)
		}
	}
	ai.does("put_on_lot", map[string]any{"at": spot(3), "quarters": 2}, nil)
	// the same home without its yard, which stays behind when it is turned, and is back when it is wanted
	ai = architect{p, app.in(host, "homes", "street").Access} // each may only ask so often
	fenced := cottage(t)
	fenced["site"] = map[string]any{"fencing": []any{map[string]any{"id": "back", "kind": "boards", "path": [][2]float64{{-8, -8}, {30, -8}}}}, "plants": []any{map[string]any{"kind": "tree", "at": []int{-6, 10}, "radius": 4}}, "fences": []any{}, "gates": []any{}, "solids": []any{}}
	ai.does("save_home", map[string]any{"home": fenced, "own": true}, &made)
	yard := func(args map[string]any) (fences int, bare bool) {
		t.Helper()
		ai.does("put_on_lot", args, &stood)
		v := look(3, "")
		for _, f := range v.Fences {
			if f.From == "a home" && f.Lot != nil && *f.Lot == 0 {
				fences++
			}
		}
		var there struct{ Site map[string]jsontext.Value }
		if err := json.Unmarshal([]byte(host.ask(http.StatusOK, "GET", "/api/blueprints/"+stood.ID, nil, nil)), &there, json.MatchCaseInsensitiveNames(true)); err != nil {
			t.Fatal(err)
		}
		if n := strings.Count(string(there.Site["fencing"]), `"id"`); n != fences || (len(there.Site["trees"]) > 2) != (fences > 0) {
			t.Errorf("it has %d fences, and stands there as %s", fences, there.Site)
		}
		return fences, v.Lots[0].Home.Only
	}
	for i, want := range []struct {
		args   map[string]any
		fences int
	}{{map[string]any{"at": spot(3), "home": made.ID}, 1}, {map[string]any{"at": spot(3), "home": made.ID, "house_only": true}, 0}, {map[string]any{"at": spot(3), "quarters": 1}, 0}, {map[string]any{"at": spot(3), "home": made.ID}, 1}} {
		if n, bare := yard(want.args); n != want.fences || bare != (n == 0) {
			t.Errorf("%d: %d fences, only the house: %v", i, n, bare)
		}
	}
	ai.refused("put_on_lot", map[string]any{"at": spot(1), "home": made.ID}, "somebody")
	ai.refused("take_off_lot", map[string]any{"id": ada.home()}, "No such")
	ai.does("take_off_lot", map[string]any{"id": stood.ID}, nil)
	if v := look(3, ""); v.Lots[0].Home != nil {
		t.Error("it was taken away, and stands there")
	}
	// and whoever is no admin any more is refused, whatever was ticked once
	if _, err := p.app.world.StreetAt(t.Context(), &accounts.Account{ID: ada.id}, homes.Looking{At: at}); !web.IsRefused(err) {
		t.Errorf("she gets it: %v", err)
	}
	if text := ai.does("building_guide", map[string]any{}, nil); !strings.Contains(text, "# Building a street") {
		t.Error("nobody told it how")
	}
}
