// Package homes is what the other domains may know and do about where people live.
package homes

import (
	"context"
	"encoding/json/jsontext"
	"time"

	"github.com/flagon-io/exoverse/internal/calls"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
	"github.com/flagon-io/exoverse/internal/geo"
)

// Where is a spot anywhere: the tile, in steps from the home's, and the feet from its corner.
type Where struct {
	E int     `json:"e"`
	S int     `json:"s"`
	X float64 `json:"x"`
	Z float64 `json:"z"`
}

// Home is where a player lives: in front of the door, facing it, or on the lot if there is no house on it yet. Yaw: unless there is no
// front to face.
type Home struct {
	At   Where    `json:"at"`
	Yaw  *float64 `json:"yaw"`
	Plot string   `json:"plot"`
}

// Lives is what somebody gets to know about the home they live in.
type Lives struct {
	Owner string `json:"owner"`
	Name  string `json:"name"`
	Mine  bool   `json:"mine"`
	// Stands is another one whenever the house or its place is: whatever was told from its front door is of no use then.
	Stands string `json:"stands"`
	// Place counts who lives there, from 0 on, so that nobody wakes up inside somebody else.
	Place int `json:"place"`
	// Own: there is a house of theirs that they can move back into. Kept is the lot it stands on.
	Own  bool   `json:"own,omitzero"`
	Kept string `json:"kept,omitzero"`
	// Barred counts the homes of their own that an admin took off the street, so that they hear of another one.
	Barred int `json:"barred,omitzero"`
	// Made is whose work the house is that one lives in.
	Made Made `json:"made"`
}

// Asker is somebody who would like one to move in.
type Asker struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

// Mate is somebody who lives in the home of somebody else.
type Mate struct{ Account, Owner string }

// Lie is how a home lies: its tile, how far it is turned, and how high the ground is, in feet.
type Lie struct {
	On   geo.Tile `json:"on"`
	Turn float64  `json:"turn"`
	High float64  `json:"high"`
}

// House is one of somebody's homes, for their AI: the one they live in, or a draft in the Editor.
type House struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Lives bool   `json:"they_live_there"`
	// Waits: something about it was changed that they haven't put on their land yet.
	Waits bool `json:"changes_waiting,omitzero"`
	// Elsewhere: it stands on a lot that isn't the one they live on.
	Elsewhere bool `json:"stands_elsewhere,omitzero"`
	// Size is how wide and deep the house is, in feet.
	Size   [2]float64 `json:"size"`
	Floors int        `json:"floors"`
}

// File is a home as it is written down. Seen names how it was when it was read: whoever writes says so, and is refused if it isn't any more.
type File struct {
	ID   string         `json:"id"`
	Seen string         `json:"seen"`
	Home jsontext.Value `json:"home"`
}

// Room is how large a room came out, from the walls around it.
type Room struct {
	Name  string    `json:"name"`
	Level string    `json:"level"`
	At    geo.Point `json:"at"`
	Wide  float64   `json:"wide"`
	Deep  float64   `json:"deep"`
	Area  float64   `json:"square_feet"`
}

// Saved is what came of writing a home.
type Saved struct {
	ID   string `json:"id"`
	Seen string `json:"seen"`
	// Wrong is what has to be put right before anybody can live in it, and where.
	Wrong []string `json:"wrong,omitempty"`
	Rooms []Room   `json:"rooms,omitempty"`
	// Missing is what the story will look for in it and not find.
	Missing []string `json:"story_misses,omitempty"`
	Unpaid  string   `json:"unpaid,omitzero"`
	// Fits is why it doesn't fit on their land, and Left what of its yard has no room there.
	Fits string   `json:"does_not_fit,omitzero"`
	Left []string `json:"left_out,omitempty"`
}

// Plot is somebody's land on the plan of one of their homes, in feet. It never says where that is.
type Plot struct {
	Home  string        `json:"home"`
	Lives bool          `json:"they_live_there"`
	Lot   []geo.Point   `json:"lot,omitempty"`
	Feet  int           `json:"lot_square_feet,omitzero"`
	House []geo.Point   `json:"house"`
	More  [][]geo.Point `json:"garages_and_sheds,omitempty"`
	// Turn is how far the plan is turned clockwise on a map with north up.
	Turn float64  `json:"plan_turned_clockwise_from_north"`
	Why  string   `json:"does_not_fit,omitzero"`
	Left []string `json:"left_out,omitempty"`
	Road bool     `json:"on_a_street,omitzero"`
}

