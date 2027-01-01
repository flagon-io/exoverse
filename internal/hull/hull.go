// Package hull checks the 3D models that people bring, for their homes or for everybody. A browser makes them (web/play/src/rules/home/outer), always in the
// same simple way: one shape of flat colors, in feet. Whatever is anything else is refused, so that nothing gets to another player's
// graphics card that nobody here has looked at.
package hull

import (
	"encoding/binary"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"math"
)

// Most is what a model may be. High and Wide are in feet.
type Most struct{ Bytes, Faces, Lines, Colors, High, Wide int }

// Home is for what stands around a home, the same as MOST in bring.ts, and Work for what stands somewhere for everybody, the same as
// WORKS there. lowest is how far one may reach into the ground.
var (
	Home = Most{Bytes: 1_000_000, Faces: 14_000, Lines: 42_000, Colors: 16, High: 120, Wide: 200}
	Work = Most{Bytes: 1_400_000, Faces: 20_000, Lines: 60_000, Colors: 16, High: 2_800, Wide: 2_800}
)

const lowest = -3

// Facts is what there is to know about one: how many faces, and the box it fills.
type Facts struct {
	Faces     int
	Low, High [3]float64
}

type (
	view struct {
		Buffer int `json:"buffer"`
		Offset int `json:"byteOffset,omitzero"`
		Length int `json:"byteLength"`
		Stride int `json:"byteStride,omitzero"`
		Target int `json:"target,omitzero"`
	}
	accessor struct {
		View       int       `json:"bufferView"`
		Offset     int       `json:"byteOffset,omitzero"`
		Component  int       `json:"componentType"`
		Normalized bool      `json:"normalized,omitzero"`
		Count      int       `json:"count"`
		Type       string    `json:"type"`
		Min        []float64 `json:"min,omitzero"`
		Max        []float64 `json:"max,omitzero"`
	}
	primitive struct {
		Attributes struct {
			Position int  `json:"POSITION"`
			Normal   *int `json:"NORMAL,omitzero"`
		} `json:"attributes"`
		Indices  *int `json:"indices"`
		Material int  `json:"material"`
		Mode     *int `json:"mode,omitzero"`
	}
	file struct {
		Asset              jsontext.Value `json:"asset"`
		ExtensionsUsed     []string       `json:"extensionsUsed,omitzero"`
		ExtensionsRequired []string       `json:"extensionsRequired,omitzero"`
		Scene              int            `json:"scene"`
		Scenes             []struct {
			Nodes []int `json:"nodes"`
		} `json:"scenes"`
		Nodes []struct {
			Mesh  int        `json:"mesh"`
			Scale [3]float64 `json:"scale"`
		} `json:"nodes"`
		Meshes []struct {
			Primitives []primitive `json:"primitives"`
		} `json:"meshes"`
		Materials []struct {
			DoubleSided bool `json:"doubleSided,omitzero"`
			Look        struct {
				Color     [4]float64 `json:"baseColorFactor"`
				Metallic  float64    `json:"metallicFactor"`
				Roughness float64    `json:"roughnessFactor"`
			} `json:"pbrMetallicRoughness"`
		} `json:"materials"`
		Accessors []accessor `json:"accessors"`
		Views     []view     `json:"bufferViews"`
		Buffers   []struct {
			Length int `json:"byteLength"`
		} `json:"buffers"`
	}
)

var errOther = errors.New("the model isn’t one that the Editor made. Bring it into the Editor first, and save the home from there")

// Face is a triangle of a model, in feet, and its color as a screen shows it.
type Face struct {
	At    [3][3]float64
	Color [3]uint8
}

// Faces are all of a model that Check has nothing against.
func Faces(raw []byte, most Most) (all []Face, err error) {
	_, err = read(raw, most, func(f Face) { all = append(all, f) })
	return
}

// Check reads all of a model and says what it is, or what is wrong with it.
func Check(raw []byte, most Most) (Facts, error) { return read(raw, most, nil) }

// screen turns a color as a model has it into what a screen wants.
func screen(linear float64) uint8 {
	if linear <= 0.0031308 {
		return uint8(linear*12.92*255 + 0.5)
	}
	return uint8((1.055*math.Pow(linear, 1/2.4)-0.055)*255 + 0.5)
}

