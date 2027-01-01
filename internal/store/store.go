// Package store keeps files where every server finds them: in a bucket of an object storage that speaks S3, or in a folder, for whoever has
// one server. Near is a folder in front of a bucket.
package store

import (
	"context"
	"errors"
	"io"
	"io/fs"
	"iter"
	"os"
	"path"
	"path/filepath"
	"strings"
	"time"
)

// About is what is known of a file without opening it.
type About struct {
	Name string
	Size int64
	When time.Time
}

// Store has files by name, with / in it. What isn't there is fs.ErrNotExist. A file is there whole or not at all.
type Store interface {
	Stat(ctx context.Context, name string) (About, error)
	Read(ctx context.Context, name string) ([]byte, About, error)
	// Open is for what is large, or wanted in parts.
	Open(ctx context.Context, name string) (io.ReadSeekCloser, error)
	Write(ctx context.Context, name string, all []byte) error
	// Take writes what comes in, however long it takes, and says how much it was. More than most is ErrLarge, and nothing is kept.
	Take(ctx context.Context, name string, from io.Reader, most int64) (int64, error)
	// Remove is fine with a file that isn't there.
	Remove(ctx context.Context, name string) error
	// List has what lies in a folder, but not in folders in there.
	List(ctx context.Context, folder string) iter.Seq2[About, error]
}

// ErrLarge is for more than was allowed.
var ErrLarge = errors.New("store: that is too large")

// capped ends with ErrLarge where more comes than was allowed.
type capped struct {
	from io.Reader
	left int64
}

func (c *capped) Read(p []byte) (int, error) {
	n, err := c.from.Read(p)
	if c.left -= int64(n); c.left < 0 {
		return 0, ErrLarge
	}
	return n, err
}

// Folder keeps them on this computer.
type Folder string

// part is how a file ends that isn't whole yet.
const part = ".part"

func (f Folder) at(name string) (string, error) {
	if !filepath.IsLocal(filepath.FromSlash(name)) {
		return "", &fs.PathError{Op: "find", Path: name, Err: fs.ErrInvalid}
	}
	return filepath.Join(string(f), filepath.FromSlash(name)), nil
}

func (f Folder) Stat(_ context.Context, name string) (About, error) {
	at, err := f.at(name)
	if err != nil {
		return About{}, err
	}
	i, err := os.Stat(at)
	if err != nil {
		return About{}, err
	}
	return About{name, i.Size(), i.ModTime()}, nil
}

func (f Folder) Read(ctx context.Context, name string) ([]byte, About, error) {
	about, err := f.Stat(ctx, name)
	if err != nil {
		return nil, about, err
	}
	at, _ := f.at(name)
	all, err := os.ReadFile(at)
	about.Size = int64(len(all))
	return all, about, err
}

func (f Folder) Open(_ context.Context, name string) (io.ReadSeekCloser, error) {
	at, err := f.at(name)
	if err != nil {
		return nil, err
	}
	in, err := os.Open(at)
	if err != nil {
		return nil, err // and not a nil *os.File in an interface
	}
	return in, nil
}

func (f Folder) Write(ctx context.Context, name string, all []byte) error {
	_, err := f.take(name, func(to io.Writer) (int64, error) {
		n, err := to.Write(all)
		return int64(n), err
	})
	return err
}

func (f Folder) Take(_ context.Context, name string, from io.Reader, most int64) (int64, error) {
	return f.take(name, func(to io.Writer) (int64, error) { return io.Copy(to, &capped{from, most}) })
}

func (f Folder) take(name string, fill func(io.Writer) (int64, error)) (n int64, err error) {
	at, err := f.at(name)
	if err != nil {
		return 0, err
	}
	if err := os.MkdirAll(filepath.Dir(at), 0o755); err != nil {
		return 0, err
	}
	to, err := os.CreateTemp(filepath.Dir(at), filepath.Base(at)+".*"+part)
	if err != nil {
		return 0, err
	}
	n, err = fill(to)
	if err = errors.Join(err, to.Close()); err == nil {
		err = swap(to.Name(), at)
	}
	if err != nil {
		_ = os.Remove(to.Name())
	}
	return n, err
}

// swap puts a file in the place of another. Windows refuses while somebody reads the one that is there.
func swap(from, to string) (err error) {
	for range 6 {
		if err = os.Rename(from, to); !errors.Is(err, os.ErrPermission) {
			break
		}
		time.Sleep(20 * time.Millisecond)
	}
	return err
}

func (f Folder) Remove(_ context.Context, name string) error {
	at, err := f.at(name)
	if err != nil {
		return err
	}
	if err := os.Remove(at); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	return nil
}

func (f Folder) List(_ context.Context, folder string) iter.Seq2[About, error] {
	return func(yield func(About, error) bool) {
		at, err := f.at(folder)
		if err != nil {
			yield(About{}, err)
			return
		}
		all, err := os.ReadDir(at)
		if err != nil {
			if !errors.Is(err, fs.ErrNotExist) {
				yield(About{}, err)
			}
			return
		}
		for _, e := range all {
			i, err := e.Info()
			if err != nil || !i.Mode().IsRegular() || strings.HasSuffix(e.Name(), part) {
				continue // gone meanwhile, or not a file
			}
			if !yield(About{path.Join(folder, e.Name()), i.Size(), i.ModTime()}, nil) {
				return
			}
		}
	}
}