// View is from where a home is drawn.
type View struct {
	From   string    `json:"from"`
	Level  string    `json:"level,omitzero"`
	North  bool      `json:"north,omitzero"`
	At     geo.Point `json:"at,omitzero"`
	Toward geo.Point `json:"toward,omitzero"`
	Up     float64   `json:"up,omitzero"`
	Lens   float64   `json:"lens,omitzero"`
}

// Sketch is the drawing. Scale is how many dots a foot is, Grid how many feet lie between two lines on the ground.
type Sketch struct {
	PNG   []byte  `json:"png"`
	Scale float64 `json:"scale"`
	Grid  int     `json:"grid"`
}

// Good is something for a home that costs money.
type Good struct {
	ID    string   `json:"id"`
	Name  string   `json:"name"`
	Price int      `json:"price"`
	Kinds []string `json:"kinds"`
	Wide  float64  `json:"only_from_feet_wide,omitzero"`
	Owned int      `json:"they_own"`
	Came  int      `json:"came_with_this_home,omitzero"`
	There int      `json:"in_this_home,omitzero"`
}

// Spot is a place that an address may mean.
type Spot struct {
	Name  string     `json:"name"`
	Near  string     `json:"near,omitzero"`
	At    geo.LatLon `json:"at"`
	Exact bool       `json:"exact,omitzero"`
}

// Looking is a spot on a street, and the home of an admin whose plan it is told on, turned so many quarters. Within is in feet. Only: the
// house without its yard.
type Looking struct {
	At       geo.LatLon `json:"at"`
	Home     string     `json:"home"`
	Quarters int        `json:"quarters"`
	Only     bool       `json:"house_only"`
	Within   float64    `json:"within"`
}

// Around is a street as it is told to the AI of an admin. It never says whose a lot is.
type Around struct {
	At   geo.LatLon `json:"at"`
	Plan string     `json:"measured_on"`
	// Turn, Why and Left are for the plan of a home: how far it is turned, and how it would stand there.
	Turn    float64  `json:"plan_turned_clockwise_from_north,omitzero"`
	Why     string   `json:"does_not_fit,omitzero"`
	Left    []string `json:"left_out,omitempty"`
	Lots    []Ground `json:"lots"`
	Fences  []Line   `json:"fences"`
	Streets []Road   `json:"streets"`
}

// Ground is one lot. At is a spot on it, to name it by.
type Ground struct {
	At        geo.LatLon  `json:"at"`
	Is        string      `json:"is"` // free, claimed or not for homes
	Outline   []geo.Point `json:"outline"`
	Feet      int         `json:"square_feet"`
	Buildings []Block     `json:"on_the_map,omitempty"`
	Home      *Standing   `json:"home,omitzero"`
}

// Block is a building as the map has it.
type Block struct {
	Outline []geo.Point `json:"outline"`
	Kind    string      `json:"kind"`
	Floors  float64     `json:"floors,omitzero"`
	High    float64     `json:"feet_high,omitzero"`
}

// Standing is a home that somebody drew. It only has a name if Exoverse put it there.
type Standing struct {
	ID      string      `json:"id,omitzero"`
	Name    string      `json:"name,omitzero"`
	Only    bool        `json:"house_only,omitzero"`
	Outline []geo.Point `json:"outline"`
}

// Line is a fence, a wall or a hedge. Lot is the number of the lot whose home has it, counted from 0.
type Line struct {
	Path []geo.Point `json:"path"`
	Kind string      `json:"kind"`
	Of   string      `json:"of,omitzero"`
	High float64     `json:"feet_high,omitzero"`
	From string      `json:"from"`
	Lot  *int        `json:"lot,omitzero"`
}

// Road is a street.
type Road struct {
	Name string      `json:"name,omitzero"`
	Kind string      `json:"kind"`
	Wide float64     `json:"feet_wide"`
	Line []geo.Point `json:"line"`
}

// Stood is a home that was put on a free lot.
type Stood struct {
	ID   string   `json:"id"`
	Turn float64  `json:"plan_turned_clockwise_from_north"`
	Left []string `json:"left_out,omitempty"`
}

// Which are the lots or models that are asked for: those of one player, the one with that id, or all of them, a page at a time.
type Which struct {
	Who  string `json:"who,omitzero"`
	ID   string `json:"id,omitzero"`
	Skip int    `json:"skip,omitzero"`
	Most int    `json:"most"`
}

