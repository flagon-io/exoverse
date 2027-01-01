package hull

import (
	"math"
	"testing"
)

func TestTheFacesAreWhatWasCounted(t *testing.T) {
	for i, raw := range ours(t) {
		f, err := Check(raw, Home)
		if err != nil {
			t.Fatal(err)
		}
		all, err := Faces(raw, Home)
		if err != nil || len(all) != f.Faces {
			t.Fatalf("model %d: %d faces and not %d, %v", i, len(all), f.Faces, err)
		}
		low, high := math.Inf(1), math.Inf(-1)
		for _, face := range all {
			for _, c := range face.At {
				low, high = min(low, c[1]), max(high, c[1])
			}
		}
		if low < f.Low[1]-0.01 || high > f.High[1]+0.01 || high-low < 5 {
			t.Errorf("model %d reaches from %.1f to %.1f, and not from %.1f to %.1f", i, low, high, f.Low[1], f.High[1])
		}
	}
	if _, err := Faces([]byte("glTF"), Home); err == nil {
		t.Error("faces of nothing")
	}
}
