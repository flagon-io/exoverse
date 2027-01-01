package laz

import (
	"encoding/binary"
	"errors"
	"fmt"
	"hash/fnv"
	"math"
	"math/rand/v2"
	"os"
	"path/filepath"
	"testing"
)

// noise is a file whose packed part is made of dice. Whatever comes out of it is no ground, but always the same, and it goes through
// every way there is to pack a point: no scan has to be in the repository for that.
func noise(seed uint64, points int) []byte {
	dice := rand.New(rand.NewPCG(seed, 7))
	const size, front, body = 38, 227, 34 + 6*4
	data := front + 54 + body
	all := make([]byte, data+8)
	le := binary.LittleEndian
	copy(all, "LASF")
	all[24], all[25] = 1, 2
	le.PutUint16(all[94:], front)
	le.PutUint32(all[96:], uint32(data))
	le.PutUint32(all[100:], 1)
	all[104] = 3 | 0x80
	le.PutUint16(all[105:], size)
	le.PutUint32(all[107:], uint32(points))
	for i := range 3 {
		le.PutUint64(all[131+8*i:], math.Float64bits(0.01))
	}
	le.PutUint16(all[front+18:], 22204)
	le.PutUint16(all[front+20:], body)
	note := all[front+54:]
	le.PutUint16(note, 2)
	le.PutUint32(note[12:], 50_000)
	le.PutUint16(note[32:], 4)
	for i, part := range [][3]uint16{{6, 20, 2}, {7, 8, 2}, {8, 6, 2}, {0, 4, 2}} {
		for j, v := range part {
			le.PutUint16(note[34+6*i+2*j:], v)
		}
	}
	// a list of the chunks that says something one can use
	table := make([]byte, 40)
	le.PutUint32(table[4:], 1)
	long := 0
	for long < 40*points || long > 400*points {
		for i := range table[8:] {
			table[8+i] = byte(dice.Uint32())
		}
		var c coder
		c.start(table[8:])
		long = int(c.number(newNumber(32, 2), 0, 1))
	}
	for range long {
		all = append(all, byte(dice.Uint32()))
	}
	le.PutUint64(all[data:], uint64(len(all)))
	return append(all, table...)
}

func TestReadsEveryWayToPackAPoint(t *testing.T) {
	sum, n := fnv.New64a(), 0
	for seed := range uint64(6) {
		err := Read(noise(seed, 3000), func(p Point) bool {
			n++
			fmt.Fprintf(sum, "%.2f %.2f %.2f %d %d %d\n", p.X, p.Y, p.Z, p.Class, p.Return, p.Returns)
			return true
		})
		if err != nil {
			t.Fatal(err)
		}
	}
	// taken when it read 271 pieces of a real scan without a point outside of what they say they cover
	if got := fmt.Sprintf("%d %x", n, sum.Sum64()); got != "18000 e346af9e671987d1" {
		t.Errorf("it reads something else now: %s", got)
	}
}

func TestStopsWhenAsked(t *testing.T) {
	n := 0
	if err := Read(noise(1, 500), func(Point) bool { n++; return n < 10 }); err != nil || n != 10 {
		t.Error(n, err)
	}
}

func TestSaysNoToWhatIsNoScan(t *testing.T) {
	whole := noise(1, 500)
	yes := func(Point) bool { return true }
	for _, n := range []int{0, 3, 226, 240, 300, len(whole) - 60} {
		if err := Read(whole[:n], yes); err == nil {
			t.Errorf("%d bytes of a scan were a whole one", n)
		}
	}
	if err := Read(whole[:len(whole)-60], yes); !errors.Is(err, ErrShort) {
		t.Error(err)
	}
	// anything may come from outside, and none of it may stop the server
	dice := rand.New(rand.NewPCG(3, 3))
	for range 300 {
		bad := append([]byte{}, whole...)
		for range 1 + dice.IntN(12) {
			bad[dice.IntN(400)] = byte(dice.Uint32())
		}
		_ = Read(bad, yes)
	}
}

// TestReadsRealScans is for whoever has some: LAZ_FILES is a folder of them.
func TestReadsRealScans(t *testing.T) {
	files, _ := filepath.Glob(filepath.Join(os.Getenv("LAZ_FILES"), "*.laz"))
	if len(files) == 0 || os.Getenv("LAZ_FILES") == "" {
		t.Skip("no scans here")
	}
	for i := 0; i < len(files); i += 1 + len(files)/24 {
		all, err := os.ReadFile(files[i])
		if err != nil {
			t.Fatal(err)
		}
		h, err := ReadHead(all)
		if err != nil {
			t.Fatal(files[i], err)
		}
		n, out := 0, 0
		err = Read(all, func(p Point) bool {
			n++
			for i, v := range [3]float64{p.X, p.Y, p.Z} {
				if v < h.Min[i]-0.02 || v > h.Max[i]+0.02 {
					out++
				}
			}
			return true
		})
		if err != nil || n != h.Count || out > 0 {
			t.Errorf("%s: %d of %d points, %d of them outside: %v", filepath.Base(files[i]), n, h.Count, out, err)
		}
	}
}
