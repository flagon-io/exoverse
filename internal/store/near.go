package store

import (
	"context"
	"errors"
	"io/fs"
	"log/slog"
	"os"
	"sync"
	"time"

	"github.com/flagon-io/exoverse/internal/web"
)

const (
	trusted  = time.Hour        // a copy, before it is asked whether there is a newer one
	absent   = time.Minute      // that a file isn't there
	patience = 20 * time.Second // with the object storage
	mostSeen = 200_000          // names that are remembered
)

// began is when this program did, and how old it takes for what came with it.
var began = time.Now()

// Near is a folder that several servers share without having it: each has copies of its own of what it needed, and the files themselves are
// Far. Whoever writes one tells the others, who ask for it anew. Without a Far the folder is all there is.
//
// What lies in here can be had again from elsewhere. So if the object storage doesn't answer, a server goes on by itself.
type Near struct {
	Copies Folder
	Far    Store
	// Tell lets the other servers know that a file is another now. They call Forget.
	Tell func(name string)
	// Packed is what came with the program, for files that are nowhere else. They are given back as they are.
	Packed func(name string) ([]byte, bool)
	Log    *slog.Logger

	mu   sync.Mutex
	seen map[string]look
	turn int // goes up with every Forget
}

// look is what was found when a file was last looked for in the distance.
type look struct {
	when  time.Time
	there bool
}

func (n *Near) looked(name string, there bool) {
	n.mu.Lock()
	defer n.mu.Unlock()
	if n.seen == nil || len(n.seen) >= mostSeen {
		n.seen = map[string]look{}
	}
	n.seen[name] = look{time.Now(), there}
}

// lately says what was found a short while ago.
func (n *Near) lately(name string) (there, known bool) {
	n.mu.Lock()
	defer n.mu.Unlock()
	l, ok := n.seen[name]
	if !ok || !l.there && time.Since(l.when) > absent || time.Since(l.when) > trusted {
		return false, false
	}
	return l.there, true
}

// Forget drops the copy of a file that somebody else has written. Without a Far it is the file, and stays.
func (n *Near) Forget(name string) {
	if n.Far == nil {
		return
	}
	n.mu.Lock()
	defer n.mu.Unlock()
	n.turn++
	delete(n.seen, name)
	_ = n.Copies.Remove(context.Background(), name)
}

func (n *Near) packed(name string) ([]byte, bool) {
	if n.Packed == nil {
		return nil, false
	}
	return n.Packed(name)
}

func (n *Near) warn(what string, err error) {
	if n.Log != nil {
		n.Log.Warn(what, "error", web.Kind(err))
	}
}

// About finds out whether a file is there, and since when.
func (n *Near) About(name string) (About, error) {
	ctx, stop := context.WithTimeout(context.Background(), patience)
	defer stop()
	about, err := n.Copies.Stat(ctx, name)
	if err == nil || !errors.Is(err, fs.ErrNotExist) {
		return about, err
	}
	if n.Far != nil {
		if there, known := n.lately(name); !known || there {
			about, far := n.Far.Stat(ctx, name)
			if far == nil {
				n.looked(name, true)
				return about, nil
			}
			if errors.Is(far, fs.ErrNotExist) {
				n.looked(name, false)
			} else {
				n.warn("the object storage doesn't answer", far)
			}
		}
	}
	if all, ok := n.packed(name); ok {
		return About{name, int64(len(all)), began}, nil
	}
	return About{}, err
}

// Read has a file, from as near as it is.
func (n *Near) Read(name string) ([]byte, error) {
	ctx, stop := context.WithTimeout(context.Background(), patience)
	defer stop()
	all, mine, err := n.Copies.Read(ctx, name)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return nil, err
	}
	here := err == nil
	if n.Far == nil {
		if here {
			return all, nil
		}
		return n.unpacked(ctx, name, err)
	}
	there, known := n.lately(name)
	switch {
	case here && known && there:
		return all, nil
	case here:
		// is it still the same one?
		now, far := n.Far.Stat(ctx, name)
		switch {
		case far == nil && now.Size == mine.Size && !now.When.After(mine.When.Add(time.Minute)):
			n.looked(name, true)
			return all, nil
		case errors.Is(far, fs.ErrNotExist):
			// it was tidied up there, or never arrived. Somebody needs it, so the others may as well
			if _, came := n.packed(name); !came {
				if err := n.Far.Write(ctx, name, all); err != nil {
					n.warn("a file is only on this server", err)
					return all, nil
				}
			}
			n.looked(name, true)
			return all, nil
		case far != nil:
			n.warn("the object storage doesn't answer", far)
			return all, nil
		}
	case known && !there:
		return n.unpacked(ctx, name, err)
	}
	n.mu.Lock()
	turn := n.turn
	n.mu.Unlock()
	got, about, far := n.Far.Read(ctx, name)
	switch {
	case far == nil:
		n.keep(ctx, name, got, about.When, turn)
		return got, nil
	case errors.Is(far, fs.ErrNotExist):
		n.looked(name, false)
		return n.unpacked(ctx, name, far)
	case here:
		return all, nil
	}
	n.warn("the object storage doesn't answer", far)
	if all, err := n.unpacked(ctx, name, far); err == nil {
		return all, nil
	}
	return nil, far
}

// unpacked is a file as it came with the program, or the error that led here.
func (n *Near) unpacked(_ context.Context, name string, err error) ([]byte, error) {
	if all, ok := n.packed(name); ok {
		return all, nil
	}
	return nil, err
}

// keep puts a copy next to the others, as old as the file is, unless it was written anew while this one was on its way.
func (n *Near) keep(ctx context.Context, name string, all []byte, when time.Time, turn int) {
	if err := n.Copies.Write(ctx, name, all); err != nil {
		n.warn("no copy is kept of a file", err)
		return
	}
	if at, err := n.Copies.at(name); err == nil && !when.IsZero() {
		_ = os.Chtimes(at, when, when)
	}
	n.mu.Lock()
	defer n.mu.Unlock()
	if n.turn != turn {
		_ = n.Copies.Remove(ctx, name)
		return
	}
	if n.seen == nil || len(n.seen) >= mostSeen {
		n.seen = map[string]look{}
	}
	n.seen[name] = look{time.Now(), true}
}

// Write keeps a file for everybody.
func (n *Near) Write(name string, all []byte) error {
	ctx, stop := context.WithTimeout(context.Background(), patience)
	defer stop()
	if n.Far != nil {
		if err := n.Far.Write(ctx, name, all); err != nil {
			n.warn("a file is only on this server", err)
		} else {
			n.looked(name, true)
		}
	}
	if err := n.Copies.Write(context.Background(), name, all); err != nil {
		return err
	}
	if n.Tell != nil {
		n.Tell(name)
	}
	return nil
}

// All is where every file is.
func (n *Near) All() Store {
	if n.Far != nil {
		return n.Far
	}
	return n.Copies
}
