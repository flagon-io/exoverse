// Package live tells every open page what changed, whichever server it hangs on. Whoever has the pages hears of it over the bus.
package live

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"log/slog"

	"github.com/flagon-io/exoverse/internal/bus"
	"github.com/flagon-io/exoverse/internal/web"
)

// Subject is where on the bus.
const Subject = "live"

// What has changed, for pages that look at it again.
type What string

const (
	Everything What = "all"
	World      What = "world"
	People     What = "people" // who there is, and where they live
	About      What = "about"  // who of them plays right now
	Layouts    What = "layouts"
	Lab        What = "lab" // what somebody has put into theirs
	Followups  What = "followups"
	Outposts   What = "outposts"
	Finds      What = "finds"
	Story      What = "story"   // how far they are, or what they have, was changed by somebody else
	Offer      What = "offer"   // their AI has a home for them to look at
	Unread     What = "unread"  // their AI wants to read a home that only the game can take apart
	Brought    What = "brought" // an admin has answered to a building that they brought
)

// Event is something that happened at the house, like somebody at the door. Only the host hears of those.
type Event struct {
	Source string  `json:"source"`
	Type   string  `json:"type"`
	Text   *string `json:"text"`
	At     int64   `json:"at"`
}

// Message is what a page is told.
type Message struct {
	Kind   string         `json:"kind"`
	What   What           `json:"what,omitzero"`
	States jsontext.Value `json:"states,omitzero"`
	Event  *Event         `json:"event,omitzero"`
	Real   *bool          `json:"real,omitzero"`
	// Said is a line of the chat.
	Said jsontext.Value `json:"said,omitzero"`
	// For is whose home it is about: nobody else hears of it.
	For string `json:"for,omitzero"`
}

// Letter is a message on its way between the servers. To: for them alone, and no page is told who else got it. Nil is for everybody.
type Letter struct {
	To  []string       `json:"to,omitzero"`
	Out bool           `json:"out,omitzero"`
	Raw jsontext.Value `json:"raw"`
}

// Teller tells them.
type Teller struct {
	bus bus.Bus
	log *slog.Logger
}

func NewTeller(b bus.Bus, log *slog.Logger) *Teller { return &Teller{b, log} }

func (s *Teller) tell(ctx context.Context, m Message) { s.send(ctx, m, nil, false) }
func (s *Teller) send(ctx context.Context, m Message, to []string, out bool) {
	raw, err := json.Marshal(m)
	if err == nil {
		raw, err = json.Marshal(Letter{to, out, raw})
	}
	if err == nil {
		err = s.bus.Publish(ctx, Subject, raw)
	}
	if err != nil {
		s.log.Warn("nobody hears of a change", "kind", m.Kind, "error", web.Kind(err))
	}
}

// Changed says that some things are not what they were.
func (s *Teller) Changed(ctx context.Context, all ...What) {
	for _, w := range all {
		s.tell(ctx, Message{Kind: "changed", What: w})
	}
}

// ChangedFor is the same for some players alone, and nobody else hears that anything happened.
func (s *Teller) ChangedFor(ctx context.Context, to []string, all ...What) {
	if len(to) == 0 {
		return
	}
	for _, w := range all {
		s.send(ctx, Message{Kind: "changed", What: w}, to, false)
	}
}

// Said brings a line of the chat to whoever gets to hear it.
func (s *Teller) Said(ctx context.Context, to []string, line jsontext.Value) {
	if len(to) > 0 {
		s.send(ctx, Message{Kind: "said", Said: line}, to, false)
	}
}

// Out tells the pages of somebody that they were signed out, and closes their lines.
func (s *Teller) Out(ctx context.Context, who string) {
	s.send(ctx, Message{Kind: "out"}, []string{who}, true)
}

// States says what some devices in somebody's home do now.
func (s *Teller) States(ctx context.Context, of string, changes jsontext.Value) {
	s.tell(ctx, Message{Kind: "states", States: changes, For: of})
}

// Event says that something happened.
func (s *Teller) Event(ctx context.Context, e Event) { s.tell(ctx, Message{Kind: "event", Event: &e}) }
