package sketch

import (
	"bytes"
	"encoding/json/v2"
	"image/png"
	"os"
	"path/filepath"
	"strconv"
	"testing"

	"github.com/flagon-io/exoverse/internal/hull"
)

// SKETCHES names a folder that the pictures go into, to look at them.
func TestAModelIsDrawn(t *testing.T) {
	raw, err := os.ReadFile("../hull/testdata/homes.json")
	if err != nil {
		t.Fatal(err)
	}
	var all []struct {
		GLB []byte `json:"glb"`
	}
	if err := json.Unmarshal(raw, &all); err != nil {
		t.Fatal(err)
	}
	for i, m := range all {
		faces, err := hull.Faces(m.GLB, hull.Work)
		if err != nil {
			t.Fatal(err)
		}
		out, err := Model(faces)
		if err != nil {
			t.Fatal(err)
		}
		p, err := png.Decode(bytes.NewReader(out))
		if err != nil || p.Bounds().Dx() != 550 || p.Bounds().Dy() != 412 || len(out) > 120_000 {
			t.Fatalf("model %d: %d bytes, %v, %v", i, len(out), p.Bounds(), err)
		}
		colors := map[[3]uint32]bool{}
		for y := range 412 {
			for x := range 550 {
				r, g, b, _ := p.At(x, y).RGBA()
				colors[[3]uint32{r, g, b}] = true
			}
		}
		if len(colors) < 20 {
			t.Errorf("model %d: there are only %d colors in its picture", i, len(colors))
		}
		if to := os.Getenv("SKETCHES"); to != "" {
			if err := os.WriteFile(filepath.Join(to, "model-"+strconv.Itoa(i)+".png"), out, 0o600); err != nil {
				t.Fatal(err)
			}
		}
	}
}
