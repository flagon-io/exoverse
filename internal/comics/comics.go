// Package comics hands out the comics, scene by scene. What is in an issue, when a scene of it comes out and what one has to have done for it
// stands in content/comics. What the public site shows is everybody's from the start: both go by the same mark. Nothing here ever says that
// there is something that isn't out yet, or how something is called that somebody hasn't come across.
package comics

import (
	"cmp"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"io/fs"
	"net/http"
	"path"
	"slices"
	"strings"
	"time"

	files "github.com/flagon-io/exoverse/content"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/content"
	"github.com/flagon-io/exoverse/internal/story"
	"github.com/flagon-io/exoverse/internal/web"
)

// Get is what somebody has to have done for a scene: a quest, or something they have found out, and how often, or a part of the last evening.
// Nobody is told that there is such an evening, so an issue that asks for it isn't on the shelf before somebody has it, not even by its number.
type Get struct {
	Quest   string `json:"quest"`
	Learn   string `json:"learn"`
	Many    int    `json:"many"`
	Evening string `json:"evening"`
}

func (g Get) done(s story.Story) bool {
	if g.Quest != "" {
		return s.Past(g.Quest)
	}
	if g.Evening != "" {
		return s.Been(g.Evening)
	}
	return s.Lore[g.Learn] >= max(1, g.Many)
}

// Scene is some pages that are handed out together. From is the day it comes out, and Leaves are its pages as web/comic draws them.
type Scene struct {
	Pages  int              `json:"pages"`
	Public bool             `json:"public"` // the site shows it, so everybody has it
	Get    Get              `json:"get"`
	Say    string           `json:"say"` // how to get it
	From   string           `json:"from"`
	Leaves []jsontext.Value `json:"leaves"`
	pics   []string
}

func (s *Scene) had(by story.Story) bool { return s.Public || s.Get.done(by) }

func (s *Scene) out(today string) bool { return len(s.Leaves) > 0 && s.From != "" && s.From <= today }

// Series is some issues that belong together: a file with a name, and code for none of them. One in another universe can have its own look,
// which is up to web/comic: the color of its paper and of what is told.
type Series struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Universe string `json:"universe,omitempty"` // a place as in web/play/src/rules/space/planets.ts, if it is told in another one
	Paper    string `json:"paper,omitempty"`
	Box      string `json:"box,omitempty"`
	order    int
}

type Issue struct {
	ID     string  `json:"-"`
	No     int     `json:"no"`
	Series string  `json:"series"`
	Name   string  `json:"name"`
	Scenes []Scene `json:"scenes"`
	of     Series
}