// Taken is a spot that isn't free, for the console: somebody claimed the lot, or a home stands there. Only whoever runs this world gets to
// see one.
type Taken struct {
	// ID is that of the lot, or of the home if nobody claimed the lot.
	ID string `json:"id"`
	// Who is nobody where Exoverse put a home.
	Who     string     `json:"who,omitzero"`
	Name    string     `json:"name,omitzero"`
	Since   int64      `json:"since"`
	At      geo.LatLon `json:"at"`
	Address string     `json:"address,omitzero"` // as far as the map knows it
	Town    string     `json:"town,omitzero"`
	// Lot and House are in feet from At, with north up. Where nobody claimed one there is only the house.
	Lot  []geo.Point `json:"lot,omitempty"`
	Feet int         `json:"square_feet,omitzero"`
	Home *OnLot      `json:"home,omitzero"`
	// Barred are the homes of theirs that an admin took off the street.
	Barred []Barred `json:"barred,omitempty"`
}

// Barred is a home that nobody can live in until an admin lets them, and why, if that was said.
type Barred struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Why  string `json:"why,omitzero"`
}

// Lived is a home that somebody lives in, and who.
type Lived struct {
	Home string `json:"home"`
	Who  string `json:"who"`
}

// OnLot is the home that stands on one.
type OnLot struct {
	ID      string      `json:"id"`
	Name    string      `json:"name"`
	Made    Made        `json:"made"`
	Outline []geo.Point `json:"outline"`
	// Model is the 3D model around it, if it has one, and State whether the street sees it.
	Model string `json:"model,omitzero"`
	State string `json:"state,omitzero"`
}

// Model is a 3D model that somebody brought. State is waiting, in or out.
type Model struct {
	ID    string     `json:"id"`
	State string     `json:"state"`
	Who   string     `json:"who,omitzero"`
	By    string     `json:"by,omitzero"`
	Came  int64      `json:"came"`
	Faces int        `json:"faces"`
	Bytes int        `json:"bytes"`
	Size  [3]float64 `json:"size"` // in feet: wide, high and deep
	// Until is how long one that is out can come back. After that, or without it, its file is gone.
	Until int64 `json:"until,omitzero"`
	// Home is what it stands or stood around, unless nothing has it any more, and Lot where that is, unless it is still a draft.
	Home   string `json:"home,omitzero"`
	Lot    string `json:"lot,omitzero"`
	Credit Credit `json:"credit"`
}

// Work is something that Exoverse stands somewhere for everybody: a landmark, a capitol, a building that was drawn from photos, or one
// that was added. State is new where a model stands in the place of ours, away where nothing does, and nothing as the release has it.
type Work struct {
	ID    string      `json:"id"`
	Kind  string      `json:"kind"`
	Name  string      `json:"name"`
	Near  string      `json:"near,omitzero"`
	At    *geo.LatLon `json:"at,omitzero"`
	Turn  float64     `json:"turn,omitzero"`
	State string      `json:"state,omitzero"`
	// Stays: the story goes inside of it, so it can't be changed.
	Stays bool `json:"stays,omitzero"`
	// Draw is what the game draws it from, if that is a file.
	Draw   jsontext.Value `json:"draw,omitzero"`
	Model  string         `json:"model,omitzero"`
	Faces  int            `json:"faces,omitzero"`
	Bytes  int            `json:"bytes,omitzero"`
	Size   [3]float64     `json:"size,omitzero"`
	Credit Credit         `json:"credit,omitzero"`
	By     string         `json:"by,omitzero"`
	Since  int64          `json:"since,omitzero"`
}

// Putting is a model on its way to one of them, or to a spot of its own if there is no id. Without a model only the rest of it changes.
type Putting struct {
	By     string      `json:"by"`
	ID     string      `json:"id,omitzero"`
	Name   string      `json:"name,omitzero"`
	At     *geo.LatLon `json:"at,omitzero"`
	Turn   float64     `json:"turn,omitzero"`
	GLB    []byte      `json:"glb,omitzero"`
	Credit Credit      `json:"credit"`
}

// Brought is a building that a player brought for everybody. State is waiting, in, or back with what an admin says to it. Work is what it
// goes by once it stands there, for as long as it does.
type Brought struct {
	ID     string     `json:"id"`
	State  string     `json:"state"`
	Who    string     `json:"who,omitzero"`
	By     string     `json:"by,omitzero"`
	Name   string     `json:"name"`
	Near   string     `json:"near,omitzero"`
	At     geo.LatLon `json:"at"`
	Turn   float64    `json:"turn"`
	Model  string     `json:"model,omitzero"`
	Faces  int        `json:"faces,omitzero"`
	Bytes  int        `json:"bytes,omitzero"`
	Size   [3]float64 `json:"size,omitzero"`
	Credit Credit     `json:"credit"`
	Came   int64      `json:"came"`
	Why    string     `json:"why,omitzero"`
	Work   string     `json:"work,omitzero"`
	// Before counts what of theirs was let in, and sent back.
	Before [2]int `json:"before"`
}

