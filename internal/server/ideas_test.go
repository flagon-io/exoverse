package server

import (
	"net/http"
	"strings"
	"testing"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/ideas"
)

func TestIdeasAreForTheHostAlone(t *testing.T) {
	aside(t)
	p := start(t, conf(t))
	host, ada := p.enter("Host"), p.enter("Ada")
	rules := content.Earth().Works
	post := func(want int, place, idea string) {
		t.Helper()
		ada.ask(want, "POST", "/api/ideas", map[string]string{"place": place, "idea": idea}, nil)
	}
	post(http.StatusNotFound, "exo", "A universe for left socks")
	post(http.StatusBadRequest, "yours", "  a  ")
	post(http.StatusBadRequest, "yours", strings.Repeat("é", rules.Idea.Most+1))
	post(http.StatusBadRequest, "yours", "with a \x00 in it")
	for range rules.Idea.Daily - 1 {
		post(http.StatusNoContent, "yours", "  A universe for left socks ")
	}
	post(http.StatusNoContent, "onfoot", strings.Repeat("é", rules.Idea.Most))
	post(http.StatusTooManyRequests, "yours", "One more")

	// nobody else gets to read them, whoever wrote them included
	ada.ask(http.StatusForbidden, "GET", "/api/ideas", nil, nil)
	(&somebody{p, "", ""}).ask(http.StatusUnauthorized, "POST", "/api/ideas", map[string]string{"place": "yours", "idea": "Let me in"}, nil)
	var all []ideas.Idea
	host.ask(http.StatusOK, "GET", "/api/ideas", nil, &all)
	if len(all) != rules.Idea.Daily || all[0].Place != "onfoot" || all[1].Idea != "A universe for left socks" || all[1].Who != "Ada" {
		t.Fatalf("the host reads %+v", all)
	}
	var older []ideas.Idea
	host.ask(http.StatusOK, "GET", "/api/ideas?before=2", nil, &older)
	if len(older) != 1 {
		t.Errorf("%d are older than the second", len(older))
	}

	// whoever goes takes them along
	host.ask(http.StatusNoContent, "DELETE", "/api/people/"+ada.id, nil, nil)
	host.ask(http.StatusOK, "GET", "/api/ideas", nil, &all)
	if len(all) != 0 {
		t.Errorf("%d ideas are still there", len(all))
	}
}
