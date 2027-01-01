package server

import (
	"bytes"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"fmt"
	"html"
	"io/fs"
	"log/slog"
	"mime"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"path"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/klauspost/compress/gzhttp"

	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/telemetry"
	"github.com/flagon-io/exoverse/internal/web"
)

// pages is the game for the browser, and what a page of it may load and run.
type pages struct {
	http.Handler
	policy func(page []byte) string
	// apps is the address that apps use, if they have one of their own.
	apps string
}

// client is the folder that the game was built into, or its development server.
func client(from string, log *slog.Logger) (*pages, error) {
	if strings.HasPrefix(from, "http://") || strings.HasPrefix(from, "https://") {
		to, err := url.Parse(from)
		if err != nil {
			return nil, err
		}
		proxy := &httputil.ReverseProxy{
			Rewrite: func(r *httputil.ProxyRequest) {
				r.SetURL(to)
				r.Out.Host = r.In.Host
				r.SetXForwarded()
				r.Out.Header.Del("Cookie") // who somebody is stays here
			},
			FlushInterval: -1,
			ErrorHandler: func(w http.ResponseWriter, _ *http.Request, err error) {
				log.Warn("the development server doesn't answer", "at", from, "error", web.Kind(err))
				w.Header().Set("Retry-After", "2")
				http.Error(w, "The development server is still starting. Try again in a moment.", http.StatusBadGateway)
			},
		}
		return &pages{Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Security-Policy", making)
			proxy.ServeHTTP(w, r)
		}), policy: func([]byte) string { return making }}, nil
	}
	if _, err := os.Stat(path.Join(from, "index.html")); err != nil {
		return nil, fmt.Errorf("the pages aren't in %q: build them with \"make build-web\", or name the address of their development server: %w", from, err)
	}
	return &pages{Handler: built(os.DirFS(from)), policy: policy}, nil
}

// What the game's own pages may load and run: only what comes from here. The map, the textures and the sky do too, since the server fetches
// them, so no other address is in it. A picture or film that somebody is about to send is shown from a blob. Nothing makes it https: friends
// play over plain http.
const (
	ours = "default-src 'none'; img-src 'self' blob: data:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; "
	// the development server writes scripts and styles into the page, and makes functions out of text
	making = ours + "worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'unsafe-eval'"
	// Where somebody chooses a server, the others are asked what they say about themselves (web/play/src/state/servers.ts), and they can be
	// anywhere. So those two pages alone may reach other hosts, on any port, and there only the one address that says it: about.go, which nobody is asked to sign in
	// for. The browser does it and not the server, or anybody could have the server look around in the network it stands in.
	asking = "connect-src 'self' http://*:*" + aboutPath + " https://*:*" + aboutPath + ";"
	// what isn't a page of the game loads nothing
	bare = "default-src 'none'; frame-ancestors 'none'"
)

// script is one in a page, with what stands in its tag and what it says.
var script = regexp.MustCompile(`(?is)<script\b([^>]*)>(.*?)</script`)

// policy lets a page run the scripts that were written into it, each by its hash, and no other. Next writes about twenty into every page.
func policy(page []byte) string {
	var b strings.Builder
	b.WriteString(ours + "worker-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; script-src 'self'")
	seen := map[[sha256.Size]byte]bool{}
	for _, m := range script.FindAllSubmatch(page, -1) {
		sum := sha256.Sum256(m[2])
		if len(m[2]) == 0 || seen[sum] {
			continue
		}
		seen[sum] = true
		b.WriteString(" 'sha256-" + base64.StdEncoding.EncodeToString(sum[:]) + "'")
	}
	return b.String()
}

// built serves the pages the way they were written out: /login is login.html.
func built(in fs.FS) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			http.Error(w, "Nothing to send that to", http.StatusMethodNotAllowed)
			return
		}
		at := strings.Trim(path.Clean("/"+r.URL.Path), "/")
		w.Header().Set("Content-Security-Policy", policy(nil)) // a worker goes by the one that came with its script
		if strings.HasPrefix(at, "_next/static/") {
			w.Header().Set("Cache-Control", "private, max-age=31536000, immutable") // its name changes with what is in it
		} else {
			w.Header().Set("Cache-Control", "private, no-cache")
		}
		for _, name := range []string{at, at + ".html", path.Join(at, "index.html"), foldered(at)} {
			if name == "" || !fs.ValidPath(name) {
				continue
			}
			i, err := fs.Stat(in, name)
			if err != nil || i.IsDir() {
				continue
			}
			if !strings.HasSuffix(name, ".html") {
				if ready(w, r, in, name) {
					return
				}
				http.ServeFileFS(w, r, in, name)
				return
			}
			if page, err := fs.ReadFile(in, name); err == nil {
				w.Header().Set("Content-Security-Policy", policy(page))
				http.ServeContent(w, r, name, i.ModTime(), bytes.NewReader(page))
				return
			}
		}
		page, err := fs.ReadFile(in, "404.html")
		if err != nil {
			page = []byte("There is nothing here")
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Content-Security-Policy", policy(page))
		w.WriteHeader(http.StatusNotFound)
		_, _ = w.Write(page)
	})
}

