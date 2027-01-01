import { expect, test } from 'vitest'
import { BLUEPRINT } from '../home/blueprint.schema'
import { known } from '../home/furniture'
import { below, CLOSET, doorOutline, FIXED, floorAt, floorsAt, GALLERY, HALL, hasDoor, hasSeat, inLab, KEEP, kept, LAB, labProblem, landingOf, polar, REACH, reachOf, roomOf, ROOMS, SEAT, STAGE, STAIR, type StationId, STATIONS, stationOf, within } from './labplan'
import { original, outlineOf, overlap } from '../home/layout'
import { NEW, QUESTS } from '../story/story'

const ITEMS = original(LAB)
const all = ROOMS.map((r) => r.id)

test('the lab is a plan like any other, of things that are known', () => {
  expect(() => BLUEPRINT.parse(LAB)).not.toThrow()
  for (const i of ITEMS) expect(known(i.kind), i.kind).toBe(true)
  expect(new Set(ITEMS.map((i) => i.key)).size).toBe(ITEMS.length)
})
test('every station is there, and nothing in the seed is wrong', () => {
  for (const id of Object.keys(STATIONS) as StationId[]) expect(stationOf(ITEMS, id), id).toBeTruthy()
  for (const i of ITEMS.filter((o) => !['rug'].includes(o.kind))) expect(labProblem(ITEMS, i), i.key).toBeNull()
})
test('the closets under the stairs are clear of the steps, and nothing stands in front of the drawers', () => {
  for (const a of [CLOSET.from, CLOSET.to]) { const [x, z] = polar(a, GALLERY.r); expect(Math.hypot(x - STAGE.x, z - STAGE.z)).toBeGreaterThan(STAGE.r + STAGE.steps * STAGE.tread) }
  expect(CLOSET.to).toBeLessThan(STAIR.solid)
  for (const id of ['store', 'finds'] as const) {
    const s = stationOf(ITEMS, id)!
    const front = outlineOf({ ...s, x: s.x - Math.sign(s.x) * 3.5, d: 5 })
    expect(ITEMS.filter((o) => o.key !== s.key && !['rug'].includes(o.kind) && overlap(outlineOf(o), front)).map((o) => o.key), id).toEqual([])
  }
})
test('one can stand in front of everything', () => {
  for (const id of Object.keys(REACH) as StationId[]) {
    const [x, z] = reachOf(stationOf(ITEMS, id)!, id)
    expect(kept(x, z, floorAt(x, z), 0.9, all).map((v) => Math.round(v * 100) / 100), id).toEqual([x, z].map((v) => Math.round(v * 100) / 100))
  }
})
test('what must not happen is said', () => {
  const bench = stationOf(ITEMS, 'bench')!
  const put = (x: number, z: number) => { const o = { ...bench, x, z }; return labProblem(ITEMS.map((i) => (i.key === o.key ? o : i)), o) }
  expect(put(0, 60)).toBe('Outside the lab')
  expect(put(0, 24)).toBe('Has to stay clear')
  expect(put(-17, -19)).toBe('Something stands there')
  // a wardrobe right across Mother’s room, with her behind it
  const [x, z] = within(roomOf('mother'), 0, 5)
  const wide = { ...bench, key: 'new.1', kind: 'wardrobe', x, z, w: 12.4, d: 2, turn: stationOf(ITEMS, 'jar')!.turn }
  expect(labProblem([...ITEMS, wide], wide)).toBe('Nobody gets past it')
  expect(Object.keys(KEEP)).toContain('gate')
})
test('one comes out on the landing, and can walk down, up the stairs, and not off the gallery', () => {
  const { x, z, y } = landingOf(ITEMS)
  expect(y).toBe(STAGE.y)
  expect(floorAt(x, z)).toBe(STAGE.y)
  // down the middle, by steps that a foot can take
  let was: number = STAGE.y
  for (let s = z; s > 8; s -= 0.25) { const now = floorAt(0, s); expect(was - now).toBeLessThan(1); was = now }
  expect(was).toBe(0)
  // up along the wall
  let [feet, deg] = [STAGE.y as number, 14]
  for (; deg < 100; deg += 0.5) {
    const [px, pz] = polar(deg, 37)
    const next = Math.max(...floorsAt(px, pz).filter((f) => f <= feet + 2.2))
    expect(Math.abs(next - feet)).toBeLessThan(1)
    feet = next
    expect(kept(px, pz, feet, 0.9, []).map(Math.round)).toEqual([px, pz].map(Math.round))
  }
  expect(feet).toBe(GALLERY.y)
  const [gx, gz] = kept(...polar(100, 30), GALLERY.y, 0.9, [])
  expect(Math.hypot(gx, gz)).toBeGreaterThan(GALLERY.r)
})
test('a room is only there when it is open', () => {
  for (const r of ROOMS) {
    const [x, z] = within(r, 0, r.long / 2)
    expect(kept(x, z, 0, 0.9, all).map(Math.round)).toEqual([x, z].map(Math.round))
    expect(Math.hypot(...kept(x, z, 0, 0.9, []))).toBeLessThan(HALL.r)
    // through its door, without getting stuck
    for (let v = -5; v < r.long - 1; v += 0.5) { const p = within(r, 0, v); expect(kept(...p, 0, 0.9, [r.id]).map((n, i) => Math.abs(n - p[i]) < 1e-6)).toEqual([true, true]) }
    expect(hasDoor(NEW, r.id)).toBe(false)
  }
  expect(hasDoor({ ...NEW, done: ['ship'] }, 'dock')).toBe(true)
  // no two of them share any ground
  const boxes = ROOMS.map((r) => ([[-r.half, 1.2], [r.half, 1.2], [r.half, r.long], [-r.half, r.long]] as const).map(([u, v]) => within(r, u, v)))
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(false)))
  expect(roomOf('dock').name).toBe('The dock')
})
test('there is a door for the seat for as long as somebody needs it, and then a wall again', () => {
  const upTo = (id: string) => ({ ...NEW, begun: true, done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === id)).map((q) => q.id) })
  const row = upTo('row')
  expect([hasSeat(NEW), hasSeat(row)]).toEqual([false, false])
  const back = { ...row, done: [...row.done, 'row'] }
  const seen = { ...back, done: [...back.done, 'opening'] }
  expect([hasSeat(back), hasSeat(seen), hasSeat({ ...seen, done: [...seen.done, 'mess'] })]).toEqual([true, true, false])
  // Tilda is gone, and there is nobody left to shake hands with
  expect(hasSeat({ ...seen, done: [...seen.done, 'weekend'] })).toBe(false)
  // it takes nothing from the others, and one stands in front of it
  for (const r of ROOMS) expect(overlap(doorOutline(SEAT), doorOutline(r)), r.id).toBe(false)
  for (const v of [-7, -4, -2]) { const p = within(SEAT, 0, v); expect(kept(...p, 0, 0.9, []).map((n, i) => Math.abs(n - p[i]) < 1e-6)).toEqual([true, true]) }
  expect(labProblem(ITEMS.map((i) => (i.kind === 'sofa' ? { ...i, x: within(SEAT, 0, -5)[0], z: within(SEAT, 0, -5)[1] } : i)), { ...ITEMS.find((i) => i.kind === 'sofa')!, x: within(SEAT, 0, -5)[0], z: within(SEAT, 0, -5)[1] })).toBe('Has to stay clear')
})
test('nothing of the seed stands where it has to stay clear', () => {
  for (const i of ITEMS.filter((o) => o.kind !== 'labgate')) expect(FIXED.some((f) => overlap(outlineOf(i, 0.12), f)), i.key).toBe(false)
})
test('whatever a step says is in the lab has a mark there, and one on the hatch', () => {
  // a page of the notebook is pinned wherever one is
  const steps = QUESTS.filter((q) => !q.soon).flatMap((q) => q.steps).filter((t) => /\b(in|into|to) your lab\b/.test(t.say))
  expect(steps.length).toBeGreaterThan(8)
  expect(steps.filter((t) => !t.on.some((on) => inLab(on) || on.startsWith('idea:'))).map((t) => [t.say, t.on])).toEqual([])
  const before = (id: string) => ({ ...NEW, begun: true, done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === id)).map((q) => q.id) })
  expect([below(before('gun')), below(before('mail0'))]).toEqual([true, false])
})
