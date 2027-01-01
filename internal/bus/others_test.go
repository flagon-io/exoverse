package bus

import (
	"context"
	"errors"
	"net"
	"strconv"
	"sync"
	"testing"
	"time"
)

// Machines that start together know a name that is only theirs at first. They still find each other, and whoever comes later.
func TestServersFindEachOtherByName(t *testing.T) {
	var mu sync.Mutex
	known := map[string][]string{} // who finds whom
	lookup := func(me string) func(context.Context, string) ([]string, error) {
		return func(_ context.Context, name string) ([]string, error) {
			mu.Lock()
			defer mu.Unlock()
			if name != "servers.test" || len(known[me]) == 0 {
				return nil, errors.New("no such name")
			}
			return known[me], nil
		}
	}
	// one port that is free on each, as on machines of their own
	line, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	port := line.Addr().(*net.TCPAddr).Port
	_ = line.Close()
	machines := []string{"127.0.0.1", "127.0.0.2", "127.0.0.3"}
	var all []Bus
	for _, at := range machines {
		if extra, err := net.Listen("tcp", net.JoinHostPort(at, "0")); err != nil {
			t.Skip("this computer has one address only") // a Mac
		} else {
			_ = extra.Close()
		}
		known[at] = []string{at}
		b, err := Start(Config{ClusterHost: at, ClusterPort: port, Routes: []string{"servers.test:" + strconv.Itoa(port)}, Secret: "a secret that nobody knows", Lookup: lookup(at), again: 20 * time.Millisecond})
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(b.Close)
		all = append(all, b)
	}
	heard := make(chan int, 100)
	for i, b := range all {
		if _, err := b.Subscribe("sea", func(context.Context, []byte) { heard <- i }); err != nil {
			t.Fatal(err)
		}
	}
	time.Sleep(100 * time.Millisecond) // each has found itself, and nobody else
	mu.Lock()
	for _, at := range machines {
		known[at] = machines
	}
	mu.Unlock()
	for end := time.Now().Add(10 * time.Second); ; {
		if time.Now().After(end) {
			t.Fatal("they never found each other")
		}
		if err := all[0].Publish(t.Context(), "sea", nil); err != nil {
			t.Fatal(err)
		}
		got := map[int]bool{}
		for wait := time.After(100 * time.Millisecond); len(got) < len(all); {
			select {
			case i := <-heard:
				got[i] = true
				continue
			case <-wait:
			}
			break
		}
		if len(got) == len(all) {
			return
		}
	}
}

// A command that is run next to a server reaches it, without having its port.
func TestACommandJoins(t *testing.T) {
	line, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	port := line.Addr().(*net.TCPAddr).Port
	_ = line.Close()
	c := Config{ClusterHost: "127.0.0.1", ClusterPort: port, Routes: []string{"servers.test:" + strconv.Itoa(port)}, Secret: "a secret that nobody knows", Lookup: func(context.Context, string) ([]string, error) { return []string{"127.0.0.1"}, nil }}
	s, err := Start(c)
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	heard := make(chan bool, 1000)
	if _, err := s.Subscribe("sea", func(context.Context, []byte) { heard <- true }); err != nil {
		t.Fatal(err)
	}
	c.ClusterPort = -1
	b, err := Start(c)
	if err != nil {
		t.Fatal(err)
	}
	defer b.Close()
	for range 500 {
		if err := b.Publish(t.Context(), "sea", nil); err != nil {
			t.Fatal(err)
		}
		select {
		case <-heard:
			return
		case <-time.After(20 * time.Millisecond):
		}
	}
	t.Error("the server never heard of it")
}

func TestRoutes(t *testing.T) {
	names, known, err := routes(Config{Routes: []string{"game.internal:6222", "nats://10.0.0.1:6222", "[fdaa::3]:6222", ""}})
	if err != nil || len(names) != 1 || len(known) != 2 || known[1].Host != "[fdaa::3]:6222" {
		t.Errorf("%v, %v, %v", names, known, err)
	}
	if _, _, err := routes(Config{Routes: []string{"game.internal"}}); err == nil {
		t.Error("an address without a port is none")
	}
}
