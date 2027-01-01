// Package agent lets a player's own AI into the game, over MCP. It builds and designs homes for its player, in the same drafts and by the
// same rules as the Editor, and buys furniture for them if they let it. It doesn't play, and never learns where a home is.
package agent

import (
	"cmp"
	"context"
	"encoding/json/v2"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/modelcontextprotocol/go-sdk/auth"
	"github.com/modelcontextprotocol/go-sdk/mcp"
	"golang.org/x/time/rate"

	docs "github.com/flagon-io/exoverse/docs/guide"
	"github.com/flagon-io/exoverse/internal/bus"
	"github.com/flagon-io/exoverse/internal/calls"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/clients/homes"
	"github.com/flagon-io/exoverse/internal/clients/leaving"
	"github.com/flagon-io/exoverse/internal/clients/story"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/geo"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

type Service struct {
	db    *database.DB
	who   *accounts.Client
	story *story.Client
	homes *homes.Client
	log   *slog.Logger
	// public is the address players use, if it isn't the one that arrives here.
	public string
	// mcp is the address that apps use, if they have one of their own. Without it that is the one of players with /mcp at its end.
	mcp string
	// outside fetches what an app says about itself.
	outside *http.Client

	mu    sync.Mutex
	paces map[string]*rate.Limiter
	bus   bus.Bus
	self  string
}

func NewService(db *database.DB, who *accounts.Client, told *story.Client, h *homes.Client, public, mcp string, log *slog.Logger) *Service {
	return &Service{db: db, who: who, story: told, homes: h, public: public, mcp: mcp, log: log, outside: outside(abroad, nil), paces: map[string]*rate.Limiter{}}
}

// drop has nobody come in as somebody any more: they left, or were shut out, or got back in with a letter.
func (s *Service) drop(ctx context.Context, id string) error {
	return s.db.Do(ctx, func(ctx context.Context) error {
		// a code that somebody was about to trade in goes as well
		for _, sql := range []string{"DELETE FROM agent.agents WHERE account = $1", "DELETE FROM agent.codes WHERE account = $1"} {
			if _, err := s.db.Q(ctx).Exec(ctx, sql, id); err != nil {
				return err
			}
		}
		return nil
	})
}

// Desk is where the other domains ask.
func (s *Service) Desk() *calls.Desk {
	d := calls.NewDesk("apps")
	leaving.Answer(d, "apps", s.drop)
	leaving.AnswerWhole(d, "apps", s.whole)
	leaving.AnswerShut(d, s.drop)
	return d
}

// ---------- who is connected ----------

// connection is an app that somebody signed in with.
type connection struct {
	ID, Name string
	Host     string
	May      []string
	Created  time.Time
	Seen     *time.Time
}

func (s *Service) listRoutes(mux *http.ServeMux) {
	mux.Handle("GET /api/agents", s.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		all, err := database.All[connection](r.Context(), s.db.Q(r.Context()), "SELECT id, name, host, may, created_at, seen_at FROM agent.agents WHERE account = $1 ORDER BY created_at, id", me.ID)
		if err != nil {
			return err
		}
		out := []map[string]any{}
		for _, k := range all {
			var seen any
			if k.Seen != nil {
				seen = database.Ms(*k.Seen)
			}
			out = append(out, map[string]any{"id": k.ID, "name": k.Name, "host": k.Host, "may": k.May, "created_at": database.Ms(k.Created), "seen_at": seen})
		}
		return web.Answer(w, http.StatusOK, out)
	}))
	// it is looked up for every request, so whoever is gone from here is out at once
	mux.Handle("DELETE /api/agents/{id}", s.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		t, err := s.db.Q(r.Context()).Exec(r.Context(), "DELETE FROM agent.agents WHERE id = $1 AND account = $2", r.PathValue("id"), me.ID)
		if err != nil {
			return err
		}
		if t.RowsAffected() == 0 {
			return web.Refuse(http.StatusNotFound, "No such app")
		}
		return web.Done(w)
	}))
}

// verify finds the player that a token belongs to. One from signing in is only good at the address it was made for, and for an hour.
func (s *Service) verify(ctx context.Context, token string, r *http.Request) (*auth.TokenInfo, error) {
	type row struct {
		ID, Account, Name string
		May               []string
	}
	in, ok, err := database.One[row](ctx, s.db.Q(ctx), `UPDATE agent.agents a SET seen_at = now() FROM agent.tokens t
		WHERE t.hash = $1 AND t.kind = 'access' AND t.expires_at > now() AND a.id = t.agent AND a.resource = $2 RETURNING a.id, a.account, a.name, a.may`, secret.Hash(token), s.resource(r))
	if err != nil {
		s.log.Error("agent: looking up a token", "error", web.Kind(err))
		return nil, errors.New("something went wrong here")
	}
	if !ok {
		return nil, auth.ErrInvalidToken
	}
	return &auth.TokenInfo{UserID: in.Account, Scopes: granted(ticked(in.May)), Extra: map[string]any{"agent": in.ID, "app": in.Name}}, nil
}

