import { expect, test } from 'vitest'
import { type Berth, lasts, park, summon } from './calling'
import { after, type Deed } from '../story/deeds'
import { body, daysAt, placeOf, SITES } from './planets'
import { AU, CARRIED, DARK, endOf, ENDS, FUELS, HOT, LAST, push, questFor, reached, reachOf, RIM, ringIn, ringOf, sails, sunAt, tooFar, wayTo, WEAK } from './range'
import { LIGHT_YEAR } from './galaxy'
import { NEW, open, PARTS, QUESTS, make, type Story, wants } from '../story/story'
import { ENGINES } from './warp'

const upTo = (id: string) => QUESTS.slice(0, QUESTS.findIndex((q) => q.id === id)).filter((q) => !q.soon).map((q) => q.id)
/** Somebody with a ship, and so many parts for it. */
const pilot = (n: number, more: Partial<Story> = {}): Story => ({ ...NEW, begun: true, kit: ['cutter', 'portalgun', 'starter', ...ENGINES.slice(0, n)], done: upTo('tinker'), ...more })
const T = 1_800_000_000

test('each fuel has its ring', () => {
  expect((['moon', 'layover', 'venus', 'mars'] as const).map(ringOf)).toEqual([0, 0, 0, 0])
  expect((['sun', 'mercury', 'jupiter', 'saturn', 'pluto', 'voyager1'] as const).map(ringOf)).toEqual([1, 1, 1, 1, 1, 1])
  expect((['proxima', 'trappiste', 'hole', 'pillars'] as const).map(ringOf)).toEqual([2, 2, 2, 2])
  expect((['andromeda', 'cartwheel', 'candy'] as const).map(ringOf)).toEqual([3, 3, 3])
})
test('sunlight gets weaker, and ends behind Mars', () => {
  const at = (au: number) => push(0, au * AU)
  const all = [0.72, 1, 1.4, 1.67, 1.72, 1.79].map(at)
  expect(all).toEqual([...all].sort((a, b) => b - a))
  expect(at(0.72)).toBeGreaterThan(1.8)
  expect(at(1.67)).toBeGreaterThan(0.3)
  expect(at(1.79)).toBeLessThan(0.06)
  // however patient somebody is, it is a place that ends it
  expect([0.3, HOT + 0.01, 0.72, 1, 1.67, WEAK, DARK + 0.01, 30].map((au) => endOf(0, au * AU))).toEqual(['hot', null, null, null, null, null, 'dark', 'dark'])
  // a word for it at every step of the way
  expect([0.4, 0.72, 1, 1.4, 1.6, 1.75, 1.9].map((au) => sunAt(au * AU).say)).toEqual(['More than enough', 'More than enough', 'Full sun', 'Half', 'A third', 'A candle', 'No sun'])
})
test('Venus and Mars are never outside of it, wherever they are, and Mercury and Jupiter always are', () => {
  for (let i = 0; i < 400; i++) {
    const days = daysAt(T * 1000) + i * 11
    const far = (id: 'venus' | 'mars' | 'mercury' | 'jupiter' | 'pluto' | 'voyager1') => Math.hypot(...placeOf(id, days, [0, 0, 0]))
    expect([far('venus'), far('mars')].map((km) => endOf(0, km))).toEqual([null, null])
    expect([far('mercury'), far('jupiter')].every((km) => endOf(0, km))).toBe(true)
    expect([far('mercury'), far('pluto')].map((km) => endOf(1, km))).toEqual([null, null])
  }
  expect(endOf(1, Math.hypot(...placeOf('voyager1', daysAt(T * 1000), [0, 0, 0])))).toBe(null)
})
test('the other engines have an end as well, and the best has none', () => {
  expect([endOf(1, (LAST - 1) * AU), endOf(1, (LAST + 1) * AU), endOf(2, (RIM - 1) * LIGHT_YEAR), endOf(2, (RIM + 1) * LIGHT_YEAR), endOf(3, 1e30)]).toEqual([null, 'last', null, 'rim', null])
  expect(endOf(2, Math.hypot(...body('hole').at!))).toBe(null)
  expect(Object.values(ENDS).map((e) => FUELS[e.next].part)).toEqual(['burner', 'burner', 'fold', 'throat'])
})
test('a part belongs to its quest, whatever is in the bag', () => {
  const rich = Object.fromEntries(['rock', 'metal', 'crystal', 'ice', 'ember', 'oddium'].map((g) => [g, 60]))
  const s = pilot(0, { stash: rich })
  expect(make(s, 'burner')).toBe(null)
  for (const [i, part] of ENGINES.entries()) {
    expect(PARTS[part].quest).toBe(FUELS[i + 1].quest)
    const there = pilot(i, { stash: rich, done: upTo(PARTS[part].quest!) })
    expect(open(there).map((q) => q.id)).toContain(PARTS[part].quest)
    expect(make(there, part)?.kit).toContain(part)
  }
  expect([questFor(s, 1), questFor({ ...s, done: [...s.done, 'mine'] }, 1)]).toEqual(['mine', 'burner'])
})
test('nothing of the story happens where one can’t have got to', () => {
  const census = pilot(0, { done: upTo('census') })
  const pluto: Deed = { do: 'tell', what: 'land:pluto', many: 1 }
  expect(wants(census, 'land:pluto')).toBe(true)
  expect(after(census, pluto, T)).toBe(null)
  expect(after({ ...census, kit: [...census.kit, 'burner'] }, pluto, T)).not.toBe(null)
  // a door of one's own gets there as well
  expect(after({ ...census, kit: [...census.kit, 'door'] }, pluto, T)).not.toBe(null)
  expect([[], ['door'], ['door', 'coil'], ['door', 'coil', 'lens']].map((k) => reachOf(pilot(0, { kit: ['cutter', 'portalgun', ...k] as Story['kit'] })))).toEqual([0, 1, 2, 3])
  expect(reachOf({ ...NEW, begun: true, kit: ['cutter', 'portalgun'] })).toBe(-1)
  expect(reached({ ...NEW, begun: true }, CARRIED[0])).toBe(true)
})
test('a ship is where it can be, and one that is farther already comes home', () => {
  const at = (on: string, site = ''): Berth => ({ on, site, lat: 0, lon: 0, x: 0, z: 0, yaw: 0 })
  const s = park(pilot(0), at('earth'), T)!
  expect(['moon', 'mars', 'mercury', 'pluto', 'proximab', 'candy'].map((on) => sails(s, on))).toEqual([true, true, false, false, false, false])
  expect(after(s, { do: 'fly', at: at('pluto', 'pluto') }, T)).toBe(null)
  expect(summon(s, at('pluto', 'pluto'), T)).toBe(null)
  // off the earth without a charge
  expect(summon(s, at('moon', 'tycho'), T)).not.toBe(null)
  const far: Story = { ...s, ship: { at: at('pluto', 'pluto'), up: 0, from: null, left: 0, there: 0 } }
  expect(after({ ...far, ship: { ...far.ship!, up: T } }, { do: 'fly', at: at('pluto', 'pluto') }, T + 5)).not.toBe(null)
  expect(summon(far, at('earth'), T)).not.toBe(null)
  expect(lasts(at('earth'), at('proximab', 'proximab'), 1)).toBe(0)
})

