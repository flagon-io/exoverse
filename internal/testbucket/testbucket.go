// Package testbucket gives a test a bucket of its own: in a made up object storage, or in a real one that TEST_BUCKET_URL names, like
// http://key:secret@127.0.0.1:19000.
package testbucket

import (
	"net/http/httptest"
	"net/url"
	"os"
	"testing"

	"github.com/johannesboyne/gofakes3"
	"github.com/johannesboyne/gofakes3/backend/s3mem"

	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/store"
)

func Place(t testing.TB) store.Place {
	t.Helper()
	at := store.Place{Bucket: "test-" + secret.ID(), Key: "somebody", Secret: "something"}
	if real := os.Getenv("TEST_BUCKET_URL"); real != "" {
		u, err := url.Parse(real)
		if err != nil || u.User == nil {
			t.Fatal("TEST_BUCKET_URL: want http://key:secret@host:port")
		}
		at.Key = u.User.Username()
		at.Secret, _ = u.User.Password()
		at.Endpoint = u.Scheme + "://" + u.Host
		return at
	}
	s := httptest.NewServer(gofakes3.New(s3mem.New()).Server())
	t.Cleanup(s.Close)
	at.Endpoint = s.URL
	return at
}
