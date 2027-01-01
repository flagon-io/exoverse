package social

import (
	"context"
	"net/http"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/flagon-io/exoverse/internal/accounts"
	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/web"
)

// Command is something that can be typed instead of a line. The table of them is the help as well.
type Command struct {
	Name string   `json:"name"`
	Also []string `json:"also,omitzero"`
	Args string   `json:"args,omitzero"`
	Say  string   `json:"say"`
	// Whom: it begins with a username, which a page can help to complete.
	Whom  bool `json:"whom,omitzero"`
	Admin bool `json:"admin,omitzero"`

	do func(ctx context.Context, me *accounts.Account, rest string) (Answer, error)
}

// told is an answer with nothing but something to read.
func told(err error, say ...string) (Answer, error) {
	if err != nil {
		return Answer{}, err
	}
	return Answer{Say: say}, nil
}

// table is every command there is, in the order in which /help names them.
func (s *Service) table() []Command {
	// to is a command to somebody, by their username
	to := func(do func(ctx context.Context, me, a *accounts.Account, rest string) (Answer, error)) func(context.Context, *accounts.Account, string) (Answer, error) {
		return func(ctx context.Context, me *accounts.Account, rest string) (Answer, error) {
			if rest == "" {
				return Answer{}, web.Refuse(http.StatusBadRequest, "Who? Write a username after it")
			}
			a, rest, err := s.who.Named(ctx, rest)
			if err != nil {
				return Answer{}, err
			}
			if a == nil {
				return Answer{}, web.Refuse(http.StatusNotFound, "Nobody here is called %s", strings.Fields(rest)[0])
			}
			if a.ID == me.ID {
				return Answer{}, web.Refuse(http.StatusUnprocessableEntity, "That is you")
			}
			return do(ctx, me, a, rest)
		}
	}
	return []Command{
		{Name: "help", Args: "[command]", Say: "What there is", do: s.help},
		{Name: "near", Also: []string{"n", "say", "s"}, Args: "text", Say: "Say something to whoever is near", do: func(ctx context.Context, me *accounts.Account, rest string) (Answer, error) {
			return s.say(ctx, me, near, nil, rest)
		}},
		{Name: "friends", Also: []string{"f"}, Args: "text", Say: "Say something to your friends and housemates", do: func(ctx context.Context, me *accounts.Account, rest string) (Answer, error) {
			return s.say(ctx, me, friends, nil, rest)
		}},
		{Name: "party", Also: []string{"p"}, Args: "text", Say: "Say something to your party", do: func(ctx context.Context, me *accounts.Account, rest string) (Answer, error) {
			return s.say(ctx, me, party, nil, rest)
		}},
		{Name: "invite", Also: []string{"inv"}, Args: "username", Say: "Ask somebody into your party", Whom: true, do: to(func(ctx context.Context, me, a *accounts.Account, _ string) (Answer, error) {
			return told(s.Ask(ctx, me, a.ID), "You asked "+a.Name)
		})},
		{Name: "join", Say: "Go into the party that asked you last", do: func(ctx context.Context, me *accounts.Account, _ string) (Answer, error) {
			return told(s.Join(ctx, me, ""), "You are in the party. /p talks to it, /leave gets you out")
		}},
		{Name: "leave", Say: "Leave your party", do: func(ctx context.Context, me *accounts.Account, _ string) (Answer, error) {
			return told(s.Leave(ctx, me), "You are in no party any more")
		}},
		{Name: "drop", Also: []string{"uninvite"}, Args: "username", Say: "Take somebody out of the party you lead, or take back that you asked them", Whom: true, do: to(func(ctx context.Context, me, a *accounts.Account, _ string) (Answer, error) {
			return told(s.Drop(ctx, me, a.ID), "Done")
		})},
		{Name: "whisper", Also: []string{"w", "tell", "t", "msg"}, Args: "username text", Say: "Say something to one player", Whom: true, do: to(func(ctx context.Context, me, a *accounts.Account, rest string) (Answer, error) {
			return s.say(ctx, me, whisper, a, rest)
		})},
		{Name: "reply", Also: []string{"r"}, Args: "text", Say: "Answer the last whisper", do: s.reply},
		{Name: "who", Say: "Which of your friends play, and who is near", do: s.whoIsThere},
		{Name: "friend", Also: []string{"add"}, Args: "username", Say: "Ask somebody to be your friend, or say yes to them", Whom: true, do: to(func(ctx context.Context, me, a *accounts.Account, _ string) (Answer, error) {
			now, err := s.Befriend(ctx, me, a.ID)
			if now {
				return told(err, "You and "+a.Name+" are friends now")
			}
			return told(err, "You asked "+a.Name)
		})},
		{Name: "unfriend", Also: []string{"remove"}, Args: "username", Say: "Be friends no more, or say no", Whom: true, do: to(func(ctx context.Context, me, a *accounts.Account, _ string) (Answer, error) {
			return told(s.Unfriend(ctx, me, a.ID), "Done. "+a.Name+" isn’t told")
		})},
		{Name: "visit", Args: "username", Say: "Go to the home of a friend", Whom: true, do: to(func(ctx context.Context, me, a *accounts.Account, _ string) (Answer, error) {
			circle, err := s.circle(ctx, me.ID)
			if err != nil {
				return Answer{}, err
			}
			if !slices.Contains(circle, a.ID) {
				return Answer{}, web.Refuse(http.StatusForbidden, "You can only visit friends")
			}
			return Answer{Do: "visit", Who: a.ID}, nil
		})},
		{Name: "block", Also: []string{"ignore"}, Args: "username", Say: "Neither see nor hear somebody, nor they you", Whom: true, do: to(func(ctx context.Context, me, a *accounts.Account, _ string) (Answer, error) {
			return told(s.Block(ctx, me, a.ID), "You and "+a.Name+" have nothing to do with each other any more. /unblock takes it back")
		})},
		{Name: "unblock", Args: "username", Say: "Take that back", Whom: true, do: to(func(ctx context.Context, me, a *accounts.Account, _ string) (Answer, error) {
			return told(s.Unblock(ctx, me, a.ID), a.Name+" is no longer blocked")
		})},
		{Name: "report", Args: "username why", Say: "Tell the admins about somebody. They get the last lines you heard from them", Whom: true, do: to(func(ctx context.Context, me, a *accounts.Account, rest string) (Answer, error) {
			return told(s.Report(ctx, me, a.ID, rest), "The admins will read it. /block "+a.Name+" keeps them away from you")
		})},
		{Name: "god", Args: "on|off", Say: "Everything built, everything owned, nothing in the way", Admin: true, do: s.god},
		{Name: "episode", Also: []string{"ep"}, Args: "[username] start|done|undone number|name", Say: "Begin an episode, put it behind you, or open it again, with all that it gives", Whom: true, Admin: true, do: s.jump("episode")},
		{Name: "chapter", Also: []string{"act"}, Args: "[username] start|done|undone number|name", Say: "The same for a whole chapter", Whom: true, Admin: true, do: s.jump("chapter")},
		{Name: "story", Args: "[username]", Say: "Where somebody is in the story", Whom: true, Admin: true, do: func(ctx context.Context, me *accounts.Account, rest string) (Answer, error) {
			a, _, err := s.meant(ctx, me, rest)
			if err != nil {
				return Answer{}, err
			}
			at, err := s.do.Stands(ctx, a.ID)
			return told(err, a.Name+" "+at)
		}},
		{Name: "op", Args: "username", Say: "Make somebody an admin", Whom: true, Admin: true, do: to(func(ctx context.Context, me, a *accounts.Account, _ string) (Answer, error) {
			if err := s.who.SetAdmin(ctx, me, a, true); err != nil {
				return Answer{}, err
			}
			s.do.Changed(ctx, a.ID, me.ID)
			s.news(ctx, a.ID, me.Name+" made you an admin. /help says what that lets you do")
			return told(nil, a.Name+" is an admin now")
		})},
		{Name: "deop", Args: "username", Say: "Take that back", Whom: true, Admin: true, do: to(func(ctx context.Context, me, a *accounts.Account, _ string) (Answer, error) {
			if err := s.who.SetAdmin(ctx, me, a, false); err != nil {
				return Answer{}, err
			}
			s.do.Changed(ctx, a.ID, me.ID)
			s.news(ctx, a.ID, "You are no longer an admin")
			return told(nil, a.Name+" is no longer an admin")
		})},
		{Name: "kick", Args: "username [why]", Say: "Sign somebody out. They can come back", Whom: true, Admin: true, do: to(func(ctx context.Context, me, a *accounts.Account, rest string) (Answer, error) {
			if err := s.who.Kick(ctx, me, a.ID, rest); err != nil {
				return Answer{}, err
			}
			s.do.Out(ctx, a.ID)
			return told(nil, a.Name+" was signed out")
		})},
		{Name: "ban", Args: "username 30m|2h|7d|forever [why]", Say: "Shut somebody out", Whom: true, Admin: true, do: to(func(ctx context.Context, me, a *accounts.Account, rest string) (Answer, error) {
			first, why, _ := strings.Cut(rest, " ")
			long, ok := span(first)
			if !ok {
				return Answer{}, web.Refuse(http.StatusBadRequest, "For how long? 30m, 2h, 7d or forever, after the username")
			}
			if err := s.who.Ban(ctx, me, a.ID, why, long); err != nil {
				return Answer{}, err
			}
			s.do.Out(ctx, a.ID)
			s.do.Changed(ctx, me.ID)
			if long == 0 {
				return told(nil, a.Name+" is banned. /unban lets them in again")
			}
			return told(nil, a.Name+" is banned for "+first)
		})},
		{Name: "unban", Args: "username", Say: "Let somebody in again", Whom: true, Admin: true, do: to(func(ctx context.Context, me, a *accounts.Account, _ string) (Answer, error) {
			if err := s.who.Unban(ctx, me, a); err != nil {
				return Answer{}, err
			}
			s.do.Changed(ctx, me.ID)
			return told(nil, a.Name+" may come in again")
		})},
		{Name: "reports", Say: "What players reported", Admin: true, do: s.listReports},
		{Name: "log", Say: "What admins did", Admin: true, do: s.listLog},
	}
}