// ready sends a file the way it was packed when the game was built (web/play/tools/pack.ts), if there is such a one and the browser can read it.
// That is a seventh smaller than what could be done while somebody waits, and costs nothing then. Browsers only take it over https.
func ready(w http.ResponseWriter, r *http.Request, in fs.FS, name string) bool {
	if !slices.ContainsFunc(strings.Split(r.Header.Get("Accept-Encoding"), ","), func(s string) bool { return strings.TrimSpace(s) == "br" }) {
		return false
	}
	kind := mime.TypeByExtension(path.Ext(name))
	if i, err := fs.Stat(in, name+".br"); kind == "" || err != nil || i.IsDir() {
		return false
	}
	w.Header().Set("Content-Type", kind)
	w.Header().Set("Content-Encoding", "br")
	w.Header().Add("Vary", "Accept-Encoding")
	http.ServeFileFS(w, r, in, name+".br")
	return true
}

// foldered is where a part of a page is that was built on Windows. Next names it a/__next.b.c.txt, asks for it by that name, and writes it to
// a/__next.b/c.txt there.
func foldered(at string) string {
	dir, name := path.Split(at)
	part, ok := strings.CutPrefix(name, "__next.")
	if part, is := strings.CutSuffix(part, ".txt"); ok && is && strings.Contains(part, ".") {
		return dir + "__next." + strings.ReplaceAll(part, ".", "/") + ".txt"
	}
	return ""
}

// The pages for coming in, at the addresses that people know from elsewhere, and who made what. Everybody gets to see them.
var ways = []string{"login", "signup", "password_reset", "password_reset/new", "confirm_email", "credits"}

// isWay says whether an address is one of those pages, or a part of one that the browser fetches on its own.
func isWay(at string) (page, part bool) {
	at = strings.Trim(path.Clean("/"+at), "/")
	if slices.Contains(ways, at) {
		return true, true
	}
	return false, slices.ContainsFunc(ways, func(w string) bool { return at == w+".txt" || strings.HasPrefix(at, w+"/__next.") })
}

// back is where somebody goes once they are in: a page of ours, whatever the address says.
func back(to string) string {
	u, err := url.Parse(to)
	if err != nil || u.IsAbs() || u.Host != "" || !strings.HasPrefix(to, "/") || strings.HasPrefix(to, "//") || strings.ContainsAny(to, "\\\t\r\n") {
		return "/"
	}
	// what the client fetches to show a page is no page to end up on, but it says which one it was
	if part, ok := strings.CutSuffix(u.Path, ".txt"); ok {
		part, _, _ = strings.Cut(part, "/__next")
		u = &url.URL{Path: "/" + strings.TrimPrefix(strings.TrimSuffix(part, "/index"), "/")}
		to = u.String()
	}
	if page, _ := isWay(u.Path); page {
		return "/"
	}
	return to
}

// atTheDoor stands before the client. Whoever isn't in gets its scripts, styles and icons and the pages for coming in, and is sent there
// from anywhere else. public: the address players use, if it isn't the one that arrives here. in: whether whoever asks is. awaited: whether
// the host still has to come.
func atTheDoor(log *slog.Logger, pages *pages, open bool, public string, in, awaited func(*http.Request) (bool, error)) http.Handler {
	return web.Handle(log, func(w http.ResponseWriter, r *http.Request) error {
		at := path.Clean("/" + r.URL.Path)
		if strings.HasPrefix(at, "/_next/") || slices.Contains(icons, at) {
			pages.ServeHTTP(w, r)
			return nil
		}
		page, part := isWay(at)
		if part && !page {
			pages.ServeHTTP(w, r)
			return nil
		}
		is, err := in(r)
		if err != nil {
			return err
		}
		switch {
		case is && at == "/password_reset":
			// they change it in the game. The link out of a letter is another page, and works for everybody
			w.Header().Set("Cache-Control", "no-store")
			http.Redirect(w, r, "/account/password", http.StatusSeeOther)
		case is && (at == "/login" || at == "/signup"):
			w.Header().Set("Cache-Control", "no-store")
			http.Redirect(w, r, back(r.URL.Query().Get("return_to")), http.StatusSeeOther)
		case page:
			marks := ""
			if !open {
				host, err := awaited(r)
				if err != nil {
					return err
				}
				marks = `data-closed="" `
				if host {
					marks += `data-awaited="" `
				}
			}
			site := public
			if site == "" {
				site = web.Origin(r).String()
			}
			doorway(pages, w, r, site, marks)
		case is:
			if playerPage.MatchString(at) {
				r = r.Clone(r.Context())
				r.URL.Path, r.URL.RawPath = "/players", ""
			}
			pages.ServeHTTP(w, r)
		case r.Method != http.MethodGet && r.Method != http.MethodHead:
			return web.Refuse(http.StatusUnauthorized, "Come in first")
		default:
			to := "/login"
			if at != "/" {
				to += "?return_to=" + url.QueryEscape(back(r.URL.RequestURI()))
			}
			w.Header().Set("Cache-Control", "no-store")
			http.Redirect(w, r, to, http.StatusSeeOther)
		}
		return nil
	})
}

