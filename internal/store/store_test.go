package store_test

import (
	"bytes"
	"context"
	"errors"
	"io"
	"io/fs"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/flagon-io/exoverse/internal/store"
	"github.com/flagon-io/exoverse/internal/testbucket"
)

func bucket(t *testing.T) store.Store {
	t.Helper()
	b, err := store.OpenBucket(t.Context(), testbucket.Place(t))
	if err != nil {
		t.Fatal(err)
	}
	return b
}

// A folder and a bucket are the same to whoever uses them.
func TestStores(t *testing.T) {
	for name, s := range map[string]store.Store{"folder": store.Folder(t.TempDir()), "bucket": bucket(t)} {
		t.Run(name, func(t *testing.T) {
			ctx := t.Context()
			must := func(err error) {
				t.Helper()
				if err != nil {
					t.Fatal(err)
				}
			}
			_, err := s.Stat(ctx, "sea/a.json")
			_, _, err2 := s.Read(ctx, "sea/a.json")
			_, err3 := s.Open(ctx, "sea/a.json")
			for _, err := range []error{err, err2, err3} {
				if !errors.Is(err, fs.ErrNotExist) {
					t.Errorf("a file that isn't there: %v", err)
				}
			}
			must(s.Remove(ctx, "sea/a.json"))
			must(s.Write(ctx, "sea/a.json", []byte("first")))
			must(s.Write(ctx, "sea/a.json", []byte("waves")))
			must(s.Write(ctx, "sea/none.f32", nil))
			must(s.Write(ctx, "sea/deep/b.json", []byte("deeper")))
			must(s.Write(ctx, "seaside.json", []byte("elsewhere")))
			if all, about, err := s.Read(ctx, "sea/a.json"); err != nil || string(all) != "waves" || about.Size != 5 || time.Since(about.When).Abs() > time.Hour {
				t.Errorf("read %q, %+v, %v", all, about, err)
			}
			if all, _, err := s.Read(ctx, "sea/none.f32"); err != nil || len(all) != 0 {
				t.Errorf("an empty file: %q, %v", all, err)
			}
			var names []string
			for f, err := range s.List(ctx, "sea") {
				must(err)
				names = append(names, f.Name)
			}
			if slices.Sort(names); !slices.Equal(names, []string{"sea/a.json", "sea/none.f32"}) {
				t.Errorf("listed %q", names)
			}
			for _, err := range s.List(ctx, "nowhere") {
				t.Errorf("there is nothing in there: %v", err)
			}

			// what comes in goes on as it comes, and is read in parts
			long := bytes.Repeat([]byte("0123456789"), 2<<20) // longer than one piece of an upload
			if n, err := s.Take(ctx, "media/long.mp4", bytes.NewReader(long), 1<<30); err != nil || n != int64(len(long)) {
				t.Fatalf("took %d, %v", n, err)
			}
			in, err := s.Open(ctx, "media/long.mp4")
			must(err)
			if end, err := in.Seek(0, io.SeekEnd); err != nil || end != int64(len(long)) {
				t.Errorf("it ends at %d, %v", end, err)
			}
			_, err = in.Seek(17_000_003, io.SeekStart)
			must(err)
			some := make([]byte, 4)
			if _, err := io.ReadFull(in, some); err != nil || string(some) != "3456" {
				t.Errorf("a part of it is %q, %v", some, err)
			}
			must(in.Close())
			if _, err := s.Take(ctx, "media/more.mp4", strings.NewReader("too much"), 7); !errors.Is(err, store.ErrLarge) {
				t.Errorf("more than is allowed: %v", err)
			}
			if _, err := s.Take(ctx, "media/torn.mp4", io.MultiReader(strings.NewReader("half"), broken{}), 100); err == nil {
				t.Error("somebody hung up, and nobody noticed")
			}
			for _, name := range []string{"media/more.mp4", "media/torn.mp4"} {
				if _, err := s.Stat(ctx, name); !errors.Is(err, fs.ErrNotExist) {
					t.Errorf("%s: %v", name, err)
				}
			}
			must(s.Remove(ctx, "sea/a.json"))
			if _, err := s.Stat(ctx, "sea/a.json"); !errors.Is(err, fs.ErrNotExist) {
				t.Errorf("after it was removed: %v", err)
			}
		})
	}
	if err := store.Folder(t.TempDir()).Write(t.Context(), "../out.json", nil); err == nil {
		t.Error("nothing leaves the folder")
	}
}

type broken struct{}

func (broken) Read([]byte) (int, error) { return 0, errors.New("hung up") }