// span reads how long somebody is shut out. Nothing means for good.
func span(word string) (time.Duration, bool) {
	word = strings.ToLower(word)
	if word == "forever" {
		return 0, true
	}
	if len(word) < 2 {
		return 0, false
	}
	unit, ok := map[byte]time.Duration{'m': time.Minute, 'h': time.Hour, 'd': 24 * time.Hour, 'w': 7 * 24 * time.Hour}[word[len(word)-1]]
	n, err := strconv.Atoi(word[:len(word)-1])
	if !ok || err != nil || n < 1 || time.Duration(n) > 10*365*24*time.Hour/unit {
		return 0, false
	}
	return time.Duration(n) * unit, true
}

// may says whether somebody may use a command.
func (s *Service) may(me *accounts.Account, c *Command) bool {
	// on a server for working on the game anybody may, as long as it is about themselves
	if slices.Contains([]string{"god", "episode", "chapter", "story"}, c.Name) {
		return s.who.God(me)
	}
	return !c.Admin || me.Runs()
}

// Commands are those that somebody may use.
func (s *Service) Commands(me *accounts.Account) []Command {
	return slices.DeleteFunc(s.table(), func(c Command) bool { return !s.may(me, &c) })
}

// winks answers what somebody types who has played something before. No help says that they are there.
var winks = map[string]string{
	"42":         "Correct. Nobody wrote down the question",
	"xyzzy":      "Nothing happens",
	"plugh":      "Nothing happens, but in another color",
	"iddqd":      "That door is somewhere else. This one has an admin in front of it",
	"rosebud":    "Money doesn’t work like that here. Work does, a little",
	"motherlode": "She is in the jar, and she only eats vegetables",
	"sudo":       "You are not on that list. You are on another one now",
	"sandwich":   "Make it yourself. The bread is where it always is",
	"noclip":     "The walls have asked us not to",
}

