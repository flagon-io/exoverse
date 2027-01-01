// Package guide is what the site shows about the game and its files, for programs that read it as well.
package guide

import _ "embed"

// HomeFile describes the open format of a home.
//
//go:embed home-file.md
var HomeFile string
