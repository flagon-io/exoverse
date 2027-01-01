import { describe, expect, it } from 'vitest'
import { homeNamed } from './homes.fixture'
import { parts } from './furniture'
import { type Item, original, stood } from './layout'
import type { Plan } from './plan'
import { dry, land, pours, settled } from './settle'
import { HOMES, starter } from './starters'
import { screenOf } from './uses'

// one floor of 36 by 26, a foot up, with outer walls and nothing in it
const cottage = homeNamed('cottage')
const plan = { ...cottage, floors: { ...cottage.floors, main: { ...cottage.floors.main, things: [] } } } as Plan
const put = (kind: string, x: number, z: number, [w, d, h]: [number, number, number], turn = 0, y = 1): Item => ({ key: `t.${kind}.${x}.${z}`, layer: 'main', kind, x, y, z, w, d, h, turn })
const find = (all: Item[], kind: string) => all.filter((i) => i.kind === kind)
const drawn = (i: Item, look = 0) => parts(i.kind, i.w, i.h, i.d, i.look ?? look, undefined, i.as)
/** The highest thing drawn right at a spot of something, or nothing. */
const top = (i: Item) => Math.max(...drawn(i).map((p) => i.y + p.y[1]))

describe('a television', () => {
  const tv = (y: number, x = 9, z = 12) => put('television', x, z, [4.6, 0.8, 2.9], 0, y)
  it('gets a stand of its own on the bare floor', () => {
    const [now] = settled([tv(1)], plan)
    expect(now.as?.stand).toBeDefined()
    expect(now.y).toBeGreaterThan(1.6)
    expect(now.as!.stand!.w).toBeGreaterThanOrEqual(now.w)
    expect(now.as!.stand!.h).toBeCloseTo(now.y - 1, 2)
    // the stand reaches down to the floor, and is something to bump into
    expect(Math.min(...drawn(now).map((p) => now.y + p.y[0]))).toBeCloseTo(1, 1)
    expect(drawn(now).some((p) => p.stop && now.y + p.y[0] < 1.6)).toBe(true)
    // where somebody on the sofa looks
    expect((now.y + top(now)) / 2).toBeGreaterThan(3)
    expect((now.y + top(now)) / 2).toBeLessThan(5.2)
  })
  it('needs none on furniture', () => {
    const now = find(settled([put('tvstand', 9, 12, [5, 1.5, 1.7]), tv(2.7)], plan), 'television')[0]
    expect(now.as?.stand).toBeUndefined()
    expect(now.y).toBe(2.7)
  })
  it('needs none on a wall, and has no foot there', () => {
    const [now] = settled([tv(4, 14, 0.7)], plan)
    expect(now.as).toMatchObject({ hung: true })
    expect(now.as?.stand).toBeUndefined()
    expect(now.y).toBe(4)
  })
  it('floats nowhere: high up without a wall, it comes down', () => expect(settled([tv(4)], plan)[0].as?.stand).toBeDefined())
  it('goes onto the stand it is dropped on, and to the floor beside it', () => {
    const stand = put('tvstand', 9, 12, [5, 1.5, 1.7])
    expect(land(tv(1), [stand], plan).y).toBeCloseTo(2.7)
    expect(land(tv(2.7, 9, 18), [stand], plan).y).toBe(1)
  })
  it('is the same with a monitor', () => {
    const monitor = (y: number) => put('monitor', 9, 12, [2.2, 0.7, 1.9], 0, y)
    expect(settled([monitor(1)], plan)[0].as?.stand).toBeDefined()
    expect(find(settled([put('desk', 9, 12, [5, 2.5, 2.45]), monitor(3.45)], plan), 'monitor')[0].as?.stand).toBeUndefined()
  })
})

describe('a computer without a screen', () => {
  const desk = put('desk', 9, 12, [5, 2.5, 2.45])
  const chair = put('greenchair', 9, 14.2, [2, 2, 3.6], 180)
  const tower = put('computer', 11, 12, [0.8, 1.6, 1.6], 0, 3.45)
  it('gets one on its desk, with a keyboard and a mouse, for whoever sits there', () => {
    const now = settled([desk, chair, tower], plan)
    for (const kind of ['monitor', 'keyboard', 'mouse']) {
      const [i, more] = find(now, kind)
      expect(more, kind).toBeUndefined()
      expect(i.y, kind).toBeCloseTo(3.45)
      expect(Math.abs(i.x - desk.x) + i.w / 2, kind).toBeLessThanOrEqual(desk.w / 2 + 0.01)
      expect(Math.abs(i.x - tower.x), `${kind} in the tower`).toBeGreaterThanOrEqual((i.w + tower.w) / 2 - 0.01)
    }
    expect(screenOf(chair, now)?.kind).toBe('monitor')
  })
  it('keeps the one it has', () => {
    for (const [kind, size] of [['monitor', [2.2, 0.7, 1.9]], ['laptop', [1.2, 1, 0.8]]] as const) {
      const now = settled([desk, chair, tower, put(kind, 9, 11.6, [...size], 0, 3.45)], plan)
      expect(now.some((i) => i.key.startsWith('made.')), kind).toBe(false)
    }
  })
})

