package maps

import (
	"encoding/binary"
	"encoding/json/v2"
	"math"
	"regexp"
	"slices"
	"strings"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/web"
)

// Overture's list of places, as far as we read it. A tile of a large city has fifty thousand of them, with phone numbers and all, and
// taken apart like any other tile that is 300 MB. So this goes through the bytes as they are, and only looks at what it needs.

// spotted is a place that somebody saw, while it is being sorted. Its name and its phone only serve to tell it from others, and are
// forgotten after that: nothing here is ever written down but a trade, a chain of ours and where it is.
type spotted struct {
	id          string
	at          point // as a share of the tile
	name, phone string
	trade       land.Trade
	chain       string // the number of the chain of ours it is, if it is one
	sort        string // what it says about its building
	sure        float64
	closed      bool // for good
	listed      bool // from a register of companies: somebody has their letters sent there
	upstairs    bool
}

// upstairs is an address that isn't on the street.
var upstairs = regexp.MustCompile(`(?i)\b(fl|floor|suite|ste|rm|room|apt|unit|ph)\b|\d(st|nd|rd|th) fl|#\s*\d{3}|[2-9２-９]\s*(階|f\b)|\bb[1-9]f\b`)

var errTile = web.Broke("a tile of places is broken", nil)

// fields goes through a message of protocol buffers. Numbers come as n, everything with a length as raw.
func fields(raw []byte, each func(field int, n uint64, raw []byte) error) error {
	for len(raw) > 0 {
		tag, k := binary.Uvarint(raw)
		if k <= 0 {
			return errTile
		}
		raw = raw[k:]
		var n uint64
		var in []byte
		switch tag & 7 {
		case 0:
			if n, k = binary.Uvarint(raw); k <= 0 {
				return errTile
			}
			raw = raw[k:]
		case 1, 5:
			wide := 8
			if tag&7 == 5 {
				wide = 4
			}
			if len(raw) < wide {
				return errTile
			}
			if wide == 8 {
				n = binary.LittleEndian.Uint64(raw)
			} else {
				n = uint64(binary.LittleEndian.Uint32(raw))
			}
			raw = raw[wide:]
		case 2:
			long, k := binary.Uvarint(raw)
			if k <= 0 || long > uint64(len(raw)-k) {
				return errTile
			}
			in, raw = raw[k:k+int(long)], raw[k+int(long):]
		default:
			return errTile
		}
		if err := each(int(tag>>3), n, in); err != nil {
			return err
		}
	}
	return nil
}

// spotsOf reads a tile of places: those on it that are a trade or say something about a building.
func spotsOf(tile []byte) (out []spotted, err error) {
	err = fields(tile, func(field int, _ uint64, layer []byte) error {
		if field != 3 {
			return nil
		}
		some, err := spotsIn(layer)
		out = append(out, some...)
		return err
	})
	return out, err
}
func spotsIn(layer []byte) ([]spotted, error) {
	var keys []string
	var values, dots [][]byte
	extent := 4096.0
	name := ""
	err := fields(layer, func(field int, n uint64, raw []byte) error {
		switch field {
		case 1:
			name = string(raw)
		case 2:
			dots = append(dots, raw)
		case 3:
			keys = append(keys, string(raw))
		case 4:
			values = append(values, raw)
		case 5:
			extent = float64(n)
		}
		return nil
	})
	if err != nil || name != "place" || extent <= 0 {
		return nil, err
	}
	var out []spotted
	for _, raw := range dots {
		tags, at := map[string][]byte{}, point{-1, -1}
		err := fields(raw, func(field int, _ uint64, in []byte) error {
			var all [3]uint64
			switch field {
			case 2:
				for len(in) > 0 {
					k, a := binary.Uvarint(in)
					if a <= 0 {
						return errTile
					}
					v, b := binary.Uvarint(in[a:])
					if b <= 0 || k >= uint64(len(keys)) || v >= uint64(len(values)) {
						return errTile
					}
					tags[keys[k]] = values[v]
					in = in[a+b:]
				}
			case 4: // move to, and how far
				for i := range all {
					n, k := binary.Uvarint(in)
					if k <= 0 {
						return errTile
					}
					all[i], in = n, in[k:]
				}
				back := func(n uint64) float64 { return float64(int64(n>>1) ^ -int64(n&1)) }
				at = point{back(all[1]) / extent, back(all[2]) / extent}
			}
			return nil
		})
		if err != nil {
			return nil, err
		}
		// what is past the edge is on the next tile as well
		if min(at[0], at[1]) < 0 || max(at[0], at[1]) >= 1 {
			continue
		}
		if s, ok := spotOf(tags); ok {
			s.at = at
			out = append(out, s)
		}
	}
	return out, nil
}

// wordOf and numberIn read a value of a tile.
func wordOf(raw []byte) (s string) {
	_ = fields(raw, func(field int, _ uint64, in []byte) error {
		if field == 1 {
			s = string(in)
		}
		return nil
	})
	return
}
func numberIn(raw []byte) (v float64) {
	_ = fields(raw, func(field int, n uint64, _ []byte) error {
		switch field {
		case 2:
			v = float64(math.Float32frombits(uint32(n)))
		case 3:
			v = math.Float64frombits(n)
		case 4, 5:
			v = float64(n)
		}
		return nil
	})
	return
}

func spotOf(tags map[string][]byte) (spotted, bool) {
	var kind struct {
		Hierarchy []string `json:"hierarchy"`
	}
	if json.Unmarshal([]byte(wordOf(tags["taxonomy"])), &kind) != nil {
		return spotted{}, false
	}
	b := &content.Earth().Brands
	closest := func(of map[string]string) string {
		for _, w := range slices.Backward(kind.Hierarchy) {
			if is := of[w]; is != "" {
				return is
			}
		}
		return ""
	}
	s := spotted{trade: land.Trade(closest(b.Found)), sort: closest(b.Sorts)}
	if s.trade == "none" {
		s.trade = ""
	}
	if s.trade == "" && s.sort == "" {
		return s, false
	}
	s.id, s.name = wordOf(tags["id"]), wordOf(tags["@name"])
	s.sure = numberIn(tags["confidence"])
	s.closed = wordOf(tags["operating_status"]) == "permanently_closed"
	s.listed = strings.Contains(wordOf(tags["sources"]), `"dataset":"BrightQuery"`)
	s.phone = wordOf(tags["phones"])
	var where []struct {
		Street string `json:"freeform"`
	}
	if json.Unmarshal([]byte(wordOf(tags["addresses"])), &where) == nil && len(where) > 0 {
		s.upstairs = upstairs.MatchString(where[0].Street)
	}
	if s.trade != "" {
		var brand struct {
			Names struct {
				Primary string `json:"primary"`
			} `json:"names"`
		}
		_ = json.Unmarshal([]byte(wordOf(tags["brand"])), &brand)
		s.trade, s.chain = land.SoldAt(s.trade, s.name, brand.Names.Primary)
	}
	return s, true
}
