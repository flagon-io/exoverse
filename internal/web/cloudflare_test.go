package web

import (
	"net/http/httptest"
	"testing"
)

func TestOnlyCloudflareSaysWhoAskedIt(t *testing.T) {
	for _, c := range []struct{ from, says, want string }{
		{"172.70.1.2", "203.0.113.7", "203.0.113.7"},
		{"::ffff:172.70.1.2", "203.0.113.7", "203.0.113.7"},
		{"2a06:98c0::1", "2001:db8::7", "2001:db8::7"},
		{"198.51.100.4", "203.0.113.7", "198.51.100.4"}, // around it, with a header made up
		{"172.70.1.2", "", "172.70.1.2"},
		{"172.70.1.2", "nobody", "172.70.1.2"},
		{"", "203.0.113.7", ""},
	} {
		r := httptest.NewRequest("GET", "/", nil)
		r.Header.Set(HeadCloudflare, c.says)
		if got := BehindCloudflare(r, c.from); got != c.want {
			t.Errorf("%s says %q: %q, want %q", c.from, c.says, got, c.want)
		}
	}
}
