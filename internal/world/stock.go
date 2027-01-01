package world

import (
	"context"
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/maps"
	"github.com/flagon-io/exoverse/internal/web"
)

const (
	stockTiles = 4 // around a place, with what stands on them
	stockLand  = 7 // and with their hills, as far as a piece of them reaches
	stockSky   = 2 // squares seen from above, at each zoom
)

// Visited are the landmarks a quest leads to.
func Visited() []content.Landmark {
	at := map[string]bool{}
	for _, q := range content.Get().Quests {
		for _, s := range q.Steps {
			for _, on := range s.On {
				if id, ok := strings.CutPrefix(on, "visit:"); ok {
					at[id] = true
				}
				if on == "pad:see" {
					at["launchpad"] = true
				}
			}
		}
	}
	return slices.DeleteFunc(slices.Clone(content.Earth().Landmarks), func(l content.Landmark) bool { return !at[l.ID] })
}

// Stock asks for everything somebody needs who stands at a place, and gives it as one file.
func (s *Service) Stock(ctx context.Context, at LatLon) ([]byte, error) {
	used := s.maps.Watch()
	defer used()
	t := geo.TileOf(at)
	for i := -stockTiles; i <= stockTiles; i++ {
		for j := -stockTiles; j <= stockTiles; j++ {
			n, ok := t.Step(i, j)
			if !ok {
				continue
			}
			for tries := 0; ; tries++ {
				v, err := s.view(ctx, nil, n)
				if err == nil && !v.More {
					break
				}
				if tries > 300 {
					return nil, fmt.Errorf("tile %s does not come: %w", n, err)
				}
				select {
				case <-ctx.Done():
					return nil, ctx.Err()
				case <-time.After(4 * time.Second):
				}
			}
			s.maps.Sellers(n, reach)
		}
	}
	const piece = 4 // as the client asks for the land
	for i := 1 - piece - stockLand; i <= stockLand; i++ {
		for j := 1 - piece - stockLand; j <= stockLand; j++ {
			n, ok := t.Step(i, j)
			if !ok || n[0]%piece != 0 || n[1]%piece != 0 {
				continue
			}
			if err := s.maps.Survey(ctx, n); err != nil {
				return nil, err
			}
			if _, err := s.maps.Relief(n); err != nil {
				return nil, err
			}
		}
	}
	if _, err := s.mountains(Anchor{}, t); err != nil {
		return nil, err
	}
	return s.maps.Pack(slices.DeleteFunc(used(), func(name string) bool { return !worth(name, t) }))
}

// worth says whether a file is needed to stand at a tile. The next ones over are asked about as well, for their shops, and the
// pictures of heights come from a service that is always there: Ahead has those.
func worth(name string, at Tile) bool {
	if strings.HasSuffix(name, ".png") {
		return false
	}
	kind, file, _ := strings.Cut(name, "/")
	if kind != "tiles" && kind != "sold" && kind != "found" {
		return true
	}
	t, ok := geo.ParseTile(strings.TrimSuffix(file, ".json"))
	most := stockTiles
	if kind != "tiles" {
		most += reach // a block is named after its corner
	}
	return ok && far(t[0]-at[0], t[1]-at[1]) <= most
}

// Ahead has what is seen from above around the places of the story fetched, one after the other, before anybody goes there.
func (s *Service) Ahead(ctx context.Context) {
	for _, l := range Visited() {
		if ctx.Err() != nil {
			return
		}
		if err := s.maps.Above(ctx, LatLon{Lat: l.Lat, Lon: l.Lon}, stockSky); err != nil {
			s.log.Warn("not everything is there yet", "place", l.ID, "error", web.Kind(err))
		}
	}
}

const (
	often = 6 * time.Hour // between two times that what all servers share is tidied up
	// roomy is how much of it there may be. Object storage costs some $0.02 per GB and month.
	roomy = 50e9
)

// TidyMap throws away what is kept of the earth where nobody lives, nobody has been for a while and the story has no business. room is for
// what this server has on its disk.
func (s *Service) TidyMap(ctx context.Context, room int64) (maps.Kept, error) {
	if err := s.beenTo(ctx, s.maps.Visits()); err != nil {
		return maps.Kept{}, err
	}
	if s.maps.Shares() {
		// one of the servers does it for all of them, and each looks after its own copies
		t, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO world.rounds (what) VALUES ('map') ON CONFLICT (what) DO UPDATE SET at = now() WHERE rounds.at < now() - $1::interval", often)
		if err != nil {
			return maps.Kept{}, err
		}
		if t.RowsAffected() > 0 {
			if k, err := s.tidyMap(ctx, roomy); err != nil {
				return k, err
			}
		}
		return s.maps.Trim(ctx, room)
	}
	return s.tidyMap(ctx, room)
}

// beenTo writes down when somebody was last where, for all servers.
func (s *Service) beenTo(ctx context.Context, visits map[maps.Square]int64) error {
	if len(visits) == 0 {
		return nil
	}
	var x, y []int
	var days []int64
	for at, day := range visits {
		x, y, days = append(x, at[0]), append(y, at[1]), append(days, day)
	}
	_, err := s.db.Q(ctx).Exec(ctx, "INSERT INTO world.visits (x, y, day) SELECT * FROM unnest($1::int[], $2::int[], $3::bigint[]) AS v (x, y, day) ORDER BY x, y ON CONFLICT (x, y) DO UPDATE SET day = greatest(visits.day, excluded.day)", x, y, days)
	return err
}

func (s *Service) tidyMap(ctx context.Context, room int64) (maps.Kept, error) {
	names, err := database.All[struct{ Tile string }](ctx, s.db.Q(ctx), "SELECT tile FROM world.claims UNION SELECT tile FROM world.blueprints WHERE tile IS NOT NULL")
	if err != nil {
		return maps.Kept{}, err
	}
	var homes, always []Tile
	for _, n := range names {
		t, ok := geo.ParseTile(n.Tile)
		if !ok {
			return maps.Kept{}, web.Broke("somebody lives on a tile that is none", nil) // better too much than somebody's street
		}
		homes = append(homes, t)
	}
	for _, l := range Visited() {
		always = append(always, geo.TileOf(LatLon{Lat: l.Lat, Lon: l.Lon}))
	}
	if _, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM world.visits WHERE day < $1", maps.Today()-maps.Stays); err != nil {
		return maps.Kept{}, err
	}
	been, err := database.All[struct {
		X, Y int
		Day  int64
	}](ctx, s.db.Q(ctx), "SELECT x, y, day FROM world.visits")
	if err != nil {
		return maps.Kept{}, err
	}
	when := make(map[maps.Square]int64, len(been))
	for _, b := range been {
		when[maps.Square{b.X, b.Y}] = b.Day
	}
	return s.maps.Tidy(ctx, homes, always, when, room)
}