// paced is where servers tell each other that a program asked something.
const paced = "agent.paced"

// Share has all servers count together, so that nobody may ask twice as much where there are two. It is good enough if one of them hears
// of it a moment late.
func (s *Service) Share(b bus.Bus) error {
	s.bus, s.self = b, secret.Passing()
	_, err := b.Subscribe(paced, func(_ context.Context, raw []byte) {
		if by, id, ok := strings.Cut(string(raw), " "); ok && by != s.self {
			s.counted(id)
		}
	})
	return err
}

// pace keeps one that runs in circles from keeping the server busy.
func (s *Service) pace(ctx context.Context, id string) bool {
	if !s.counted(id) {
		return false
	}
	if s.bus != nil {
		if err := s.bus.Publish(ctx, paced, []byte(s.self+" "+id)); err != nil {
			s.log.Warn("the others don't hear of it", "error", web.Kind(err))
		}
	}
	return true
}
func (s *Service) counted(id string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	if len(s.paces) > 10_000 {
		clear(s.paces)
	}
	l := s.paces[id]
	if l == nil {
		l = rate.NewLimiter(2, 20)
		s.paces[id] = l
	}
	return l.Allow()
}

// Routes are the ways in: for players, who say yes or no, and for the apps they use. page is what people see who open the address.
func (s *Service) Routes(mux *http.ServeMux, page http.Handler) {
	s.listRoutes(mux)
	s.oauthRoutes(mux)
	each := map[string]*mcp.Server{} // one for each set of things that somebody may allow
	for _, homes := range []bool{false, true} {
		for _, buy := range []bool{false, true} {
			for _, street := range []bool{false, true} {
				may := granted(map[string]bool{"homes": homes, "buy": buy, "street": street})
				each[strings.Join(may, " ")] = s.server(may)
			}
		}
	}
	// it takes no cookie, only a token, so it makes no difference which page asks
	h := mcp.NewStreamableHTTPHandler(func(r *http.Request) *mcp.Server {
		return each[strings.Join(auth.TokenInfoFromContext(r.Context()).Scopes, " ")]
	}, &mcp.StreamableHTTPOptions{Stateless: true, JSONResponse: true, DisableLocalhostProtection: true, MaxRequestBodyBytes: 4 << 20})
	slowly := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if id, _ := auth.TokenInfoFromContext(r.Context()).Extra["agent"].(string); !s.pace(r.Context(), id) {
			w.Header().Set("Retry-After", "2")
			http.Error(w, "Slow down a little", http.StatusTooManyRequests)
			return
		}
		h.ServeHTTP(w, r)
	})
	mux.HandleFunc("/mcp", func(w http.ResponseWriter, r *http.Request) {
		if (r.Method == http.MethodGet || r.Method == http.MethodHead) && strings.Contains(r.Header.Get("Accept"), "text/html") {
			w.Header().Set("Vary", "Accept")
			page.ServeHTTP(w, r)
			return
		}
		if r.Method != http.MethodPost {
			w.Header().Set("Allow", "POST")
			http.Error(w, "An AI sends POST here, and a browser gets a page", http.StatusMethodNotAllowed)
			return
		}
		auth.RequireBearerToken(s.verify, &auth.RequireBearerTokenOptions{AllowMissingExpiration: true, ResourceMetadataURL: s.about(r)})(slowly).ServeHTTP(&hinting{w}, r)
	})
}

// hinting tells whoever isn't in what to ask for. The library would say so as well, but then demand all of it from everybody.
type hinting struct{ http.ResponseWriter }

func (h *hinting) WriteHeader(status int) {
	if at := h.Header().Get("WWW-Authenticate"); status == http.StatusUnauthorized && at != "" {
		h.Header().Set("WWW-Authenticate", at+fmt.Sprintf(", scope=%q", strings.Join(everything(), " ")))
	}
	h.ResponseWriter.WriteHeader(status)
}
func (h *hinting) Unwrap() http.ResponseWriter { return h.ResponseWriter }

// ---------- what it can do ----------