// read checks one, and shows each face to see, if there is somebody to see it.
func read(raw []byte, most Most, see func(Face)) (f Facts, err error) {
	if len(raw) > most.Bytes {
		return f, fmt.Errorf("the model has %d kB, and %d are the most", len(raw)/1000, most.Bytes/1000)
	}
	u32 := func(at int) int { return int(binary.LittleEndian.Uint32(raw[at:])) }
	if len(raw) < 28 || u32(0) != 0x46546c67 || u32(4) != 2 || u32(8) != len(raw) || u32(16) != 0x4e4f534a {
		return f, errOther
	}
	long := u32(12)
	if long < 2 || long > 64_000 || long%4 != 0 || 28+long > len(raw) || u32(24+long) != 0x004e4942 || u32(20+long) != len(raw)-28-long {
		return f, errOther
	}
	var g file
	if err := json.Unmarshal(raw[20:20+long], &g, json.RejectUnknownMembers(true)); err != nil {
		return f, errOther
	}
	body := raw[28+long:]
	for _, e := range append(g.ExtensionsUsed, g.ExtensionsRequired...) {
		if e != "KHR_mesh_quantization" {
			return f, errOther
		}
	}
	if len(g.Buffers) != 1 || g.Buffers[0].Length > len(body) || len(g.Scenes) != 1 || g.Scene != 0 || len(g.Scenes[0].Nodes) != 1 || g.Scenes[0].Nodes[0] != 0 || len(g.Nodes) != 1 || g.Nodes[0].Mesh != 0 || len(g.Meshes) != 1 {
		return f, errOther
	}
	scale := g.Nodes[0].Scale
	for _, s := range scale {
		if !(s > 0 && s <= 3000) {
			return f, errOther
		}
	}
	if n := len(g.Materials); n == 0 || n > most.Colors || len(g.Meshes[0].Primitives) > most.Colors*2 {
		return f, fmt.Errorf("the model has %d colors, and %d are the most", n, most.Colors)
	}
	for _, m := range g.Materials {
		for _, c := range m.Look.Color {
			if !(c >= 0 && c <= 1) {
				return f, errOther
			}
		}
	}
	// part is a stretch of the file with numbers of one kind: where it begins, how far it is from one to the next, and how many
	part := func(i, component, each int, kind string) (at, step, count int, ok bool) {
		if i < 0 || i >= len(g.Accessors) {
			return
		}
		a := g.Accessors[i]
		if a.View < 0 || a.View >= len(g.Views) || a.Type != kind || a.Component != component || a.Offset != 0 || a.Count < 1 || a.Count > 1_000_000 {
			return
		}
		v := g.Views[a.View]
		step = max(v.Stride, each)
		if v.Buffer != 0 || v.Offset < 0 || v.Offset%4 != 0 || v.Length < 0 || v.Offset > len(body)-v.Length || step > 64 || (a.Count-1)*step+each > v.Length {
			return
		}
		return v.Offset, step, a.Count, true
	}
	f.Low, f.High = [3]float64{math.Inf(1), math.Inf(1), math.Inf(1)}, [3]float64{math.Inf(-1), math.Inf(-1), math.Inf(-1)}
	lines := 0
	for _, p := range g.Meshes[0].Primitives {
		if p.Material < 0 || p.Material >= len(g.Materials) || p.Indices == nil {
			return f, errOther
		}
		at, step, corners, ok := part(p.Attributes.Position, 5122, 6, "VEC3")
		if !ok || !g.Accessors[p.Attributes.Position].Normalized {
			return f, errOther
		}
		if n := p.Attributes.Normal; n != nil {
			if _, _, many, ok := part(*n, 5120, 3, "VEC3"); !ok || many != corners {
				return f, errOther
			}
		}
		for i := range corners {
			for k := range 3 {
				v := float64(int16(binary.LittleEndian.Uint16(body[at+i*step+k*2:]))) / 32767 * scale[k]
				f.Low[k], f.High[k] = min(f.Low[k], v), max(f.High[k], v)
			}
		}
		size := 2
		from, _, many, ok := part(*p.Indices, 5123, 2, "SCALAR")
		if !ok {
			size = 4
			if from, _, many, ok = part(*p.Indices, 5125, 4, "SCALAR"); !ok {
				return f, errOther
			}
		}
		var face Face
		for k := range face.Color {
			face.Color[k] = screen(g.Materials[p.Material].Look.Color[k])
		}
		flat := p.Mode == nil || *p.Mode == 4
		for i := range many {
			n := 0
			if size == 2 {
				n = int(binary.LittleEndian.Uint16(body[from+i*2:]))
			} else {
				n = int(binary.LittleEndian.Uint32(body[from+i*4:]))
			}
			if n >= corners {
				return f, errOther
			}
			if see == nil || !flat {
				continue
			}
			for k := range 3 {
				face.At[i%3][k] = float64(int16(binary.LittleEndian.Uint16(body[at+n*step+k*2:]))) / 32767 * scale[k]
			}
			if i%3 == 2 {
				see(face)
			}
		}
		switch {
		case (p.Mode == nil || *p.Mode == 4) && many%3 == 0:
			f.Faces += many / 3
		case p.Mode != nil && *p.Mode == 1 && many%2 == 0:
			lines += many / 2
		default:
			return f, errOther
		}
	}
	switch {
	case f.Faces == 0:
		return f, errors.New("there is nothing in the model to see")
	case f.Faces > most.Faces || lines > most.Lines:
		return f, fmt.Errorf("the model has %d faces, and %d are the most", f.Faces, most.Faces)
	case f.High[1] > float64(most.High+1):
		return f, fmt.Errorf("the model is %.0f feet high, and %d are the most", f.High[1], most.High)
	case f.Low[1] < lowest || f.High[1] < 6:
		return f, errors.New("the model doesn’t stand on the ground")
	case max(f.High[0]-f.Low[0], f.High[2]-f.Low[2], -f.Low[0], f.High[0], -f.Low[2], f.High[2]) > float64(most.Wide+1):
		return f, fmt.Errorf("the model is wider than %d feet", most.Wide)
	}
	return f, nil
}
