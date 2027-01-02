import { expect, test } from 'vitest'
import { ACTS, EPISODES, questsOf } from './episodes'
import { QUESTS } from './story'
import { isSide, trunkOf } from './tree'

test('every episode and every quest of it is on the tree once', () => {
  const all = ACTS.flatMap((a) => { const { stops, loose } = trunkOf(a); return [...stops.flatMap((t) => [...t.main, ...t.sides.flatMap((b) => b.quests)]), ...loose.flatMap((b) => b.quests)] })
  expect(all.map((q) => q.id).sort()).toEqual(EPISODES.flatMap(questsOf).map((q) => q.id).sort())
  expect(new Set(all).size).toBe(all.length)
})
test('nothing on the trunk waits for something on the side', () => {
  for (const q of QUESTS.filter((o) => !isSide(o))) for (const id of q.after ?? []) expect(isSide(QUESTS.find((o) => o.id === id)!), `${q.id} after ${id}`).toBe(false)
})