const about = `You help somebody build their home in Exoverse, a game about a house that turns into a lab. You build and design: walls, floors, doors, windows, roofs, paint and the yard cost nothing. A few big pieces of furniture cost the player's own money in the game: shop lists them, and everything else is free. You don't play for them.

They can play while you work. Nothing you save shows in the game by itself. They can open the draft in the Editor and look at it from all sides at any time: tell them so with your first save. When a version is worth walking around in, call ready: the game asks them whether they want to see it.

Start with my_homes and building_guide. Before you change a home, read it with get_home, and keep what you weren't asked to change.`

const guide = `# How to build one

1. my_homes says what they have. Work on the home they live in, or begin a draft with save_home without an id.
2. look_at_plot gives the lot in feet on the plan of that home, and how far the plan is turned from north. The house has to fit on it.
3. For a real house, find out what there is before you ask the player for anything. See "Finding out about a real house" below.
4. Compare photos and plans with what you build:
   - A photo from a satellite or a drone: call see_home from above with north_up, and lay the two next to each other. The answer says how many dots a foot is. The outline of the roof is wider than the walls by the eaves, usually one to two feet on each side.
   - A photo of the front, a side or the back: call see_home from there, or from a camera at about the spot the photo was taken from. Count windows and doors, and measure with something you know: a front door is about 3 by 6 feet 8, a garage door for one car 8 or 9 by 7 feet, for two 16 by 7.
   - A floor plan: read the measures off it, and compare with the rooms that every save gives back.
   Say what you guessed. Where a photo doesn't show something, ask, or pick something ordinary and say so.
5. Small changes go through change_home, a new layout of the whole through save_home. Both say what is wrong and where, how large each room came out, and whether it fits on the lot. Put that right before you go on.
6. Look at it with see_home after each larger change. Don't trust the numbers alone.
7. When it is worth a walk, call ready with a line about what is new. Then go on: they walk around while you work, and you call ready again.

# Whose work it is

Every home says it, for everybody who comes by. Your own name is written down by itself. A new home needs one of two things:

- own: true, if you drew it for this player. Records, photos and measures of their own house are fine to work from.
- credit in the home, if you went by somebody else's plan or model, like a castle from a page of models: what it is called, by whom, at which address, and the license. Taken are CC0, public domain, CC BY and CC BY-SA, or "With permission" if the player says that its author agreed. Look at the page for the license, and don't guess. If it allows neither changes nor a use like this, tell the player and draw something of your own.

Whoever is named there stays there, whatever is changed later.

# Finding out about a real house

Only for a home of the player's own, or one whose people said yes. Ask for the address, and whether you may look it up. An address is enough to begin with: the player should see their house before you have asked them anything else. We never tell you where a home is, and we don't want to know: the address stays between you and the player. Never write it, a name or a number from the door into a home, its name or a note. There is one place for it, and only if the player asks for that: address at the top of the home, next to name. We find the lot with it, tell nobody, and don't give it back to you. If they would rather not say, skip to what they can give you.

Look for these, and keep a list of what each says and how old it is:

- **The records of the county** (assessor, property search): year, storeys, square feet of each floor, garage, basement. Many have a sketch of the outline with every side measured. That is the best there is: begin with it.
- **The map of lots** (the county's GIS): the shape of the lot, and where the house stands on it. Compare with look_at_plot.
- **Old listings,** for sale or for rent: photos of the rooms, a floor plan, how many bedrooms and baths. If the builder sold this model many times, its plan may still be online, often mirrored.
- **Permits:** a deck, a finished basement, an addition, and when.
- **From above:** the outline of the roof, its ridges, the driveway, trees, fences, a shed. **From the street:** windows and doors, what the walls are of, colors, steps, the slope of the ground.

Get the pictures yourself, before you draw a front. If you can use the player's browser, open the maps, the street view and the listings there and look at them, from every side one can see. In the street view turn toward the house. One picture of the whole front gives the proportions, and isn't enough for the rest: zoom in on the porch and the door, on each group of windows, on the foot of the walls and on the gables, and look again from a few steps to the left and to the right, since a tree or a car hides something else from there. An older date in the street view may show what plants cover today. If it stays black, reload it once, then ask the player for a picture. Signing in and proving to be a person is theirs to do. Where a page doesn't want programs, leave it and ask the player for a picture of it. The pictures are for you to look at and measure from. They don't go into the home.

## Which source to believe

- **The lot is the anchor.** Find the parcel by its number and street in the county's data, and lay its corners on those that look_at_plot gives. If they match to a foot or so, you have the right lot, and everything you measure on the map can be put on the plan. If they don't, stop: the player lives on another lot in the game. Tell them, and build on the shape look_at_plot gives.
- **From above, a roof leans.** What is high is shifted from what is on the ground, often by two to four feet, and more the higher it is. Set the house by where its walls and its driveway meet the ground, not by the edge of the roof.
- **Outlines on open maps** (OpenStreetMap and the like) are often a few feet off or simplified. Take them to find the house, and measure on the picture or the county's sketch.
- **Look at the year of everything.** A laser survey or a picture from before the house was built shows an empty lot. If the heights over the roof are those of the ground, it is too old: look for a newer one, or take the height from a photo of the front, by a door whose size you know.
- **Colors and materials come from photos taken from the ground,** never from above, and never made up while there is a photo. Sun and shade change a color: compare two parts in the same light.

## The front, one thing after the other

Most of what makes somebody say "that's my house" is the front. Go through the photo from left to right, each storey by itself, and write down before you build:

- Every window: how many there are side by side, how wide, with how many panes, the color of the frame, shutters or none. Three small windows in a row are not one wide one.
- Every gable and every part that stands forward: what it is made of, its color, and a vent if there is one.
- Stone and brick: where it begins and how high it goes, its color, and what it ends in. Often it is only a band at the foot of the garage and not the whole wall, and there may be some over the porch as well.
- Trim: how wide the frames around the windows are, a band between the storeys, boards at the corners, a cap on the stone, a beam or an arch over the porch, all with their color. See "Stone, boards and frames" below for how to write it down.
- Garage doors, the front door and the glass on one or both sides of it, the porch with its roof, posts and rails, the lamps, the steps.
- The driveway, the walk, the fence with its kind and color, and the large plants.

Then take the heights from the same photo. A garage door is 7 or 8 feet high and stands on the ground: with it as your ruler, read off the top of the front door, the foot and the top of each window, the foot of each roof. **The main floor is often higher than the garage,** by one step or by three feet: count the steps to the porch, and set the floor of that level so that the front door comes out where it is. If all windows of a storey are off by the same amount, its floor is wrong, not the windows. What stands farther back looks smaller and closer to the height of the camera.

Then call see_home from the front and from a camera where the photo was taken, and go through the same list again. Each line is right, wrong or not known. Put right what is wrong, and look again, until no line is wrong. Do the same from above, with the ridges and valleys of the roof.

Then check it against itself: do the rooms add up to the square feet, do the windows outside belong to rooms inside, is the plan the right way round? A listing may be older than the last remodel.

Build a first version from that, inside and out. For rooms that nobody has pictures of, go by the windows outside, the square feet and the number of bedrooms and baths, and pick what is ordinary for a house of its kind and year. Call ready.

None of this waits for the player. What you can find, you find, and what you can't, you guess and say so. A photo from them is for what looks wrong to them, and for what no picture shows.

Tell the player in a few lines what you found and from where, what you guessed, and what doesn't fit. Ask what looks wrong to them, and for a photo of that. Then ask for the rest in one go, the most useful first, and only for what you couldn't find:

- A photo from two corners of each room that you have no picture of, and the sides of the house nobody sees from the street
- The length of one inside wall and the height of a ceiling, to set the scale
- What has changed since the pictures
- What they want to be different from the real one, or left out

Go on as answers come in, and call ready again.

`

