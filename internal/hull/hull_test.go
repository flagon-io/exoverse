package hull

import (
	"encoding/binary"
	"encoding/json/v2"
	"os"
	"strings"
	"testing"
)

// ours are models as the Editor makes them: outer.test.ts writes them down.
func ours(t *testing.T) (all [][]byte) {
	t.Helper()
	raw, err := os.ReadFile("testdata/homes.json")
	if err != nil {
		t.Fatal(err)
	}
	var homes []struct {
		GLB []byte `json:"glb"`
	}
	if err := json.Unmarshal(raw, &homes); err != nil {
		t.Fatal(err)
	}
	for _, h := range homes {
		all = append(all, h.GLB)
	}
	return all
}

// with writes something else into the words of a model, and keeps all of its lengths true.
func with(t *testing.T, raw []byte, old, now string) []byte {
	t.Helper()
	long := int(binary.LittleEndian.Uint32(raw[12:]))
	words := string(raw[20 : 20+long])
	if !strings.Contains(words, old) {
		t.Fatalf("there is no %s in %.900s", old, words)
	}
	words = strings.TrimRight(strings.Replace(words, old, now, 1), " ")
	words += strings.Repeat(" ", (4-len(words)%4)%4)
	out := append([]byte{}, raw[:20]...)
	out = append(append(out, words...), raw[20+long:]...)
	binary.LittleEndian.PutUint32(out[8:], uint32(len(out)))
	binary.LittleEndian.PutUint32(out[12:], uint32(len(words)))
	return out
}

func TestWhatTheEditorMakesIsFine(t *testing.T) {
	for i, raw := range ours(t) {
		f, err := Check(raw, Home)
		if err != nil {
			t.Fatalf("%d: %v", i, err)
		}
		if f.Faces < 20 || f.High[1] < 20 || f.High[1] > 121 || f.Low[1] < -0.5 || f.High[0]-f.Low[0] < 20 {
			t.Errorf("%d is %+v", i, f)
		}
	}
}

func TestAnythingElseIsRefused(t *testing.T) {
	good := ours(t)[0]
	for name, c := range map[string][2]string{
		"another file":   {`"buffers":[{`, `"buffers":[{"uri":"https://example.com/x",`},
		"a picture":      {`"asset":`, `"images":[{"uri":"x"}],"asset":`},
		"an extension":   {`"KHR_mesh_quantization"`, `"KHR_draco_mesh_compression"`},
		"extras":         {`"asset":`, `"extras":{"a":1},"asset":`},
		"a part outside": {`"byteOffset":0`, `"byteOffset":99999996`},
		"a part before":  {`"byteOffset":0`, `"byteOffset":-4`},
		"no such part":   {`"POSITION":0`, `"POSITION":999`},
		"numbers":        {`"componentType":5122`, `"componentType":5126`},
		"huge":           {`"scale":[`, `"scale":[1e30,1,1],"scale":[`},
	} {
		if _, err := Check(with(t, good, c[0], c[1]), Home); err == nil {
			t.Errorf("%s came in", name)
		}
	}
	for _, raw := range [][]byte{nil, []byte("glTF"), good[:len(good)-4], append(append([]byte{}, good...), 0, 0, 0, 0), make([]byte, Home.Bytes+1)} {
		if _, err := Check(raw, Home); err == nil {
			t.Errorf("%d bytes of something came in", len(raw))
		}
	}
	// a corner that isn't there: whatever is written over the end, where the faces are
	bad := append([]byte{}, good...)
	for i := len(bad) - 40; i < len(bad); i++ {
		bad[i] = 0xff
	}
	if _, err := Check(bad, Home); err == nil {
		t.Error("faces without corners came in")
	}
}

func FuzzCheck(f *testing.F) {
	raw, err := os.ReadFile("testdata/homes.json")
	if err != nil {
		f.Fatal(err)
	}
	var homes []struct {
		GLB []byte `json:"glb"`
	}
	if err := json.Unmarshal(raw, &homes); err != nil {
		f.Fatal(err)
	}
	for _, h := range homes {
		f.Add(h.GLB)
	}
	f.Fuzz(func(_ *testing.T, raw []byte) { _, _ = Check(raw, Home) })
}
