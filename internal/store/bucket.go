package store

import (
	"bytes"
	"cmp"
	"context"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"iter"
	"net/http"
	"net/url"
	"path"
	"strings"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
)

// Place is where a bucket is, and whose it is.
type Place struct {
	Endpoint, Region, Bucket, Key, Secret string
}

// Bucket keeps files in an object storage.
type Bucket struct {
	to     *minio.Client
	bucket string
}

// parts is how large the pieces are that a long upload goes in: each is held in memory until it is there. S3 takes up to 10,000.
const parts = 16 << 20

// ErrSilent is for an object storage that gives no answer right now. The bucket can be used all the same, once it does.
var ErrSilent = errors.New("store: the object storage doesn't answer")

// OpenBucket finds the bucket, and says what is wrong if it can't be used. On this computer or a network of one's own, where nobody
// speaks https, it makes the bucket if there is none.
func OpenBucket(ctx context.Context, at Place) (*Bucket, error) {
	u, err := url.Parse(at.Endpoint)
	if err != nil || u.Host == "" || (u.Scheme != "http" && u.Scheme != "https") {
		return nil, errors.New("store: the address of the object storage is not a whole one")
	}
	to, err := minio.New(u.Host, &minio.Options{Creds: credentials.NewStaticV4(at.Key, at.Secret, ""), Secure: u.Scheme == "https", Region: cmp.Or(at.Region, "auto")})
	if err != nil {
		return nil, fmt.Errorf("store: %w", err)
	}
	b := &Bucket{to, at.Bucket}
	ctx, stop := context.WithTimeout(ctx, 20*time.Second)
	defer stop()
	is, err := to.BucketExists(ctx, at.Bucket)
	if err == nil && !is {
		if u.Scheme == "https" {
			return nil, fmt.Errorf("store: there is no bucket %q", at.Bucket)
		}
		// two servers that start at once both try
		if err = to.MakeBucket(ctx, at.Bucket, minio.MakeBucketOptions{}); err != nil {
			if is, _ := to.BucketExists(ctx, at.Bucket); is {
				err = nil
			}
		}
	}
	if code := minio.ToErrorResponse(err).StatusCode; err != nil && (code == 0 || code >= 500) {
		return b, fmt.Errorf("%w: %w", ErrSilent, err)
	}
	if err != nil {
		return nil, fmt.Errorf("store: the bucket %q can't be used: %w", at.Bucket, err)
	}
	return b, nil
}

// missing gives a file that isn't there the same error as in a folder.
func missing(name string, err error) error {
	if err == nil {
		return nil
	}
	if r := minio.ToErrorResponse(err); r.StatusCode == http.StatusNotFound || r.Code == minio.NoSuchKey {
		return &fs.PathError{Op: "find", Path: name, Err: fs.ErrNotExist}
	}
	return err
}

func (b *Bucket) Stat(ctx context.Context, name string) (About, error) {
	i, err := b.to.StatObject(ctx, b.bucket, name, minio.StatObjectOptions{})
	if err != nil {
		return About{}, missing(name, err)
	}
	return About{name, i.Size, i.LastModified}, nil
}

func (b *Bucket) Read(ctx context.Context, name string) ([]byte, About, error) {
	o, err := b.to.GetObject(ctx, b.bucket, name, minio.GetObjectOptions{})
	if err != nil {
		return nil, About{}, missing(name, err)
	}
	defer func() { _ = o.Close() }()
	all, err := io.ReadAll(o)
	if err != nil {
		return nil, About{}, missing(name, err)
	}
	i, err := o.Stat() // it came with the file
	if err != nil {
		return nil, About{}, missing(name, err)
	}
	return all, About{name, int64(len(all)), i.LastModified}, nil
}

func (b *Bucket) Open(ctx context.Context, name string) (io.ReadSeekCloser, error) {
	o, err := b.to.GetObject(ctx, b.bucket, name, minio.GetObjectOptions{})
	if err == nil {
		// nothing was asked for until now
		if _, err = o.Stat(); err != nil {
			_ = o.Close()
		}
	}
	if err != nil {
		return nil, missing(name, err)
	}
	return o, nil
}

func (b *Bucket) Write(ctx context.Context, name string, all []byte) error {
	_, err := b.to.PutObject(ctx, b.bucket, name, bytes.NewReader(all), int64(len(all)), minio.PutObjectOptions{})
	return err
}

func (b *Bucket) Take(ctx context.Context, name string, from io.Reader, most int64) (int64, error) {
	i, err := b.to.PutObject(ctx, b.bucket, name, &capped{from, most}, -1, minio.PutObjectOptions{PartSize: parts})
	return i.Size, err
}

func (b *Bucket) Remove(ctx context.Context, name string) error {
	if err := missing(name, b.to.RemoveObject(ctx, b.bucket, name, minio.RemoveObjectOptions{})); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	return nil
}

func (b *Bucket) List(ctx context.Context, folder string) iter.Seq2[About, error] {
	return func(yield func(About, error) bool) {
		ctx, stop := context.WithCancel(ctx)
		defer stop()
		for o := range b.to.ListObjects(ctx, b.bucket, minio.ListObjectsOptions{Prefix: path.Clean(folder) + "/"}) {
			if o.Err != nil {
				yield(About{}, o.Err)
				return
			}
			if strings.HasSuffix(o.Key, "/") {
				continue
			}
			if !yield(About{o.Key, o.Size, o.LastModified}, nil) {
				return
			}
		}
	}
}
