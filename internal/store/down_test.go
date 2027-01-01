package store_test

import (
	"context"
	"errors"
	"io"
	"iter"

	"github.com/flagon-io/exoverse/internal/store"
)

// down is an object storage that doesn't answer.
type down struct{}

var errDown = errors.New("no answer")

func (down) Stat(context.Context, string) (store.About, error) { return store.About{}, errDown }
func (down) Read(context.Context, string) ([]byte, store.About, error) {
	return nil, store.About{}, errDown
}
func (down) Open(context.Context, string) (io.ReadSeekCloser, error) { return nil, errDown }
func (down) Write(context.Context, string, []byte) error             { return errDown }
func (down) Take(context.Context, string, io.Reader, int64) (int64, error) {
	return 0, errDown
}
func (down) Remove(context.Context, string) error { return errDown }
func (down) List(context.Context, string) iter.Seq2[store.About, error] {
	return func(yield func(store.About, error) bool) { yield(store.About{}, errDown) }
}
