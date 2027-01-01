import { expect, it } from 'vitest'
import { quietly } from './fall'
import { WARD } from './journey'
import { NEW, QUESTS, open, SETTLED, falls } from './story'
import { BUILT } from './journey'

const NOW = 1_800_000_000
const have = { ...NEW, begun: true, kit: ['cutter', 'portalgun', 'door'] as (typeof NEW)['kit'], tank: { green: 2 }, green: NOW - SETTLED, done: QUESTS.map((q) => q.id).filter((id) => id !== 'ward') }
it('comes once, a day after the first green, and never to somebody who has none', () => {
  expect(falls(have, NOW)?.id).toBe(BUILT.ward ? 'ward' : undefined)
  for (const other of [{ green: 0 }, { green: NOW - SETTLED + 1 }, { tank: { green: 0 } }, { kit: ['cutter' as const, 'portalgun' as const] }, { done: [...have.done, 'ward'] }, { at: { ward: [1] } }, { done: have.done.filter((id) => id !== 'door') }]) expect(falls({ ...have, ...other }, NOW)).toBe(null)
})
it('is in no list before it has happened', () => {
  expect(open(have).some((q) => q.id === 'ward')).toBe(false)
  expect(open({ ...have, at: { ward: [1] } }).some((q) => q.id === 'ward')).toBe(BUILT.ward)
  expect(WARD.hush).toBe(true)
})
it('waits until nobody is torn away from anything', () => {
  expect(quietly(have)).toBe(true)
  expect(quietly({ ...NEW, begun: true, at: { up: [1] }, done: [] })).toBe(true)
  expect(quietly({ ...NEW, begun: true, done: ['up'], at: { dishes: [1] } })).toBe(false)
})