type (
	answering struct {
		By  string `json:"by"`
		ID  string `json:"id"`
		In  bool   `json:"in"`
		Why string `json:"why,omitzero"`
	}
	deciding struct {
		By string `json:"by"`
		ID string `json:"id"`
		In bool   `json:"in"`
	}
	judging struct {
		By    string `json:"by"`
		ID    string `json:"id"`
		State string `json:"state"`
	}
	barring struct {
		By   string `json:"by"`
		Home string `json:"home"`
		Why  string `json:"why"`
	}
	owning struct {
		What string `json:"what"`
		Who  string `json:"who"`
	}
	two struct {
		A string `json:"a"`
		B string `json:"b"`
	}
	building struct {
		Who  string         `json:"who"`
		ID   string         `json:"id"`
		Seen string         `json:"seen"`
		Home jsontext.Value `json:"home"`
		App  string         `json:"app"`
		Own  bool           `json:"own"`
	}
	looking struct {
		Who  string `json:"who"`
		ID   string `json:"id"`
		View View   `json:"view"`
	}
	offering struct {
		Who string `json:"who"`
		ID  string `json:"id"`
		Say string `json:"say"`
	}
	seeking struct {
		Who  *accounts.Account `json:"who"`
		What string            `json:"what"`
	}
	standing struct {
		Who  *accounts.Account `json:"who"`
		On   Looking           `json:"on"`
		View View              `json:"view"`
	}
	buying struct {
		Who *accounts.Account `json:"who"`
		Own map[string]int    `json:"own"`
		Pay int               `json:"pay"`
	}
)

var (
	lies      = calls.Reading[string, *Lie]("homes.lies")
	homeOf    = calls.Reading[*accounts.Account, *Home]("homes.home_of")
	lives     = calls.Reading[string, *Lives]("homes.lives")
	askedBy   = calls.Reading[string, []Asker]("homes.asked_by")
	hasHome   = calls.Reading[string, bool]("homes.has_home")
	owns      = calls.Reading[owning, bool]("homes.owns")
	mates     = calls.Reading[calls.None, []Mate]("homes.mates")
	lotsOf    = calls.Reading[string, int]("homes.lots_of")
	livesWith = calls.Reading[string, string]("homes.lives_with")
	everybody = calls.Reading[string, []string]("homes.everybody")
	hasRoom   = calls.Reading[string, calls.None]("homes.has_room")
	states    = calls.Reading[string, jsontext.Value]("homes.states")
	join      = calls.Again[two, calls.None]("homes.join")
	parted    = calls.Again[two, calls.None]("homes.parted")
	houses    = calls.Reading[string, []House]("homes.houses")
	house     = calls.Reading[owning, *File]("homes.house").Within(20 * time.Second)
	plot      = calls.Reading[owning, *Plot]("homes.plot").Within(20 * time.Second)
	sketched  = calls.Reading[looking, *Sketch]("homes.sketch").Within(30 * time.Second)
	shop      = calls.Reading[owning, []Good]("homes.shop")
	whole     = calls.Reading[owning, jsontext.Value]("homes.whole_house").Within(20 * time.Second)
	save      = calls.Once[building, *Saved]("homes.save").Within(30 * time.Second)
	offer     = calls.Again[offering, calls.None]("homes.offer").Within(20 * time.Second)
	found     = calls.Reading[seeking, []Spot]("homes.find_address").Within(30 * time.Second)
	street    = calls.Reading[standing, *Around]("homes.street").Within(60 * time.Second)
	streets   = calls.Reading[standing, *Sketch]("homes.sketch_street").Within(60 * time.Second)
	putOn     = calls.Once[standing, *Stood]("homes.put_on_lot").Within(60 * time.Second)
	takeOff   = calls.Once[seeking, calls.None]("homes.take_off_lot")
	taken     = calls.Reading[Which, []Taken]("homes.taken").Within(20 * time.Second)
	planned   = calls.Reading[string, jsontext.Value]("homes.plan").Within(20 * time.Second)
	models    = calls.Reading[Which, []Model]("homes.models")
	modelFile = calls.Reading[string, []byte]("homes.model").Within(30 * time.Second)
	decide    = calls.Once[judging, calls.None]("homes.decide")
	works     = calls.Reading[calls.None, []Work]("homes.works")
	putWork   = calls.Once[Putting, string]("homes.put_work").Within(30 * time.Second)
	showWork  = calls.Once[deciding, calls.None]("homes.show_work")
	brought   = calls.Reading[Which, []Brought]("homes.brought")
	answered  = calls.Once[answering, calls.None]("homes.answer_brought").Within(20 * time.Second)
	livedOn   = calls.Reading[geo.LatLon, Lived]("homes.lived_on").Within(30 * time.Second)
	bar       = calls.Once[barring, calls.None]("homes.bar").Within(30 * time.Second)
	unbar     = calls.Once[deciding, calls.None]("homes.unbar")
	// how many to own, so that asking twice buys once
	buy = calls.Again[buying, calls.None]("homes.buy")
)

