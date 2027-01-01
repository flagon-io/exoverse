package maps

import (
	"bytes"
	"compress/gzip"
	"context"
	"encoding/binary"
	"errors"
	"fmt"
	"io"
	"net/http"
	"sort"
	"time"

	"github.com/flagon-io/exoverse/internal/web"
)

// A PMTiles file is a whole map in one file that nobody has to download: it begins with a list of where each tile lies, and one asks for
// those bytes only. https://github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md
//
// The library for it brings along the clients of three clouds, so this reads it by itself: a header, lists of tiles, and tiles.

type pmHeader struct {
	root, rootLen uint64
	leaves        uint64
	data          uint64
	inside, tiles byte // how the lists and the tiles are packed: 1 not at all, 2 gzip
	most          byte // the closest zoom there is
}
type pmEntry struct {
	id, offset uint64
	length     uint32
	run        uint32
}

// archive is one such file on somebody's server.
type archive struct {
	who, url string
	ask      func(ctx context.Context, from, length uint64) ([]byte, error)
	head     *shelf[*pmHeader]
	lists    *shelf[[]pmEntry]
}

// errNone is that a map has nothing at all on a tile, which is not a mistake: most of the sea is like that.
var errNone = errors.New("nothing there")

func (m *Maps) archive(who, url string) *archive {
	return &archive{who: who, url: url, head: newShelf[*pmHeader](1, 0), lists: newShelf[[]pmEntry](96, 0), ask: func(ctx context.Context, from, length uint64) ([]byte, error) {
		r, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
		if err != nil {
			return nil, err
		}
		r.Header.Set("Range", fmt.Sprintf("bytes=%d-%d", from, from+length-1))
		return m.send(who, r, int64(length), http.StatusPartialContent)
	}}
}

func unpacked(raw []byte, how byte) ([]byte, error) {
	switch how {
	case 0, 1:
		return raw, nil
	case 2:
		z, err := gzip.NewReader(bytes.NewReader(raw))
		if err != nil {
			return nil, err
		}
		out, err := io.ReadAll(io.LimitReader(z, 64*mb+1))
		if err == nil && len(out) > 64*mb {
			err = web.Broke("a tile of the map is far too large", nil)
		}
		return out, err
	}
	return nil, fmt.Errorf("the map is packed in a way nobody here knows (%d)", how)
}

func headerOf(raw []byte) (*pmHeader, error) {
	if len(raw) < 127 || string(raw[:7]) != "PMTiles" || raw[7] != 3 {
		return nil, web.Broke("that is not a map in one file", nil)
	}
	at := func(i int) uint64 { return binary.LittleEndian.Uint64(raw[i:]) }
	return &pmHeader{root: at(8), rootLen: at(16), leaves: at(40), data: at(56), inside: raw[97], tiles: raw[98], most: raw[101]}, nil
}

// listOf reads a list of tiles. Everything in it is told as the difference to the one before.
func listOf(raw []byte) ([]pmEntry, error) {
	bad := false
	next := func() uint64 {
		v, n := binary.Uvarint(raw)
		if n <= 0 {
			bad = true
			return 0
		}
		raw = raw[n:]
		return v
	}
	n := next()
	if bad || n > uint64(len(raw)) { // each takes at least four bytes
		return nil, web.Broke("a list of the map is broken", nil)
	}
	out := make([]pmEntry, n)
	id := uint64(0)
	for i := range out {
		id += next()
		out[i].id = id
	}
	for i := range out {
		out[i].run = uint32(next())
	}
	for i := range out {
		out[i].length = uint32(next())
	}
	for i := range out {
		if v := next(); v > 0 {
			out[i].offset = v - 1
		} else if i > 0 {
			out[i].offset = out[i-1].offset + uint64(out[i-1].length)
		}
	}
	if bad {
		return nil, web.Broke("a list of the map is broken", nil)
	}
	return out, nil
}

// tileNumber is the place of a tile along the curve that goes through all of them, so that neighbors lie together in the file.
func tileNumber(z, x, y int) uint64 {
	n := uint64(0)
	for i := range z {
		n += 1 << (2 * i)
	}
	for s := 1 << z >> 1; s > 0; s >>= 1 {
		rx, ry := 0, 0
		if x&s > 0 {
			rx = 1
		}
		if y&s > 0 {
			ry = 1
		}
		n += uint64(s) * uint64(s) * uint64((3*rx)^ry)
		if ry == 0 {
			if rx == 1 {
				x, y = s-1-x&(s-1), s-1-y&(s-1)
			}
			x, y = y, x
		}
	}
	return n
}

// tile is one tile as it comes, unpacked, or errNone.
func (a *archive) tile(z, x, y int) ([]byte, error) {
	ctx, stop := context.WithTimeout(context.Background(), 25*time.Second)
	defer stop()
	var first []byte
	head, err := a.head.get("", func() (*pmHeader, error) {
		raw, err := a.ask(ctx, 0, 16384) // the first list always fits in here too
		if err != nil {
			return nil, err
		}
		first = raw
		return headerOf(raw)
	})
	if err != nil {
		return nil, err
	}
	want := tileNumber(z, x, y)
	from, length := head.root, head.rootLen
	for depth := range 4 {
		list, err := a.lists.get(fmt.Sprint(from), func() ([]pmEntry, error) {
			var raw []byte
			var err error
			if depth == 0 && uint64(len(first)) >= from+length {
				raw = first[from : from+length]
			} else if raw, err = a.ask(ctx, from, length); err != nil {
				return nil, err
			}
			if raw, err = unpacked(raw, head.inside); err != nil {
				return nil, err
			}
			return listOf(raw)
		})
		if err != nil {
			return nil, err
		}
		i := sort.Search(len(list), func(i int) bool { return list[i].id > want }) - 1
		if i < 0 {
			return nil, errNone
		}
		e := list[i]
		if e.run == 0 {
			from, length = head.leaves+e.offset, uint64(e.length)
			continue
		}
		if want >= e.id+uint64(e.run) || e.length == 0 {
			return nil, errNone
		}
		raw, err := a.ask(ctx, head.data+e.offset, uint64(e.length))
		if err != nil {
			return nil, err
		}
		return unpacked(raw, head.tiles)
	}
	return nil, web.Broke("the lists of the map lead nowhere", nil)
}
