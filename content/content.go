// Package content is what the server and the client share as files: homes, capitals, and whatever else is added by hand. README.md says how.
package content

import "embed"

// Home is a house to start with, for whoever brings none. Say is what it is like, in a few words.
type Home struct {
	ID, Name, Say string
	Plan          []byte
	// Shedless is the same without its shed, for a lot with no room behind the house.
	Shedless []byte
}

//go:embed homes/starters homes/shedless
var homes embed.FS

// Starters are the ones there are to choose from. web/play/src/rules/home/starters.ts builds them, and checks that the story finds what it
// needs in each.
var Starters = []Home{
	home("family", "Family house", "Two floors, two bedrooms, a deck"),
	home("bungalow", "Bungalow", "One floor, all on a level, and a porch"),
	home("town", "Town house", "Two floors, narrow, flat roof. Fits on a small lot"),
	home("narrow", "Narrow house", "Two floors, 16 feet wide. Fits almost anywhere"),
}

func home(id, name, say string) Home {
	read := func(folder string) []byte {
		plan, err := homes.ReadFile("homes/" + folder + "/" + id + ".json")
		if err != nil {
			panic(err) // it is built in
		}
		return plan
	}
	return Home{id, name, say, read("starters"), read("shedless")}
}

// Starter is the plan of the one that is there when nothing was chosen.
var Starter = Starters[0].Plan

// Files has the capitals, and the real buildings, in a folder for each state or country.
//
//go:embed capitals buildings
var Files embed.FS

// Places has what the map says about the places the story goes to, one file for each: see internal/maps/pack.go. `make places` writes them.
//
//go:embed places
var Places embed.FS

// Comics has every issue with its pictures. They are built in, so that no server is ever without them.
//
//go:embed comics
var Comics embed.FS

// Connect says what an AI may do for a player, and how to connect one: for the page at /mcp, the settings, the question whether to let one in,
// and what the server lets it do.
//
//go:embed connect.json
var Connect []byte

// Icon is the portal in the tab of the browser.
//
//go:embed icon.svg
var Icon []byte
