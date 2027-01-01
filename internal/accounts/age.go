package accounts

import (
	"context"
	"net/http"
	"time"

	"github.com/flagon-io/exoverse/internal/web"
)

// How old somebody is. They say when they were born, and that date is looked at once and kept nowhere. What stays is that they said it, and
// for whoever is under 18 the month in which that ends.
//
// The question is asked by itself and without a hint at what the answer is for. Whoever is too young for an account gets none: nothing they
// typed is kept or logged, only a mark in their browser that says nothing about them, so that going back and trying another date doesn't help.

const (
	youngest = 13
	grown    = 18
	oldest   = 120
)

// marked is the cookie of a browser that was told no, and markedFor is how long it stays.
const (
	marked    = "asked"
	markedFor = 24 * time.Hour
)

var (
	errTooYoung = web.Refuse(http.StatusForbidden, "We can’t make an account for you. Nothing you typed was kept")
	errNoDate   = web.About("born", web.Refuse(http.StatusUnprocessableEntity, "That is not a date somebody was born on"))
)

// aged is what a date of birth comes down to: too young for an account, or until when they are a minor. Nothing for whoever is grown up. The
// day is the one where it comes last on earth, so that nobody is a day older here than at home.
func aged(born string, now time.Time) (until *time.Time, young bool, err error) {
	b, err := time.Parse(time.DateOnly, born)
	today := now.UTC().Add(-12 * time.Hour).Truncate(24 * time.Hour)
	if err != nil || b.After(now.UTC().Add(14*time.Hour)) || b.AddDate(oldest, 0, 0).Before(today) {
		return nil, false, errNoDate
	}
	if b.AddDate(youngest, 0, 0).After(today) {
		return nil, true, nil
	}
	if b.AddDate(grown, 0, 0).After(today) {
		// never the birthday itself, only the first day of the month after it
		end := b.AddDate(grown, 0, 0)
		end = time.Date(end.Year(), end.Month()+1, 1, 0, 0, 0, 0, time.UTC)
		return &end, false, nil
	}
	return nil, false, nil
}

// ask looks at a date of birth for somebody new, and refuses whoever is too young, now and for a while.
func ask(w http.ResponseWriter, r *http.Request, born string) (until *time.Time, err error) {
	if _, err := r.Cookie(marked); err == nil {
		return nil, errTooYoung
	}
	until, young, err := aged(born, time.Now())
	if young {
		mark(w, r)
		err = errTooYoung
	}
	return until, err
}
func mark(w http.ResponseWriter, r *http.Request) {
	http.SetCookie(w, &http.Cookie{Name: marked, Value: "1", Path: "/api/", HttpOnly: true, SameSite: http.SameSiteLaxMode, MaxAge: int(markedFor.Seconds()), Secure: web.Origin(r).Scheme == "https"})
}

// Born is for somebody who has an account from before this was asked. gone: they are too young for one, and it is deleted with everything in
// it. Only the host's can't be, so that one stays shut. Once it is answered it isn't asked again.
func (s *Service) Born(ctx context.Context, w http.ResponseWriter, r *http.Request, me *Account, born string) (gone bool, err error) {
	if me.Aged {
		return false, web.Refuse(http.StatusConflict, "You have said that already")
	}
	if err := s.slowly(ctx, "born", me.ID, 10, time.Hour); err != nil {
		return false, err
	}
	// somebody else may have been told no in this browser, so nothing is deleted because of that
	if _, err := r.Cookie(marked); err == nil {
		return false, web.Refuse(http.StatusForbidden, "This can’t be answered here right now. Try again tomorrow")
	}
	until, young, err := aged(born, time.Now())
	if err != nil {
		return false, err
	}
	if !young {
		_, err = s.db.Q(ctx).Exec(ctx, "UPDATE accounts.accounts SET aged = true, minor_until = $2 WHERE id = $1 AND NOT aged", me.ID, until)
		return false, err
	}
	mark(w, r)
	if me.Host {
		if _, err := s.db.Q(ctx).Exec(ctx, "DELETE FROM accounts.sessions WHERE account = $1", me.ID); err != nil {
			return false, err
		}
		return true, s.shutApps(ctx, me.ID)
	}
	return true, s.Remove(ctx, me.ID)
}
