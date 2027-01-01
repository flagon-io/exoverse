import { expect, test } from 'vitest'
import { IDEAS, ideaOf, nearly, PAGES, pages, pin, remark } from './notebook'
import { LEARN } from '../lore/learnt'
import { NEW, QUESTS } from './story'

const told = { ...NEW, begun: true, done: QUESTS.map((q) => q.id), lore: Object.fromEntries(PAGES.flatMap((p) => (p.read ? [[p.read, 1]] : []))) }
test('pages come with the quests that they are from', () => {
  expect(pages(NEW)).toEqual([])
  expect(pages({ ...NEW, begun: true })).toEqual([])
  expect(pages(told)).toEqual(PAGES)
  for (const p of PAGES) expect(QUESTS.some((q) => q.id === p.after), p.id).toBe(true)
  // some of it one has to have read somewhere, and it has to be there to be read
  for (const p of PAGES) if (p.read) expect([LEARN[p.read], pages({ ...told, lore: {} }).includes(p)], p.id).toEqual([1, false])
})
test('every page belongs to exactly one other', () => {
  for (const p of PAGES) expect(IDEAS.filter((i) => i.of.includes(p.id)).length, p.id).toBe(1)
})
test('two that belong together make an idea, once, either way around', () => {
  for (const i of IDEAS) {
    const [a, b] = i.of
    expect(pin(told, a, b)).toBe(i)
    expect(pin(told, b, a)).toBe(i)
    expect(pin({ ...told, ideas: [i.id] }, a, b)).toBe(null)
    expect(pin(NEW, a, b)).toBe(null)
  }
  expect(ideaOf('hum', 'hum')).toBe(null)
  expect(ideaOf('hum', 'warm')).toBe(null)
  expect(remark('hum', 'warm')).toBe(remark('warm', 'hum'))
})
test('what the story waits for is what begins to glow', () => {
  expect(nearly(told, (w) => w === 'idea:line')?.id).toBe('line')
  expect(nearly({ ...told, ideas: IDEAS.map((i) => i.id) }, () => true)).toBe(null)
})
