package space

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"math"

	"github.com/flagon-io/exoverse/internal/content"
)

const (
	// what a drill digs up in an hour, and how much of it lies there at most. See src/rules/space/outposts.ts.
	hourly, full = 15, 360
	// allOfIt is for whoever writes down the last thing that was missing on a world. See src/rules/space/species.ts.
	allOfIt = 400
)

type module struct {
	ID   string   `json:"id"`
	Kind string   `json:"kind"`
	At   *float64 `json:"at"`
}

// dug is what a drill has dug up since it was last emptied. Each solar panel runs one of them, and the others are slow.
func dug(id string, all []module, now float64) int {
	panels, before := 0, 0
	var at *float64
	for _, m := range all {
		if m.Kind == "solar" {
			panels++
		}
		if m.Kind == "drill" {
			if m.ID == id {
				at = m.At
			} else if at == nil {
				before++
			}
		}
	}
	if at == nil {
		return 0
	}
	n := (now - *at) / 3_600_000 * hourly
	if before >= panels {
		n /= 3
	}
	return int(math.Floor(min(full, max(0, n))))
}

// bill is what a change to an outpost gives somebody, or takes from them: what is new costs money, what is gone gives it back, and a
// drill that was emptied or taken away pays for what was in it. When that was is for the clock here to say.
func bill(was, now jsontext.Value, at float64) (jsontext.Value, int, error) {
	var old, next []module
	var raw []map[string]jsontext.Value
	for _, r := range []struct {
		from jsontext.Value
		into any
	}{{was, &old}, {now, &next}, {now, &raw}} {
		if err := json.Unmarshal(r.from, r.into); err != nil {
			return nil, 0, err
		}
	}
	cost := map[string]int{}
	for _, m := range content.Earth().Modules {
		cost[m.ID] = m.Cost
	}
	stood, sum := map[string]module{}, 0
	for _, m := range old {
		stood[m.ID] = m
		sum += cost[m.Kind]
	}
	for i, m := range next {
		sum -= cost[m.Kind]
		if m.Kind != "drill" {
			continue
		}
		before, there := stood[m.ID]
		since := at
		switch {
		case !there || before.Kind != "drill" || before.At == nil:
		case m.At != nil && *m.At == *before.At:
			since = *before.At
		default:
			sum += dug(m.ID, old, at)
		}
		delete(stood, m.ID) // the same one can't be emptied twice
		raw[i]["at"], _ = json.Marshal(since)
	}
	for _, m := range old {
		if _, left := stood[m.ID]; left && m.Kind == "drill" {
			sum += dug(m.ID, old, at)
		}
	}
	out, err := json.Marshal(raw)
	return out, sum, err
}
