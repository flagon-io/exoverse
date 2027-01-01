package accounts

import (
	"testing"
	"time"
)

func TestWhatADateOfBirthComesDownTo(t *testing.T) {
	now := time.Date(2030, 3, 10, 18, 0, 0, 0, time.UTC) // everywhere on earth it is the 10th or later
	for _, c := range []struct {
		born, until string
		young, bad  bool
	}{
		{born: "1990-05-17"},
		{born: "2012-03-10"},                      // 18 today
		{born: "2012-03-11", until: "2030-04-01"}, // tomorrow
		{born: "2012-12-31", until: "2031-01-01"},
		{born: "2012-02-29"}, // 18 on March 1, as there is no 29th that year
		{born: "2013-02-01", until: "2031-03-01"},
		{born: "2017-03-10", until: "2035-04-01"}, // 13 today
		{born: "2017-03-11", young: true},
		{born: "2030-03-09", young: true},
		{born: "2030-03-12", bad: true},
		{born: "1905-01-01", bad: true},
		{born: "2001-02-30", bad: true},
		{born: "", bad: true},
		{born: "17", bad: true},
	} {
		until, young, err := aged(c.born, now)
		got := ""
		if until != nil {
			got = until.Format(time.DateOnly)
		}
		if got != c.until || young != c.young || (err != nil) != c.bad {
			t.Errorf("%s: until %q, too young %v, %v", c.born, got, young, err)
		}
	}
	// where it is still yesterday nobody is a day older yet
	if _, young, _ := aged("2017-03-10", time.Date(2030, 3, 10, 9, 0, 0, 0, time.UTC)); !young {
		t.Error("somebody was let in a day early")
	}
}
