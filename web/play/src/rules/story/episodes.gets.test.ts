import { expect, test } from 'vitest'
import { EPISODES, questsOf } from './episodes'

/** What a quest hands out, or is about making, and what the site calls it. The ship, the lab, the ring and the suitcase are no parts that somebody is paid. */
const CALLED: Record<string, string> = { cutter: 'cutter', portalgun: 'gun', blaster: 'blaster', burner: 'burner', fold: 'fold', throat: 'throat', camp: 'camp' }

test('the site says of each tool the episode in which one really gets it', () => {
  const real = EPISODES.flatMap((e) => questsOf(e).flatMap((q) => [q.pays?.part, ...q.steps.flatMap((t) => t.on.map((on) => /^made:(\w+)$/.exec(on)?.[1]))].flatMap((p) => (p && CALLED[p] ? [`${CALLED[p]} in ${e.name}`] : [])).concat(q.pays?.pack ? [`jetpack in ${e.name}`] : [])))
  const told = EPISODES.flatMap((e) => (e.gets ?? []).map((g) => `${g.id} in ${e.name}`))
  expect(real.filter((r) => !told.includes(r))).toEqual([])
  expect(told.filter((t) => [...Object.values(CALLED), 'jetpack'].some((id) => t.startsWith(`${id} in`)) && !real.includes(t))).toEqual([])
})
