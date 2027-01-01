package laz

// What a point is made of, and how each part is guessed from the points before it.

// median is the middle of the last few, near enough.
type median struct {
	v   [5]int32
	low bool // whose turn it is to go
}

func (m *median) add(n int32) {
	v := &m.v
	if !m.low {
		if n < v[2] {
			v[4], v[3] = v[3], v[2]
			switch {
			case n < v[0]:
				v[2], v[1], v[0] = v[1], v[0], n
			case n < v[1]:
				v[2], v[1] = v[1], n
			default:
				v[2] = n
			}
			return
		}
		if n < v[3] {
			v[4], v[3] = v[3], n
		} else {
			v[4] = n
		}
		m.low = true
		return
	}
	if v[2] < n {
		v[0], v[1] = v[1], v[2]
		switch {
		case v[4] < n:
			v[2], v[3], v[4] = v[3], v[4], n
		case v[3] < n:
			v[2], v[3] = v[3], n
		default:
			v[2] = n
		}
		return
	}
	if v[1] < n {
		v[0], v[1] = v[1], n
	} else {
		v[0] = n
	}
	m.low = false
}

// alike says which echoes behave like each other, by how many there were and which one it is.
var alike = [8][8]uint8{
	{15, 14, 13, 12, 11, 10, 9, 8},
	{14, 0, 1, 3, 6, 10, 10, 9},
	{13, 1, 2, 4, 7, 11, 11, 10},
	{12, 3, 4, 5, 8, 12, 12, 11},
	{11, 6, 7, 8, 9, 13, 13, 12},
	{10, 10, 11, 12, 13, 14, 14, 13},
	{9, 10, 11, 12, 13, 14, 15, 14},
	{8, 9, 10, 11, 12, 13, 14, 15},
}

// lazy models are made when they are needed: most of the 256 never are.
type lazy [256]*symbols

func (l *lazy) of(i uint8) *symbols {
	if l[i] == nil {
		l[i] = newSymbols(256)
	}
	return l[i]
}

type spot struct {
	x, y, z                  int32
	echo, class, angle, user uint8
	source                   int32

	changed         *symbols
	bright          *number
	brights         [16]int32
	angles          [2]*symbols
	echoes, classes lazy
	users           lazy
	sources         *number
	dx, dy, dz      *number
	xs, ys          [16]median
	heights         [8]int32
}

func newSpot(raw []byte) *spot {
	return &spot{
		x: int32(u32(raw)), y: int32(u32(raw[4:])), z: int32(u32(raw[8:])),
		echo: raw[14], class: raw[15], angle: raw[16], user: raw[17], source: int32(u16(raw[18:])),
		changed: newSymbols(64), bright: newNumber(16, 4), angles: [2]*symbols{newSymbols(256), newSymbols(256)}, sources: newNumber(16, 1),
		dx: newNumber(32, 2), dy: newNumber(32, 22), dz: newNumber(32, 20),
	}
}

func (s *spot) next(c *coder) {
	is := c.symbol(s.changed)
	if is&32 != 0 {
		s.echo = uint8(c.symbol(s.echoes.of(s.echo)))
	}
	r, n := s.echo&7, s.echo>>3&7
	m, far := alike[n][r], max(n, r)-min(n, r)
	if is&16 != 0 {
		s.brights[m] = c.number(s.bright, s.brights[m], uint32(min(m, 3)))
	}
	if is&8 != 0 {
		s.class = uint8(c.symbol(s.classes.of(s.class)))
	}
	if is&4 != 0 {
		s.angle += uint8(c.symbol(s.angles[s.echo>>6&1]))
	}
	if is&2 != 0 {
		s.user = uint8(c.symbol(s.users.of(s.user)))
	}
	if is&1 != 0 {
		s.source = c.number(s.sources, s.source, 0)
	}
	only := uint32(0)
	if n == 1 {
		only = 1
	}
	d := c.number(s.dx, s.xs[m].v[2], only)
	s.x += d
	s.xs[m].add(d)
	d = c.number(s.dy, s.ys[m].v[2], only+min(s.dx.took&^1, 20))
	s.y += d
	s.ys[m].add(d)
	s.z = c.number(s.dz, s.heights[far], only+min((s.dx.took+s.dy.took)/2&^1, 18))
	s.heights[far] = s.z
}