// staffed is what it hears besides, if an admin lets it build on lots that nobody has.
const staffed = `

This player is an admin, and lets you build a street: homes that Exoverse puts on lots nobody has claimed. Start with find_address and look_at_street, and read "Building a street" in building_guide. What you put on a lot stands there at once, for everybody.`

const streets = `# Building a street

For an admin only. The homes you put on free lots say "Built by Exoverse", and belong to nobody. The lot stays free, and whoever claims it finds it without the house.

1. find_address gives the spot of an address. The admin may also give you a spot. With several houses to do, take them one at a time, and tell the admin which are done.
2. look_at_street with that spot gives every lot around it: its outline, whether it is free, what the map has on it with its height, the home that stands on it by now, and all fences. The first lot is the one you asked about. at of a lot is how you name it to the other tools.
3. Find out about the house as for any real one, and build a draft with save_home. Draw it on the plan of its lot: put the lot into site.lot, so that the front and the back come out right. One draft for each house, and a name that tells you which it is without an address, such as "Left of the blue one". Put its address into address, at the top of the home: from then on the draft knows its lot, and you can leave out at. We tell nobody.
   The answer of a save says whether a home fits the admin's own lot. For a house on another lot that means nothing: look_at_street and put_on_lot say whether it fits there.
4. Call look_at_street again, now with home. Everything comes on the plan of that draft, as it would stand there: its lot, the houses next door and their fences. see_street draws the same.
5. put_on_lot stands a copy of the draft there. To change it, change the draft and put it on the same lot again: it takes the place of the last one, turned the same way. If it faces the wrong way, give quarters. If only the house is wanted, or its yard was drawn for another lot, give house_only: fences, plants, beds, the drive and the lot outline stay behind, and are still in the draft. Without it, whatever of a drawn fence, a plant or a bed has no room there is left out by itself, and left_out says so.

Two lots that touch share a fence, and it stands there once. Before you draw a side of a yard, look at fences in look_at_street with home: if one with from "a home" runs along that line already, leave yours out there, and end your own at its posts. If it is wrong, put it right in the home it belongs to. One from "the map" goes away where a home has its own. Work on both homes together, and look at the line between them with see_street from above, where the fences next door are red, and with a camera.

A lot that is claimed is somebody's: look, and don't touch. If the admin's own fence is wrong, it is changed in their own home, with ready, as always. Never write an address, a name or a number from the door into a home, but for its address field.

`

