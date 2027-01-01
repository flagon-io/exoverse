import { describe, expect, it } from 'vitest'
import { type Around, crowd, CROWD, FEWER, type Much, thinned } from './crowd'

const row = (n: number, apart = 3): Around[] => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, far: 5 + i * apart }))
const count = (m: Map<string, Much>, how: Much) => [...m.values()].filter((v) => v === how).length

describe('a crowd', () => {
  it('has the closest in full, and no more of them however many come', () => {
    for (const { people } of [CROWD, FEWER]) {
      const now = crowd(row(500, 0.2).reverse(), people)
      expect(count(now, 'all')).toBe(people.all)
      expect(count(now, 'less')).toBe(people.less)
      expect(now.get('p0')).toBe('all')
      expect(now.get(`p${people.all}`)).toBe('less')
      expect(now.get('p499')).toBe('none')
    }
  })
  it('draws the few who are around in full, and less of them from far away', () => {
    const now = crowd([{ id: 'here', far: 20 }, { id: 'there', far: 400 }, { id: 'gone', far: 4000 }], CROWD.people)
    expect([...now]).toEqual([['here', 'all'], ['there', 'less'], ['gone', 'none']])
  })
  it('doesn’t have two who stand side by side take turns', () => {
    const limits = { ...CROWD.people, all: 1 }
    const at = (a: number, b: number, was: Map<string, Much>) => crowd([{ id: 'a', far: a, was: was.get('a') }, { id: 'b', far: b, was: was.get('b') }], limits)
    let now = at(30, 31, new Map())
    for (const [a, b] of [[31, 30], [32, 29], [30, 31]]) expect((now = at(a, b, now)).get('a')).toBe('all')
    // and whoever really is closer gets their place
    expect(at(32, 15, now).get('b')).toBe('all')
  })
  it('always has those in full who are needed so', () => {
    const now = crowd([...row(50), { id: 'bowler', far: 300, first: true }], FEWER.people)
    expect(now.get('bowler')).toBe('all')
    expect(count(now, 'all')).toBe(FEWER.people.all)
  })
  it('never leaves out a friend for a stranger, however full it is and however slow the computer', () => {
    const few = thinned(FEWER, 0.01)
    const friends = Array.from({ length: 40 }, (_, i) => ({ id: `f${i}`, far: 800 + i, mine: true }))
    const now = crowd([...row(500, 0.2), ...friends], few.people)
    for (const f of friends) expect(now.get(f.id)).toBe('less')
    expect(count(now, 'less')).toBe(friends.length + few.people.less)
    // one who stands a little further off than a stranger is the one drawn in full
    expect(crowd([{ id: 'stranger', far: 20 }, { id: 'friend', far: 30, mine: true }], few.people).get('friend')).toBe('all')
    expect(crowd([{ id: 'friend', far: 9000, mine: true }], CROWD.people).get('friend')).toBe('none')
  })
  it('has fewer strangers on a slow computer, and always some', () => {
    const half = thinned(CROWD, 0.5)
    expect([half.people.all, half.people.less, half.names]).toEqual([6, 60, 15])
    expect(half.people.seen).toBe(CROWD.people.seen)
    expect(thinned(FEWER, 0).ships).toMatchObject({ all: 1, less: 1 })
  })
})
