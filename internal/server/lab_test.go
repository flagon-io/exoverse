package server

import (
	"context"
	"net/http"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/house"
	"github.com/flagon-io/exoverse/internal/saved"
)

// One lab for each player, wherever they live, and only what is different is kept.
func TestALabOfOnesOwn(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	ada, ben := p.enter("Ada"), p.enter("Ben")
	ada.settle(0, 0)
	ada.takeIn(ben)

	if got := ada.ask(http.StatusOK, "GET", "/api/lab", nil, nil); !strings.Contains(got, `"data":null`) {
		t.Errorf("a new lab is %s", got)
	}
	change := func(moved map[string]any, removed ...string) map[string]any {
		return map[string]any{"moved": moved, "removed": append([]string{}, removed...), "added": []string{}}
	}
	sofa := map[string]any{"main.sofa.1": map[string]any{"layer": "main", "x": 22, "y": 0, "z": 14, "turn": 180}}

	// tried out, by nobody else, and also not by whoever lives with them
	var l struct{ ID string }
	ada.ask(http.StatusCreated, "POST", "/api/layouts?home=lab", map[string]any{"name": "Idea 1", "data": change(sofa)}, &l)
	ada.ask(http.StatusNoContent, "PUT", "/api/house?home=lab", map[string]string{"layout": l.ID}, nil)
	if got := ben.ask(http.StatusOK, "GET", "/api/layouts?home=lab", nil, nil); strings.Contains(got, l.ID) {
		t.Error("Ben sees what Ada tries out")
	}
	ben.ask(http.StatusNotFound, "DELETE", "/api/layouts/"+l.ID+"?home=lab", nil, nil)
	if got := ada.ask(http.StatusOK, "GET", "/api/layouts", nil, nil); strings.Contains(got, l.ID) {
		t.Error("the lab is among the furniture of the home")
	}

	// put into it, and only what can be
	ada.ask(http.StatusBadRequest, "PUT", "/api/lab", map[string]any{"data": change(nil, "main.labbench.1")}, nil)
	ada.ask(http.StatusBadRequest, "PUT", "/api/lab", map[string]any{"data": change(map[string]any{"main.labbench.1": map[string]any{"layer": "main", "x": 0, "y": 0, "z": 70, "turn": 0}})}, nil)
	ada.ask(http.StatusBadRequest, "PUT", "/api/lab", map[string]any{"data": "a palace"}, nil)
	if got := ada.ask(http.StatusOK, "GET", "/api/lab", nil, nil); !strings.Contains(got, `"data":null`) {
		t.Errorf("something of it was kept: %s", got)
	}
	ada.ask(http.StatusNoContent, "PUT", "/api/lab", map[string]any{"data": change(sofa, "main.rug.1")}, nil)
	if got := ada.ask(http.StatusOK, "GET", "/api/lab", nil, nil); !strings.Contains(got, "main.rug.1") {
		t.Errorf("her lab is %s", got)
	}
	if got := ben.ask(http.StatusOK, "GET", "/api/lab", nil, nil); !strings.Contains(got, `"data":null`) {
		t.Errorf("his lab is %s", got)
	}

	// a world that is saved and loaded again has it, and what was tried out
	if p.app.house != nil {
		var w saved.World
		w.Accounts = []saved.Account{{ID: ada.id}}
		in := func(do func(*house.Service) error) {
			t.Helper()
			if err := do(p.app.house); err != nil {
				t.Fatal(err)
			}
		}
		in(func(s *house.Service) error { return s.Save(context.Background(), &w) })
		ada.ask(http.StatusNoContent, "PUT", "/api/lab", map[string]any{"data": nil}, nil)
		ada.ask(http.StatusNoContent, "PUT", "/api/house?home=lab", map[string]any{"layout": nil}, nil)
		in(func(s *house.Service) error { return s.Load(context.Background(), &w) })
		if got := ada.ask(http.StatusOK, "GET", "/api/lab", nil, nil); !strings.Contains(got, "main.rug.1") {
			t.Errorf("her lab is gone: %s", got)
		}
		if got := ada.ask(http.StatusOK, "GET", "/api/layouts?home=lab", nil, nil); !strings.Contains(got, `"on":true`) {
			t.Errorf("what she tried out is gone: %s", got)
		}
	}
	if raw := ada.ask(http.StatusOK, "GET", "/api/me/data", nil, nil); !strings.Contains(raw, "main.rug.1") || !strings.Contains(raw, "Idea 1") {
		t.Error("her lab isn't in what she can take along")
	}
	// and back to how it came
	ada.ask(http.StatusNoContent, "PUT", "/api/lab", map[string]any{"data": nil}, nil)
	if got := ada.ask(http.StatusOK, "GET", "/api/lab", nil, nil); !strings.Contains(got, `"data":null`) {
		t.Errorf("the lab as it came is %s", got)
	}
}
