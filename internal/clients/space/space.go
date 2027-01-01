// Package space is what the other domains may know about bases off the earth.
package space

import "encoding/json/jsontext"

// Outpost is a place somebody holds. X and Z: where its first thing went up, which is where one lands.
type Outpost struct {
	Site    string         `json:"site"`
	On      string         `json:"on"`
	Lat     float64        `json:"lat"`
	Lon     float64        `json:"lon"`
	Name    string         `json:"name"`
	Who     string         `json:"who"`
	Owner   string         `json:"owner"`
	X       float64        `json:"x"`
	Z       float64        `json:"z"`
	Modules jsontext.Value `json:"modules"`
}
