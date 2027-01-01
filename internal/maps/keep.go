package maps

import (
	"bytes"
	"cmp"
	"context"
	"io/fs"
	"maps"
	"path"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/klauspost/compress/zstd"

	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/store"
)

// What is kept of the earth. Everything in here can be asked for again, so only what somebody needs stays: the towns people live in and
// the places of the story for good, and any other for a while after somebody was there. By squares of some six miles, as nobody needs half
// a town. Where servers share the files, each has copies of those it needed, and throws them away by itself when there are too many.

const (
	squareZoom = 11
	// Stays is for how many days after the last visit.
	Stays = 30
)

// Square is a piece of the earth that is kept or thrown away as one.
type Square [2]int

func squareOn(t Tile) Square {
	return Square{t[0] >> (geo.Zoom - squareZoom), t[1] >> (geo.Zoom - squareZoom)}
}

// earthly kinds are the folders with something of the earth in them.
var earthlyKinds = append([]string{"quilt"}, kinds...)

// squareOf is where a file belongs. Not all have one: what is seen from far up belongs to everybody.
func squareOf(kind, name string) (Square, bool) {
	name, _, _ = strings.Cut(name, ".")
	var n []int
	for _, part := range strings.Split(name, "-") {
		if v, err := strconv.Atoi(part); err == nil {
			n = append(n, v)
		}
	}
	switch {
	case !slices.Contains(earthlyKinds, kind):
	case len(n) == 2:
		return squareOn(Tile{n[0], n[1]}), true
	case len(n) == 3 && n[0] >= squareZoom:
		return Square{n[1] >> (n[0] - squareZoom), n[2] >> (n[0] - squareZoom)}, true
	}
	return Square{}, false
}

// visits are when somebody last needed something of a square, in days since 1970.
type visits struct {
	sync.Mutex
	all  map[Square]int64 // since somebody last asked for them
	ever map[Square]int64 // those before, for the copies of this server
}

// Today is how days are counted.
func Today() int64 { return today() }
func today() int64 { return time.Now().Unix() / 86_400 }

func (m *Maps) visited(kind, name string) {
	at, ok := squareOf(kind, name)
	if !ok {
		return
	}
	day := today()
	m.visits.Lock()
	if m.visits.all == nil {
		m.visits.all = map[Square]int64{}
	}
	m.visits.all[at] = day
	m.visits.Unlock()
}

// Visits are the squares somebody needed since this server was last asked, and when.
func (m *Maps) Visits() map[Square]int64 {
	m.visits.Lock()
	defer m.visits.Unlock()
	all := m.visits.all
	m.visits.all = nil
	if m.visits.ever == nil || len(m.visits.ever) > 10_000 {
		m.visits.ever = map[Square]int64{}
	}
	maps.Copy(m.visits.ever, all)
	return all
}

// Kept is how much there was, how much of it went, and what is left of how many squares.
type Kept struct {
	Had, Went int64
	Squares   int
}

// Tidy throws away what nobody needs any more: whatever nobody has been to for a while, and, if there is still more than fits, the
// places nobody has been to the longest. homes are the tiles people live on, always tiles that stay for some other reason, and when is the
// day that somebody was last in a square, on any server.
func (m *Maps) Tidy(ctx context.Context, homes, always []Tile, when map[Square]int64, room int64) (Kept, error) {
	safe := map[Square]bool{}
	for _, t := range homes {
		at := squareOn(t)
		for i := -1; i <= 1; i++ {
			for j := -1; j <= 1; j++ {
				safe[Square{at[0] + i, at[1] + j}] = true
			}
		}
	}
	for _, t := range always {
		safe[squareOn(t)] = true
	}
	return m.tidy(ctx, m.files.All(), safe, when, room)
}

// Shares says whether the files are elsewhere, with copies here.
func (m *Maps) Shares() bool { return m.cfg.Far != nil }

// Trim throws away copies if there is no room for them: those of places nobody on this server has been to the longest.
func (m *Maps) Trim(ctx context.Context, room int64) (Kept, error) {
	if !m.Shares() {
		return Kept{}, nil
	}
	m.Visits()
	m.visits.Lock()
	when := maps.Clone(m.visits.ever)
	m.visits.Unlock()
	return m.tidy(ctx, m.files.Copies, nil, when, room)
}

func (m *Maps) tidy(ctx context.Context, in store.Store, safe map[Square]bool, when map[Square]int64, room int64) (Kept, error) {
	type pile struct {
		at    Square
		day   int64
		size  int64
		files []string
	}
	piles := map[Square]*pile{}
	var out Kept
	for _, kind := range earthlyKinds {
		for f, err := range in.List(ctx, kind) {
			if err != nil {
				return out, err
			}
			name := path.Base(f.Name)
			out.Had += f.Size
			at, ok := squareOf(kind, name)
			if _, keep := m.kept.Load(name); !ok || keep || safe[at] {
				continue
			}
			p := piles[at]
			if p == nil {
				p = &pile{at: at, day: when[at]}
				piles[at] = p
			}
			// nobody wrote down when somebody was there: then it was as it came
			if when[at] == 0 {
				p.day = max(p.day, f.When.Unix()/86_400)
			}
			p.size += f.Size
			p.files = append(p.files, f.Name)
		}
	}
	left := slices.SortedFunc(maps.Values(piles), func(a, b *pile) int {
		return cmp.Or(cmp.Compare(a.day, b.day), cmp.Compare(a.at[0], b.at[0]), cmp.Compare(a.at[1], b.at[1]))
	})
	day := today()
	out.Squares = len(left)
	for _, p := range left {
		aged := day-p.day > Stays
		// whoever is there today gets to keep it, however little room there is
		full := room > 0 && out.Had-out.Went > room && p.day < day
		if !aged && !full {
			continue
		}
		for _, f := range p.files {
			if err := in.Remove(ctx, f); err != nil {
				return out, err
			}
		}
		out.Went += p.size
		out.Squares--
	}
	return out, nil
}

// ---------- on the disk ----------

var (
	pack_, _   = zstd.NewWriter(nil, zstd.WithEncoderLevel(zstd.SpeedDefault), zstd.WithEncoderConcurrency(2))
	unpack_, _ = zstd.NewReader(nil, zstd.WithDecoderConcurrency(2), zstd.WithDecoderMaxMemory(256*mb))
	packed_    = []byte{0x28, 0xb5, 0x2f, 0xfd}
)

// packs says whether a file gets smaller by packing: pictures are packed already.
func packs(file string) bool { return slices.Contains([]string{".json", ".pbf"}, path.Ext(file)) }

// unpack is what was written, whether it was packed or not.
func unpack(file string, raw []byte) ([]byte, error) {
	if !bytes.HasPrefix(raw, packed_) {
		return raw, nil
	}
	all, err := unpack_.DecodeAll(raw, nil)
	if err != nil {
		return nil, &fs.PathError{Op: "unpack", Path: path.Base(file), Err: err}
	}
	return all, nil
}
