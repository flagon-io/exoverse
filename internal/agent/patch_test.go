package agent

import (
	"encoding/json/v2"
	"testing"
)

const small = `{"name":"Cottage","buildings":[{"id":"house","walls":[{"id":"around","thick":0.5},{"id":"middle","thick":0.3}]}],"things":[{"kind":"sofa"},{"kind":"bed"}]}`

func TestAPartOfAHomeCanBeReadAndWritten(t *testing.T) {
	read := func() any {
		var v any
		if err := json.Unmarshal([]byte(small), &v); err != nil {
			t.Fatal(err)
		}
		return v
	}
	text := func(v any) string {
		raw, err := json.Marshal(v, json.Deterministic(true))
		if err != nil {
			t.Fatal(err)
		}
		return string(raw)
	}
	for where, want := range map[string]string{"/buildings/house/walls/middle/thick": "0.3", "/buildings/0/walls/1/id": `"middle"`, "/things/1": `{"kind":"bed"}`} {
		if got, err := at(read(), where); err != nil || text(got) != want {
			t.Errorf("%s: %v %v", where, got, err)
		}
	}
	for _, where := range []string{"name", "/nothing", "/buildings/shed", "/things/2", "/name/x"} {
		if got, err := at(read(), where); err == nil {
			t.Errorf("%s: %v", where, got)
		}
	}
	for _, one := range []struct {
		change
		look, want string
	}{
		{change{At: "/buildings/house/walls/middle/thick", Set: 0.4}, "/buildings/house/walls/middle/thick", "0.4"},
		{change{At: "/buildings/house/walls/middle", Remove: true}, "/buildings/house/walls", `[{"id":"around","thick":0.5}]`},
		{change{At: "/buildings/house/walls/new", Set: map[string]any{"id": "new"}}, "/buildings/house/walls/2", `{"id":"new"}`},
		{change{At: "/things/-", Set: map[string]any{"kind": "lamp"}}, "/things/2", `{"kind":"lamp"}`},
		{change{At: "/start", Set: 1.0}, "/start", "1"},
	} {
		next, err := changed(read(), one.change)
		if err != nil {
			t.Errorf("%s: %v", one.At, err)
			continue
		}
		if got, err := at(next, one.look); err != nil || text(got) != one.want {
			t.Errorf("%s: %v %v", one.At, got, err)
		}
	}
	for _, c := range []change{{At: "", Set: 1}, {At: "/name"}, {At: "/things/9", Set: 1}, {At: "/buildings/house/walls/new", Set: map[string]any{"id": "other"}}, {At: "/gone", Remove: true}} {
		if _, err := changed(read(), c); err == nil {
			t.Errorf("%+v went through", c)
		}
	}
	if got := text(outline(read(), 3)); got != `{"buildings":{"house":{"id":"house","walls":["around","middle"]}},"name":"Cottage","things":"2 of them, by number"}` {
		t.Error(got)
	}
}