func (s *Service) command(ctx context.Context, me *accounts.Account, line string) (Answer, error) {
	name, rest, _ := strings.Cut(line, " ")
	name, rest = strings.ToLower(name), strings.TrimSpace(rest)
	all := s.table()
	i := slices.IndexFunc(all, func(c Command) bool { return c.Name == name || slices.Contains(c.Also, name) })
	switch {
	case i < 0 && winks[name] != "":
		return told(nil, winks[name])
	case i < 0:
		return Answer{}, web.Refuse(http.StatusNotFound, "There is no /%s. /help says what there is", name)
	case !s.may(me, &all[i]):
		return Answer{}, web.Refuse(http.StatusForbidden, "Only admins can do that")
	}
	return all[i].do(ctx, me, rest)
}

// jumps are the ways to put a story somewhere else, by the words for them.
var jumps = map[string]string{"start": "start", "begin": "start", "replay": "start", "done": "done", "finish": "done", "complete": "done", "undone": "undone", "undo": "undone", "reset": "undone"}

// meant is whom a command is about: whoever is named first, or oneself.
func (s *Service) meant(ctx context.Context, me *accounts.Account, line string) (*accounts.Account, string, error) {
	first, _, _ := strings.Cut(line, " ")
	if line == "" || jumps[strings.ToLower(first)] != "" {
		return me, line, nil
	}
	a, rest, err := s.who.Named(ctx, line)
	if err != nil {
		return nil, "", err
	}
	if a == nil {
		return nil, "", web.Refuse(http.StatusNotFound, "Nobody here is called %s", first)
	}
	if a.ID != me.ID && !me.Runs() {
		return nil, "", web.Refuse(http.StatusForbidden, "Only admins can do that for somebody else")
	}
	return a, rest, nil
}

