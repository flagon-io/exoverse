package space

import (
	"encoding/json/jsontext"
	"strings"
	"testing"
)

func TestTheServerCountsWhatABaseCostsAndPays(t *testing.T) {
	const hour = 3_600_000
	for name, c := range map[string]struct {
		was, now string
		at       float64
		sum      int
		has      string
	}{
		"something new costs":      {`[]`, `[{"id":"a","kind":"dome"}]`, 0, -400, `"a"`},
		"and gives it back":        {`[{"id":"a","kind":"dome"}]`, `[]`, 0, 400, `[]`},
		"moving is free":           {`[{"id":"a","kind":"dome","x":1}]`, `[{"id":"a","kind":"dome","x":2}]`, 0, 0, `"x":2`},
		"a new drill is empty":     {`[]`, `[{"id":"d","kind":"drill","at":0}]`, 9 * hour, -250, `"at":32400000`},
		"one that is left alone":   {`[{"id":"d","kind":"drill","at":5}]`, `[{"id":"d","kind":"drill","at":5}]`, 9 * hour, 0, `"at":5`},
		"emptied without a panel":  {`[{"id":"d","kind":"drill","at":0}]`, `[{"id":"d","kind":"drill","at":7}]`, 2 * hour, 10, `"at":7200000`},
		"emptied with one":         {`[{"id":"s","kind":"solar"},{"id":"d","kind":"drill","at":0}]`, `[{"id":"s","kind":"solar"},{"id":"d","kind":"drill","at":7}]`, 2 * hour, 30, `"at":7200000`},
		"never more than it holds": {`[{"id":"d","kind":"drill","at":0}]`, `[{"id":"d","kind":"drill","at":1}]`, 9000 * hour, 360, `"d"`},
		"taken away while full":    {`[{"id":"d","kind":"drill","at":0}]`, `[]`, 2 * hour, 260, `[]`},
		"the same one only once":   {`[{"id":"d","kind":"drill","at":0}]`, `[{"id":"d","kind":"drill","at":1},{"id":"d","kind":"drill","at":2}]`, 2 * hour, 10 - 250, `"d"`},
	} {
		out, sum, err := bill(jsontext.Value(c.was), jsontext.Value(c.now), c.at)
		if err != nil || sum != c.sum || !strings.Contains(string(out), c.has) {
			t.Errorf("%s: %s, %d, %v", name, out, sum, err)
		}
	}
}
