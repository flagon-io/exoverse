import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { apply } from '@/rules/home/building'
import { starter } from '@/rules/base/copies.fixture'
import type { Form } from '@/rules/home/form'
import type { Point } from '@/rules/home/plan'
import { LOT } from '@/rules/home/yard.fixture'
import { drawFence, drawGate } from '@/scene/homes/fences'
import { Solid } from '@/engine/paint/solid'
import { allOf, takeAway, yarding, type Yards } from './yarding'

const free = { altKey: false, shiftKey: false }
let at: Point = [0, 0]
const hand = yarding({ under: () => at, perDot: () => 0.02, lot: () => LOT })
const drawn = (): Form => apply(starter('family'), { of: 'house', do: 'add_fence', fence: { kind: 'picket', path: [[-50, -30], [-50, -60], [-20, -60]] } })
const pull = (f: Form, from: Point, to: Point, picked: Yards | null = null, keys = free) => { at = from; const hit = hand.touch(f, false, picked, true)!; at = to; return { hit, ...hand.pulled(f, hit, from, keys)! } }

describe('the hand in the yard', () => {
  it('pushes a stretch, and the ones beside it follow', () => {
    const { f, hit, wrong } = pull(drawn(), [-50, -45], [-45, -40])
    expect(hit.stretch).toBe(0)
    expect(wrong).toBeNull()
    expect(f.site.fencing![0].path).toEqual([[-45, -30], [-45, -60], [-20, -60]])
  })
  it('bends it with Shift, and pulls a corner once it is picked', () => {
    const f = drawn()
    expect(pull(f, [-50, -45], [-44, -45], null, { altKey: false, shiftKey: true }).f.site.fencing![0].path).toHaveLength(4)
    const { hit, pick } = pull(f, [-50, -60], [-55, -66], { of: 'house', fence: 'fence 1' })
    expect(hit.pick).toMatchObject({ point: 1 })
    expect(pick).toMatchObject({ point: 1 })
    expect(takeAway(f, pick).site.fencing![0].path).toEqual([[-50, -30], [-20, -60]])
  })
  it('says no where something can’t be, and leaves nothing behind', () => {
    expect(pull(drawn(), [-50, -45], [0, -45]).wrong).toBeNull()
    expect(pull(drawn(), [-50, -45], [-90, -45]).wrong).toBe('That is not on the lot any more')
    const p = hand.placed(starter('family'), { do: 'plant', kind: 'tree' }, [0, 0], null, null, free)
    expect(p.wrong).toBe('That is in a building')
  })
  it('hangs a gate, slides it and turns it around', () => {
    const f = drawn()
    at = [-35, -60]
    const { f: g, pick } = hand.placed(f, { do: 'gate' }, at, null, hand.touch(f, false, null, false), free)
    expect(g.site.fencing![0].gates).toHaveLength(1)
    const moved = pull(g, [-35, -60], [-30, -62])
    expect(moved.f.site.fencing![0].gates![0].at).toBeCloseTo(50, 1)
    const turned = hand.spun(g, pick!) as Form
    expect(turned.site.fencing![0].gates![0].swing).not.toBe(g.site.fencing![0].gates![0].swing)
    expect(allOf(g).filter((p) => 'fence' in p)).toHaveLength(2)
  })
  it('makes a bed longer on the side that is held', () => {
    const { f, pick } = hand.placed(starter('family'), { do: 'bed', kind: 'border' }, [-40, -40], null, null, free)
    const t = f.things.at(-1)!
    const right = pull(f, [-40 + 4, -40], [-40 + 6, -40], pick).f.things.at(-1)!
    expect(Math.max(...right.size)).toBe(Math.max(...t.size) + 2)
    expect(right.at).toEqual([t.at[0] + 1, t.at[1]])
  })
})
describe('what fences are drawn with', () => {
  it('stays small, and is in pieces of a few feet', () => {
    for (const kind of ['picket', 'panel', 'boards', 'rails', 'iron', 'hedge'] as const) {
      const s = new Solid()
      drawFence(s, [[0, -0.1], [100, -0.1], [100, 0.1], [0, 0.1]], { kind, high: 5, color: '#ffffff' })
      drawGate(s, 3.5, { kind, high: 5, color: '#ffffff' }, new T.Color())
      const [m] = s.build(new T.MeshBasicMaterial(), new T.LineBasicMaterial()) as [T.Mesh]
      const p = m.geometry.getAttribute('position')
      expect(p.count / 3).toBeLessThan(9000)
      for (let i = 0; i < p.count; i += 3) expect(Math.max(...[0, 1, 2].map((k) => p.getX(i + k))) - Math.min(...[0, 1, 2].map((k) => p.getX(i + k)))).toBeLessThan(4.8)
      for (let i = 0; i < p.count * 3; i++) if (Number.isNaN(p.array[i])) throw new Error(`${kind} has a hole`)
    }
  })
})
