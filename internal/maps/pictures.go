package maps

import (
	"net/url"
	"path"
	"time"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/web"
)

// Picture is the photograph behind one of the places that Webb made famous, for whoever wants to hold one up against ours. They are
// asked for once, from the people who publish them, and then kept with the rest of the data: none of them is in the repository. The
// licence (CC BY 4.0) wants the credit to be seen with the picture, which src/rules/space/sights.ts has and the game shows.
func (m *Maps) Picture(sight string) ([]byte, error) {
	page, err := url.Parse(content.Earth().Sights[sight])
	if err != nil {
		return nil, err
	}
	name := path.Base(page.Path) + ".jpg"
	return m.photos.get(name, func() ([]byte, error) {
		file := m.path("pictures", name)
		if raw, err := m.read(file); err == nil {
			return raw, nil
		}
		raw, err := m.get("the telescope's archive", m.cfg.Pictures+"/"+name, 30*time.Second, 4_000_000)
		if err != nil {
			return nil, err
		}
		if len(raw) < 2 || raw[0] != 0xff || raw[1] != 0xd8 {
			return nil, web.Broke("that was no picture", nil)
		}
		return raw, m.save(file, raw)
	})
}
