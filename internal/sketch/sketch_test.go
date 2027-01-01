package sketch

import (
	"bytes"
	"image/png"
	"os"
	"path/filepath"
	"testing"

	"github.com/flagon-io/exoverse/internal/form"
)

func home(t *testing.T, file string) ([]form.Seen, map[string]float64) {
	t.Helper()
	raw, err := os.ReadFile(file)
	if err != nil {
		t.Fatal(err)
	}
	f, err := form.Read(raw)
	if err != nil {
		t.Fatal(err)
	}
	plan, _, err := f.Compile()
	if err != nil {
		t.Fatal(err)
	}
	all, err := f.Seen(plan)
	if err != nil {
		t.Fatal(err)
	}
	floors := map[string]float64{}
	for _, b := range f.Buildings {
		for _, l := range b.Levels {
			floors[l.ID] = l.Floor
		}
	}
	return all, floors
}

// SKETCHES names a folder for whoever wants to look at them.
func TestAHomeFromEverySide(t *testing.T) {
	files, _ := filepath.Glob("../../content/homes/cottage.json")
	more, _ := filepath.Glob("../../content/homes/drawn/*.json")
	lot := []Point{{-25, -40}, {62, -40}, {66, 60}, {-25, 60}}
	for _, file := range append(files, more...) {
		all, floors := home(t, file)
		for name, v := range map[string]View{
			"above": {From: "above", Of: lot}, "north": {From: "above", Turn: 30, Of: lot}, "floor": {From: "above", Level: "main"},
			"front": {From: "front"}, "back": {From: "back"}, "left": {From: "left"}, "right": {From: "right"},
			"street": {From: "camera", At: Point{-6, 74}, Toward: Point{18, 13}, Up: 5.5, Lens: 60},
		} {
			d, err := Draw(all, lot, floors, v)
			if err != nil {
				t.Fatal(name, err)
			}
			got, err := png.Decode(bytes.NewReader(d.PNG))
			if err != nil {
				t.Fatal(name, err)
			}
			tones := map[any]bool{}
			for x := 0; x < Wide; x += 5 {
				for y := 0; y < High; y += 5 {
					tones[got.At(x, y)] = true
				}
			}
			if len(tones) < 4 {
				t.Errorf("%s from %s is as good as empty: %d colors", file, name, len(tones))
			}
			if (d.Scale == 0) != (v.From == "camera") {
				t.Errorf("%s has %v dots to a foot", name, d.Scale)
			}
			if to := os.Getenv("SKETCHES"); to != "" {
				_ = os.WriteFile(filepath.Join(to, "sk-"+name+".png"), d.PNG, 0o600)
			}
		}
	}
}
