package world

import (
	"slices"
	"testing"
)

// The same land and the same bytes as in web/play/src/rules/earth/hills.test.ts.
func TestPacked(t *testing.T) {
	got := packed([]float32{8, 7, 520, -7.5, -7.5, 0, -7.5, 8, 15}, 3)
	want := []byte{0x80, 0x04, 0x3f, 0xc0, 0x80, 0x02, 0xdf, 0x07, 0x40, 0xdf, 0xfc, 0x01, 0x00, 0xe0, 0x07, 0x1f}
	if !slices.Equal(got, want) {
		t.Errorf("got % #x, want % #x", got, want)
	}
}