// icons are what everybody gets by name: the last one is the picture that comes along with a link.
var icons = []string{"/icon.svg", "/apple-icon.png", "/opengraph-image.jpg"}

// nowhere stands in the pages for the address of the server, which nobody knows while they are built (web/play/src/app/layout.tsx).
const nowhere = "http://exoverse.invalid"

// doorway serves a page for coming in. It names the picture for its link by its whole address, as those who show links want it. marks: what
// the page has to know. Where coming in takes an invitation it says so, and never shows a form that leads nowhere: the one for the host is
// only there until they have come.
func doorway(pages *pages, w http.ResponseWriter, r *http.Request, site, marks string) {
	q := r.Clone(r.Context())
	// all of it, and as it was written
	for _, k := range []string{"If-None-Match", "If-Modified-Since", "If-Range", "Range", "Accept-Encoding"} {
		q.Header.Del(k)
	}
	got := &held{header: w.Header(), status: http.StatusOK}
	pages.ServeHTTP(got, q)
	h := w.Header()
	h.Set("Cache-Control", "no-store")
	for _, k := range []string{"Content-Length", "Last-Modified", "ETag", "Accept-Ranges"} {
		h.Del(k)
	}
	page := bytes.Replace(got.body.Bytes(), []byte("<html "), []byte("<html "+marks), 1)
	if pages.apps != "" {
		page = bytes.ReplaceAll(page, []byte(nowhere+"/mcp"), []byte(html.EscapeString(pages.apps)))
		// and what an AI reads about it, at the same place
		page = bytes.ReplaceAll(page, []byte(nowhere+"/llms.txt"), []byte(html.EscapeString(strings.TrimSuffix(strings.TrimSuffix(pages.apps, "/"), "/mcp")+"/llms.txt")))
	}
	page = bytes.ReplaceAll(page, []byte(nowhere), []byte(html.EscapeString(site)))
	may := pages.policy(page) // the address stands in its scripts as well
	if slices.Contains([]string{"/login", "/signup"}, path.Clean(r.URL.Path)) {
		may = strings.Replace(may, "connect-src 'self';", asking, 1)
	}
	h.Set("Content-Security-Policy", may)
	w.WriteHeader(got.status)
	if r.Method != http.MethodHead {
		_, _ = w.Write(page)
	}
}

// held is an answer that isn't sent yet.
type held struct {
	header http.Header
	status int
	body   bytes.Buffer
}

func (h *held) Header() http.Header         { return h.header }
func (h *held) WriteHeader(status int)      { h.status = status }
func (h *held) Write(b []byte) (int, error) { return h.body.Write(b) }

// smaller packs what is text, and leaves alone what comes bit by bit.
func smaller() (func(http.Handler) http.Handler, error) {
	pack, err := gzhttp.NewWrapper(gzhttp.MinSize(1024), gzhttp.ContentTypes([]string{"application/json", "text/html", "text/css", "text/plain", "text/javascript", "application/javascript", "image/svg+xml", "text/x-component", "application/x-hills"}))
	if err != nil {
		return nil, err
	}
	return func(next http.Handler) http.Handler {
		packed := pack(next)
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			for _, p := range []string{"/api/play", "/api/stream", "/api/media/", "/api/world/quilt", "/mcp"} {
				if strings.HasPrefix(r.URL.Path, p) {
					next.ServeHTTP(w, r)
					return
				}
			}
			if r.Header.Get("Upgrade") != "" {
				next.ServeHTTP(w, r)
				return
			}
			packed.ServeHTTP(w, r)
		})
	}, nil
}

// safe is what every answer says to browsers.
func safe(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("Referrer-Policy", "same-origin")
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Content-Security-Policy", bare)
		next.ServeHTTP(w, r)
	})
}

// traced is what W3C says such a header looks like.
var traced = regexp.MustCompile(`^[0-9a-f]{2}-[0-9a-f]{32}-[0-9a-f]{16}-[0-9a-f]{2}$`)

// noted writes down what took long or went wrong.
func noted(log *slog.Logger, next http.Handler) http.Handler {
	next = telemetry.Requests(next)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		begin := time.Now()
		t := web.Trace{Request: secret.Passing()}
		if was := web.TraceOf(r.Context()); was.Request != "" {
			t = was // another one of ours passed it on, and has its number in its log
		} else if from := r.Header.Get("Traceparent"); traced.MatchString(from) {
			t.Parent = from
		}
		r = r.WithContext(web.Tracing(r.Context(), t))
		defer func() {
			if e := recover(); e != nil {
				if err, ok := e.(error); !ok || !errors.Is(err, http.ErrAbortHandler) {
					log.Error("a request fell over", "method", web.Method(r), "route", web.Route(r), "request", t.Request, "error", web.Kind(web.Fell(e)))
				}
				panic(http.ErrAbortHandler)
			}
		}()
		next.ServeHTTP(w, r)
		log.Debug("asked", "method", web.Method(r), "route", web.Route(r), "request", t.Request, "took", time.Since(begin).Round(time.Millisecond))
	})
}
