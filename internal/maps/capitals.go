package maps

import (
	"encoding/json/v2"
	"fmt"
	"io/fs"
	"os"
	"path"
	"strings"

	share "github.com/flagon-io/exoverse/content"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/land"
)

// ReadCapitals reads them from their files, and says what is wrong with those it leaves out.
func ReadCapitals(in fs.FS) (all map[string]land.Capital, wrong []error) {
	all = map[string]land.Capital{}
	files, err := fs.Glob(in, "capitals/*.json")
	if err != nil {
		return all, []error{err}
	}
	for _, f := range files {
		raw, err := fs.ReadFile(in, f)
		var c land.Capital
		if err == nil {
			err = content.Check("capital", raw)
		}
		if err == nil {
			err = json.Unmarshal(raw, &c)
		}
		if want := strings.ToLower(c.Region) + ".json"; err == nil && want != path.Base(f) {
			err = fmt.Errorf("the region is %s, so the file has to be %s", c.Region, want)
		}
		if err != nil {
			wrong = append(wrong, fmt.Errorf("%s: %w", path.Base(f), err))
			continue
		}
		all[c.Region] = c
	}
	return all, wrong
}

// readCapitals: one that isn't right is left out with a word about why, and never takes the server down.
func (m *Maps) readCapitals() map[string]land.Capital {
	in, err := fs.Sub(share.Files, ".")
	if m.cfg.Content != "" {
		in, err = os.DirFS(m.cfg.Content), nil
	}
	if err != nil {
		m.log.Warn("no capitals", "error", err)
		return nil
	}
	all, wrong := ReadCapitals(in)
	for _, w := range wrong {
		m.log.Warn("left out a capital", "error", w)
	}
	return all
}
