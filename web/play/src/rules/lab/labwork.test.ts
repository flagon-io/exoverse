import { expect, it, test } from 'vitest'
import { HALL, KEEP, ROOMS, roomOf, STATIONS, type StationId, within } from './labplan'
import { HANG, keeps, laid, labWrongs, SEED } from './labwork'
import { EMPTY, type Item, type Layout } from '../home/layout'
import { dice } from '../base/rough'

test('the lab is right as it comes, and keeps what the story needs', () => {
  expect(labWrongs(null)).toEqual([])
  expect(labWrongs(EMPTY)).toEqual([])
  for (const id of Object.keys(KEEP) as StationId[]) {
    expect(keeps(STATIONS[id])).toBeTruthy()
    expect(labWrongs({ ...EMPTY, removed: [STATIONS[id]] })).toContainEqual({ key: STATIONS[id], why: KEEP[id] })
  }
  expect(keeps('main.sofa.1')).toBeNull()
  expect(labWrongs({ ...EMPTY, removed: ['main.sofa.1'] })).toEqual([])
})
test('what the seed has no more is passed over', () => {
  expect(laid({ moved: { 'main.gone.1': { layer: 'main', x: 1, y: 0, z: 1, turn: 0 } }, removed: ['main.gone.2'], added: [] })).toEqual([...SEED])
})

const two = (n: number) => Math.round(n * 100) / 100
/** Labs that people might make, and some that nobody should. */
function labs(): Layout[] {
  return Array.from({ length: 48 }, (_, n) => {
    const roll = dice(n * 77 + 5)
    const spot = () => {
      if (roll() < 0.25) { const r = ROOMS[Math.floor(roll() * ROOMS.length)]; const [x, z] = within(r, (roll() - 0.5) * r.half * 2, roll() * r.long); return { x: two(x), z: two(z) } }
      const [a, r] = [roll() * Math.PI * 2, Math.sqrt(roll()) * (HALL.r + 1)]
      return { x: two(Math.sin(a) * r), z: two(Math.cos(a) * r) }
    }
    const place = () => ({ layer: roll() < 0.02 ? 'up' as const : 'main' as const, ...spot(), y: roll() < 0.8 ? 0 : two(roll() * (HANG + 1)), turn: Math.floor(roll() * 24) * 15 })
    const few = <T,>(all: readonly T[], share: number) => all.filter(() => roll() < share)
    return {
      moved: Object.fromEntries(few(SEED, n % 3 ? 0.06 : 0.02).map((i) => [i.key, place()])),
      removed: few(SEED, 0.05).map((i) => i.key),
      added: Array.from({ length: Math.floor(roll() * 5) }, (_, k): Item => ({ key: `new.${n}-${k}`, kind: 'partition', ...place(), w: two(0.5 + roll() * 14), d: two(0.2 + roll() * 3), h: roll() < 0.2 ? 0.05 : two(0.3 + roll() * 7) })),
    }
  })
}
it('writes down labs that the server has to think the same of', async () => {
  const mother = within(roomOf('mother'), 0, 5)
  const all: Layout[] = [EMPTY, { ...EMPTY, added: [{ key: 'new.wall', kind: 'partition', layer: 'main', x: two(mother[0]), y: 0, z: two(mother[1]), w: 12.4, d: 1, h: 8, turn: 125 }] }, ...labs()]
  const out = all.map((layout) => ({ layout, wrong: labWrongs(layout) }))
  // some of each kind, or nothing is compared
  const said = new Set(out.flatMap((o) => o.wrong.map((w) => w.why)))
  for (const why of ['Outside the lab', 'Has to stay clear', 'Something stands there', 'Nobody gets past it']) expect(said).toContain(why)
  expect(out.filter((o) => !o.wrong.length).length).toBeGreaterThan(3)
  await expect(`${JSON.stringify(out)}\n`).toMatchFileSnapshot('../../../../../internal/content/testdata/lab.json')
}, 60_000)