describe('a sink', () => {
  const cabinet = put('cabinet', 7, 1.32, [6, 2.1, 3])
  const sink = (h = 3, x = 7, z = 1.32) => put('sink', x, z, [3, 2.1, h], 0, h < 1.5 ? 4 : 1)
  it.each([3, 0.5])('that is %s high hangs in the cabinet it was drawn over, and that is open there', (h) => {
    const now = settled([cabinet, sink(h)], plan)
    const [s, c] = [find(now, 'sink')[0], find(now, 'cabinet')[0]]
    expect(s.y).toBeCloseTo(4)
    expect(s.h).toBeLessThan(0.1)
    expect(c.as?.holes).toHaveLength(1)
    const [x0, z0, x1, z1] = c.as!.holes![0]
    expect(x0).toBeGreaterThan(-3)
    expect(x1).toBeLessThan(3)
    expect(z0).toBeGreaterThan(-1.05)
    expect(z1).toBeLessThan(1.05)
    expect(pours(s)).toBe(true)
  })
  it('that stands alone brings its cupboard', () => {
    const [s] = settled([sink()], plan)
    expect(s.h).toBe(3)
    expect(pours(s)).toBe(true)
    expect(drawn(s).some((p) => p.stop && p.y[0] < 0.6)).toBe(true)
  })
  it('has one tap, not two', () => {
    const faucet = put('faucet', 7, 0.7, [0.5, 0.8, 1], 0, 4)
    const now = settled([cabinet, sink(), faucet], plan)
    expect(find(now, 'sink')[0].as?.tap).toBe(false)
    expect(find(now, 'faucet')[0].as?.into).toBeLessThan(0)
    expect(find(settled([cabinet, sink()], plan), 'sink')[0].as?.tap).toBeUndefined()
  })
  it('pours into its basin in every kind and size', () => {
    for (const kind of ['sink', 'laundrysink', 'vanity', 'tub']) for (const [w, d] of [[2, 1.6], [3, 2.1], [5, 2.6]] as const) expect(pours(put(kind, 7, 12, [w, d, 2.8])), `${kind} ${w}`).toBe(true)
  })
  it('goes into a worktop, flush with its front, or against a wall', () => {
    const into = land(sink(3, 8, 2.6), [cabinet], plan)
    expect(into.z + into.d / 2).toBeCloseTo(cabinet.z + cabinet.d / 2)
    expect(into.y + into.h).toBeCloseTo(4)
    const wall = land(sink(3, 14, 2), [], plan)
    expect(wall.z - wall.d / 2).toBeLessThan(0.5)
    expect(wall.y).toBe(1)
  })
  it('says why it makes no sense somewhere', () => {
    expect(dry(sink(3, 9, 12), [], plan)).toMatch(/worktop/)
    expect(dry(sink(0.5, 9, 12), [], plan)).toMatch(/worktop/)
    expect(dry(sink(), [cabinet], plan)).toBeNull()
    expect(dry(sink(), [cabinet, put('fridge', 7, 4, [3, 2.6, 5.9])], plan)).toMatch(/stand in front/)
  })
})

describe.each([...(Object.keys(HOMES) as (keyof typeof HOMES)[]).map((id) => [id, starter(id)] as const), ['cottage', cottage] as const])('in %s', (_, home) => {
  it('nothing changes when it is done twice, and nothing in the data', () => {
    const raw = original(home)
    const before = JSON.stringify(raw)
    const once = settled(raw, home)
    expect(settled(once, home)).toEqual(once)
    expect(JSON.stringify(raw)).toBe(before)
  })
  it('every sink makes sense', () => {
    const all = stood(home)
    const wet = all.filter((i) => ['sink', 'laundrysink', 'vanity', 'tub'].includes(i.kind))
    expect(find(wet, 'sink').length).toBeGreaterThan(0)
    for (const i of wet) { expect(pours(i), i.key).toBe(true); expect(dry(i, all, home), i.key).toBeNull() }
  })
})
