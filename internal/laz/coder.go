package laz

// An arithmetic coder with models that learn while they are read, as LASzip has it. Whoever reads has to do every step just as the one
// who wrote, or all that follows is noise.

const (
	least     = 1 << 24 // the range is widened again below this
	symbolTop = 1 << 15
	bitTop    = 1 << 13
)

type coder struct {
	from          []byte
	at            int
	value, length uint32
	short         bool // it went on after the end
}

func (c *coder) next() uint32 {
	if c.at >= len(c.from) {
		c.short = true
		return 0
	}
	c.at++
	return uint32(c.from[c.at-1])
}
func (c *coder) start(from []byte) {
	*c = coder{from: from, length: 1<<32 - 1}
	for range 4 {
		c.value = c.value<<8 | c.next()
	}
}
func (c *coder) widen() {
	for c.length < least {
		c.value = c.value<<8 | c.next()
		c.length <<= 8
	}
}

// bits are some that no model knows anything about.
func (c *coder) bits(n uint32) uint32 {
	if n > 19 {
		low := c.bits(16)
		return c.bits(n-16)<<16 | low
	}
	c.length >>= n
	v := c.value / c.length
	c.value -= c.length * v
	c.widen()
	return v
}
func (c *coder) whole() uint32 {
	low := c.bits(16)
	return c.bits(16)<<16 | low
}

// bit is a model of one bit.
type bit struct{ zeros, all, share, cycle, left uint32 }

func newBit() *bit { return &bit{zeros: 1, all: 2, share: bitTop / 2, cycle: 4, left: 4} }

func (c *coder) bit(m *bit) uint32 {
	x := m.share * (c.length >> 13)
	var v uint32
	if c.value >= x {
		v = 1
		c.value -= x
		c.length -= x
	} else {
		c.length = x
		m.zeros++
	}
	c.widen()
	if m.left--; m.left == 0 {
		if m.all += m.cycle; m.all > bitTop {
			m.all = (m.all + 1) >> 1
			if m.zeros = (m.zeros + 1) >> 1; m.zeros == m.all {
				m.all++
			}
		}
		m.share = m.zeros * (1 << 31 / m.all) >> 18
		m.cycle = min(5*m.cycle>>2, 64)
		m.left = m.cycle
	}
	return v
}

// symbols is a model of one of some symbols.
type symbols struct {
	below, count      []uint32
	all, cycle, until uint32
}

func newSymbols(n int) *symbols {
	m := &symbols{below: make([]uint32, n), count: make([]uint32, n), cycle: uint32(n)}
	for i := range m.count {
		m.count[i] = 1
	}
	m.learn()
	m.cycle = uint32(n+6) >> 1
	m.until = m.cycle
	return m
}
func (m *symbols) learn() {
	if m.all += m.cycle; m.all > symbolTop {
		m.all = 0
		for i, n := range m.count {
			m.count[i] = (n + 1) >> 1
			m.all += m.count[i]
		}
	}
	scale, sum := uint32(1<<31)/m.all, uint32(0)
	for i, n := range m.count {
		m.below[i] = scale * sum >> 16
		sum += n
	}
	m.cycle = min(5*m.cycle>>2, uint32(len(m.count)+6)<<3)
	m.until = m.cycle
}

func (c *coder) symbol(m *symbols) uint32 {
	x, y := uint32(0), c.length
	c.length >>= 15
	v, n := uint32(0), uint32(len(m.count))
	for k := n >> 1; k != v; k = (v + n) >> 1 {
		if z := c.length * m.below[k]; z > c.value {
			n, y = k, z
		} else {
			v, x = k, z
		}
	}
	c.value -= x
	c.length = y - x
	c.widen()
	m.count[v]++
	if m.until--; m.until == 0 {
		m.learn()
	}
	return v
}

// number is a model of how far a number is from what was guessed: first how many bits that takes, then the bits.
type number struct {
	size   []*symbols // one for each circumstance
	upper  []*symbols
	single *bit
	wraps  int64 // 1<<16 for what has 16 bits, 0 for 32
	took   uint32
}

const upperBits = 8

func newNumber(bits, circumstances int) *number {
	m := &number{single: newBit(), upper: make([]*symbols, bits+1)}
	for range circumstances {
		m.size = append(m.size, newSymbols(bits+1))
	}
	for k := 1; k <= bits; k++ {
		m.upper[k] = newSymbols(1 << min(k, upperBits))
	}
	if bits < 32 {
		m.wraps = 1 << bits
	}
	return m
}

func (c *coder) number(m *number, guess int32, circumstance uint32) int32 {
	k := c.symbol(m.size[circumstance])
	m.took = k
	var off int32
	switch {
	case k == 0:
		off = int32(c.bit(m.single))
	case k == 32:
		off = -1 << 31
	default:
		v := c.symbol(m.upper[k])
		if k > upperBits {
			v = v<<(k-upperBits) | c.bits(k-upperBits)
		}
		if off = int32(v); v >= 1<<(k-1) {
			off++
		} else {
			off -= 1<<k - 1
		}
	}
	if m.wraps == 0 {
		return guess + off
	}
	v := int64(guess) + int64(off)
	if v < 0 {
		v += m.wraps
	} else if v >= m.wraps {
		v -= m.wraps
	}
	return int32(v)
}
