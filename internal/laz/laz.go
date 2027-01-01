// Package laz reads laser scans of the ground, as surveys hand them out: LAZ files, which are LAS files packed by LASzip. It knows the
// kinds of points the open scans of the United States are made of (0 to 3, packed point by point), and of a point only what a roof is
// made from: where it is, what it hit, and whether it was the last thing the beam came to.
//
// The format is by Martin Isenburg (https://laszip.org). This is written after its description, and has none of its code.
package laz

import (
	"encoding/binary"
	"errors"
	"fmt"
	"math"
)

// Point is something that a beam hit. The unit is that of the file, and so are the axes: X to the east, Y to the north, Z up.
type Point struct {
	X, Y, Z float64
	// Class is what the survey takes it for: 2 is ground, 6 a building, 7 and 18 noise. 1 is for whatever nobody sorted.
	Class uint8
	// Return is which echo of the beam this is, and Returns how many there were.
	Return, Returns uint8
}

// Head is what a file says about itself.
type Head struct {
	Count      int
	Scale, Off [3]float64
	Min, Max   [3]float64

	kind, size int
	data       int
	each       int // points in a chunk
}

var (
	// ErrShort is that a file ends too early.
	ErrShort = errors.New("the scan ends too early")
	u16      = binary.LittleEndian.Uint16
	u32      = binary.LittleEndian.Uint32
	u64      = binary.LittleEndian.Uint64
)

const most = 20_000_000 // points in a file: more than that is no piece of a scan any more

// ReadHead reads the front of a file.
func ReadHead(all []byte) (h Head, err error) {
	if len(all) < 227 || string(all[:4]) != "LASF" {
		return h, errors.New("this is no laser scan")
	}
	double := func(at int) float64 { return math.Float64frombits(u64(all[at:])) }
	front, notes := int(u16(all[94:])), int(u32(all[100:]))
	h.data = int(u32(all[96:]))
	h.kind, h.size = int(all[104]), int(u16(all[105:]))
	h.Count = int(u32(all[107:]))
	for i := range 3 {
		h.Scale[i], h.Off[i] = double(131+8*i), double(155+8*i)
		h.Max[i], h.Min[i] = double(179+16*i), double(187+16*i)
	}
	if h.kind&0x80 == 0 {
		return h, errors.New("the scan isn't packed")
	}
	if h.kind &= 0x3f; h.kind > 3 {
		return h, fmt.Errorf("points of kind %d can't be read yet", h.kind)
	}
	if h.Count > most {
		return h, fmt.Errorf("%d points are too many for one piece", h.Count)
	}
	if h.data > len(all) || h.size < base(h.kind) || h.size > 256 {
		return h, ErrShort
	}
	for at := front; notes > 0; notes-- {
		if at+54 > h.data {
			return h, ErrShort
		}
		body, n := at+54, int(u16(all[at+20:]))
		if body+n > h.data {
			return h, ErrShort
		}
		if u16(all[at+18:]) == 22204 && n >= 34 {
			if way := u16(all[body:]); way != 2 {
				return h, fmt.Errorf("scans packed in way %d can't be read yet", way)
			}
			h.each = int(u32(all[body+12:]))
			for i := range int(u16(all[body+32:])) {
				if o := body + 34 + 6*i; o+6 > body+n || u16(all[o+4:]) != 2 {
					return h, errors.New("the scan is packed by a version that can't be read yet")
				}
			}
		}
		at = body + n
	}
	if h.each <= 0 || h.each == math.MaxUint32 {
		return h, errors.New("the scan doesn't say how it is packed")
	}
	return h, nil
}

func base(kind int) int { return [...]int{20, 28, 26, 34}[kind] }

// Read hands over one point after the other, until each says no.
func Read(all []byte, each func(Point) bool) error {
	h, err := ReadHead(all)
	if err != nil {
		return err
	}
	if h.data+8 > len(all) {
		return ErrShort
	}
	table := int64(u64(all[h.data:]))
	if table < int64(h.data)+8 || table+8 > int64(len(all)) {
		return ErrShort
	}
	chunks := (h.Count + h.each - 1) / h.each
	if int(u32(all[table+4:])) < chunks {
		return ErrShort
	}
	var sizes coder
	sizes.start(all[table+8:])
	of := newNumber(32, 2)
	at, size := h.data+8, int32(0)
	for left := h.Count; left > 0; left -= h.each {
		size = sizes.number(of, size, 1)
		if size < int32(h.size) || at+int(size) > int(table) {
			return ErrShort
		}
		if more, err := h.chunk(all[at:at+int(size)], min(left, h.each), each); err != nil || !more {
			return err
		}
		at += int(size)
	}
	return nil
}

// chunk is some points that can be read without any others: the first as it is, and of the rest how each differs from the one before.
func (h *Head) chunk(all []byte, n int, each func(Point) bool) (more bool, err error) {
	raw := append([]byte{}, all[:h.size]...)
	s := newSpot(raw)
	var time *clock
	var color *paint
	var rest *extra
	at := 20
	if h.kind == 1 || h.kind == 3 {
		time = newClock(int64(u64(raw[at:])))
		at += 8
	}
	if h.kind >= 2 {
		color = newPaint(raw[at:])
		at += 6
	}
	if at < h.size {
		rest = newExtra(raw[at:])
	}
	var c coder
	c.start(all[h.size:])
	for i := range n {
		if i > 0 {
			s.next(&c)
			if time != nil {
				time.next(&c)
			}
			if color != nil {
				color.next(&c)
			}
			if rest != nil {
				rest.next(&c)
			}
			if c.short && c.at >= len(c.from) && i < n-1 {
				return false, ErrShort
			}
		}
		if !each(Point{
			X: float64(s.x)*h.Scale[0] + h.Off[0], Y: float64(s.y)*h.Scale[1] + h.Off[1], Z: float64(s.z)*h.Scale[2] + h.Off[2],
			Class: s.class & 31, Return: s.echo & 7, Returns: s.echo >> 3 & 7,
		}) {
			return false, nil
		}
	}
	return true, nil
}