// Load reads all issues there are, the first one first.
func Load(dir fs.FS) ([]Issue, error) {
	found, err := fs.Glob(dir, "*/issue.json")
	if err != nil {
		return nil, err
	}
	raw, err := fs.ReadFile(dir, "series.json")
	if err != nil {
		return nil, err
	}
	var series []Series
	if err := json.Unmarshal(raw, &series, json.RejectUnknownMembers(true)); err != nil {
		return nil, fmt.Errorf("comics, series.json: %w", err)
	}
	rules := content.Get()
	var all []Issue
	for _, f := range found {
		raw, err := fs.ReadFile(dir, f)
		if err != nil {
			return nil, err
		}
		is := Issue{ID: path.Dir(f)}
		if err := json.Unmarshal(raw, &is, json.RejectUnknownMembers(true)); err != nil {
			return nil, fmt.Errorf("comic %s: %w", is.ID, err)
		}
		at := slices.IndexFunc(series, func(s Series) bool { return s.ID == is.Series })
		if at < 0 {
			return nil, fmt.Errorf("comic %s: there is no series %q", is.ID, is.Series)
		}
		is.of, is.of.order = series[at], at
		for i := range is.Scenes {
			s := &is.Scenes[i]
			if len(s.Leaves) == 0 {
				continue
			}
			wrong := func(what string) error { return fmt.Errorf("comic %s, scene %d: %s", is.ID, i+1, what) }
			if s.Public && (s.Say != "" || s.Get != Get{}) {
				return nil, wrong("everybody has it, so it can't ask for anything")
			}
			if !s.Public && s.Say == "" {
				return nil, wrong("it doesn't say how one gets it")
			}
			if s.Get.Quest != "" && !slices.ContainsFunc(rules.Quests, func(q content.Quest) bool { return q.ID == s.Get.Quest && !q.Soon }) {
				return nil, wrong("there is no such quest")
			}
			if _, ok := rules.Evening.Hours[s.Get.Evening]; s.Get.Evening != "" && !ok {
				return nil, wrong("there is no such part of an evening")
			}
			if !s.Public && s.Get.Quest == "" && s.Get.Evening == "" && rules.Lore[s.Get.Learn] < max(1, s.Get.Many) {
				return nil, wrong("nobody can find that out")
			}
			if _, err := time.Parse(time.DateOnly, s.From); s.From != "" && err != nil {
				return nil, wrong("that is no day")
			}
			for _, l := range s.Leaves {
				var leaf struct {
					Panels []struct {
						Pic   string `json:"pic"`
						Out   string `json:"out"`
						Moves bool   `json:"moves"`
					} `json:"panels"`
				}
				if err := json.Unmarshal(l, &leaf); err != nil {
					return nil, wrong(err.Error())
				}
				for _, p := range leaf.Panels {
					if p.Pic == "" {
						continue
					}
					s.pics = append(s.pics, p.Pic+".avif")
					if p.Out != "" {
						s.pics = append(s.pics, p.Pic+"-out.avif")
					}
					if p.Moves {
						s.pics = append(s.pics, p.Pic+".webm", p.Pic+".mp4")
					}
				}
			}
			for _, p := range s.pics {
				if _, err := fs.Stat(dir, path.Join(is.ID, p)); err != nil {
					return nil, wrong(p + " isn't there")
				}
			}
		}
		all = append(all, is)
	}
	slices.SortFunc(all, func(a, b Issue) int { return cmp.Or(cmp.Compare(a.of.order, b.of.order), cmp.Compare(a.No, b.No)) })
	return all, nil
}

// Part is a scene as somebody sees it who may not have it.
type Part struct {
	Pages int    `json:"pages"`
	Have  bool   `json:"have"`
	Free  bool   `json:"free,omitempty"` // everybody has it from the start, so it is no news
	Say   string `json:"say,omitempty"`  // how to get it, for whoever doesn't have it
}

// Shown is an issue on the shelf. Whoever hasn't come across it only gets its number, and how to come by it.
type Shown struct {
	No     int            `json:"no"`
	Series Series         `json:"series"`
	ID     string         `json:"id,omitempty"`
	Name   string         `json:"name,omitempty"`
	Cover  jsontext.Value `json:"cover,omitempty"`
	Say    string         `json:"say,omitempty"`
	Scenes []Part         `json:"scenes,omitempty"`
	Next   string         `json:"next,omitempty"` // the day the next scene comes out
	More   bool           `json:"more,omitempty"` // it goes on, some day. Without it, what is out would look like all of it
}

