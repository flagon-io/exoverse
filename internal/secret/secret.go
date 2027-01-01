// Package secret makes ids, and things that nobody can guess.
package secret

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"uuid"
)

func random(n int) []byte {
	b := make([]byte, n)
	_, _ = rand.Read(b) // never fails
	return b
}

// ID is a name for something new that is kept. The newest sort last, so that an index of them grows at its end.
func ID() string { return uuid.NewV7().String() }

// Passing is a name for something that is never kept. It is random from its first letter on.
func Passing() string { return uuid.NewV4().String() }

// New is for a link, a cookie or a key. Only its hash is kept.
func New() string { return base64.RawURLEncoding.EncodeToString(random(24)) }

func Hash(s string) string {
	h := sha256.Sum256([]byte(s))
	return hex.EncodeToString(h[:])
}
