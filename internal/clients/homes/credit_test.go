package homes

import (
	"slices"
	"strings"
	"testing"
)

func TestCreditLacks(t *testing.T) {
	for name, c := range map[string]struct {
		in   Credit
		want string
	}{
		"nothing said":            {Credit{}, "credit.by"},
		"own, for oneself":        {Credit{By: "Ada", License: "Not for others"}, ""},
		"own, without a license":  {Credit{By: "Ada"}, "credit.license"},
		"somebody else's":         {Credit{What: "A castle", By: "Ben", At: "https://example.org/castle", License: "CC BY-SA 4.0"}, ""},
		"from nowhere":            {Credit{What: "A castle", By: "Ben", License: "CC BY 4.0"}, "credit.at"},
		"asked its author":        {Credit{What: "A castle", By: "Ben", License: "With permission"}, ""},
		"not for money":           {Credit{What: "A castle", By: "Ben", At: "https://example.org", License: "CC BY-NC 4.0"}, "credit.license"},
		"kept back by a stranger": {Credit{What: "A castle", By: "Ben", At: "https://example.org", License: "Not for others"}, "credit.license"},
		"a script for a page":     {Credit{What: "A castle", By: "Ben", At: "javascript:alert(1)", License: "CC BY 4.0"}, "credit.at"},
		"a name in the address":   {Credit{What: "A castle", By: "Ben", At: "https://a:b@example.org", License: "CC BY 4.0"}, "credit.at"},
	} {
		if got := c.in.Lacks(); (c.want == "") != (got == "") || !strings.HasPrefix(got, c.want) {
			t.Errorf("%s: %q, want %q", name, got, c.want)
		}
	}
}

func TestCreditUsed(t *testing.T) {
	c := Credit{}.Used("Claude Code (exoverse)").Used("Claude Code").Used("ChatGPT").Used(" ")
	if want := []string{"Claude Code", "ChatGPT", "an AI"}; !slices.Equal(c.With, want) {
		t.Errorf("got %q, want %q", c.With, want)
	}
	if c = c.Used(strings.Repeat("ä", 90)); len([]rune(c.With[3])) != 24 {
		t.Errorf("a name of %d letters", len([]rune(c.With[3])))
	}
	if c = c.Used("One more"); len(c.With) != 4 {
		t.Errorf("%d programs", len(c.With))
	}
}

func TestCreditOutside(t *testing.T) {
	if c := (Credit{By: "Ada Lovelace", License: "CC BY 4.0", Changed: "the attic", With: []string{"Claude"}}).Outside(); c.By != "" || c.License != "" || c.Changed != "" || len(c.With) != 1 {
		t.Errorf("a stranger hears %+v", c)
	}
	if c := (Credit{What: "A castle", By: "Ben"}).Outside(); c.By != "Ben" {
		t.Error("the author of a castle is missing")
	}
}
