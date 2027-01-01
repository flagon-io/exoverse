package maps

import (
	"bytes"
	"encoding/binary"
	"fmt"
	"net/http"
	"sync"

	"github.com/flagon-io/exoverse/internal/web"
)

// The earth as it is seen from the air: for each square of the web map what is drawn on it, and how high the land is. The pages draw it
// themselves.

// Deepest is the closest zoom there are squares of.
const Deepest = 14

// housesFrom is the furthest zoom that shows houses.
const housesFrom = 13

// squared is a square as it goes out, and whether that is all there will be.
type squared struct {
	all   []byte
	whole bool
}

func (m *Maps) drawn(z, x, y int) ([]byte, error) {
	file := m.path("quilt", fmt.Sprintf("%d-%d-%d.pbf", z, x, y))
	if raw, err := m.read(file); err == nil {
		return raw, nil
	}
	raw, err := m.rawTile(z, x, y)
	if err != nil {
		return nil, err
	}
	if err := m.save(file, raw); err != nil {
		return nil, err
	}
	return raw, nil
}

// Square is one of them: how many bytes of map there are, the map, the heights in meters, and what color its roofs have (aerial.go), at the
// zooms that show any. whole is false while some of those are still on their way.
func (m *Maps) Square(z, x, y int) (all []byte, whole bool, err error) {
	if x >= 1<<z || y >= 1<<z {
		return nil, false, web.Refuse(http.StatusNotFound, "The map ends here")
	}
	got, err := m.quilt.get(fmt.Sprintf("%d-%d-%d", z, x, y), func() (squared, error) {
		var drawn []byte
		var high []int16
		var bad, worse error
		var wait sync.WaitGroup
		wait.Go(func() { drawn, bad = m.drawn(z, x, y) })
		wait.Go(func() { high, worse = m.heights(z, x, y) })
		wait.Wait()
		if bad != nil && worse != nil {
			return squared{}, web.Refuse(http.StatusServiceUnavailable, "This part of the earth can't be had now")
		}
		at := 4 + (len(drawn)+3)/4*4
		out := make([]byte, at, at+len(high)*2)
		binary.LittleEndian.PutUint32(out, uint32(len(drawn)))
		copy(out[4:], drawn)
		for _, h := range high {
			out = binary.LittleEndian.AppendUint16(out, uint16(h))
		}
		// it says so in the vector tile when there is a layer of them
		whole := true
		if z >= housesFrom && len(high) > 0 && bytes.Contains(drawn, []byte("building")) {
			out, whole = m.roofed(out, z, x, y)
		}
		return squared{out, whole}, nil
	})
	return got.all, got.whole, err
}
