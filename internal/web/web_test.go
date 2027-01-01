package web

import (
	"strings"
	"testing"
)

func TestWhatIsWrongWithABody(t *testing.T) {
	type in struct {
		Name string `json:"name"`
		At   struct {
			X float64 `json:"x"`
		} `json:"at"`
		More string `json:"more,omitzero"`
	}
	for body, want := range map[string]string{
		`{"name":"a","at":{"x":1}}`:               "",
		`{"name":"a","at":{"x":1},"color":"red"}`: "color is nothing we know",
		`{"name":"a","at":{"x":"far"}}`:           "at.x can't be a string",
		`{"name":"a","at":{}}`:                    "at.x is missing",
		`{"Name":"a","at":{"x":1}}`:               "Name is nothing we know",
		`{"name":"a","name":"b","at":{"x":1}}`:    "duplicate",
		`[]`:                                      "the whole of it can't be a",
	} {
		var got in
		err := Parse([]byte(body), &got)
		if (err == nil) != (want == "") || (err != nil && !strings.Contains(err.Error(), want)) {
			t.Errorf("%s: %v, want %q", body, err, want)
		} else if err != nil && strings.Contains(err.Error(), "Go ") {
			t.Errorf("%s tells how it is kept here: %v", body, err)
		}
	}
}