// clock is when a point was taken. Nobody asks, but what comes after it can't be read without.
type clock struct {
	at, step   [4]int64
	odd        [4]int
	now, next_ int
	many, few  *symbols
	off        *number
}

const (
	manyTimes = 500
	fewTimes  = -10
	same      = manyTimes - fewTimes + 1
	anew      = manyTimes - fewTimes + 2
)

func newClock(at int64) *clock {
	return &clock{at: [4]int64{at}, many: newSymbols(manyTimes - fewTimes + 6), few: newSymbols(6), off: newNumber(32, 9)}
}

// jump is to a time that has nothing to do with the last.
func (t *clock) jump(c *coder) {
	t.next_ = (t.next_ + 1) & 3
	high := c.number(t.off, int32(t.at[t.now]>>32), 8)
	t.at[t.next_] = int64(high)<<32 | int64(c.whole())
	t.now = t.next_
	t.step[t.now], t.odd[t.now] = 0, 0
}
func (t *clock) next(c *coder) {
	for {
		i := t.now
		if t.step[i] == 0 {
			switch k := int(c.symbol(t.few)); {
			case k == 1:
				t.step[i] = int64(c.number(t.off, 0, 0))
				t.at[i] += t.step[i]
				t.odd[i] = 0
			case k == 2:
				t.jump(c)
			case k > 2:
				t.now = (t.now + k - 2) & 3
				continue
			}
			return
		}
		k, step := int(c.symbol(t.many)), int32(t.step[i])
		var d int32
		odd := false
		switch {
		case k == 1:
			t.at[i] += int64(c.number(t.off, step, 1))
			t.odd[i] = 0
			return
		case k == same:
			return
		case k == anew:
			t.jump(c)
			return
		case k > anew:
			t.now = (t.now + k - anew) & 3
			continue
		case k == 0:
			d, odd = c.number(t.off, 0, 7), true
		case k < 10:
			d = c.number(t.off, int32(k)*step, 2)
		case k < manyTimes:
			d = c.number(t.off, int32(k)*step, 3)
		case k == manyTimes:
			d, odd = c.number(t.off, manyTimes*step, 4), true
		case manyTimes-k > fewTimes:
			d = c.number(t.off, int32(manyTimes-k)*step, 5)
		default:
			d, odd = c.number(t.off, fewTimes*step, 6), true
		}
		if odd {
			if t.odd[i]++; t.odd[i] > 3 {
				t.step[i], t.odd[i] = int64(d), 0
			}
		}
		t.at[i] += int64(d)
		return
	}
}

// paint is a color, in twice three bytes: the lower ones of red, green and blue, and the upper ones.
type paint struct {
	low, high [3]int
	used      *symbols
	off       [6]*symbols
}

func newPaint(raw []byte) *paint {
	p := &paint{used: newSymbols(128)}
	for i := range 3 {
		p.low[i], p.high[i] = int(raw[2*i]), int(raw[2*i+1])
	}
	for i := range p.off {
		p.off[i] = newSymbols(256)
	}
	return p
}
func (p *paint) next(c *coder) {
	is := c.symbol(p.used)
	was, wasHigh := p.low, p.high
	for i, v := range []*[3]int{&p.low, &p.high} {
		if is>>i&1 != 0 {
			v[0] = (v[0] + int(c.symbol(p.off[i]))) & 255
		}
	}
	if is&64 == 0 {
		p.low[1], p.low[2], p.high[1], p.high[2] = p.low[0], p.low[0], p.high[0], p.high[0]
		return
	}
	for i, v := range []*[3]int{&p.low, &p.high} {
		old := [][3]int{was, wasHigh}[i]
		d := v[0] - old[0]
		if is>>(2+i)&1 != 0 {
			v[1] = (int(c.symbol(p.off[2+i])) + max(0, min(255, d+old[1]))) & 255
		}
		if is>>(4+i)&1 != 0 {
			d = (d + v[1] - old[1]) / 2
			v[2] = (int(c.symbol(p.off[4+i])) + max(0, min(255, d+old[2]))) & 255
		}
	}
}

// extra are bytes that only the survey knows the meaning of.
type extra struct {
	last []byte
	off  []*symbols
}

func newExtra(raw []byte) *extra {
	e := &extra{last: raw}
	for range raw {
		e.off = append(e.off, newSymbols(256))
	}
	return e
}
func (e *extra) next(c *coder) {
	for i := range e.last {
		e.last[i] += uint8(c.symbol(e.off[i]))
	}
}
