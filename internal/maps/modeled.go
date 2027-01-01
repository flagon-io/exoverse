package maps

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"io/fs"
	"os"
	"path"
	"strconv"
	"strings"

	share "github.com/flagon-io/exoverse/content"
	"github.com/flagon-io/exoverse/internal/content"
)

// Modeled is a real building from its file under content/buildings. The client draws it (web/play/src/scene/earth/faced.ts); all the server
// needs to know is which one it is, and how high.
type Modeled struct {
	ID     string // as the map has it: w and its number
	Name   string
	Region string // like US-UT, from the name of its folder
	High   float64
	Raw    jsontext.Value
}

// ReadModeled reads them by the number their building has on a tile, and says what is wrong with those it leaves out.
func ReadModeled(in fs.FS) (all map[int64]*Modeled, wrong []error) {
	all = map[int64]*Modeled{}
	files, err := fs.Glob(in, "buildings/*/*.json")
	if err != nil {
		return all, []error{err}
	}
	for _, f := range files {
		id, m, err := readModel(in, f)
		if err == nil && all[id] != nil {
			err = fmt.Errorf("%s is there already", all[id].Name)
		}
		if err != nil {
			wrong = append(wrong, fmt.Errorf("%s: %w", f, err))
			continue
		}
		all[id] = m
	}
	return all, wrong
}

func readModel(in fs.FS, file string) (id int64, m *Modeled, err error) {
	raw, err := fs.ReadFile(in, file)
	if err != nil {
		return 0, nil, err
	}
	if err := content.Check("building", raw); err != nil {
		return 0, nil, err
	}
	var is struct {
		ID     string `json:"id"`
		Name   string `json:"name"`
		Masses []struct {
			To  float64 `json:"to"`
			Top struct {
				Rise float64 `json:"rise"`
			} `json:"top"`
		} `json:"masses"`
	}
	if err := json.Unmarshal(raw, &is); err != nil {
		return 0, nil, err
	}
	if id, err = strconv.ParseInt(is.ID[1:], 10, 64); err != nil {
		return 0, nil, err
	}
	m = &Modeled{ID: is.ID, Name: is.Name, Region: strings.ToUpper(path.Base(path.Dir(file))), Raw: raw}
	for _, p := range is.Masses {
		m.High = max(m.High, p.To+p.Top.Rise)
	}
	return id * 8, m, m.Raw.Compact()
}

// readModeled: one that isn't right is left out with a word about why, and never takes the server down.
func (m *Maps) readModeled() map[int64]*Modeled {
	var in fs.FS = share.Files
	if m.cfg.Content != "" {
		in = os.DirFS(m.cfg.Content)
	}
	all, wrong := ReadModeled(in)
	for _, w := range wrong {
		m.log.Warn("left out a building", "error", w)
	}
	return all
}