type nothing struct{}

// box is a server for somebody who may do some of it. What they may not do isn't there.
type box struct {
	*mcp.Server
	may []string
}
type tool[In any] func(ctx context.Context, me *accounts.Account, in In) (any, error)

// add makes a tool of something a player can do. What is refused is an answer too: whoever asks can do something about it.
func add[In any](s *Service, srv box, name, say string, reads bool, do tool[In]) {
	if !slices.ContainsFunc(connect.May, func(m may) bool { return slices.Contains(srv.may, m.ID) && slices.Contains(m.Tools, name) }) {
		return
	}
	no := false
	mcp.AddTool(srv.Server, &mcp.Tool{Name: name, Description: say, Annotations: &mcp.ToolAnnotations{ReadOnlyHint: reads, DestructiveHint: &no, OpenWorldHint: &no}}, func(ctx context.Context, _ *mcp.CallToolRequest, in In) (*mcp.CallToolResult, any, error) {
		out, err := s.as(ctx, func(ctx context.Context, me *accounts.Account) (any, error) { return do(ctx, me, in) })
		if err != nil {
			if !web.IsRefused(err) {
				s.log.Error("agent: "+name, "error", web.Kind(err))
				err = errors.New("something went wrong here; it isn't your fault")
			}
			return nil, nil, err
		}
		if p, ok := out.(picture); ok {
			return &mcp.CallToolResult{Content: []mcp.Content{&mcp.ImageContent{Data: p.png, MIMEType: "image/png"}, &mcp.TextContent{Text: p.text}}}, nil, nil
		}
		text, ok := out.(string)
		if !ok {
			raw, err := json.Marshal(out, json.Deterministic(true)) // the same things in the same order, or whoever reads it thinks they changed
			if err != nil {
				return nil, nil, err
			}
			text = string(raw)
		}
		return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: text}}}, nil, nil
	})
}

// appOf is what the program that asks is called, as it signed in.
func appOf(ctx context.Context) string {
	info := auth.TokenInfoFromContext(ctx)
	if info == nil {
		return ""
	}
	name, _ := info.Extra["app"].(string)
	return name
}

func (s *Service) as(ctx context.Context, do func(context.Context, *accounts.Account) (any, error)) (any, error) {
	info := auth.TokenInfoFromContext(ctx)
	if info == nil {
		return nil, web.Refuse(http.StatusUnauthorized, "Nobody is in")
	}
	me, err := s.who.Get(ctx, info.UserID)
	if err != nil {
		return nil, err
	}
	if me == nil {
		return nil, web.Refuse(http.StatusUnauthorized, "That player is gone")
	}
	if !me.Aged {
		return nil, web.Refuse(http.StatusForbidden, "They have to open the game and say when they were born first")
	}
	return do(accounts.As(ctx, me.ID), me)
}

// picture is a drawing with what one has to know to measure in it.
type picture struct {
	png  []byte
	text string
}

// pictured says what can be measured in a drawing.
func pictured(d *homes.Sketch, v homes.View) picture {
	say := "Seen by a camera, so nothing in it can be measured."
	if d.Scale > 0 {
		say = fmt.Sprintf("%.2f dots are one foot.", d.Scale)
		if v.From == "above" {
			say += fmt.Sprintf(" The lines on the ground are %d feet apart.", d.Grid)
		}
	}
	if v.North {
		say += " North is up."
	}
	return picture{d.PNG, say}
}

// sensible refuses a view that shows nothing.
func sensible(v homes.View) error {
	switch {
	case !slices.Contains([]string{"above", "front", "back", "left", "right", "camera"}, v.From):
		return web.Refuse(http.StatusBadRequest, "from: above, front, back, left, right or camera")
	case v.From == "camera" && v.At == v.Toward:
		return web.Refuse(http.StatusBadRequest, "A camera stands at one spot and looks toward another one")
	case v.From != "above" && (v.Level != "" || v.North):
		return web.Refuse(http.StatusBadRequest, "level and north_up go with a view from above")
	}
	return nil
}

