import { describe, expect, it } from 'vitest'
import { passing, WONDERS } from '../story/achievements'
import { CLOSE, feetTo, howKnown, leads, ledOff, sights } from './known'
import { LANDMARKS } from '../earth/landmarks'
import { bodyIdOf } from '../lore/homes'
import { NEW, QUESTS, type Story } from '../story/story'

const begun: Story = { ...NEW, begun: true }
const SEA = { lat: -48.8, lon: -123.4 }
const [one] = WONDERS

describe('the sights of the earth', () => {
  it('names nothing to somebody at sea who has been nowhere, and only counts', () => {
    const s = sights(begun, SEA)
    expect([s.been, s.walked, s.near]).toEqual([[], [], []])
    expect(s.hidden.length + s.led.length).toBe(WONDERS.length)
    for (const h of s.hidden) expect(Object.keys(h).sort()).toEqual(['lat', 'lon'])
  })
  it('names what is around the corner, and what one has seen', () => {
    const s = sights(begun, one)
    expect(s.near).toContain(one)
    for (const l of s.near) expect(feetTo(l, one)).toBeLessThan(CLOSE)
    const seen = sights({ ...begun, been: [`seen:${one.id}`] }, SEA)
    expect(seen.been).toEqual([one])
    expect(seen.hidden).toHaveLength(sights(begun, SEA).hidden.length - 1)
  })
  it('never lets on about the places the story keeps to itself', () => {
    const quiet = LANDMARKS.filter((l) => !WONDERS.includes(l))
    expect(quiet.length).toBeGreaterThan(0)
    for (const q of quiet) {
      const s = sights(begun, q)
      expect(s.near).not.toContain(q)
      expect(s.hidden).not.toContainEqual({ lat: q.lat, lon: q.lon })
    }
  })
  it('has every capital by its name, until somebody has been to it', () => {
    const seat = (region: string, lat: number, drawn = '') => ({ region, name: `Dome of ${region}`, city: 'Town', lat, lon: SEA.lon, deep: 200, turn: 0, wide: 300, drawn, of: region, style: 'dome' as const })
    const all = [seat('US-VT', 10), seat('US-UT', 12, 'capitol'), seat('FR', 14)]
    const [before, far] = [sights(begun, SEA), sights(begun, SEA, all)]
    expect(far.capitals.map((l) => l.id)).toEqual(['capitol US-VT', 'capitol', 'capitol FR'])
    // the one that is a landmark as well isn't there twice
    expect([far.hidden.length, far.been]).toEqual([before.hidden.length - 1, []])
    const been = sights({ ...begun, been: ['capital:US-VT', 'seen:capitol'] }, SEA, all)
    expect(been.capitals.map((l) => l.id)).toEqual(['capitol FR'])
    expect(been.been.map((l) => l.id)).toEqual(['capitol', 'capitol US-VT'])
    expect(passing({ lat: 10, lon: SEA.lon }, false, all)).toEqual(['capital:US-VT'])
  })
  it('measures the short way around', () => {
    expect(feetTo({ lat: 0, lon: 179.9 }, { lat: 0, lon: -179.9 })).toBeLessThan(80_000)
  })
})

describe('where quests lead', () => {
  it('only counts the step that somebody is at', () => {
    expect(leads(begun)).toEqual([])
    // every quest that sends one somewhere sends one to a landmark, or to a world that there is
    for (const q of QUESTS) for (const on of q.steps?.flatMap((x) => x.on) ?? []) if (on.startsWith('visit:')) expect(LANDMARKS.some((l) => l.id === on.slice(6)) || bodyIdOf(on.slice(6)), `${q.id}: ${on}`).toBeTruthy()
  })
})

describe('off the earth', () => {
  const none = new Set<string>()
  it('goes by where one has been, then by quests, then by what is in reach', () => {
    expect(howKnown(begun, new Set(['land:x']), new Set(['x']), { space: 'pluto', site: 'x' })).toBe('been')
    expect(howKnown(begun, none, new Set(['x']), { space: 'pluto', site: 'x' })).toBe('led')
    expect(howKnown(begun, none, new Set(['pluto']), { space: 'pluto', site: 'x' })).toBe('led')
    expect(howKnown(begun, none, none, { space: 'pluto', site: 'x' })).toBeNull()
    expect(ledOff(begun).size).toBe(0)
  })
})
