package content

import (
	"bytes"
	_ "embed"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"slices"
	"strings"
	"sync"

	"github.com/santhosh-tekuri/jsonschema/v6"
	"golang.org/x/text/language"
	"golang.org/x/text/message"
)

//go:embed world.json
var worldFile []byte

//go:embed schemas.json
var schemaFile []byte

// Known is what tells that something is one of a kind: a trade, which of our chains in it, and what is in its name.
type Known struct {
	Trade string `json:"trade"`
	No    int    `json:"no"`
	Is    string `json:"is"`
}

// Own is what the shops of a trade are called that are nobody's chain: names by hand, and the forms of all the others, which are words and names of a pool by turns.
type Own struct {
	Hand  []string   `json:"hand"`
	Forms [][]string `json:"forms"`
}

// Brands is whose shop is whose: ours for every trade, and how a real chain is known.
type Brands struct {
	Trades   map[string]string   `json:"trades"`
	Names    map[string]string   `json:"names"` // the one for lists
	Ours     map[string][]string `json:"ours"`  // all chains of a trade
	Front    []string            `json:"front"`
	Eats     []string            `json:"eats"`
	Chains   []Known             `json:"chains"`
	Cuisine  []Known             `json:"cuisine"` // what a kitchen is known for
	Shop     map[string]string   `json:"shop"`
	Amenity  map[string]string   `json:"amenity"`
	Tourism  map[string]string   `json:"tourism"`
	Leisure  map[string]string   `json:"leisure"`
	Found    map[string]string   `json:"found"`    // a word of Overture's for a place, and the trade it is, or none
	Sorts    map[string]string   `json:"sorts"`    // and what it says about the building it is in
	Local    map[string][]string `json:"local"`    // what people eat, by the look of a region
	Workshop []Known             `json:"workshop"` // what a garage really does, by its name
	Pools    map[string][]string `json:"pools"`    // what the forms are filled from
	Own      map[string]*Own     `json:"own"`
	Regions  []struct {
		Look  string       `json:"look"`
		Boxes [][4]float64 `json:"boxes"`
	} `json:"regions"`
	Homely  []string `json:"homely"`  // trades that somebody may have at home
	Anchors []string `json:"anchors"` // what takes half a strip mall
	Fillers []string `json:"fillers"` // what is next door in one, where the map doesn't say
}

// Landmark is something famous: where it stands, how it is turned, and the room it needs. See src/rules/earth/landmarks.ts.
type Landmark struct {
	ID    string       `json:"id"`
	Name  string       `json:"name"`
	Lat   float64      `json:"lat"`
	Lon   float64      `json:"lon"`
	Turn  float64      `json:"turn"`
	Clear [][3]float64 `json:"clear"`
	Peak  *float64     `json:"peak"`
	Span  *[3]float64  `json:"span"`
	Bare  bool         `json:"bare"`
	// Stays: the story goes inside of it, or a road goes over it, so nothing else can take its place.
	Stays bool `json:"stays"`
}

// Roofing is a color of ours for roofs, and what such a roof looks like from the air. See src/rules/earth/roofing.ts.
type Roofing struct {
	Name  string   `json:"name"`
	Paint string   `json:"paint"`
	Seen  []string `json:"seen"`
}

// Body is something in the sky, as far as one can stand on it.
type Body struct {
	ID      string  `json:"id"`
	Name    string  `json:"name"`
	Radius  float64 `json:"radius"`
	Gravity float64 `json:"gravity"`
	Star    bool    `json:"star"`
}

// Homeworld is a world that somebody calls home, or the star it goes around. They come after all the others, so that nobody's finds move.
type Homeworld struct {
	Body
	Kind  string  `json:"kind"`
	Green float64 `json:"green"`
}

// Site is a known place off the earth. Open: that somebody may settle there.
type Site struct {
	ID   string  `json:"id"`
	On   string  `json:"on"`
	Name string  `json:"name"`
	Lat  float64 `json:"lat"`
	Lon  float64 `json:"lon"`
	Open bool    `json:"open"`
}

