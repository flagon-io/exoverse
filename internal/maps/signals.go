package maps

import (
	"context"
	"fmt"
	"math"
	"time"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/land"
)

// Traffic lights and stop signs are dots beside or on the streets, and only the map itself has them. They come in a question of their
// own, so that whatever was kept before anybody asked for them can stay, and a tile never waits long for them.

// rim is how far outside a block they are asked for, in degrees: a crossing at the edge has some of its lights on the next one.
const rim = 0.0008

func (m *Maps) signalsFile(b Tile) string { return m.path("signals", b.String()+".json") }

// Signals are the traffic lights and stop signs on the block around a tile, and a little past its edge. Known is false while they
// can't be had.
func (m *Maps) Signals(ctx context.Context, t Tile) (all []Element, known bool) {
	b := blockOf(t)
	file := m.signalsFile(b)
	if !m.there(file) {
		ctx, stop := context.WithTimeout(ctx, treePatien)
		defer stop()
		if m.Queue(ctx, "signals", b.String(), func() error { return m.fetchSignals(b, file) }) != nil {
			return nil, false
		}
	}
	all, err := m.signals.get(file, func() ([]Element, error) { return loadJSON[[]Element](m, file) })
	return all, err == nil
}
func (m *Maps) fetchSignals(b Tile, file string) error {
	p, q := Tile{b[0], b[1] + block}.Corner(), Tile{b[0] + block, b[1]}.Corner()
	wide := rim / math.Max(0.1, math.Cos(p.Lat*math.Pi/180))
	found, err := m.Overpass(fmt.Sprintf(`[bbox:%.6f,%.6f,%.6f,%.6f];node["highway"~"^(traffic_signals|stop)$"];out qt;`, p.Lat-rim, p.Lon-wide, q.Lat+rim, q.Lon+wide), 30*time.Second)
	if err != nil {
		return err
	}
	// all that matters of them is which it is, and for whom
	all := []Element{}
	for _, e := range found {
		if s, ok := signalOf(e); ok {
			all = append(all, s)
		}
	}
	return m.saveJSON(file, all)
}

// signalOf is a traffic light or a stop sign, with nothing else about it.
func signalOf(e Element) (Element, bool) {
	at, ok := e.At()
	if !ok || !oneOf(e.Tags["highway"], "traffic_signals", "stop") {
		return Element{}, false
	}
	tags := land.Tags{"highway": e.Tags["highway"]}
	if e.Tags["stop"] == "all" {
		tags["stop"] = "all"
	}
	at.Lat, at.Lon = geo.Round(at.Lat*1e7)/1e7, geo.Round(at.Lon*1e7)/1e7
	return land.Dot("node", e.ID, tags, at), true
}
