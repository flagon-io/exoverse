import { expect, it } from 'vitest'
import { ALL_BOUGHT, BOUTIQUE, isSeasonal } from '../things/boutiques'
import { after } from '../story/deeds'
import { NEW } from '../story/story'
import { A_DAY, PAYS, SEASONS, seasonAt, skyGoesOff } from './calendar'

const at = (say: string) => Date.parse(`${say}Z`)
it('goes by the date where somebody is', () => {
  expect(seasonAt(at('2026-12-27T23:00:00'), 0)?.season.id).toBe('midwinter')
  expect(seasonAt(at('2026-12-27T23:00:00'), 3600)?.of).toBe('newyear 2026')
  expect(seasonAt(at('2027-01-03T12:00:00'), 0)?.of).toBe('newyear 2026')
  expect(seasonAt(at('2027-01-04T00:00:00'), 0)).toBeNull()
  expect(seasonAt(at('2027-04-01T12:00:00'), 0)?.season.id).toBe('fools')
  expect(seasonAt(at('2027-04-02T03:00:00'), -7 * 3600)?.season.id).toBe('fools')
  expect(seasonAt(at('2027-06-15T12:00:00'), 0)).toBeNull()
})
it('is never two at once', () => {
  const [day, of] = [([m, d]: [number, number]) => m * 100 + d, (s: (typeof SEASONS)[number], n: number) => (day(s.from) > day(s.to) ? n >= day(s.from) || n <= day(s.to) : n >= day(s.from) && n <= day(s.to))]
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= 31; d++) expect(SEASONS.filter((s) => of(s, m * 100 + d)).length, `${m}-${d}`).toBeLessThan(2)
})
it('sets the sky off at midnight, by the clocks there', () => {
  const s = SEASONS.find((o) => o.id === 'newyear')!
  const goes = (say: string, ahead = 0) => skyGoesOff(s, at(say), ahead)
  expect(goes('2026-12-31T23:49:00')).toBe(false)
  expect(goes('2026-12-31T23:51:00')).toBe(true)
  expect(goes('2027-01-01T00:20:00')).toBe(true)
  expect(goes('2027-01-01T00:31:00')).toBe(false)
  expect(goes('2027-01-01T07:05:00', -7 * 3600)).toBe(true)
  expect(goes('2026-12-29T19:02:00')).toBe(true)
  expect(goes('2027-02-01T19:02:00')).toBe(false)
})
it('pays for so many a day, and leaves something to keep', () => {
  let s = { ...NEW, begun: true }
  const start = s.cash
  let now = at('2026-12-29T12:00:00') / 1000
  const find = (k: number) => after(s, { do: 'find', season: 'newyear', spot: `10 ${k} 0` }, now)?.story
  for (let k = 0; k < A_DAY; k++) s = find(k)!
  expect(s.cash).toBe(start + PAYS * A_DAY)
  expect(s).toMatchObject({ bought: ['twentyseven'], on: ['twentyseven'], season: { all: A_DAY, of: 'newyear 2026' } })
  expect(find(99)).toBeUndefined()
  now += 86_400
  expect(find(0)).toBeDefined()
  s = find(0)!
  expect(find(0)).toBeUndefined()
  s = find(1)!
  expect(s.bought).toContain('mirrorball')
  now += 86_400 * 20
  expect(find(5)).toBeUndefined()
})
it('has every keepsake in exactly one season', () => {
  const given = SEASONS.flatMap((s) => s.gifts.map(([, what]) => what))
  expect(new Set(given).size).toBe(given.length)
  expect([...given].sort()).toEqual(ALL_BOUGHT.filter(isSeasonal).sort())
  for (const id of given) expect(BOUTIQUE[id]).not.toHaveProperty('price')
})