// jump is the command for an episode, or for a chapter.
func (s *Service) jump(kind string) func(context.Context, *accounts.Account, string) (Answer, error) {
	return func(ctx context.Context, me *accounts.Account, rest string) (Answer, error) {
		a, rest, err := s.meant(ctx, me, rest)
		if err != nil {
			return Answer{}, err
		}
		verb, which, _ := strings.Cut(rest, " ")
		do, which := jumps[strings.ToLower(verb)], strings.TrimSpace(which)
		if do == "" || which == "" {
			return Answer{}, web.Refuse(http.StatusBadRequest, "start, done or undone, and then which %s: its number or its name", kind)
		}
		where, err := s.do.Jump(ctx, a.ID, do, kind, which)
		if err != nil {
			return Answer{}, err
		}
		if err := s.who.Note(ctx, me, "story", a, where); err != nil {
			return Answer{}, err
		}
		s.do.Told(ctx, a.ID)
		if a.ID == me.ID {
			return told(nil, "You are "+where)
		}
		s.news(ctx, a.ID, me.Name+" moved your story. You are "+where)
		return told(nil, a.Name+" is "+where)
	}
}

func (c *Command) usage() string { return strings.TrimSpace("/" + c.Name + " " + c.Args) }

func (s *Service) help(_ context.Context, me *accounts.Account, rest string) (Answer, error) {
	want := strings.ToLower(strings.TrimPrefix(rest, "/"))
	var out []string
	for _, c := range s.Commands(me) {
		if want != "" && c.Name != want && !slices.Contains(c.Also, want) {
			continue
		}
		out = append(out, c.usage()+": "+c.Say)
		if want != "" && len(c.Also) > 0 {
			out = append(out, "Also /"+strings.Join(c.Also, ", /"))
		}
	}
	if len(out) == 0 {
		return Answer{}, web.Refuse(http.StatusNotFound, "There is no /%s. /help says what there is", want)
	}
	return Answer{Say: out}, nil
}