// mostAtOnce is how long a home may be to be sent as a whole without being asked for that.
const mostAtOnce = 60_000

func parsed(f *homes.File) (map[string]any, error) {
	var v map[string]any
	return v, json.Unmarshal(f.Home, &v)
}

func (s *Service) server(may []string) *mcp.Server {
	street := slices.Contains(may, "street")
	hears := about
	if street {
		hears += staffed
	}
	srv := box{mcp.NewServer(&mcp.Implementation{Name: "exoverse", Title: "Exoverse", Version: "1"}, &mcp.ServerOptions{Instructions: hears}), may}
	add(s, srv, "my_homes", "Who the player is, how much money they have in the game, and all their homes: the one they live in, and the drafts in their Editor.", true, func(ctx context.Context, me *accounts.Account, _ nothing) (any, error) {
		all, err := s.homes.Houses(ctx, me.ID)
		if err != nil {
			return nil, err
		}
		cash, err := s.story.Cash(ctx, me.ID)
		return struct {
			Player string        `json:"player"`
			Money  int           `json:"money"`
			Homes  []homes.House `json:"homes"`
		}{me.Name, cash, all}, err
	})
	type reading struct {
		Schema bool `json:"schema,omitempty" jsonschema:"also give the exact shape as a JSON schema. It is long, and rarely needed: a save says what is wrong"`
	}
	add(s, srv, "building_guide", "How to go about it, how a home is written down, and every kind of furniture there is. Read it before you build.", true, func(_ context.Context, _ *accounts.Account, in reading) (any, error) {
		text := guide + docs.HomeFile + "\n## Every kind of thing there is\n\n" + strings.Join(content.Earth().Furniture, ", ") + "\n"
		if street {
			text = streets + text
		}
		if in.Schema {
			text += "\n## The exact shape\n\n" + string(content.Schema("form"))
		}
		return text, nil
	})
	type part struct {
		ID string `json:"id" jsonschema:"the home, as my_homes gives it"`
		At string `json:"at,omitempty" jsonschema:"only a part of it, such as /buildings/house/walls or /site. What is in a list goes by its id or its number"`
	}
	add(s, srv, "get_home", "A home as it is written down, furniture included, or a part of it. seen is what a save has to send back.", true, func(ctx context.Context, me *accounts.Account, in part) (any, error) {
		f, err := s.homes.House(ctx, me.ID, in.ID)
		if err != nil {
			return nil, err
		}
		v, err := parsed(f)
		if err != nil {
			return nil, err
		}
		out := map[string]any{"id": f.ID, "seen": f.Seen}
		one, err := at(any(v), in.At)
		if err != nil {
			return nil, err
		}
		if out["at"], out["home"] = cmp.Or(in.At, "/"), one; in.At == "" && len(f.Home) > mostAtOnce {
			out["home"], out["say"] = outline(one, 4), "This is only what is in it, as it is large. Read the parts you need with at"
		}
		return out, nil
	})
	type where struct {
		ID string `json:"id,omitempty" jsonschema:"the home whose plan it is drawn on. Without one it is the home they live in"`
	}
	add(s, srv, "look_at_plot", "The player's lot on the plan of a home, in feet: its shape, where the house is on it, which way north is, and whether it fits. It never says where on earth that is.", true, func(ctx context.Context, me *accounts.Account, in where) (any, error) {
		return s.homes.Plot(ctx, me.ID, in.ID)
	})
	type view struct {
		ID      string     `json:"id" jsonschema:"the home"`
		From    string     `json:"from,omitempty" jsonschema:"above (the usual), front, back, left, right, or camera"`
		Level   string     `json:"level,omitempty" jsonschema:"cut open over this storey, seen from above: the id of a level, such as main"`
		NorthUp bool       `json:"north_up,omitempty" jsonschema:"from above: with north up, as on a satellite photo, and not as on the plan"`
		At      [2]float64 `json:"at,omitempty" jsonschema:"camera: where it stands, in feet on the plan"`
		Toward  [2]float64 `json:"toward,omitempty" jsonschema:"camera: the spot it looks at"`
		Up      float64    `json:"up,omitempty" jsonschema:"camera: how high it is, in feet. 5.5 if nothing is said"`
		Lens    float64    `json:"lens,omitempty" jsonschema:"camera: how many degrees it sees from left to right. 65 if nothing is said, about as much as a phone"`
	}
	add(s, srv, "see_home", "A drawing of a home as it was saved last, to look at and to hold against a photo: from above, cut open, from a side, or from where somebody stood with a camera.", true, func(ctx context.Context, me *accounts.Account, in view) (any, error) {
		v := homes.View{From: cmp.Or(in.From, "above"), Level: in.Level, North: in.NorthUp, At: in.At, Toward: in.Toward, Up: cmp.Or(in.Up, 5.5), Lens: cmp.Or(in.Lens, 65)}
		if err := sensible(v); err != nil {
			return nil, err
		}
		d, err := s.homes.Sketch(ctx, me.ID, in.ID, v)
		if err != nil {
			return nil, err
		}
		return pictured(d, v), nil
	})
	type whole struct {
		ID   string         `json:"id,omitempty" jsonschema:"the home. Without one it is a new draft"`
		Seen string         `json:"seen,omitempty" jsonschema:"what get_home or the last save gave, so that nobody's work is lost. Not for a new one"`
		Home map[string]any `json:"home" jsonschema:"all of it, as building_guide describes it"`
		Own  bool           `json:"own,omitempty" jsonschema:"for a new one: true if you drew it for this player, after nobody else's plan or model. Otherwise say in home.credit whose it is"`
	}
	add(s, srv, "save_home", "Write a whole home, or begin a new draft without an id. It is saved even if something is wrong with it, and the answer says what. The player's game doesn't change before you call ready and they say yes. How the home was before your changes is kept in their Editor.", false, func(ctx context.Context, me *accounts.Account, in whole) (any, error) {
		raw, err := json.Marshal(in.Home)
		if err != nil {
			return nil, err
		}
		return s.homes.Save(ctx, me.ID, in.ID, in.Seen, raw, appOf(ctx), in.Own)
	})
	type some struct {
		ID      string   `json:"id" jsonschema:"the home"`
		Seen    string   `json:"seen" jsonschema:"what get_home or the last save gave"`
		Changes []change `json:"changes" jsonschema:"done one after the other, and all of them or none"`
	}
	add(s, srv, "change_home", "Change parts of a home and leave the rest as it is. The same goes for it as for save_home.", false, func(ctx context.Context, me *accounts.Account, in some) (any, error) {
		if len(in.Changes) == 0 {
			return nil, web.Refuse(http.StatusBadRequest, "changes: what to change")
		}
		f, err := s.homes.House(ctx, me.ID, in.ID)
		if err != nil {
			return nil, err
		}
		v, err := parsed(f)
		if err != nil {
			return nil, err
		}
		next := any(v)
		for _, c := range in.Changes {
			if next, err = changed(next, c); err != nil {
				return nil, err
			}
		}
		raw, err := json.Marshal(next)
		if err != nil {
			return nil, err
		}
		return s.homes.Save(ctx, me.ID, in.ID, in.Seen, raw, appOf(ctx), false)
	})
	type offer struct {
		ID  string `json:"id" jsonschema:"the home"`
		Say string `json:"say" jsonschema:"what is new, in a sentence for the player"`
	}
	add(s, srv, "ready", "Say that a home is worth walking around in. The player's game asks them whether to put it on their lot, and nothing moves before they say yes. Refused while something is wrong with it, it doesn't fit, or something in it isn't paid for.", false, func(ctx context.Context, me *accounts.Account, in offer) (any, error) {
		if err := s.homes.Offer(ctx, me.ID, in.ID, in.Say); err != nil {
			return nil, err
		}
		return "The game asks them now, or the next time they play. You can go on working: call ready again when there is more to see.", nil
	})
	add(s, srv, "shop", "The furniture that costs money: what each piece costs, and how many the player owns. With a home, also what stands in it. Everything that isn't in here is free.", true, func(ctx context.Context, me *accounts.Account, in where) (any, error) {
		all, err := s.homes.Shop(ctx, me.ID, in.ID)
		if err != nil {
			return nil, err
		}
		cash, err := s.story.Cash(ctx, me.ID)
		return map[string]any{"money": cash, "goods": all}, err
	})
	type purchase struct {
		Own map[string]int `json:"own" jsonschema:"how many of each the player should own in all, by its id in the shop. What they own already isn't paid for again"`
		Pay int            `json:"pay" jsonschema:"what that costs, worked out from the shop. If it isn't right, nothing is bought"`
	}
	add(s, srv, "buy_furniture", "Buy furniture with the player's money in the game. It is theirs for good, and nothing is given back. Tell them what it costs before you do it.", false, func(ctx context.Context, me *accounts.Account, in purchase) (any, error) {
		if err := s.homes.Buy(ctx, me, in.Own, in.Pay); err != nil {
			return nil, err
		}
		cash, err := s.story.Cash(ctx, me.ID)
		return map[string]any{"bought": true, "money": cash}, err
	})
	s.street(srv)
	return srv.Server
}

