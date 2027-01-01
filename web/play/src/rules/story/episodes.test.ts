import { expect, it } from 'vitest'
import { ACTS, EPISODES, episodeOf, numberOf, over, questsOf, rough } from './episodes'
import { GODLY, NEW, QUESTS } from './story'

it('has a place for every quest, and quests for every episode that is written', () => {
  expect(QUESTS.filter((q) => !numberOf(q.chapter)).map((q) => q.id)).toEqual([])
  expect(EPISODES.filter((e) => !e.soon && !questsOf(e).length).map((e) => e.name)).toEqual([])
  expect(EPISODES.filter((e) => e.soon && questsOf(e).length).map((e) => e.name)).toEqual([])
  expect(new Set(EPISODES.map((e) => e.name)).size).toBe(EPISODES.length)
})
it('has exactly as many episodes as were decided, and most of the other universes among them', () => {
  expect(EPISODES.length).toBe(69)
  expect(ACTS.find((a) => a.name === 'Next door')!.episodes.length).toBeGreaterThan(8)
})
it('says which chapters are still being worked on, and never calls one finished that has something unwritten in it', () => {
  for (const a of ACTS.filter((a) => a.ready)) expect(a.episodes.filter((e) => e.soon), a.name).toEqual([])
  expect([1, 6, 7].map(rough)).toEqual([false, false, true])
})
it('starts with the first one, and goes on', () => {
  expect(episodeOf({ ...NEW, begun: true })).toBe(1)
  expect(over(NEW, EPISODES[0])).toBe(false)
  expect(over(GODLY, EPISODES[0])).toBe(true)
  const done = questsOf(EPISODES[0]).map((q) => q.id)
  expect(episodeOf({ ...NEW, begun: true, done })).toBe(2)
})
