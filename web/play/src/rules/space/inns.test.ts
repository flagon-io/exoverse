import { expect, it } from 'vitest'
import { LEARN } from '../lore/learnt'
import { ACHIEVEMENTS } from '../story/achievements'
import { BANDS, INNS, KEPT, scrapAt, stateOf } from './inns'
import { siteNamed, SITES } from './planets'

it('has a landing site for every inn, and the server remembers all of it', () => {
  for (const id of INNS.map((i) => i.id)) expect(siteNamed(id)?.town, id).toBe(true)
  expect(new Set(SITES.map((s) => s.id)).size).toBe(SITES.length)
  for (const [what, times] of KEPT) expect(LEARN[what]).toBe(times)
})
it('opens an inn again once somebody has lit its lamp', () => {
  const out = INNS.find((i) => i.now === 'out')!
  expect(stateOf(out, {})).toBe('out')
  expect(stateOf(out, { [`lamp/${out.id}`]: 1 })).toBe('open')
  expect(out.host).toBeTruthy()
  // whoever stayed on Mars comes up from the cellar once there is another lamp to see
  const waits = INNS.find((i) => i.now === 'waits')!
  expect(stateOf(waits, { 'soup/oldmars': 1 })).toBe('waits')
  expect(stateOf(waits, { [`lamp/${out.id}`]: 1 })).toBe('open')
  expect(INNS.filter((i) => i.now === 'waits').map((i) => i.id)).toEqual(['oldmars'])
})
it('can be finished: there is as much soup and there are as many lamps as somebody is asked for', () => {
  const steps = (id: string) => ACHIEVEMENTS.find((a) => a.id === id)!.steps.at(-1)
  expect(steps('soups')).toBe(KEPT.filter(([k]) => k.startsWith('soup/')).length)
  expect(steps('lamps')).toBe(KEPT.filter(([k]) => k.startsWith('lamp/')).length)
})
it('leaves a scrap here and there, always the same one, and never a blue one', () => {
  const all = Array.from({ length: 2000 }, (_, i) => scrapAt('mars', i))
  const some = all.filter((s) => s !== null)
  expect(some.length / all.length).toBeGreaterThan(0.12)
  expect(some.length / all.length).toBeLessThan(0.28)
  expect(new Set(some.map((s) => s.band)).size).toBe(5)
  for (const s of some) { expect(BANDS[s.band]).toBeTruthy(); expect(Math.hypot(s.x, s.z)).toBeGreaterThan(50) }
  expect(scrapAt('mars', 7)).toEqual(scrapAt('mars', 7))
  // people have walked around up there, and would have brought it home
  expect(Array.from({ length: 500 }, (_, i) => scrapAt('moon', i)).filter(Boolean)).toEqual([])
})
