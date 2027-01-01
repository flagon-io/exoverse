import { afterEach, beforeEach, expect, it } from 'vitest'
import { after, type Deed } from './deeds'
import { AFTER, been, due, ENOUGH, HOURS, kept, places, TONIGHT } from './evening'
import { through } from './evening.fixture'
import { NEW, type Story } from './story'
import { LEARN } from '../lore/learnt'

const go = (s: Story, ...all: Deed[]) => all.reduce((now, d) => after(now, d, 1_800_000_000)?.story ?? now, s)
const some = (n: number) => Object.fromEntries(Object.keys(LEARN).filter((k) => !k.startsWith('moment/') && !places(through).has(k)).slice(0, n).map((k) => [k, 1]))

const was = TONIGHT.on
beforeEach(() => void (TONIGHT.on = true))
afterEach(() => void (TONIGHT.on = was))

it('counts different places, and each of them once', () => {
  const bare = places(through).size
  // to the same towns again, and what one knows already
  let s = go({ ...through, lore: some(3) }, { do: 'tell', what: 'stamp:0123456789ab', many: 1 }, { do: 'learn', what: Object.keys(some(1))[0] })
  expect(places(s).size).toBe(bare + 3)
  // where the story and the guide mean the same place it is one
  s = go(through, { do: 'learn', what: 'place/umbra' }, { do: 'learn', what: 'moment/crossing' })
  expect(places(s).size).toBe(bare)
  // the first morning, for whoever began long ago
  expect(places({ ...NEW, begun: true, done: ['up'] }).size).toBe(1)
})
it('never takes anything off for a door, for money or for time', () => {
  const s = { ...through, tank: { green: 9, charge: 9 }, cash: 900 }
  const then = go(s, { do: 'portal', to: 'sun' }, { do: 'door' }, { do: 'launch' }, { do: 'pay', cash: 300 })
  expect(then).not.toEqual(s)
  expect(places(then).size).toBe(places(s).size)
})
it('happens in one order, once, and not before its time', () => {
  const near = { ...through, lore: some(ENOUGH - places(through).size - 1) }
  const sung = go(near, { do: 'home', what: 'song' })
  expect(HOURS.filter((h) => due(sung, h))).toEqual([])
  let s: Story = { ...sung, stamps: [...sung.stamps, 'ba9876543210'] }
  expect(HOURS.filter((h) => due({ ...s, done: s.done.filter((id) => id !== AFTER) }, h))).toEqual([])
  for (const what of ['bowl', 'bowls', 'back', 'door', 'sock', 'chair'] as const) {
    expect(HOURS.filter((h) => due(s, h))).toEqual([what])
    s = go(s, { do: 'home', what })
  }
  expect(HOURS.filter((h) => due(s, h))).toEqual(['told', 'rota', 'visit'])
})
it('can be reached without a mile on the earth, and is no list to be finished', () => {
  const [least, most] = [places(through).size, places({ ...through, lore: LEARN }).size]
  console.log(`through: ${least}, everything off the earth: ${most}, enough: ${ENOUGH}`)
  expect(ENOUGH).toBeLessThan(least + (most - least) * 0.6)
  expect(ENOUGH).toBeGreaterThan(least + 60)
})
it('is nowhere while it is switched off, not even for whoever has had it', () => {
  TONIGHT.on = false
  const all = { ...through, lore: LEARN }
  // the song is remembered, and nothing comes of it
  const sung = go(all, { do: 'home', what: 'song' })
  expect(sung.evening).toEqual(['song'])
  for (const s of [sung, { ...all, evening: [...HOURS] }]) {
    expect([HOURS.filter((h) => due(s, h) || been(s, h)), kept(s)]).toEqual([[], []])
    for (const what of HOURS) expect(after(s, { do: 'home', what }, 1_800_000_000)).toBeNull()
  }
})
