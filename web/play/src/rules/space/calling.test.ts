import { expect, test } from 'vitest'
import { ACROSS, ALOFT, HOMEWARD, aloft, along, type Berth, fly, lasts, leagueOf, park, recall, summon, underWay, whereabouts } from './calling'
import { NEW, QUESTS, type Story } from '../story/story'
import { ENGINES } from './warp'

const T = 1_800_000_000
// spots at sea
const at = (on: string, site = '', lat = 0, lon = 0): Berth => ({ on, site, lat, lon, x: 0, z: 0, yaw: 0 })
const [SEA, BUOY, FAR] = [at('earth', '', 30, -40), at('earth', '', 30.05, -40), at('earth', '', -30, 140)]
const [TYCHO, GALE, PROXIMA, CANDY] = [at('moon', 'tycho'), at('mars', 'gale'), at('proximab', 'proximab'), at('candy', 'sugarfall')]
const own: Story = { ...NEW, begun: true, kit: ['cutter', 'portalgun'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'ship') + 1).map((q) => q.id), tank: { charge: 3 } }
const parked = park(own, SEA, T)!
const better = (s: Story, n: number): Story => ({ ...s, kit: ['cutter', 'portalgun', ...ENGINES.slice(0, n)] })

test('how long it takes', () => {
  expect(lasts(SEA, BUOY, 0)).toBeGreaterThanOrEqual(10)
  expect(lasts(SEA, BUOY, 0)).toBeLessThanOrEqual(20)
  expect(lasts(SEA, FAR, 0)).toBeLessThan(60)
  expect(lasts(SEA, GALE, 0)).toBeGreaterThanOrEqual(30)
  expect(lasts(SEA, GALE, 0)).toBeLessThanOrEqual(75)
  expect(lasts(PROXIMA, SEA, 0)).toBe(HOMEWARD)
  expect(lasts(SEA, CANDY, 0)).toBe(0)
  // but nobody ever loses one: home it finds from anywhere
  expect(lasts(CANDY, SEA, 0)).toBe(HOMEWARD)
  for (const to of [BUOY, FAR, TYCHO, GALE]) for (const e of [1, 2, 3] as const) expect(lasts(SEA, to, e)).toBeLessThanOrEqual(lasts(SEA, to, (e - 1) as 0))
  // where the engine doesn't go it can't be sent either
  expect(([0, 1, 2, 3] as const).map((e) => lasts(SEA, PROXIMA, e) > 0)).toEqual([false, false, true, true])
  expect(['moon', 'layover', 'mars', 'pluto', 'proximab', 'x25b', 'candy'].map(leagueOf)).toEqual(['near', 'near', 'inner', 'outer', 'star', 'star', 'far'])
})
test('only once there is one that runs, and only to where it can land', () => {
  expect([park(NEW, SEA, T), fly(NEW, SEA, T), summon(NEW, SEA, T), summon(own, SEA, T)]).toEqual([null, null, null, null])
  for (const no of [at('lost', 'lostfound'), at('under', 'lab'), at('mars', 'tycho'), at('mars'), at('earth', 'tycho')]) expect(summon(parked, no, T)).toBe(null)
  expect(summon(parked, at('layover'), T)).not.toBe(null)
  // nobody moves it by saying that it stands somewhere else
  expect(park(parked, TYCHO, T)).toBe(null)
})
test('it takes its time, and arrives by the clock, whoever is looking', () => {
  const s = summon(parked, TYCHO, T)!
  const all = lasts(SEA, TYCHO, 0)
  expect(s.ship).toEqual({ at: TYCHO, up: 0, from: SEA, left: T, there: T + all })
  expect(underWay(s.ship, T + all - 1)).toBe(true)
  expect(whereabouts(s.ship!, T + all)).toEqual({ at: TYCHO, to: null, share: 1, left: 0 })
  expect(s.tank.charge).toBe(3)
  // nobody gets into it on the way, or says that they have
  expect([fly(s, TYCHO, T + 5), park(s, TYCHO, T + 5)]).toEqual([null, null])
  expect(fly(s, TYCHO, T + all)!.ship).toMatchObject({ at: TYCHO, up: T + all, from: null })
})
test('off the earth it takes nothing, there and back', () => {
  const dry = { ...parked, tank: { charge: 0 } }
  expect(summon(dry, TYCHO, T)).not.toBe(null)
  expect(summon(dry, BUOY, T)).not.toBe(null)
  expect(summon(park({ ...own, tank: { charge: 0 } }, TYCHO, T)!, SEA, T)).not.toBe(null)
})
test('called twice, it goes to the second place', () => {
  const s = summon(parked, FAR, T)!
  const mid = T + Math.round(lasts(SEA, FAR, 0) / 2)
  const again = summon(s, SEA, mid)!
  // from where it is by then, and not from where it began
  expect(again.ship!.from!.lat).toBeLessThan(25)
  expect(again.ship!.from!.lat).toBeGreaterThan(-25)
  expect(again.ship!.there).toBeGreaterThan(mid + 7)
  const out = summon(parked, GALE, T)!
  const other = summon(out, TYCHO, T + 10)!
  expect(other.ship!.there - T).toBe(20 + lasts(SEA, TYCHO, 0))
})
test('called while somebody flies it, it does not come. Once nothing is heard of them, it does', () => {
  const s = fly(parked, BUOY, T)!
  expect(aloft(s.ship, T + 20)).toBe(true)
  expect(summon(s, SEA, T + 20)).toBe(null)
  expect(summon(s, FAR, T + ALOFT)!.ship!.from).toEqual(BUOY)
  expect(park(s, FAR, T + 5)!.ship).toMatchObject({ at: FAR, up: 0 })
})
test('a better engine on the way counts from the next way on', () => {
  const s = summon(parked, GALE, T)!
  expect(better(s, 3).ship!.there).toBe(T + lasts(SEA, GALE, 0))
  const there = better(s, 3).ship!.there
  expect(summon(better(s, 3), TYCHO, there)!.ship!.there).toBe(there + lasts(GALE, TYCHO, 3))
})
test('called off, it turns around and is back as long after as it was gone', () => {
  const s = summon(parked, TYCHO, T)!
  const back = recall(s, T + 12)!
  expect(back.ship).toMatchObject({ at: SEA, from: TYCHO, there: T + 24 })
  expect(whereabouts(back.ship!, T + 12).share).toBeCloseTo(1 - along(12, lasts(SEA, TYCHO, 0)), 6)
  expect(recall(parked, T)).toBe(null)
  expect(recall(s, s.ship!.there)).toBe(null)
})
test('around the back of the globe it takes the short way', () => {
  const s = { at: at('earth', '', 0, -179), up: 0, from: at('earth', '', 0, 179), left: T, there: T + 20 }
  expect(Math.abs(whereabouts(s, T + 10).at.lon)).toBeGreaterThan(179.9)
  expect(ACROSS[3]).toBeLessThan(ACROSS[0])
})