// Answers is what the domain has to know and do.
type Answers interface {
	Lies(ctx context.Context, who string) (*Lie, error)
	HomeOf(ctx context.Context, who *accounts.Account) (*Home, error)
	Lives(ctx context.Context, who string) (*Lives, error)
	AskedBy(ctx context.Context, who string) ([]Asker, error)
	HasHome(ctx context.Context, who string) (bool, error)
	Owns(ctx context.Context, plot, who string) (bool, error)
	Mates(ctx context.Context) ([]Mate, error)
	LotsOf(ctx context.Context, who string) (int, error)
	LivesWith(ctx context.Context, who string) (string, error)
	Everybody(ctx context.Context, owner string) ([]string, error)
	HasRoom(ctx context.Context, owner string) error
	MoveInWith(ctx context.Context, who, owner string) error
	Parted(ctx context.Context, a, b string) error
	HousesOf(ctx context.Context, who string) ([]House, error)
	WholeHouse(ctx context.Context, who, id string) (jsontext.Value, error)
	HouseOf(ctx context.Context, who, id string) (*File, error)
	SaveHouse(ctx context.Context, who, id, seen string, file jsontext.Value, app string, own bool) (*Saved, error)
	PlotOf(ctx context.Context, who, id string) (*Plot, error)
	SketchOf(ctx context.Context, who, id string, v View) (*Sketch, error)
	OfferHouse(ctx context.Context, who, id, note string) error
	ShopOf(ctx context.Context, who, id string) ([]Good, error)
	BuyFor(ctx context.Context, who *accounts.Account, own map[string]int, pay int) error
	FindAddress(ctx context.Context, who *accounts.Account, text string) ([]Spot, error)
	StreetAt(ctx context.Context, who *accounts.Account, q Looking) (*Around, error)
	SketchStreet(ctx context.Context, who *accounts.Account, q Looking, v View) (*Sketch, error)
	PutOnLot(ctx context.Context, who *accounts.Account, q Looking) (*Stood, error)
	TakeOffLot(ctx context.Context, who *accounts.Account, id string) error
	Taken(ctx context.Context, q Which) ([]Taken, error)
	PlanOn(ctx context.Context, home string) (jsontext.Value, error)
	Models(ctx context.Context, q Which) ([]Model, error)
	ModelFile(ctx context.Context, id string) ([]byte, error)
	Decide(ctx context.Context, by, id, state string) error
	Works(ctx context.Context) ([]Work, error)
	PutWork(ctx context.Context, p Putting) (string, error)
	ShowWork(ctx context.Context, by, id string, show bool) error
	Brought(ctx context.Context, q Which) ([]Brought, error)
	AnswerBrought(ctx context.Context, by, id string, in bool, why string) error
	LivedOn(ctx context.Context, at geo.LatLon) (Lived, error)
	Bar(ctx context.Context, by, home, why string) error
	Unbar(ctx context.Context, by, home string) error
	Meeting(ctx context.Context, t geo.Tile) (*Meeting, error)
	Shared(ctx context.Context, who string) (*Shared, error)
}

