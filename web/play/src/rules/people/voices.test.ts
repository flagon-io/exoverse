import { expect, it } from 'vitest'
import { after } from '../story/deeds'
import { CLERK } from '../story/journey'
import { NEW, open, QUESTS, type Story, TILDA } from '../story/story'
import { giver, goTo, news, PEOPLE, saidBy, unheard, voiceOf, waitsFor } from './voices'

const told = QUESTS.filter((q) => q.hello)
const upTo = (id: string, more: Partial<Story> = {}): Story => ({ ...NEW, begun: true, kit: ['cutter'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === id)).map((q) => q.id), ...more })

it('has somebody to meet for every quest that a person gives, or a thing that says it', () => {
  for (const q of told) {
    const by = voiceOf(q)
    if (by === 'met') expect(PEOPLE[giver(q)], `${q.id}: nobody can be met`).toBeTruthy()
    // a page is only what somebody has written down
    if (by === 'page') expect(giver(q), q.id).toMatch(/notebook$/)
    expect(saidBy(q), q.id).not.toMatch(by === 'telegram' || by === 'phone' || by === 'radio' ? /^(Tilda|The clerk|Gus)$/ : /^$/)
  }
  expect(told.some((q) => voiceOf(q) === 'met' && giver(q) === TILDA)).toBe(true)
  expect(told.some((q) => voiceOf(q) === 'met' && giver(q) === CLERK)).toBe(true)
})
it('sends one to Tilda before the bench, and goes on once she has said it', () => {
  const s = upTo('bench')
  expect(open(s).map((q) => q.id)).toEqual(['bench'])
  expect(goTo(s, open(s)[0])).toMatch(/Tilda/)
  expect(waitsFor(s, TILDA).map((q) => q.id)).toEqual(['bench'])
  expect(news(s, 'page', 'telegram', 'phone', 'radio', 'here')).toEqual([])
  const next = after(s, { do: 'tell', what: 'hear:bench', many: 1 }, 1)!.story
  expect(next.at.bench).toEqual([])
  expect(goTo(next, open(next)[0])).toBeNull()
  // once is enough
  expect(after(next, { do: 'tell', what: 'hear:bench', many: 1 }, 1)).toBeNull()
})
it('holds nobody up who does it without having asked', () => {
  const s = upTo('bureau', { stash: { rock: 9 }, drawers: 1 })
  const next = after(s, { do: 'move', what: { rock: 5 }, to: 'goods' }, 1)!.story
  expect(next.at.bureau).toEqual([1])
  expect(waitsFor(next, TILDA)).toEqual([])
})
it('only tells what has come up', () => {
  expect(after(upTo('bench'), { do: 'tell', what: 'hear:chair', many: 1 }, 1)).toBeNull()
  expect(after(upTo('bench'), { do: 'tell', what: 'hear:yard', many: 1 }, 1)).toBeNull()
})
it('sends nobody to Tilda once she is gone', () => {
  const ids = QUESTS.map((q) => q.id)
  for (let n = ids.indexOf('gone'); n < ids.length; n++) {
    const s = upTo(ids[n])
    for (const q of open(s)) if (unheard(s, q) && voiceOf(q) === 'met') expect(giver(q), q.id).not.toBe(TILDA)
  }
})