func (s *Service) reply(ctx context.Context, me *accounts.Account, rest string) (Answer, error) {
	last, ok, err := database.One[struct{ Account string }](ctx, s.db.Q(ctx), "SELECT account FROM social.said WHERE place = 'whisper' AND heard @> ARRAY[$1::uuid] AND account <> $1 ORDER BY id DESC LIMIT 1", me.ID)
	if err != nil {
		return Answer{}, err
	}
	if !ok {
		return Answer{}, web.Refuse(http.StatusConflict, "Nobody whispered to you today")
	}
	a, err := s.other(ctx, me, last.Account)
	if err != nil {
		return Answer{}, err
	}
	return s.say(ctx, me, whisper, a, rest)
}

func (s *Service) whoIsThere(ctx context.Context, me *accounts.Account, _ string) (Answer, error) {
	circle, err := s.circle(ctx, me.ID)
	if err != nil {
		return Answer{}, err
	}
	apart, err := s.Apart(ctx, me.ID)
	if err != nil {
		return Answer{}, err
	}
	names := s.names(ctx, "somebody")
	list := func(what, none string, ids []string) (string, error) {
		var all []string
		for _, id := range ids {
			n, err := names(id)
			if err != nil {
				return "", err
			}
			all = append(all, n)
		}
		if len(all) == 0 {
			return none, nil
		}
		slices.SortFunc(all, func(a, b string) int { return strings.Compare(strings.ToLower(a), strings.ToLower(b)) })
		return what + strings.Join(all, ", "), nil
	}
	a, err := list("Friends who play: ", "None of your friends play right now", slices.DeleteFunc(circle, func(id string) bool { return !s.do.Playing(id) }))
	if err != nil {
		return Answer{}, err
	}
	b, err := list("Near you: ", "Nobody is near", slices.DeleteFunc(s.do.Near(me.ID), func(id string) bool { return slices.Contains(apart, id) }))
	return told(err, a, b)
}

func (s *Service) god(ctx context.Context, me *accounts.Account, rest string) (Answer, error) {
	rest = strings.ToLower(rest)
	if rest != "on" && rest != "off" {
		return Answer{}, web.Refuse(http.StatusBadRequest, "On or off?")
	}
	if err := s.who.Note(ctx, me, "god", nil, rest); err != nil {
		return Answer{}, err
	}
	return Answer{Do: "god", On: new(rest == "on"), Say: []string{"God mode is " + rest}}, nil
}

func (s *Service) listReports(ctx context.Context, _ *accounts.Account, _ string) (Answer, error) {
	all, err := s.Reports(ctx)
	if err != nil {
		return Answer{}, err
	}
	if len(all) == 0 {
		return Answer{Say: []string{"Nothing is open"}}, nil
	}
	var out []string
	for i, r := range all {
		if i == 10 {
			out = append(out, strconv.Itoa(len(all)-i)+" more. All of them are on the page Friends")
			break
		}
		out = append(out, r.Who+" about "+r.Whom+": "+r.Why)
		for _, q := range r.Said {
			out = append(out, "  “"+q.Text+"”")
		}
	}
	return Answer{Say: out}, nil
}

func (s *Service) listLog(ctx context.Context, _ *accounts.Account, _ string) (Answer, error) {
	all, err := s.who.Log(ctx, nil, 15)
	if err != nil {
		return Answer{}, err
	}
	if len(all) == 0 {
		return Answer{Say: []string{"Nothing yet"}}, nil
	}
	var out []string
	for _, l := range slices.Backward(all) {
		line := time.UnixMilli(l.At).UTC().Format("Jan 2, 15:04") + "  " + l.Who + " /" + l.Did
		for _, more := range []string{l.Whom, l.Note} {
			if more != "" {
				line += " " + more
			}
		}
		out = append(out, line)
	}
	return Answer{Say: out}, nil
}
