package play

import "sync"

// mail is what somebody still has to be told, in order. Where another player is only counts until there is a newer word about them, so
// whoever has a slow line hears less, and never what is long past.
type mail struct {
	mu    sync.Mutex
	all   []told
	at    map[string]int // where in it the last word about a player's place is
	rings chan struct{}
}

func newMail() *mail { return &mail{at: map[string]int{}, rings: make(chan struct{}, 1)} }

// put says whether there was room for it.
func (m *mail) put(t told) bool {
	m.mu.Lock()
	defer m.mu.Unlock()
	switch i, ok := m.at[t.ID]; {
	case t.Kind == "here" && ok:
		m.all[i] = t
		return true
	case len(m.all) >= queue:
		return false
	case t.Kind == "here":
		m.at[t.ID] = len(m.all)
	case t.Kind == "gone":
		delete(m.at, t.ID)
	}
	m.all = append(m.all, t)
	select {
	case m.rings <- struct{}{}:
	default:
	}
	return true
}

// take empties it.
func (m *mail) take() []told {
	m.mu.Lock()
	defer m.mu.Unlock()
	all := m.all
	m.all = nil
	clear(m.at)
	return all
}
