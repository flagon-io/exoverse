package world

import (
	"encoding/binary"
	"math"
)

// fine is how many steps there are in a foot of height.
const fine = 32

// packed is how high the land is, in rows of so many, for the way to a browser (web/play/src/rules/earth/hills.ts): whole steps, each told by how
// far it is off from what the three before it make one expect. Land is smooth, so most of them fit into one byte, and what comes out can be
// pressed much smaller than the numbers themselves, whose last digits are noise.
func packed(feet []float32, across int) []byte {
	out := make([]byte, 0, len(feet)*2)
	step := func(i int) int64 { return int64(math.Round(float64(feet[i]) * fine)) }
	for i := range feet {
		var expected int64
		left, above := i%across != 0, i >= across
		if left {
			expected += step(i - 1)
		}
		if above {
			expected += step(i - across)
		}
		if left && above {
			expected -= step(i - across - 1)
		}
		out = binary.AppendVarint(out, step(i)-expected)
	}
	return out
}