// Answer has the domain answer. now: what every device in somebody's home does, which another package of the domain knows.
func Answer(d *calls.Desk, s Answers, now func(ctx context.Context, who string) (jsontext.Value, error)) {
	done := func(err error) (calls.None, error) { return calls.None{}, err }
	calls.Answer(d, lies, s.Lies)
	calls.Answer(d, homeOf, s.HomeOf)
	calls.Answer(d, lives, s.Lives)
	calls.Answer(d, askedBy, s.AskedBy)
	calls.Answer(d, hasHome, s.HasHome)
	calls.Answer(d, owns, func(ctx context.Context, in owning) (bool, error) { return s.Owns(ctx, in.What, in.Who) })
	calls.Answer(d, mates, func(ctx context.Context, _ calls.None) ([]Mate, error) { return s.Mates(ctx) })
	calls.Answer(d, lotsOf, s.LotsOf)
	calls.Answer(d, livesWith, s.LivesWith)
	calls.Answer(d, everybody, s.Everybody)
	calls.Answer(d, hasRoom, func(ctx context.Context, owner string) (calls.None, error) { return done(s.HasRoom(ctx, owner)) })
	calls.Answer(d, states, now)
	calls.Answer(d, join, func(ctx context.Context, in two) (calls.None, error) { return done(s.MoveInWith(ctx, in.A, in.B)) })
	calls.Answer(d, parted, func(ctx context.Context, in two) (calls.None, error) { return done(s.Parted(ctx, in.A, in.B)) })
	calls.Answer(d, houses, s.HousesOf)
	calls.Answer(d, house, func(ctx context.Context, in owning) (*File, error) { return s.HouseOf(ctx, in.Who, in.What) })
	calls.Answer(d, save, func(ctx context.Context, in building) (*Saved, error) {
		return s.SaveHouse(ctx, in.Who, in.ID, in.Seen, in.Home, in.App, in.Own)
	})
	calls.Answer(d, plot, func(ctx context.Context, in owning) (*Plot, error) { return s.PlotOf(ctx, in.Who, in.What) })
	calls.Answer(d, sketched, func(ctx context.Context, in looking) (*Sketch, error) { return s.SketchOf(ctx, in.Who, in.ID, in.View) })
	calls.Answer(d, offer, func(ctx context.Context, in offering) (calls.None, error) {
		return done(s.OfferHouse(ctx, in.Who, in.ID, in.Say))
	})
	calls.Answer(d, shop, func(ctx context.Context, in owning) ([]Good, error) { return s.ShopOf(ctx, in.Who, in.What) })
	calls.Answer(d, buy, func(ctx context.Context, in buying) (calls.None, error) {
		return done(s.BuyFor(ctx, in.Who, in.Own, in.Pay))
	})
	calls.Answer(d, found, func(ctx context.Context, in seeking) ([]Spot, error) { return s.FindAddress(ctx, in.Who, in.What) })
	calls.Answer(d, street, func(ctx context.Context, in standing) (*Around, error) { return s.StreetAt(ctx, in.Who, in.On) })
	calls.Answer(d, streets, func(ctx context.Context, in standing) (*Sketch, error) {
		return s.SketchStreet(ctx, in.Who, in.On, in.View)
	})
	calls.Answer(d, putOn, func(ctx context.Context, in standing) (*Stood, error) { return s.PutOnLot(ctx, in.Who, in.On) })
	calls.Answer(d, takeOff, func(ctx context.Context, in seeking) (calls.None, error) {
		return done(s.TakeOffLot(ctx, in.Who, in.What))
	})
	calls.Answer(d, taken, s.Taken)
	calls.Answer(d, planned, s.PlanOn)
	calls.Answer(d, models, s.Models)
	calls.Answer(d, modelFile, s.ModelFile)
	calls.Answer(d, decide, func(ctx context.Context, in judging) (calls.None, error) {
		return done(s.Decide(ctx, in.By, in.ID, in.State))
	})
	calls.Answer(d, works, func(ctx context.Context, _ calls.None) ([]Work, error) { return s.Works(ctx) })
	calls.Answer(d, putWork, s.PutWork)
	calls.Answer(d, showWork, func(ctx context.Context, in deciding) (calls.None, error) {
		return done(s.ShowWork(ctx, in.By, in.ID, in.In))
	})
	calls.Answer(d, brought, s.Brought)
	calls.Answer(d, answered, func(ctx context.Context, in answering) (calls.None, error) {
		return done(s.AnswerBrought(ctx, in.By, in.ID, in.In, in.Why))
	})
	calls.Answer(d, livedOn, s.LivedOn)
	calls.Answer(d, meeting, s.Meeting)
	calls.Answer(d, shared, s.Shared)
	calls.Answer(d, bar, func(ctx context.Context, in barring) (calls.None, error) {
		return done(s.Bar(ctx, in.By, in.Home, in.Why))
	})
	calls.Answer(d, unbar, func(ctx context.Context, in deciding) (calls.None, error) { return done(s.Unbar(ctx, in.By, in.ID)) })
	calls.Answer(d, whole, func(ctx context.Context, in owning) (jsontext.Value, error) {
		return s.WholeHouse(ctx, in.Who, in.What)
	})
}