// Shelf is what somebody sees of all of them, today. A series that they have nothing of isn't mentioned.
func Shelf(all []Issue, s story.Story, today string) []Shown {
	shelf, met := []Shown{}, map[string]bool{}
	for _, is := range all {
		one, known, secret := Shown{No: is.No, Series: is.of}, false, false
		for _, sc := range is.Scenes {
			if !sc.out(today) {
				one.More = true
				if len(sc.Leaves) > 0 && sc.From != "" && (one.Next == "" || sc.From < one.Next) {
					one.Next = sc.From
				}
				continue
			}
			p := Part{Pages: sc.Pages, Have: sc.had(s), Free: sc.Public}
			if secret = secret || sc.Get.Evening != "" && !p.Have; secret {
				break
			}
			if !p.Have {
				p.Say = sc.Say
			}
			one.Scenes, known = append(one.Scenes, p), known || p.Have
		}
		met[is.of.ID] = met[is.of.ID] || known
		switch {
		case secret || len(one.Scenes) == 0:
			continue
		case !known:
			one.Say, one.Scenes, one.Next, one.More = one.Scenes[0].Say, nil, "", false
		default:
			// whoever got a later scene first has the cover as well, or they couldn't tell what it is that they have
			one.ID, one.Name, one.Cover = is.ID, is.Name, is.Scenes[0].Leaves[0]
		}
		shelf = append(shelf, one)
	}
	return slices.DeleteFunc(shelf, func(i Shown) bool { return !met[i.Series.ID] })
}

// Read is an issue as somebody has it: the pages of each scene that is out, or nothing for one that they don't have.
func (is *Issue) Read(s story.Story, today string) (scenes [][]jsontext.Value, pics []string) {
	have := false
	for _, sc := range is.Scenes {
		if !sc.out(today) {
			continue
		}
		leaves := []jsontext.Value{}
		if sc.had(s) {
			leaves, pics, have = sc.Leaves, append(pics, sc.pics...), true
		}
		scenes = append(scenes, leaves)
	}
	if !have {
		return nil, nil
	}
	return scenes, append(pics, is.Scenes[0].pics[0])
}

// Service keeps the box.
type Service struct {
	all   []Issue
	who   *accounts.Client
	story *story.Service
}

// NewService opens it.
func NewService(who *accounts.Client, st *story.Service) (*Service, error) {
	all, err := Load(box)
	return &Service{all, who, st}, err
}

// box is content/comics, which is built in.
var box = func() fs.FS {
	dir, err := fs.Sub(files.Comics, "comics")
	if err != nil {
		panic(err)
	}
	return dir
}()

func today() string { return time.Now().UTC().Format(time.DateOnly) }

// Routes are the shelf, an issue, and its pictures.
func (s *Service) Routes(mux *http.ServeMux) {
	mux.Handle("GET /api/comics", s.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		st, err := s.story.Of(r.Context(), me.ID)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, Shelf(s.all, st, today()))
	}))
	read := func(r *http.Request, me *accounts.Player) ([][]jsontext.Value, []string, error) {
		st, err := s.story.Of(r.Context(), me.ID)
		if err != nil {
			return nil, nil, err
		}
		if i := slices.IndexFunc(s.all, func(is Issue) bool { return is.ID == r.PathValue("issue") }); i >= 0 {
			if scenes, pics := s.all[i].Read(st, today()); scenes != nil {
				return scenes, pics, nil
			}
		}
		return nil, nil, web.Refuse(http.StatusNotFound, "You don't have that one")
	}
	mux.Handle("GET /api/comics/{issue}", s.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		scenes, _, err := read(r, me)
		if err != nil {
			return err
		}
		return web.Answer(w, http.StatusOK, scenes)
	}))
	mux.Handle("GET /api/comics/{issue}/{file}", s.who.API(func(w http.ResponseWriter, r *http.Request, me *accounts.Player) error {
		_, pics, err := read(r, me)
		if err != nil {
			return err
		}
		// only a name that is in the list ever gets to the disk
		at := slices.Index(pics, r.PathValue("file"))
		if at < 0 {
			return web.Refuse(http.StatusNotFound, "You don't have that page")
		}
		w.Header().Set("Cache-Control", "private, max-age=86400")
		// not every system knows this kind
		if strings.HasSuffix(pics[at], ".avif") {
			w.Header().Set("Content-Type", "image/avif")
		}
		http.ServeFileFS(w, r, box, path.Join(r.PathValue("issue"), pics[at]))
		return nil
	}))
}
