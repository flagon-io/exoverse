package world

import (
	"container/list"
	"context"
	"sync"
)

// most is how many a shelf holds. A plan takes some 50 KB, so a full one stays under 100 MB.
const most = 1000

// shelf keeps what takes a while to work out, by the version of the row it comes from: nothing on it is ever out of date, and what nobody
// asked for the longest goes first.
type shelf[T any] struct {
	sync.Mutex
	all   map[string]*list.Element
	order list.List // the last one asked for in front
}
type jar[T any] struct {
	key string
	in  T
}

// of is what has that name, made now if it isn't there. Two that ask at once may both make it: waiting for each other, they could hold all
// connections to the database while the one at work needs another.
func (s *shelf[T]) of(key string, work func() (T, error)) (T, error) {
	s.Lock()
	if e := s.all[key]; e != nil {
		s.order.MoveToFront(e)
		in := e.Value.(jar[T]).in
		s.Unlock()
		return in, nil
	}
	s.Unlock()
	in, err := work()
	if err != nil {
		return in, err
	}
	s.Lock()
	defer s.Unlock()
	if s.all == nil {
		s.all = map[string]*list.Element{}
	}
	if s.all[key] == nil {
		s.all[key] = s.order.PushFront(jar[T]{key, in})
	}
	for len(s.all) > most {
		delete(s.all, s.order.Remove(s.order.Back()).(jar[T]).key)
	}
	return in, nil
}

// drawn is the plan of a home as one version of its row has it.
func (s *Service) drawn(ctx context.Context, id, version string) (*drawn, error) {
	return s.plans.of(id+" "+version, func() (*drawn, error) {
		raw, err := s.Blueprint(ctx, id)
		if err != nil {
			return nil, err
		}
		return draw(raw)
	})
}
