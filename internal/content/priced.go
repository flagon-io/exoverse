package content

import (
	"encoding/json/jsontext"
	"slices"
)

// Priced is something for a home that costs money: see web/play/src/rules/home/priced.ts, which is where they are written down. Everything
// else that can stand in one is free.
type Priced struct {
	ID    string   `json:"id"`
	Name  string   `json:"name"`
	Price int      `json:"price"`
	Kinds []string `json:"kinds"`
	Wide  float64  `json:"wide"` // only from so many feet on
}

// CountPriced is how many there are of each in a home. layout is how it is furnished, or nil; without a plan only what a layout adds
// counts. The browser counts the same.
func CountPriced(plan, layout jsontext.Value) (map[string]int, error) {
	all, err := furnished(plan, layout)
	if err != nil {
		return nil, err
	}
	out := map[string]int{}
	for _, t := range all {
		if i := slices.IndexFunc(Earth().Priced, func(p Priced) bool { return slices.Contains(p.Kinds, t.kind) && t.wide >= p.Wide }); i >= 0 {
			out[Earth().Priced[i].ID]++
		}
	}
	return out, nil
}
