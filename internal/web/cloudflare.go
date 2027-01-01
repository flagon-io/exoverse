package web

import (
	"net/http"
	"net/netip"
)

// HeadCloudflare is where Cloudflare says who asked it.
const HeadCloudflare = "Cf-Connecting-Ip"

// cloudflare is where Cloudflare asks from, as of December 2026: https://www.cloudflare.com/ips. If it grows, whoever comes by way of a new
// one counts as one person together with everybody else who does, and nothing worse.
var cloudflare = nets(
	"173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18", "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20",
	"197.234.240.0/22", "198.41.128.0/17", "162.158.0.0/15", "104.16.0.0/13", "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
	"2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32", "2405:8100::/32", "2a06:98c0::/29", "2c0f:f248::/32",
)

func nets(all ...string) []netip.Prefix {
	out := make([]netip.Prefix, len(all))
	for i, a := range all {
		out[i] = netip.MustParsePrefix(a)
	}
	return out
}

// BehindCloudflare is who asks, if it was Cloudflare that did on somebody's behalf, and from otherwise. The server can be reached around
// Cloudflare as well, where anybody can write that header, so it only counts coming from there.
func BehindCloudflare(r *http.Request, from string) string {
	at, err := netip.ParseAddr(from)
	if err != nil {
		return from
	}
	at = at.Unmap()
	for _, n := range cloudflare {
		if n.Contains(at) {
			if who, err := netip.ParseAddr(r.Header.Get(HeadCloudflare)); err == nil {
				return who.String()
			}
			return from
		}
	}
	return from
}
