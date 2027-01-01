// Package story is what the other domains may know and do about how far somebody is, and their money.
package story

import (
	"context"
	"slices"

	"github.com/flagon-io/exoverse/internal/calls"
	"github.com/flagon-io/exoverse/internal/clients/accounts"
)

// Grown is how far somebody is: the gear they have made, and the quests that are behind them.
type Grown struct {
	Kit    []string `json:"kit"`
	Quests []string `json:"quests"`
}

func (g Grown) Has(gear string) bool   { return slices.Contains(g.Kit, gear) }
func (g Grown) Past(quest string) bool { return slices.Contains(g.Quests, quest) }

// Hatch is where the way to the lab is at somebody's home, on its plan, for those whom they show it to. Up: on a wall.
type Hatch struct {
	X    float64 `json:"x"`
	Y    float64 `json:"y"`
	Z    float64 `json:"z"`
	Turn float64 `json:"turn"`
	Up   bool    `json:"up,omitzero"`
}

// Card is what anybody may know of how far somebody is: when they reached each step of an achievement, what they call themselves, and their
// numbers, by the names in the content.
type Card struct {
	Won     map[string][]int64 `json:"won"` // in seconds
	Title   string             `json:"title"`
	Numbers map[string]Number  `json:"numbers"`
}

// Number is one by which players are compared: how much, in which place that is, and how many players have any.
type Number struct {
	N     int64 `json:"n"`
	Place int   `json:"place"`
	Of    int   `json:"of"`
}

// Ranked is somebody on the list of the best.
type Ranked struct {
	Account string `json:"account"`
	N       int64  `json:"n"`
	Place   int    `json:"place"`
}

type (
	ranking struct {
		Stat    string   `json:"stat"`
		Without []string `json:"without"`
		Most    int      `json:"most"`
	}
	jumping struct {
		Who   string `json:"who"`
		Do    string `json:"do"`
		Kind  string `json:"kind"`
		Which string `json:"which"`
	}
	pays struct {
		ID      string `json:"id"`
		Account string `json:"account"`
		Change  int    `json:"change"`
	}
	paid struct {
		Had int  `json:"had"`
		OK  bool `json:"ok"`
	}
	dug struct {
		Who  string `json:"who"`
		Home string `json:"home"`
	}
	told struct {
		Story accounts.Thing `json:"story"`
		OK    bool           `json:"ok"`
	}
)

var (
	grown  = calls.Reading[string, Grown]("story.grown")
	card   = calls.Reading[string, Card]("story.card")
	best   = calls.Reading[ranking, []Ranked]("story.best")
	cash   = calls.Reading[string, int]("story.cash")
	hatch  = calls.Reading[dug, *Hatch]("story.hatch")
	tells  = calls.Reading[string, told]("story.told")
	jump   = calls.Again[jumping, string]("story.jump")
	stands = calls.Reading[string, string]("story.stands")
	pay    = calls.Again[pays, paid]("story.pay")
	undo   = calls.Again[pays, calls.None]("story.undo")
)

// Answers is what the domain has to know and do.
type Answers interface {
	Grown(ctx context.Context, who string) (Grown, error)
	Card(ctx context.Context, who string) (Card, error)
	Best(ctx context.Context, stat string, without []string, most int) ([]Ranked, error)
	Cash(ctx context.Context, who string) (int, error)
	HatchOf(ctx context.Context, who, home string) (*Hatch, error)
	Told(ctx context.Context, who string) (accounts.Thing, bool, error)
	Jump(ctx context.Context, who, do, kind, which string) (string, error)
	Stands(ctx context.Context, who string) (string, error)
	Pay(ctx context.Context, id, account string, change int) (had int, ok bool, err error)
	Undo(ctx context.Context, id, account string) error
}

// Answer has the domain answer.
func Answer(d *calls.Desk, s Answers) {
	calls.Answer(d, grown, s.Grown)
	calls.Answer(d, card, s.Card)
	calls.Answer(d, best, func(ctx context.Context, in ranking) ([]Ranked, error) {
		return s.Best(ctx, in.Stat, in.Without, in.Most)
	})
	calls.Answer(d, cash, s.Cash)
	calls.Answer(d, hatch, func(ctx context.Context, in dug) (*Hatch, error) { return s.HatchOf(ctx, in.Who, in.Home) })
	calls.Answer(d, tells, func(ctx context.Context, who string) (told, error) {
		t, ok, err := s.Told(ctx, who)
		return told{t, ok}, err
	})
	calls.Answer(d, jump, func(ctx context.Context, in jumping) (string, error) {
		return s.Jump(ctx, in.Who, in.Do, in.Kind, in.Which)
	})
	calls.Answer(d, stands, s.Stands)
	calls.Answer(d, pay, func(ctx context.Context, in pays) (paid, error) {
		had, ok, err := s.Pay(ctx, in.ID, in.Account, in.Change)
		return paid{had, ok}, err
	})
	calls.Answer(d, undo, func(ctx context.Context, in pays) (calls.None, error) {
		return calls.None{}, s.Undo(ctx, in.ID, in.Account)
	})
}

// Client asks the domain.
type Client struct{ to calls.Way }

func NewClient(to calls.Way) *Client { return &Client{to} }

// Grown is how far somebody is.
func (c *Client) Grown(ctx context.Context, who string) (Grown, error) {
	return calls.Ask(ctx, c.to, grown, who)
}

// Card is what anybody may know of how far somebody is.
func (c *Client) Card(ctx context.Context, who string) (Card, error) {
	return calls.Ask(ctx, c.to, card, who)
}

// Best is who has the most of something, the best first, leaving out whoever shouldn't be on that list.
func (c *Client) Best(ctx context.Context, stat string, without []string, most int) ([]Ranked, error) {
	return calls.Ask(ctx, c.to, best, ranking{stat, without, most})
}

// Cash is how much money somebody has.
func (c *Client) Cash(ctx context.Context, who string) (int, error) {
	return calls.Ask(ctx, c.to, cash, who)
}

// HatchOf is where somebody has put the way down in one of their homes, by its lot. nil where there is none.
func (c *Client) HatchOf(ctx context.Context, who, home string) (*Hatch, error) {
	return calls.Ask(ctx, c.to, hatch, dug{who, home})
}

// Told is a story the way it goes along with what else somebody carries; false for whoever has done nothing yet.
func (c *Client) Told(ctx context.Context, who string) (accounts.Thing, bool, error) {
	t, err := calls.Ask(ctx, c.to, tells, who)
	return t.Story, t.OK, err
}

// Jump puts a story somewhere else, for whoever looks after this world: do is start, done or undone, kind episode or chapter, which its
// number or name. It says where that is, and Stands where somebody is.
func (c *Client) Jump(ctx context.Context, who, do, kind, which string) (string, error) {
	return calls.Ask(ctx, c.to, jump, jumping{who, do, kind, which})
}
func (c *Client) Stands(ctx context.Context, who string) (string, error) {
	return calls.Ask(ctx, c.to, stands, who)
}

// Pay gives somebody money, or takes it if there is less than nothing to give. It says how much they had, and whether that was enough. The
// same id is paid once.
func (c *Client) Pay(ctx context.Context, id, account string, change int) (had int, ok bool, err error) {
	out, err := calls.Ask(ctx, c.to, pay, pays{id, account, change})
	return out.Had, out.OK, err
}

// Undo gives back what was taken by that id. If it hasn't come yet, it never will.
func (c *Client) Undo(ctx context.Context, id, account string) error {
	return calls.Do(ctx, c.to, undo, pays{ID: id, Account: account})
}