// Client asks the domain.
type Client struct{ to calls.Way }

func NewClient(to calls.Way) *Client { return &Client{to} }

// Lies is how the home of somebody lies, or nil if they have none.
func (c *Client) Lies(ctx context.Context, who string) (*Lie, error) {
	return calls.Ask(ctx, c.to, lies, who)
}

// HomeOf is where somebody lives, as it is told to whoever asks.
func (c *Client) HomeOf(ctx context.Context, who *accounts.Account) (*Home, error) {
	return calls.Ask(ctx, c.to, homeOf, who)
}

// Lives says how somebody lives, or nil while they have no home.
func (c *Client) Lives(ctx context.Context, who string) (*Lives, error) {
	return calls.Ask(ctx, c.to, lives, who)
}

// AskedBy are those who wait for somebody to say whether they move in.
func (c *Client) AskedBy(ctx context.Context, who string) ([]Asker, error) {
	return calls.Ask(ctx, c.to, askedBy, who)
}

// HasHome says whether somebody has a home, and Owns whether a lot is somebody's.
func (c *Client) HasHome(ctx context.Context, who string) (bool, error) {
	return calls.Ask(ctx, c.to, hasHome, who)
}
func (c *Client) Owns(ctx context.Context, plot, who string) (bool, error) {
	return calls.Ask(ctx, c.to, owns, owning{plot, who})
}

// Mates are all the housemates there are, whoever has lived there longest first.
func (c *Client) Mates(ctx context.Context) ([]Mate, error) {
	return calls.Ask(ctx, c.to, mates, calls.None{})
}

// LotsOf is how many lots somebody holds: one, or none.
func (c *Client) LotsOf(ctx context.Context, who string) (int, error) {
	return calls.Ask(ctx, c.to, lotsOf, who)
}

// Household is everybody who lives where somebody lives.
func (c *Client) Household(ctx context.Context, who string) ([]string, error) {
	owner, err := calls.Ask(ctx, c.to, livesWith, who)
	if err != nil {
		return nil, err
	}
	return calls.Ask(ctx, c.to, everybody, owner)
}

// HasRoom refuses if nobody can move in with somebody, and Join has somebody do that.
func (c *Client) HasRoom(ctx context.Context, owner string) error {
	return calls.Do(ctx, c.to, hasRoom, owner)
}
func (c *Client) Join(ctx context.Context, who, owner string) error {
	return calls.Do(ctx, c.to, join, two{who, owner})
}

// Parted is for two who are friends no more: they give back each other's keys.
func (c *Client) Parted(ctx context.Context, a, b string) error {
	return calls.Do(ctx, c.to, parted, two{a, b})
}

// States is what every device in somebody's home does now.
func (c *Client) States(ctx context.Context, who string) (jsontext.Value, error) {
	return calls.Ask(ctx, c.to, states, who)
}

// Houses are all the homes somebody has, House is all of one of them, and Save writes it anew, or begins one if there is no id. Nothing of
// that shows in the world before they say so themselves.
func (c *Client) Houses(ctx context.Context, who string) ([]House, error) {
	return calls.Ask(ctx, c.to, houses, who)
}
func (c *Client) House(ctx context.Context, who, id string) (*File, error) {
	return calls.Ask(ctx, c.to, house, owning{id, who})
}
func (c *Client) Save(ctx context.Context, who, id, seen string, home jsontext.Value, app string, own bool) (*Saved, error) {
	return calls.Ask(ctx, c.to, save, building{who, id, seen, home, app, own})
}

// Plot is the land under a home, without an id that of the one they live in. Sketch is a drawing of it.
func (c *Client) Plot(ctx context.Context, who, id string) (*Plot, error) {
	return calls.Ask(ctx, c.to, plot, owning{id, who})
}
func (c *Client) Sketch(ctx context.Context, who, id string, v View) (*Sketch, error) {
	return calls.Ask(ctx, c.to, sketched, looking{who, id, v})
}

// Offer has the game ask them whether they want to walk around in it.
func (c *Client) Offer(ctx context.Context, who, id, say string) error {
	return calls.Do(ctx, c.to, offer, offering{who, id, say})
}

