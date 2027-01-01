package server

import (
	"net/http"
	"slices"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/world"
)

// An admin puts homes on lots that nobody has, and each says that Exoverse built it. The lot stays free for whoever wants to live there.
func TestAHomeOnAFreeLot(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ada, ben := p.enter("Host"), p.enter("Ada"), p.enter("Ben")
	host.settle(0, 0)
	ada.settle(1, 0)
	paved := formed(t, "Family house")
	site, _ := paved["site"].(map[string]any)
	if site == nil {
		site = map[string]any{}
		paved["site"] = site
	}
	site["apron"] = geo.Rect(4, 14, 14, 16)
	first, next := host.brings(paved), host.brings(formed(t, "Family house"))
	put := func(who *somebody, want, house int, draft string, quarters int) {
		t.Helper()
		who.ask(want, "POST", "/api/unclaimed", map[string]any{"at": along(house), "draft": draft, "quarters": quarters}, nil)
	}
	// what stands on the lot of a house, for somebody
	there := func(who *somebody, house int) (id, by, whose string, turn float64) {
		t.Helper()
		var on struct {
			Plots []struct{ Outline []geo.Point }
			Lots  []world.Lot
		}
		who.ask(http.StatusOK, "GET", "/api/world/0/0", nil, &on)
		a, err := p.app.world.StandsAt(t.Context(), who.id)
		if err != nil || a == nil {
			t.Fatal(a, err)
		}
		at := geo.Turned(0, 0, a.Turn, geo.TileOf(sea).Frame(0).ToPlan(along(house)))
		for _, plot := range on.Plots {
			if !geo.Inside(plot.Outline, at) {
				continue
			}
			for _, l := range on.Lots {
				if l.Made != nil && geo.Inside(plot.Outline, geo.Middle(l.Outline)) {
					if l.Who != nil {
						whose = *l.Who
					}
					return l.ID, l.Made.Credit.By + l.Made.By, whose, l.Spot.Turn
				}
			}
		}
		return
	}

	put(ada, http.StatusForbidden, 3, ada.home(), 0)
	put(host, http.StatusConflict, 1, first.ID, 0)
	put(host, http.StatusUnprocessableEntity, 3, "", 1)
	put(host, http.StatusNoContent, 3, first.ID, 0)
	id, by, whose, turn := there(ada, 3)
	if id == "" || id == first.ID || by != "Exoverse" || whose != "" {
		t.Fatalf("on the lot is %q by %q of %q", id, by, whose)
	}
	if _, held, _ := ada.plotAt(3); held {
		t.Error("the lot counts as claimed")
	}
	// what the map has there is told along with it, to stand in until the home is built, and not among the buildings
	var on struct {
		Buildings []land.Building
		Lots      []world.Lot
		Paved     [][]geo.Point
	}
	ada.ask(http.StatusOK, "GET", "/api/world/0/0", nil, &on)
	i := slices.IndexFunc(on.Lots, func(l world.Lot) bool { return l.ID == id })
	if i < 0 || len(on.Lots[i].Before) != 1 {
		t.Fatalf("what stood there before isn't told: %+v", on.Lots)
	}
	if was := on.Lots[i].Before[0].ID; slices.ContainsFunc(on.Buildings, func(b land.Building) bool { return b.ID == was }) {
		t.Error("the house of the map stands in the one that took its place")
	}
	// and where its cars go, so that no lamp stands in there
	if !slices.ContainsFunc(on.Paved, func(q []geo.Point) bool { return geo.Close(q, on.Lots[i].Outline, 3) }) {
		t.Errorf("nobody is told where its driveway is: %v", on.Paved)
	}
	// everybody sees the outside, and only who looks after the world the rest
	ada.outsideOnly(id)
	host.ask(http.StatusOK, "GET", "/api/blueprints/"+id, nil, nil)

	// the next version takes its place, turned the way that one was
	put(host, http.StatusNoContent, 3, "", 2)
	if same, _, _, now := there(ada, 3); same != id || now == turn {
		t.Errorf("it was turned from %v to %v", turn, now)
	} else {
		turn = now
	}
	put(host, http.StatusNoContent, 3, next.ID, 0)
	newer, _, _, now := there(ada, 3)
	if newer == "" || newer == id || now != turn {
		t.Errorf("the next one is %q turned by %v, and not by %v", newer, now, turn)
	}
	ada.ask(http.StatusNotFound, "GET", "/api/blueprints/"+id, nil, nil)
	host.draft(first.ID) // the drafts stay

	// two beside each other
	put(host, http.StatusNoContent, 4, first.ID, 0)
	if a, _, _, _ := there(ada, 3); a != newer {
		t.Error("the one next door went away")
	}
	// whoever moves there finds the lot free
	ben.settle(3, 0)
	if a, _, _, _ := there(ada, 3); a == newer {
		t.Error("somebody moved in, and the home of ours still stands there")
	}
	put(host, http.StatusConflict, 3, next.ID, 0)
	other, _, _, _ := there(ada, 4)
	ada.ask(http.StatusForbidden, "DELETE", "/api/unclaimed/"+other, nil, nil)
	host.ask(http.StatusNotFound, "DELETE", "/api/unclaimed/"+ben.home(), nil, nil)
	host.ask(http.StatusNoContent, "DELETE", "/api/unclaimed/"+other, nil, nil)
	if a, _, _, _ := there(ada, 4); a != "" {
		t.Error("it was taken away, and stands there")
	}
	if log := host.ask(http.StatusOK, "GET", "/api/log", nil, nil); strings.Count(log, `"place"`) != 3 || strings.Count(log, `"clear"`) != 1 {
		t.Errorf("the log says %s", log)
	}
}
