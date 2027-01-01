package config

import (
	"strings"
	"testing"
)

func TestLettersComeFromTheServerItself(t *testing.T) {
	for public, want := range map[string]string{"https://play.example.com": "noreply@play.example.com", "http://192.0.2.7:3000": "noreply@localhost", "": "noreply@localhost"} {
		t.Setenv("PUBLIC_URL", public)
		t.Setenv("MAIL_FROM", "") // what compose hands on when nobody said anything
		if c, err := Load(); err != nil || !strings.Contains(c.MailFrom, "<"+want+">") {
			t.Errorf("at %q they are from %q: %v", public, c.MailFrom, err)
		}
	}
	t.Setenv("MAIL_FROM", "Ada <ada@example.com>")
	if c, err := Load(); err != nil || c.MailFrom != "Ada <ada@example.com>" {
		t.Errorf("%q: %v", c.MailFrom, err)
	}
}

func TestTheNameAndTheWebsite(t *testing.T) {
	for name, wrong := range map[string]bool{"": false, "  Ada's place ": false, strings.Repeat("ü", 40): false, strings.Repeat("a", 41): true, "two\nlines": true} {
		t.Setenv("EXOVERSE_NAME", name)
		if c, err := Load(); (err != nil) != wrong || name == "" && c.Name != "Exoverse" || strings.HasPrefix(c.Name, " ") {
			t.Errorf("%q became %q: %v", name, c.Name, err)
		}
	}
	t.Setenv("EXOVERSE_NAME", "")
	for site, wrong := range map[string]bool{"": false, "none": false, "https://example.com": false, "example.com": true, "javascript:alert(1)": true} {
		t.Setenv("SITE_URL", site)
		if _, err := Load(); (err != nil) != wrong {
			t.Errorf("SITE_URL %q: %v", site, err)
		}
	}
	t.Setenv("SITE_URL", "")
	t.Setenv("EXOVERSE_MAX_PLAYERS", "-1")
	if _, err := Load(); err == nil {
		t.Error("fewer than nobody can play")
	}
}

func TestAppsCanHaveAnAddressOfTheirOwn(t *testing.T) {
	for _, c := range []struct {
		public, mcp string
		wrong       bool
	}{
		{"", "", false},
		{"https://play.example.com", "https://MCP.example.com/", false},
		{"", "https://mcp.example.com", true},
		{"https://play.example.com", "https://play.example.com", true},
		{"https://play.example.com", "https://mcp.example.com/mcp", true},
		{"https://play.example.com", "mcp.example.com", true},
	} {
		t.Setenv("PUBLIC_URL", c.public)
		t.Setenv("MCP_URL", c.mcp)
		if got, err := Load(); (err != nil) != c.wrong || !c.wrong && c.mcp != "" && got.MCPURL != "https://mcp.example.com" {
			t.Errorf("%+v: %q, %v", c, got.MCPURL, err)
		}
	}
}
