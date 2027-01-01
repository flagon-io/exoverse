import { expect, test } from 'vitest'
import { after, DEED, type Deed } from '../story/deeds'
import { coming, POST, priceOf, SHELF, tellComing, TRINKETS } from './shop'
import { GODLY, NEW, QUESTS, type Story } from '../story/story'

const go = (s: Story, now: number, ...all: Deed[]) => all.reduce((was, d) => after(was, d, now)?.story ?? was, s)
const spot = { x: 3, y: 0, z: 4, turn: 90 }

test('a gnome comes to the door, goes up in the yard, and back into its box', () => {
  let s = go({ ...NEW, cash: 30 }, 1000, { do: 'mail', what: 'gnome' })
  expect([s.cash, s.parcels]).toEqual([5, [{ what: 'gnome', due: 1000 + POST.takes }]])
  expect(after(s, { do: 'unpack' }, 1001)).toBe(null)
  s = go(s, 1000 + POST.takes, { do: 'unpack' })
  expect([s.parcels, s.things]).toEqual([[], { gnome: 1 }])
  expect(after(s, { do: 'put', what: 'duck', ...spot }, 2000)).toBe(null)
  s = go(s, 2000, { do: 'put', what: 'gnome', ...spot })
  expect([s.things, s.decor]).toEqual([{}, [{ what: 'gnome', ...spot }]])
  expect(after(s, { do: 'take', n: 1 }, 2000)).toBe(null)
  expect(go(s, 2000, { do: 'take', n: 0 })).toMatchObject({ things: { gnome: 1 }, decor: [] })
})
test('nobody can order what they can not pay, or more than fits on the van', () => {
  expect(after(NEW, { do: 'mail', what: 'throne' }, 0)).toBe(null)
  const s = go(GODLY, 0, ...Array.from({ length: 20 }, (): Deed => ({ do: 'mail', what: 'duck' })))
  expect(s.parcels.length).toBe(POST.parcels)
  expect(TRINKETS.filter((t) => SHELF[t].price > GODLY.cash).length).toBeGreaterThan(1)
})
test('a spark plug is only there for whoever needs one, and once', () => {
  expect(after({ ...NEW, cash: 500 }, { do: 'mail', what: 'plug' }, 0)).toBe(null)
  const needs: Story = { ...NEW, begun: true, cash: 500, done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'blower')).map((q) => q.id), at: { blower: [1, 1] } }
  const s = go(needs, 0, { do: 'mail', what: 'plug' }, { do: 'mail', what: 'plug' })
  expect([s.cash, s.parcels.length]).toEqual([500 - priceOf('plug'), 1])
  const done = after(s, { do: 'unpack' }, POST.takes)!
  expect([done.story.things, done.story.at.blower]).toEqual([{}, [1, 1, 1]])
})
test('every thing has a size one can walk around, and a deed that can be sent', () => {
  for (const t of TRINKETS) {
    expect(SHELF[t].size.every((n) => n > 0 && n <= 16)).toBe(true)
    expect(DEED.safeParse({ do: 'mail', what: t }).success).toBe(true)
  }
  expect(DEED.safeParse({ do: 'mail', what: 'nothing' }).success).toBe(false)
})
test('says what is on its way, and nothing once it is there', () => {
  const s = { ...NEW, parcels: [{ what: 'duck' as const, due: 100 }, { what: 'clock' as const, due: 108 }] }
  const says = (now: number, late = 0) => { const c = coming(s, now, late); return c && tellComing(c) }
  expect([says(62), says(97), says(101), says(108)]).toEqual(['2 parcels, about 40 s', '2 parcels, any moment', '1 parcel, about 10 s', null])
  // he is a little late with it
  expect(says(110, 1)).toBe('1 parcel, any moment')
})
