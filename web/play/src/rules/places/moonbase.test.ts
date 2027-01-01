import { expect, test } from 'vitest'
import { LAUNCH } from '../story/journey'
import { LANDING } from '../space/launch'
import { along, arrives, BACK, BASE, FAR, FOUND, HEADING, HOME, leg, newRadio, ON_THE_WAY, owes, type Radio, ROCKS, roverAt, share, SHIP, STANDS, WAITS } from './moonbase'
import { NEW, plugged, QUESTS, type Story, tell } from '../story/story'

/** Somebody in that rocket, and as far as those steps. */
const upTo = (...deeds: string[]) => {
  const before = QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'launch')).map((q) => q.id)
  let s: Story = { ...NEW, begun: true, kit: ['cutter', 'portalgun'], done: before }
  for (const d of ['pad:see', 'pad:ask', 'pad:suit', 'pad:lift', 'pad:seat', 'ride:go', 'ride:stage', 'ride:stage', 'ride:switch', 'ride:window', ...deeds]) { const t = tell(s, d); expect(t.moved, d).toBe(true); s = t.story }
  return s
}
const says = (s: Story, x: number, z: number) => { for (const d of arrives(s, x, z)) s = tell(s, d).story; return s }

test('the rocket comes down at the site, and the ship is a drive away', () => {
  let s = upTo()
  expect([leg(s), roverAt(s), arrives(s, 1e5, 0)]).toEqual(['land', 'base', []])
  s = says(s, LANDING.x + 9, LANDING.z)
  expect([leg(s), roverAt(s), arrives(s, LANDING.x, LANDING.z)]).toEqual(['take', 'base', []])
  s = tell(s, 'rover:take').story
  // whoever loads the page anew has it next to them
  expect([leg(s), roverAt(s), arrives(s, ...along(0.5))]).toEqual(['drive', 'here', []])
  s = says(s, SHIP.x + 60, SHIP.z + 90)
  expect([leg(s), roverAt(s), plugged(s)]).toEqual([null, 'ship', false])
  for (const d of ['door:look', 'door:out', 'door:in']) s = tell(s, d).story
  expect([plugged(s), s.done.at(-1), roverAt(s), owes(s)]).toEqual([true, 'launch', 'ship', false])
})
test('whoever walks there gets there as well', () => {
  const s = says(upTo('land:base'), SHIP.x, SHIP.z + FOUND - 9)
  expect([leg(s), tell(s, 'door:look').moved]).toEqual([null, true])
  expect(tell(says(upTo(), SHIP.x, SHIP.z), 'door:look').moved).toBe(true)
})
test('the rover goes back later, and is with the crew from then on', () => {
  const done = QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'valet')).map((q) => q.id)
  let s: Story = { ...NEW, begun: true, kit: ['cutter', 'portalgun'], done }
  expect([owes(s), roverAt(s)]).toEqual([true, 'ship'])
  s = tell(s, 'valet').story
  expect([owes(s), roverAt(s)]).toEqual([false, 'base'])
})
test('whoever stands at the ship already has only the door left to do', () => {
  const at = Array.from({ length: LAUNCH.steps.findIndex((t) => t.on.includes('door:look')) }, (_, i) => LAUNCH.steps[i].many ?? 1)
  const s = { ...upTo(), at: { launch: at } }
  expect([leg(s), tell(s, 'door:look').moved]).toEqual([null, true])
})
test('it takes three to four minutes at the pace of a rover, and nothing large is in the way', () => {
  expect((FAR - FOUND) / 42).toBeGreaterThan(175)
  expect((FAR - FOUND) / 36).toBeLessThan(240)
  // as one drives, the ship is ahead
  expect([BASE.x - Math.sin(HEADING) * FAR, BASE.z - Math.cos(HEADING) * FAR].map(Math.round)).toEqual([SHIP.x, SHIP.z])
  for (let k = 0; k <= 1; k += 0.001) for (const r of ROCKS) expect(Math.hypot(r.x - along(k)[0], r.z - along(k)[1])).toBeGreaterThan(r.r + 8)
  // the big rock is on the right of whoever goes left
  expect(ROCKS[0]).toMatchObject(((p) => ({ x: p[0], z: p[1] }))(along(0.1, 54)))
})
test('everything on the site is on its level ground, and off the pad', () => {
  for (const o of [...STANDS.tents, STANDS.coffee, STANDS.flag, STANDS.sign, STANDS.rover, ...STANDS.crew]) { const far = Math.hypot(o.x, o.z); expect(far).toBeGreaterThan(28); expect(far).toBeLessThan(BASE.level) }
  for (const c of STANDS.crew) for (const t of STANDS.tents) expect(Math.hypot(c.x - t.x, c.z - t.z)).toBeGreaterThan(t.r + 3)
  expect(Math.hypot(STANDS.rover.x, STANDS.rover.z)).toBeLessThan(HOME)
  expect(Math.hypot(WAITS.x - SHIP.x, WAITS.z - SHIP.z)).toBeLessThan(FOUND)
})
test('all of it is heard on the way, one line at a time, also by whoever is quick', () => {
  for (const [lines, pace] of [[ON_THE_WAY, 42], [BACK, 42]] as const) {
    const radio = newRadio(lines)
    const heard: Radio[] = []
    const all = (FAR - FOUND) / pace
    for (let t = 0; t < all; t += 0.05) if (radio.tick(t / all, 0.05)) heard.push(radio.now()!)
    expect(heard).toEqual(lines)
  }
  // whoever turns around hears about it, a few times and no more
  const radio = newRadio(ON_THE_WAY)
  for (let t = 0; t < 60; t += 0.1) radio.tick(0.3, 0.1)
  let many = 0
  for (let t = 0; t < 300; t += 0.1) if (radio.tick(Math.max(0, 0.3 - t / 300), 0.1)) many++
  expect(many).toBeGreaterThan(0)
  expect(many).toBeLessThan(4)
  expect(share(SHIP.x, SHIP.z)).toBe(1)
})
