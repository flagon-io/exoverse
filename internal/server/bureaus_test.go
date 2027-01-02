package server

import (
	"net/http"
	"testing"

	"github.com/flagon-io/exoverse/internal/geo"
)

// There is a Bureau under every gas station. Its building has the number of it, which stays the same for everybody, and the lot can't be had.
func TestUnderAGasStation(t *testing.T) {
	aside(t)
	c := conf(t)
	sold := map[string]string{"building": "retail", "amenity": "fuel", "shop": "convenience"}
	c.Sources.Overpass = town(t, []any{outlined(70, sold, geo.Rect(900, 680, 60, 40))}) + "/map"
	p := start(t, c)
	host, ann := p.enter("Host"), p.enter("Ann")
	host.settle(0, 0)
	ann.settle(3, 0)
	type view struct {
		Buildings []struct{ Trade, Bureau string }
		Plots     []struct{ Why string }
	}
	type post struct {
		ID, Name, Road string
		Far            float64
	}
	number := func(who *somebody) string {
		t.Helper()
		var v view
		who.ask(http.StatusOK, "GET", "/api/world/0/0", nil, &v)
		out := ""
		for _, b := range v.Buildings {
			if (b.Bureau != "") != (b.Trade == "fuel") {
				t.Errorf("%+v", b)
			}
			out += b.Bureau
		}
		shut := 0
		for _, l := range v.Plots {
			if l.Why == "fuel" {
				shut++
			}
		}
		if shut != 1 {
			t.Errorf("%d lots belong to the gas station", shut)
		}
		return out
	}
	id := number(host)
	if len(id) != 12 || number(ann) != id {
		t.Fatalf("it is %q for one and %q for the other", id, number(ann))
	}
	for _, at := range []string{"?e=0&s=0", "?of=" + id} {
		var all []post
		ann.ask(http.StatusOK, "GET", "/api/world/bureaus"+at, nil, &all)
		if len(all) != 1 || all[0].ID != id || all[0].Name == "" || all[0].Road != "Sea Street" {
			t.Errorf("asked for %s it is %+v", at, all)
		}
	}
}