// Shop is what costs money, and Buy has them own so many of each.
func (c *Client) Shop(ctx context.Context, who, id string) ([]Good, error) {
	return calls.Ask(ctx, c.to, shop, owning{id, who})
}
func (c *Client) Buy(ctx context.Context, who *accounts.Account, own map[string]int, pay int) error {
	return calls.Do(ctx, c.to, buy, buying{who, own, pay})
}

// Find, Street, SketchStreet, PutOnLot and TakeOffLot are for admins: homes that Exoverse puts on lots nobody has claimed.
func (c *Client) Find(ctx context.Context, who *accounts.Account, address string) ([]Spot, error) {
	return calls.Ask(ctx, c.to, found, seeking{who, address})
}
func (c *Client) Street(ctx context.Context, who *accounts.Account, on Looking) (*Around, error) {
	return calls.Ask(ctx, c.to, street, standing{Who: who, On: on})
}
func (c *Client) SketchStreet(ctx context.Context, who *accounts.Account, on Looking, v View) (*Sketch, error) {
	return calls.Ask(ctx, c.to, streets, standing{who, on, v})
}
func (c *Client) PutOnLot(ctx context.Context, who *accounts.Account, on Looking) (*Stood, error) {
	return calls.Ask(ctx, c.to, putOn, standing{Who: who, On: on})
}
func (c *Client) TakeOffLot(ctx context.Context, who *accounts.Account, id string) error {
	return calls.Do(ctx, c.to, takeOff, seeking{who, id})
}

// Taken, PlanOn, Models, ModelFile and Decide are for the console: the lots that aren't free, the newest first; the plan of a home that
// stands on one; the 3D models that somebody brought, those first that nobody has looked at; one of them, as GLB; and whether the street sees it.
// One that isn't let in is taken out of every home that has it, for good.
func (c *Client) Taken(ctx context.Context, q Which) ([]Taken, error) {
	return calls.Ask(ctx, c.to, taken, q)
}
func (c *Client) PlanOn(ctx context.Context, home string) (jsontext.Value, error) {
	return calls.Ask(ctx, c.to, planned, home)
}
func (c *Client) Models(ctx context.Context, q Which) ([]Model, error) {
	return calls.Ask(ctx, c.to, models, q)
}
func (c *Client) ModelFile(ctx context.Context, id string) ([]byte, error) {
	return calls.Ask(ctx, c.to, modelFile, id)
}
func (c *Client) Decide(ctx context.Context, by, id, state string) error {
	return calls.Do(ctx, c.to, decide, judging{by, id, state})
}

// Works is all that Exoverse stands somewhere for everybody. PutWork stands a model there and says what it goes by. ShowWork puts one away,
// or has it stand there again as the release has it. What was added goes for good.
func (c *Client) Works(ctx context.Context) ([]Work, error) {
	return calls.Ask(ctx, c.to, works, calls.None{})
}
func (c *Client) PutWork(ctx context.Context, p Putting) (string, error) {
	return calls.Ask(ctx, c.to, putWork, p)
}
func (c *Client) ShowWork(ctx context.Context, by, id string, show bool) error {
	return calls.Do(ctx, c.to, showWork, deciding{by, id, show})
}

// Brought are the buildings that players brought for everybody: first those that wait, the oldest first, and then the newest of the others.
// AnswerBrought lets one in, or sends it back with a word about why.
func (c *Client) Brought(ctx context.Context, q Which) ([]Brought, error) {
	return calls.Ask(ctx, c.to, brought, q)
}
func (c *Client) AnswerBrought(ctx context.Context, by, id string, in bool, why string) error {
	return calls.Do(ctx, c.to, answered, answering{by, id, in, why})
}

// LivedOn is the home that somebody lives in on the lot at a spot. Bar takes one off the street: a starter home stands there instead, and
// nobody can live in the other one until Unbar.
func (c *Client) LivedOn(ctx context.Context, at geo.LatLon) (Lived, error) {
	return calls.Ask(ctx, c.to, livedOn, at)
}
func (c *Client) Bar(ctx context.Context, by, home, why string) error {
	return calls.Do(ctx, c.to, bar, barring{by, home, why})
}
func (c *Client) Unbar(ctx context.Context, by, home string) error {
	return calls.Do(ctx, c.to, unbar, deciding{By: by, ID: home})
}

// WholeHouse is everything there is about one of them, for whoever it belongs to: its file, what it was before, and its furniture.
func (c *Client) WholeHouse(ctx context.Context, who, id string) (jsontext.Value, error) {
	return calls.Ask(ctx, c.to, whole, owning{id, who})
}
