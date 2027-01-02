import { expect, it } from 'vitest'
import { EPISODES, questsOf } from './episodes'
import { aim, AIMS, BEATS, LAST, soFar } from './sofar'
import { QUESTS } from './story'

/** The main line in the order in which one plays it. */
const LINE = [...new Set(EPISODES.flatMap((e) => questsOf(e)).map((q) => q.id))]
const place = (id: string) => LINE.indexOf(id)

it('hangs on quests that there are, in the order in which they come', () => {
  for (const id of [...BEATS.map((b) => b.after), ...AIMS.map((a) => a.until)]) expect(place(id), id).toBeGreaterThanOrEqual(0)
  const sorted = (ids: string[]) => ids.map(place).every((n, i, all) => !i || n > all[i - 1])
  expect(sorted(BEATS.map((b) => b.after))).toBe(true)
  expect(sorted(AIMS.map((a) => a.until))).toBe(true)
})
it('says at any moment what one is after, and never tells what has not happened yet', () => {
  expect(soFar({ done: [] })).toEqual([])
  expect(aim({ done: [] })).toBe(AIMS[0].say)
  expect(aim({ done: LINE })).toBe(LAST)
  for (const [i] of LINE.entries()) expect(soFar({ done: LINE.slice(0, i) }).length).toBe(BEATS.filter((b) => place(b.after) < i).length)
})
it('keeps out of it what one finds out later', () => {
  const upTo = (id: string) => [...BEATS.filter((b) => place(b.after) < place(id)).map((b) => b.say), ...AIMS.filter((a) => place(a.until) <= place(id)).map((a) => a.say)].join(' ')
  expect(upTo('layover')).not.toMatch(/alien|Layover|war\b|not from earth/i)
  expect(upTo('gone')).not.toMatch(/Tilda is gone/)
  expect(upTo('red')).not.toMatch(/\bred\b|hell/i)
  expect(upTo('chair')).not.toMatch(/gold/i)
  expect(upTo('encore')).not.toMatch(/Lull/)
  expect([...BEATS, ...AIMS].map((b) => b.say).join(' ')).not.toMatch(/\bPells?\b|Ollum/i)
})
it('is short enough to be read in one go', () => {
  for (const b of BEATS) expect(b.say.length, b.after).toBeLessThan(420)
  for (const a of AIMS) expect(a.say.length, a.until).toBeLessThan(150)
  expect(QUESTS.length).toBeGreaterThan(0)
})