// Works are the universes that are still being built, and what their mailboxes take.
type Works struct {
	Places []string `json:"places"`
	Idea   struct {
		Least int `json:"least"`
		Most  int `json:"most"`
		Daily int `json:"daily"`
	} `json:"idea"`
}

// Module is something to put up off the earth, the kit it comes out of, and the quest it is a reward for.
type Module struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Cost  int    `json:"cost"`
	Gear  string `json:"gear"`
	Quest string `json:"quest"`
}

type World struct {
	Brands    Brands            `json:"brands"`
	Landmarks []Landmark        `json:"landmarks"`
	Roofing   []Roofing         `json:"roofing"`
	Bodies    []Body            `json:"bodies"`
	Homes     []Homeworld       `json:"homes"`
	Quiet     [][4]float64      `json:"quiet"` // spots with real stars, and how far around them none is made up
	Taken     [][4]float64      `json:"taken"` // and the same for galaxies
	Sites     []Site            `json:"sites"`
	Works     Works             `json:"works"`
	Modules   []Module          `json:"modules"`
	Sights    map[string]string `json:"sights"` // the page of each picture
	Furniture []string          `json:"furniture"`
	Carried   []string          `json:"carried"` // what goes along from one browser to the next
	Devices   struct {
		Start   map[string]map[string]any `json:"start"`
		Evening []string                  `json:"evening"`
	} `json:"devices"`
	Lab    Lab            `json:"lab"`
	Priced []Priced       `json:"priced"`
	Begun  map[string]int `json:"begun"` // the most there is of those in what one begins to build from
}

// Earth is what there is besides the story, on this planet and off it.
var Earth = sync.OnceValue(func() *World {
	w := &World{}
	if err := json.Unmarshal(worldFile, w); err != nil {
		panic(fmt.Sprintf("content: %v", err))
	}
	return w
})

// KnownFurniture says whether something can be drawn.
func KnownFurniture(kind string) bool {
	return kind == "garden" || strings.HasPrefix(kind, "garden ") || slices.Contains(Earth().Furniture, kind)
}

// ---------- the shape of what comes in ----------

type checks struct {
	raw  map[string]jsontext.Value
	made map[string]*jsonschema.Schema
}

var shapes = sync.OnceValue(func() checks {
	c := checks{made: map[string]*jsonschema.Schema{}}
	if err := json.Unmarshal(schemaFile, &c.raw); err != nil {
		panic(fmt.Sprintf("content: %v", err))
	}
	to := jsonschema.NewCompiler()
	for name, raw := range c.raw {
		doc, err := jsonschema.UnmarshalJSON(bytes.NewReader(raw))
		if err == nil {
			err = to.AddResource(name+".json", doc)
		}
		if err == nil {
			c.made[name], err = to.Compile(name + ".json")
		}
		if err != nil {
			panic(fmt.Sprintf("content: the shape of %s: %v", name, err))
		}
	}
	return c
})

// Schema is the JSON schema of something, for whoever wants to hand it on.
func Schema(name string) jsontext.Value { return shapes().raw[name] }

// Check holds something up against its shape, by the name it has in src/rules/base/exported.ts. The error says where it doesn't fit.
func Check(name string, raw []byte) error {
	s := shapes().made[name]
	if s == nil {
		return fmt.Errorf("content: there is no shape called %q", name)
	}
	doc, err := jsonschema.UnmarshalJSON(bytes.NewReader(raw))
	if err != nil {
		return errors.New("the body is not JSON")
	}
	err = s.Validate(doc)
	no, ok := errors.AsType[*jsonschema.ValidationError](err)
	if !ok {
		return err
	}
	for len(no.Causes) > 0 { // the innermost reason says the most
		no = no.Causes[0]
	}
	say := no.ErrorKind.LocalizedString(message.NewPrinter(language.English))
	if at := strings.Join(no.InstanceLocation, "."); at != "" {
		say = at + ": " + say
	}
	return errors.New(say)
}