test('Mars and Venus come before the first thing that burns', () => {
  const [oven, burner] = ['oven', 'burner'].map((id) => QUESTS.findIndex((q) => q.id === id))
  for (const q of QUESTS.slice(0, burner)) for (const t of q.steps) for (const o of t.on) expect(ringIn(o) ?? 0, `${q.id} ${o}`).toBe(0)
  expect(oven).toBeLessThan(burner)
})
test('every place of the story is one that is known', () => {
  for (const q of QUESTS) for (const t of q.steps) for (const o of t.on) if (/^near:|^sight:/.test(o)) expect(ringIn(o), o).not.toBe(null)
  expect(SITES.every((x) => x.on)).toBe(true)
})
test('on the way back the sun is in front, and it doesn’t take forever', () => {
  expect(push(0, 1.79 * AU, false)).toBeGreaterThan(0.25)
  expect([push(1, 30 * AU), push(3, 1e30)]).toEqual([1, 1])
})
test('whoever is stopped is not told what goes farther, but there is always a way there', () => {
  expect(tooFar('Pluto', 0)).toBe('Pluto is too far for sunlight')
  for (const [i, f] of FUELS.entries()) for (const e of Object.values(ENDS)) if (i >= e.next) expect(e.title + e.say).not.toContain(f.name)
  expect(tooFar('the sun', 0, true)).toMatch(/^The sun is too hot/)
  // a new ship: the mine is not open yet, but what leads there is
  expect(wayTo(pilot(0), questFor(pilot(0), 1))?.id).toBe('tinker')
  expect(wayTo(pilot(0, { done: upTo('burner') }), 'burner')?.id).toBe('burner')
  expect(wayTo(pilot(1, { done: [...upTo('burner'), 'burner'] }), 'burner')).toBe(null)
  // from anywhere on the main line there is a way to every fuel that is still missing
  for (const q of QUESTS.filter((o) => !o.soon)) for (const [i, f] of FUELS.entries()) {
    const s = pilot(0, { done: upTo(q.id) })
    if (i && !s.done.includes(f.quest)) expect(wayTo(s, f.quest), `${q.id} to ${f.quest}`).not.toBe(null)
  }
})
