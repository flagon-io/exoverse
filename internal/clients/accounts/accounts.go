// Package accounts is how the other domains know the players: who asks, what somebody is called, and where they live. The domain itself
// may be in the same program or elsewhere.
package accounts

import (
	"context"
	"encoding/json/jsontext"
	"log/slog"
	"net"
	"net/http"
	"slices"
	"time"

	"github.com/flagon-io/exoverse/internal/calls"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// House is where somebody lives who has a house that their world is laid out from: everybody, once they have said where they live.
const House = "house"

// Cookie is what a browser that is in has.
const Cookie = "house"

// Account is a player. Host: runs this world. Admin: looks after it as well; use Runs, since the host does that anyway. Home: House, or the
// id of a lot of theirs. Aged: they have said when they were born, and nobody plays before that. Until: when somebody under 18 isn't any more.
// Both are for the server alone.
type Account struct {
	ID    string         `json:"id"`
	Name  string         `json:"name"`
	Looks jsontext.Value `json:"looks"`
	Host  bool           `json:"host"`
	Home  *string        `json:"home"`
	Admin bool           `json:"admin"`
	Aged  bool           `json:"aged"`
	Until *time.Time     `json:"until,omitzero"`
	// Renew: their password doesn't count any more, and they can do nothing before they have chosen another.
	Renew bool `json:"renew,omitzero"`
}

// Runs says whether somebody looks after this world: its host, or an admin.
func (a *Account) Runs() bool { return a.Host || a.Admin }

// Minor says whether somebody is under 18. Whoever hasn't said how old they are counts as one.
func (a *Account) Minor() bool { return !a.Aged || a.Until != nil && time.Now().Before(*a.Until) }

// Session is a browser that is in.
type Session struct {
	ID      string
	Name    string
	Account string
	Created time.Time
	Seen    time.Time
}

// Player is whoever asks for something, and the browser they do it with.
type Player struct {
	Account
	Session Session
}

// Thing is something that a player carries from one device to the next, and when it became so, in milliseconds.
type Thing struct {
	Value jsontext.Value `json:"value"`
	At    float64        `json:"at"`
}
type Kept map[string]Thing

// local is what is told from one's own front door, and means nothing at another one.
var local = []string{"house:places", "house:garden", "house:ship", "house:insides", "house:walker"}

// Local says whether something is that, and Around is all of it that somebody carries.
func Local(key string) bool { return slices.Contains(local, key) }
func (k Kept) Around() Kept {
	out := Kept{}
	for key, t := range k {
		if Local(key) {
			out[key] = t
		}
	}
	return out
}

// Link is an address with a code in it, and the same to scan.
type Link struct {
	URL string `json:"url"`
	SVG string `json:"svg"`
}

// Used is an invitation that was used up: whose home it led into, and until when it would have been good.
type Used struct {
	Of    string    `json:"of"`
	Until time.Time `json:"until"`
}

// Waits is a letter to whoever runs this world: how many buildings wait for them, and how many models around homes, what the first of them
// look like, and the page of the console that has them.
type Waits struct {
	Buildings int       `json:"buildings"`
	Homes     int       `json:"homes"`
	Shown     []Exhibit `json:"shown"`
	Path      string    `json:"path"`
}

// Exhibit is one thing in a letter: a picture, and what there is to say about it.
type Exhibit struct {
	Name    string      `json:"name"`
	Picture []byte      `json:"picture"`
	Facts   [][2]string `json:"facts"`
}

type (
	homed struct {
		ID   string  `json:"id"`
		Home *string `json:"home"`
	}
	// around is what lies around somebody's front door from now on, in the place of what they had there.
	around struct {
		ID   string `json:"id"`
		Kept Kept   `json:"kept"`
	}
	invites struct {
		Of   string `json:"of"`
		Good int64  `json:"good"` // milliseconds, as all of them here
	}
	shows struct {
		Origin string `json:"origin"`
		Code   string `json:"code"`
	}
	tries struct {
		What string `json:"what"`
		Who  string `json:"who"`
		Most int    `json:"most"`
		In   int64  `json:"in"`
	}
	// noted is a line of the admins' log. Whom it was about may be nobody.
	noted struct {
		By   string  `json:"by"`
		Did  string  `json:"did"`
		Whom *string `json:"whom,omitzero"`
		Note string  `json:"note"`
	}
	reuse struct {
		Code string `json:"code"`
		Used Used   `json:"used"`
	}
)

var (
	who         = calls.Reading[string, *Player]("accounts.who")
	get         = calls.Reading[string, *Account]("accounts.get")
	host        = calls.Reading[calls.None, *Account]("accounts.host")
	awaited     = calls.Reading[calls.None, bool]("accounts.awaited")
	names       = calls.Reading[calls.None, map[string]string]("accounts.names")
	kept        = calls.Reading[string, Kept]("accounts.kept")
	friends     = calls.Reading[string, []string]("accounts.friends")
	apart       = calls.Reading[string, []string]("accounts.apart")
	sits        = calls.Reading[string, Seat]("accounts.seat")
	invitations = calls.Reading[string, int]("accounts.invitations")
	shown       = calls.Reading[shows, []Link]("accounts.shown")
	setHome     = calls.Again[homed, calls.None]("accounts.set_home")
	resettle    = calls.Again[around, calls.None]("accounts.resettle")
	uninvite    = calls.Again[string, calls.None]("accounts.uninvite")
	invite      = calls.Once[invites, string]("accounts.invite_home")
	use         = calls.Once[string, Used]("accounts.use_invitation")
	unuse       = calls.Again[reuse, calls.None]("accounts.unuse_invitation")
	slowly      = calls.Once[tries, calls.None]("accounts.slowly")
	waits       = calls.Once[Waits, calls.None]("accounts.tell_admins").Within(20 * time.Second)
	note        = calls.Once[noted, calls.None]("accounts.note")
)

// Answers is what the domain has to know.
type Answers interface {
	// ByCookie takes the hash of a cookie, and never the cookie.
	ByCookie(ctx context.Context, hash string) (*Player, error)
	Get(ctx context.Context, id string) (*Account, error)
	Host(ctx context.Context) (*Account, error)
	Names(ctx context.Context) (map[string]string, error)
	Awaited(ctx context.Context) (bool, error)
	Kept(ctx context.Context, id string) (Kept, error)
	Invitations(ctx context.Context, of string) (int, error)
	ShownAt(ctx context.Context, origin, code string) ([]Link, error)
	SetHome(ctx context.Context, id string, home *string) error
	Resettle(ctx context.Context, id string, around Kept) error
	Uninvite(ctx context.Context, of string) error
	InviteHome(ctx context.Context, good time.Duration, of string) (string, error)
	UseInvitation(ctx context.Context, code string) (Used, error)
	UnuseInvitation(ctx context.Context, code string, u Used) error
	Slowly(ctx context.Context, what, who string, most int, in time.Duration) error
	TellAdmins(ctx context.Context, w Waits) error
	NoteOf(ctx context.Context, by, did string, whom *string, note string) error
}

// Together is who has to do with whom, which is kept by another package of the same domain.
type Together interface {
	Friends(ctx context.Context, who string) ([]string, error)
	Apart(ctx context.Context, who string) ([]string, error)
	Seat(ctx context.Context, who string) (Seat, error)
}

// Seat is which party somebody is in, if any, and whether they lead it.
type Seat struct {
	Party string `json:"party,omitzero"`
	Lead  bool   `json:"lead,omitzero"`
}

// Answer has the domain answer.
func Answer(d *calls.Desk, s Answers) {
	done := func(err error) (calls.None, error) { return calls.None{}, err }
	calls.Answer(d, who, s.ByCookie)
	calls.Answer(d, get, s.Get)
	calls.Answer(d, host, func(ctx context.Context, _ calls.None) (*Account, error) { return s.Host(ctx) })
	calls.Answer(d, names, func(ctx context.Context, _ calls.None) (map[string]string, error) { return s.Names(ctx) })
	calls.Answer(d, awaited, func(ctx context.Context, _ calls.None) (bool, error) { return s.Awaited(ctx) })
	calls.Answer(d, kept, s.Kept)
	calls.Answer(d, invitations, s.Invitations)
	calls.Answer(d, shown, func(ctx context.Context, in shows) ([]Link, error) { return s.ShownAt(ctx, in.Origin, in.Code) })
	calls.Answer(d, setHome, func(ctx context.Context, in homed) (calls.None, error) { return done(s.SetHome(ctx, in.ID, in.Home)) })
	calls.Answer(d, resettle, func(ctx context.Context, in around) (calls.None, error) { return done(s.Resettle(ctx, in.ID, in.Kept)) })
	calls.Answer(d, uninvite, func(ctx context.Context, of string) (calls.None, error) { return done(s.Uninvite(ctx, of)) })
	calls.Answer(d, invite, func(ctx context.Context, in invites) (string, error) {
		return s.InviteHome(ctx, time.Duration(in.Good)*time.Millisecond, in.Of)
	})
	calls.Answer(d, use, s.UseInvitation)
	calls.Answer(d, note, func(ctx context.Context, in noted) (calls.None, error) {
		return done(s.NoteOf(ctx, in.By, in.Did, in.Whom, in.Note))
	})
	calls.Answer(d, waits, func(ctx context.Context, in Waits) (calls.None, error) { return done(s.TellAdmins(ctx, in)) })
	calls.Answer(d, unuse, func(ctx context.Context, in reuse) (calls.None, error) {
		return done(s.UnuseInvitation(ctx, in.Code, in.Used))
	})
	calls.Answer(d, slowly, func(ctx context.Context, in tries) (calls.None, error) {
		return done(s.Slowly(ctx, in.What, in.Who, in.Most, time.Duration(in.In)*time.Millisecond))
	})
}

// AnswerTogether is the same for who has to do with whom.
func AnswerTogether(d *calls.Desk, s Together) {
	calls.Answer(d, friends, s.Friends)
	calls.Answer(d, apart, s.Apart)
	calls.Answer(d, sits, s.Seat)
}

// Client asks the domain.
type Client struct {
	to  calls.Way
	log *slog.Logger
	// dev is while the game is being worked on, and header is where a proxy says who asks.
	dev    bool
	header string
}

func NewClient(to calls.Way, dev bool, header string, log *slog.Logger) *Client {
	return &Client{to, log, dev, header}
}

// God says whether somebody may have everything at once: whoever looks after this world, and anybody while the game is being worked on.
func (c *Client) God(a *Account) bool { return a.Runs() || c.dev }

// Get is somebody, or nil.
func (c *Client) Get(ctx context.Context, id string) (*Account, error) {
	return calls.Ask(ctx, c.to, get, id)
}

// Note writes a line into the admins' log: what one of them did, and to whom if that was about somebody.
func (c *Client) Note(ctx context.Context, by, did string, whom *string, why string) error {
	_, err := calls.Ask(ctx, c.to, note, noted{By: by, Did: did, Whom: whom, Note: why})
	return err
}

// TellAdmins writes to everybody who looks after this world that something waits for them.
func (c *Client) TellAdmins(ctx context.Context, w Waits) error {
	return calls.Do(ctx, c.to, waits, w)
}

// Host is whoever runs this world, or nil as long as there is nobody.
func (c *Client) Host(ctx context.Context) (*Account, error) {
	return calls.Ask(ctx, c.to, host, calls.None{})
}

// Names is what everybody is called, by their ids.
func (c *Client) Names(ctx context.Context) (map[string]string, error) {
	return calls.Ask(ctx, c.to, names, calls.None{})
}

// Awaited says whether this world still waits for its first player.
func (c *Client) Awaited(ctx context.Context) (bool, error) {
	return calls.Ask(ctx, c.to, awaited, calls.None{})
}

// Kept is what somebody carries.
func (c *Client) Kept(ctx context.Context, id string) (Kept, error) {
	return calls.Ask(ctx, c.to, kept, id)
}

// Friends are those of somebody, and Apart everybody whom they blocked, and who blocked them.
func (c *Client) Friends(ctx context.Context, who string) ([]string, error) {
	return calls.Ask(ctx, c.to, friends, who)
}
func (c *Client) Apart(ctx context.Context, who string) ([]string, error) {
	return calls.Ask(ctx, c.to, apart, who)
}

// Seat is where somebody is in a party.
func (c *Client) Seat(ctx context.Context, who string) (Seat, error) {
	return calls.Ask(ctx, c.to, sits, who)
}

// SetHome says where somebody lives from now on.
func (c *Client) SetHome(ctx context.Context, id string, home *string) error {
	return calls.Do(ctx, c.to, setHome, homed{id, home})
}

// Resettle is for somebody whose front door is another one from now on: what they had around it is gone, and this is there instead.
func (c *Client) Resettle(ctx context.Context, id string, to Kept) error {
	return calls.Do(ctx, c.to, resettle, around{id, to})
}

// InviteHome makes the code of a link that leads into the home of a player. Invitations is how many such links are out, and Uninvite ends
// them all.
func (c *Client) InviteHome(ctx context.Context, good time.Duration, of string) (string, error) {
	return calls.Ask(ctx, c.to, invite, invites{of, good.Milliseconds()})
}
func (c *Client) Invitations(ctx context.Context, of string) (int, error) {
	return calls.Ask(ctx, c.to, invitations, of)
}
func (c *Client) Uninvite(ctx context.Context, of string) error {
	return calls.Do(ctx, c.to, uninvite, of)
}

// UseInvitation says whose home a link leads into. It works once. UnuseInvitation gives it back, if nothing came of it.
func (c *Client) UseInvitation(ctx context.Context, code string) (Used, error) {
	return calls.Ask(ctx, c.to, use, code)
}
func (c *Client) UnuseInvitation(ctx context.Context, code string, u Used) error {
	return calls.Do(ctx, c.to, unuse, reuse{code, u})
}

// Shown is the link of a code, at every address this server may have.
func (c *Client) Shown(r *http.Request, code string) ([]Link, error) {
	return calls.Ask(r.Context(), c.to, shown, shows{web.Origin(r).String(), code})
}

// Slowly refuses what somebody has tried too often.
func (c *Client) Slowly(ctx context.Context, what, who string, most int, in time.Duration) error {
	return calls.Do(ctx, c.to, slowly, tries{what, who, most, in.Milliseconds()})
}

// From is the address that somebody asks from. Behind a proxy it is in the header that the settings name, and in no other: anybody can
// write one. Cloudflare in front of that proxy is looked through.
func (c *Client) From(r *http.Request) string {
	if c.header != "" {
		if at := r.Header.Get(c.header); at != "" {
			return web.BehindCloudflare(r, at)
		}
	}
	host, _, _ := net.SplitHostPort(r.RemoteAddr)
	return web.BehindCloudflare(r, host)
}

// ---------- who asks ----------

// Who is behind a request, or nil.
func (c *Client) Who(ctx context.Context, r *http.Request) (*Player, error) {
	k, err := r.Cookie(Cookie)
	if err != nil || k.Value == "" {
		return nil, nil
	}
	return calls.Ask(ctx, c.to, who, secret.Hash(k.Value))
}

// Handler is something only a player can ask for.
type Handler func(w http.ResponseWriter, r *http.Request, me *Player) error

// API lets only paired browsers in, and only from our own pages.
func (c *Client) API(do Handler) http.Handler {
	return c.Early(func(w http.ResponseWriter, r *http.Request, me *Player) error {
		if !me.Aged {
			return errUnasked
		}
		return do(w, r, me)
	})
}

var errUnasked = web.Refuse(http.StatusForbidden, "Say when you were born first")

// Early is the same for the little that somebody can do who hasn't said yet when they were born: say so, look at who they are, and leave.
func (c *Client) Early(do Handler) http.Handler {
	return c.First(func(w http.ResponseWriter, r *http.Request, me *Player) error {
		if me.Renew {
			return errRenew
		}
		return do(w, r, me)
	})
}

var errRenew = web.Refuse(http.StatusForbidden, "Choose a new password first")

// First is for the even less that somebody can do whose password doesn't count any more: choose another, hear that they have to, and sign
// out.
func (c *Client) First(do Handler) http.Handler {
	return web.Handle(c.log, func(w http.ResponseWriter, r *http.Request) error {
		me, err := c.Who(r.Context(), r)
		if err != nil {
			return err
		}
		if me == nil {
			return web.Refuse(http.StatusUnauthorized, "Sign in first")
		}
		if r.Method != http.MethodGet && r.Method != http.MethodHead && web.Foreign(r) {
			return web.Refuse(http.StatusForbidden, "Asked from another site")
		}
		return do(w, r.WithContext(calls.As(r.Context(), me.ID)), me)
	})
}

// HostAPI is the same for what is the host's alone: the place on the map, follow-ups, webhooks.
func (c *Client) HostAPI(do Handler) http.Handler {
	return c.API(func(w http.ResponseWriter, r *http.Request, me *Player) error {
		if !me.Host {
			return web.Refuse(http.StatusForbidden, "Only the host of this world can do that")
		}
		return do(w, r, me)
	})
}

// As says who asks for what comes next, and Asking is who that is, or nothing.
func As(ctx context.Context, id string) context.Context { return calls.As(ctx, id) }
func Asking(ctx context.Context) string                 { return calls.Asking(ctx) }