// street is what the AI of an admin can do besides. The domain asks once more who it is, for whoever isn't an admin any more.
func (s *Service) street(srv box) {
	type address struct {
		Address string `json:"address" jsonschema:"a street with its number and town, or two numbers for a spot: latitude, longitude"`
	}
	add(s, srv, "find_address", "The spots an address may mean, the likeliest first. exact: the house itself was found, and not only its street.", true, func(ctx context.Context, me *accounts.Account, in address) (any, error) {
		all, err := s.homes.Find(ctx, me, in.Address)
		return map[string]any{"found": all}, err
	})
	type spot struct {
		Lat float64 `json:"lat"`
		Lon float64 `json:"lon"`
	}
	type looking struct {
		At       *spot   `json:"at,omitempty" jsonschema:"a spot on the lot, from find_address or from a lot in look_at_street. Leave it out for a draft that has its address: then it is that lot"`
		Home     string  `json:"home,omitempty" jsonschema:"a draft of the player, or the home that Exoverse has there. Everything is then given on its plan, as it stands on this lot or would"`
		Quarters int     `json:"quarters,omitempty" jsonschema:"with home: turned by so many quarters, 0 to 3"`
		Only     bool    `json:"house_only,omitempty" jsonschema:"with home: without its yard, for a lot where that has no room or isn't wanted. The draft keeps it"`
		Within   float64 `json:"within,omitempty" jsonschema:"how many feet around the spot, 20 to 400. 150 if nothing is said"`
	}
	on := func(in looking) homes.Looking {
		if in.At == nil {
			in.At = &spot{}
		}
		return homes.Looking{At: geo.LatLon{Lat: in.At.Lat, Lon: in.At.Lon}, Home: in.Home, Quarters: in.Quarters, Only: in.Only, Within: in.Within}
	}
	add(s, srv, "look_at_street", "The lots around a spot, in feet: which are free, what stands on them, and the fences between them. The lot at the spot is the first. With home, all of it on the plan of that home, and whether it fits.", true, func(ctx context.Context, me *accounts.Account, in looking) (any, error) {
		return s.homes.Street(ctx, me, on(in))
	})
	type seeing struct {
		looking
		From    string     `json:"from,omitempty" jsonschema:"above (the usual), front, back, left, right, or camera"`
		NorthUp bool       `json:"north_up,omitempty" jsonschema:"from above: with north up. Without home it always is"`
		At2     [2]float64 `json:"camera_at,omitempty" jsonschema:"camera: where it stands, in feet as look_at_street gives them for the same home"`
		Toward  [2]float64 `json:"toward,omitempty" jsonschema:"camera: the spot it looks at"`
		Up      float64    `json:"up,omitempty" jsonschema:"camera: how high it is, in feet. 5.5 if nothing is said"`
		Lens    float64    `json:"lens,omitempty" jsonschema:"camera: how many degrees it sees from left to right. 65 if nothing is said"`
	}
	add(s, srv, "see_street", "A drawing of a home among its neighbors, with their houses and fences: to see whether a shared fence is there once, and whether the houses stand right. From above the fences of the homes next door are red, and those of the map gray. Buildings that nobody has drawn are blocks. The ground is drawn flat.", true, func(ctx context.Context, me *accounts.Account, in seeing) (any, error) {
		v := homes.View{From: cmp.Or(in.From, "above"), North: in.NorthUp, At: in.At2, Toward: in.Toward, Up: cmp.Or(in.Up, 5.5), Lens: cmp.Or(in.Lens, 65)}
		if err := sensible(v); err != nil {
			return nil, err
		}
		d, err := s.homes.SketchStreet(ctx, me, on(in.looking), v)
		if err != nil {
			return nil, err
		}
		return pictured(d, v), nil
	})
	add(s, srv, "put_on_lot", "Stand a copy of a draft on a lot that nobody has claimed, in the place of the one Exoverse has there. Without home, turn the one that is there by quarters. Everybody who plays here sees it at once. The answer has its id, and left_out says what of its yard has no room.", false, func(ctx context.Context, me *accounts.Account, in looking) (any, error) {
		return s.homes.PutOnLot(ctx, me, on(in))
	})
	type stands struct {
		ID string `json:"id" jsonschema:"the home as look_at_street or put_on_lot gives it, not the draft"`
	}
	add(s, srv, "take_off_lot", "Take a home of Exoverse off its lot again. The draft stays.", false, func(ctx context.Context, me *accounts.Account, in stands) (any, error) {
		if err := s.homes.TakeOffLot(ctx, me, in.ID); err != nil {
			return nil, err
		}
		return "It is gone, and the lot is as the map has it.", nil
	})
}
