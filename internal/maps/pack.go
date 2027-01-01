package maps

import (
	"archive/zip"
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"maps"
	"path"
	"path/filepath"
	"slices"
	"strings"
)

// The places the story sends one to are never asked for while somebody waits: what the map says about them comes with the server, in
// content/places, a file for each.

// kinds are the folders a pack has something in. Nothing else goes in, and nothing else comes out.
var kinds = []string{"tiles", "sold", "found", "water", "grounds", "signals", "lots", "trees", "terrain", "roofs", "aerial"}

// Watch writes down every file that is used from now on, until stop, which gives their names in the data folder.
func (m *Maps) Watch() (stop func() []string) {
	used := map[string]bool{}
	m.used.Lock()
	m.used.all = used
	m.used.Unlock()
	return func() []string {
		m.used.Lock()
		defer m.used.Unlock()
		m.used.all = nil
		return slices.Sorted(maps.Keys(used))
	}
}

// Pack puts files of the data folder into one, those of them that are there. The same ones give the same bytes.
func (m *Maps) Pack(names []string) ([]byte, error) {
	var out bytes.Buffer
	z := zip.NewWriter(&out)
	for _, name := range names {
		if !slices.Contains(kinds, path.Dir(name)) {
			continue
		}
		raw, err := m.read(name)
		if errors.Is(err, fs.ErrNotExist) {
			continue
		}
		if err != nil {
			return nil, err
		}
		w, err := z.CreateHeader(&zip.FileHeader{Name: name, Method: zip.Deflate})
		if err != nil {
			return nil, err
		}
		if _, err := w.Write(raw); err != nil {
			return nil, err
		}
	}
	if err := z.Close(); err != nil {
		return nil, err
	}
	return out.Bytes(), nil
}

// Carry takes what comes with the server, and says how many files that is. They stay where they are, and count wherever there is no other:
// that may be newer.
func (m *Maps) Carry(in fs.FS) (int, error) {
	all, err := fs.Glob(in, "places/*.zip")
	if err != nil {
		return 0, err
	}
	packed := map[string]*zip.File{}
	for _, name := range all {
		raw, err := fs.ReadFile(in, name)
		if err != nil {
			return 0, err
		}
		z, err := zip.NewReader(bytes.NewReader(raw), int64(len(raw)))
		if err != nil {
			return 0, fmt.Errorf("%s: %w", name, err)
		}
		for _, f := range z.File {
			if dir, file := path.Split(f.Name); !slices.Contains(kinds, strings.TrimSuffix(dir, "/")) || !filepath.IsLocal(file) {
				return 0, fmt.Errorf("%s has %q in it, which is no map", name, f.Name)
			}
			packed[f.Name] = f
		}
	}
	m.packed = packed
	return len(packed), nil
}

// carried is a file that came with the server.
func (m *Maps) carried(name string) ([]byte, bool) {
	f := m.packed[name]
	if f == nil {
		return nil, false
	}
	r, err := f.Open()
	if err != nil {
		return nil, false
	}
	defer func() { _ = r.Close() }()
	all, err := io.ReadAll(io.LimitReader(r, 64*mb))
	return all, err == nil
}

// Above has the squares fetched that somebody at a spot sees from there, up to the whole earth, and keeps them for good.
func (m *Maps) Above(ctx context.Context, at LatLon, wide int) error {
	for zoom := Deepest; zoom >= 3; zoom-- {
		n := 1 << zoom
		u, v := spot(zoom, at.Lat, at.Lon)
		x, y := int(u)/pngSize, int(v)/pngSize
		for i := -wide; i <= wide; i++ {
			for j := -wide; j <= wide; j++ {
				if err := ctx.Err(); err != nil {
					return err
				}
				if y+j < 0 || y+j >= n {
					continue
				}
				k := ((x+i)%n + n) % n
				m.kept.Store(fmt.Sprintf("%d-%d-%d.pbf", zoom, k, y+j), true)
				if _, err := m.drawn(zoom, k, y+j); err != nil {
					return err
				}
				if _, err := m.heights(zoom, k, y+j); err != nil {
					return err
				}
			}
		}
	}
	return nil
}