// near are two servers with folders of their own.
func near(t *testing.T, far store.Store) (a, b *store.Near) {
	a, b = &store.Near{Copies: store.Folder(t.TempDir()), Far: far}, &store.Near{Copies: store.Folder(t.TempDir()), Far: far}
	a.Tell, b.Tell = b.Forget, a.Forget
	return a, b
}

func has(t *testing.T, n *store.Near, name, want string) {
	t.Helper()
	got, err := n.Read(name)
	if want == "" {
		if _, there := n.About(name); !errors.Is(err, fs.ErrNotExist) || !errors.Is(there, fs.ErrNotExist) {
			t.Errorf("%s: %q, %v, %v; want nothing", name, got, err, there)
		}
		return
	}
	if _, there := n.About(name); err != nil || string(got) != want || there != nil {
		t.Errorf("%s: %q, %v, %v; want %q", name, got, err, there, want)
	}
}

// What one server writes the other has at once, even if it just looked and found nothing, or something older.
func TestServersShareFiles(t *testing.T) {
	far := bucket(t)
	a, b := near(t, far)
	has(t, a, "tiles/1-2.json", "")
	has(t, b, "tiles/1-2.json", "")
	for _, want := range []string{"old", "new"} {
		if err := a.Write("tiles/1-2.json", []byte(want)); err != nil {
			t.Fatal(err)
		}
		has(t, a, "tiles/1-2.json", want)
		has(t, b, "tiles/1-2.json", want)
	}
	if _, err := b.Copies.Stat(t.Context(), "tiles/1-2.json"); err != nil {
		t.Error("it should keep a copy", err)
	}
	// a server that starts has nothing, or what it had before
	c := &store.Near{Copies: store.Folder(t.TempDir()), Far: far}
	if err := c.Copies.Write(t.Context(), "tiles/1-2.json", []byte("from last year")); err != nil {
		t.Fatal(err)
	}
	has(t, c, "tiles/1-2.json", "new")
	// what was tidied up for all of them, but is needed here, comes back
	if err := far.Remove(t.Context(), "tiles/1-2.json"); err != nil {
		t.Fatal(err)
	}
	d := &store.Near{Copies: b.Copies, Far: far}
	has(t, d, "tiles/1-2.json", "new")
	if _, err := far.Stat(t.Context(), "tiles/1-2.json"); err != nil {
		t.Error(err)
	}
}

// What comes with the program counts where there is nothing else.
func TestPackedFiles(t *testing.T) {
	packed := func(name string) ([]byte, bool) { return []byte("packed"), name == "tiles/1-2.json" }
	for _, far := range map[string]store.Store{"alone": nil, "shared": bucket(t)} {
		a, b := near(t, far)
		a.Packed, b.Packed = packed, packed
		has(t, a, "tiles/1-2.json", "packed")
		has(t, a, "tiles/1-3.json", "")
		if err := a.Write("tiles/1-2.json", []byte("newer")); err != nil {
			t.Fatal(err)
		}
		has(t, a, "tiles/1-2.json", "newer")
		if far != nil {
			has(t, b, "tiles/1-2.json", "newer")
		}
	}
}

// A server starts while the object storage is away, but not with a bucket that it can't use.
func TestOpenBucket(t *testing.T) {
	at := testbucket.Place(t)
	gone := at
	gone.Endpoint = "http://127.0.0.1:1"
	ctx, stop := context.WithTimeout(t.Context(), time.Second)
	defer stop()
	if b, err := store.OpenBucket(ctx, gone); b == nil || !errors.Is(err, store.ErrSilent) {
		t.Errorf("nobody there: %v", err)
	}
	at.Endpoint = "127.0.0.1:1"
	if _, err := store.OpenBucket(t.Context(), at); err == nil || errors.Is(err, store.ErrSilent) {
		t.Errorf("that is no address: %v", err)
	}
}

// Without an answer from the object storage a server goes on by itself.
func TestTheStorageIsDown(t *testing.T) {
	a, _ := near(t, down{})
	a.Packed = func(name string) ([]byte, bool) { return []byte("packed"), name == "tiles/1-2.json" }
	if _, err := a.Read("tiles/5-5.json"); err == nil || errors.Is(err, fs.ErrNotExist) {
		t.Errorf("nobody knows whether it is there: %v", err)
	}
	has(t, a, "tiles/1-2.json", "packed")
	if err := a.Write("tiles/5-5.json", []byte("sea")); err != nil {
		t.Fatal(err)
	}
	has(t, a, "tiles/5-5.json", "sea")
}
