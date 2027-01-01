import { describe, expect, it } from 'vitest'
import { bare, has } from './bare'
import { readBlueprint } from './blueprint.schema'
import { apply, type Op } from './building'
import { starter } from '../base/copies.fixture'
import { alongLine, type Fence, cornersAt, stretches, swings } from './fencing'
import { type Form, readForm } from './form'
import { form } from './forming'
import { raise } from './house'
import { lacks } from './needs'
import { open } from './opening'
import type { Point } from './plan'
import { clash } from '../base/copies'
import { ringsOf, standsWrong } from './storeys'
import { fencedIn, LOT } from './yard.fixture'
import { around, bedOver, crossings, inset, lotLine, meantFence, noBed, noFence, noPlant } from './yard'
import { exits, pretended, walksOf } from './walks'

const does = (f: Form, op: object) => apply(f, { of: 'house', ...op } as Op)
const home = () => starter('family')
const fence = (f: Form, path: Point[], kind: Fence['kind'] = 'picket') => does(f, { do: 'add_fence', fence: { kind, path } })
const last = (f: Form) => f.site.fencing!.at(-1)!

describe('fences', () => {
  it('are kept as they were drawn, there and back', () => {
    const f = fencedIn()
    expect(readForm(JSON.parse(JSON.stringify(f)))).toEqual(f)
    const { plan, problems } = form(f)
    expect(problems).toEqual([])
    expect(readBlueprint(JSON.parse(JSON.stringify(plan))).site.fencing).toEqual(f.site.fencing)
    expect(open(plan).form.site.fencing).toEqual(f.site.fencing)
  })
  it('leave a home without any as it was', () => {
    const f = home()
    expect('fencing' in form(f).plan.site).toBe(false)
    const g = does(fence(f, [[-60, -60], [-50, -60]]), { do: 'remove_fence', fence: 'fence 1' })
    expect(g.site).toEqual(f.site)
  })
  it('get a gate where the walk goes through, and leave it open to walk on', () => {
    const f = fence(home(), [[-40, 26], [40, 26]])
    const gates = last(f).gates!
    expect(gates.some((g) => !g.gap && g.width >= 3)).toBe(true)
    expect(gates[0].at).toBeCloseTo(40, 1)
    const { line } = around(home()).walks[0]
    const cross = crossings(home(), last(f).path)
    expect(cross.length).toBeGreaterThan(0)
    expect(line.length).toBeGreaterThan(1)
    // and the walk that the home gets by itself still finds its way to the street
    const { plan } = form(f)
    const [first] = walksOf(plan, pretended(plan))
    expect(first?.walk.path.at(-1)![1]).toBeGreaterThan(30)
  })
  it('stand up to their gates and not in them', () => {
    const f = last(fence(home(), [[-40, 26], [40, 26]]))
    const g = f.gates![0]
    const { at } = alongLine(f.path, g.at)
    expect(stretches(f).every(([a, b]) => Math.hypot(at[0] - (a[0] + b[0]) / 2, 0) > 1 && (at[0] < Math.min(a[0], b[0]) || at[0] > Math.max(a[0], b[0])))).toBe(true)
    expect(stretches(f).reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0)).toBeCloseTo(cornersAt(f.path).at(-1)! - f.gates!.reduce((s, o) => s + o.width, 0), 1)
  })
  it('have gates that are doors of the house, and swing to the side they say', () => {
    const f = fence(home(), [[-60, -60], [-30, -60]])
    const one = does(f, { do: 'add_gate', fence: last(f).id, at: 15 })
    const [g] = last(one).gates!
    expect(g.swing).toBe('right') // the house is towards the street from there
    const house = raise(form(one).plan)
    const door = house.DOORS.find((d) => d.look)!
    expect([door.name, door.gate]).toEqual(['Gate', true])
    expect(door.width).toBeCloseTo(3.5, 3)
    // its latch ends up nearer to the house than its hinge
    const a = (door.open * Math.PI) / 180
    expect(door.z + Math.sin(a) * door.width).toBeGreaterThan(door.z + 3)
    const turned = does(one, { do: 'set_gate', fence: last(one).id, gate: g.id, to: { swing: 'left' } })
    expect(swings(last(turned))[0].turn).toBe(-90)
    expect(house.BLOCKS.filter((b) => b.fence).length).toBe(2)
  })
  it('keep to walls, doors and the lot, and say so', () => {
    const f = home()
    const say = (path: Point[]) => noFence(f, { id: 'x', kind: 'picket', path }, LOT)
    expect(say([[-40, 0], [40, 0]])).toBe('That goes through a building')
    expect(say([[-200, 0], [-60, 0]])).toBe('That is not on the lot any more')
    expect(say([[-40, -40], [40, -40]])).toBeNull()
    const door = exits(form(f).plan)[0]
    const across: Point = [-door.out[1], door.out[0]]
    const at = (k: number): Point => [door.at[0] + door.out[0] * 1.5 + across[0] * k, door.at[1] + door.out[1] * 1.5 + across[1] * k]
    expect(say([at(0.4), at(3)])).toMatch(/door|walk/)
  })
  it('go around the lot, or only around the garden', () => {
    const f = home()
    const all = lotLine(f, LOT, false)!
    expect(all[0]).toEqual(all.at(-1))
    expect(all.every((p) => inset(LOT, 0.4).length === 4 && Math.abs(p[0]) <= 59.51 && Math.abs(p[1]) <= 79.51)).toBe(true)
    const back = lotLine(f, LOT, true)!
    expect(back).toHaveLength(6)
    expect(back.slice(2, 4).every((p) => p[1] === -79.5)).toBe(true)
    // drawn either way around, the lot is the same
    expect(lotLine(f, LOT.toReversed(), true)).toHaveLength(6)
    expect(lotLine(f, null, true)).toBeNull()
    expect(noFence(f, last(fence(f, back)), LOT)).toBeNull()
  })
  it('follow a corner that is moved, with their gates', () => {
    let f = fence(home(), [[-60, -60], [-30, -60], [-30, -30]])
    f = does(f, { do: 'add_gate', fence: last(f).id, at: 45 })
    const g = does(f, { do: 'set_fence', fence: last(f).id, to: { path: [[-60, -60], [-40, -60], [-40, -30]] } })
    const { at } = alongLine(last(g).path, last(g).gates![0].at)
    expect([at[0], at[1]]).toEqual([-40, expect.closeTo(-45, 1)])
    expect(does(f, { do: 'add_gate', fence: last(f).id, at: 45 }).site.fencing![0].gates).toHaveLength(2)
    expect(does(f, { do: 'add_gate', fence: last(f).id, at: 45, width: 29 })).toBe(f)
  })
  it('stay at a wall that is pushed, and at a house that changes its sides', () => {
    const f = home()
    const [x] = ringsOf(f.buildings[0]).flat().map((p) => p[0]).sort((a, b) => a - b)
    const g = fence(f, [[-50, -10], [x, -10]])
    const b = g.buildings[0]
    const w = b.walls.find((o) => o.level === 'main' && o.path.slice(1).some((c, i) => Math.abs(b.corners[c][0] - x) < 0.5 && Math.abs(b.corners[o.path[i]][0] - x) < 0.5))!
    const i = w.path.slice(1).findIndex((c, k) => Math.abs(b.corners[c][0] - x) < 0.5 && Math.abs(b.corners[w.path[k]][0] - x) < 0.5)
    const pushed = does(g, { do: 'move_wall', at: { wall: w.id, i }, by: [-4, 0] })
    expect(last(pushed).path[1][0]).toBeCloseTo(x - 4, 1)
    const turned = does(g, { do: 'mirror_building', across: 0 })
    const now = Math.min(...ringsOf(turned.buildings[0]).flat().map((p) => p[0]))
    expect(last(turned).path[1][0]).toBeCloseTo(now, 1)
    expect(clash(g, turned, 'house')).not.toBe('A fence goes through there')
  })
  it('stand in the way of a building', () => {
    const f = does(fence(home(), [[-60, -60], [-20, -60]]), { do: 'copy_building', at: [-40, -60] })
    expect(standsWrong(f, f.buildings.at(-1)!.id)).toBe('A fence goes through there')
    const g = does(does(home(), { do: 'add_plant', plant: { kind: 'tree', at: [-60, -60], radius: 6 } }), { do: 'copy_building', at: [-60, -60] })
    expect(standsWrong(g, g.buildings.at(-1)!.id)).toBe('A tree stands there')
  })
  it('stay behind with the yard, or by themselves', () => {
    const { plan } = form(fencedIn())
    expect(has(plan)).toContain('fences')
    expect(bare(plan, ['fences']).site.fencing).toBeUndefined()
    expect('fencing' in bare(plan).site).toBe(false)
  })
  it('fall into place at the lot, at a wall and straight from the last corner', () => {
    const f = home()
    expect(meantFence(f, [-59, -78.8], LOT, null, 1.5).p).toEqual([-59.5, -79.5])
    expect(meantFence(f, [-59, -20.2], LOT, null, 1.5).p).toEqual([-59.5, -20.2])
    expect(meantFence(f, [-40.3, -50.2], LOT, [-40, -70], 1.5).p).toEqual([-40, -50])
  })
})

describe('plants and beds', () => {
  it('keep doors, driveways and walks free', () => {
    const f = home()
    const tree = (at: Point) => noPlant(f, { kind: 'tree', at, radius: 6 }, LOT)
    expect(tree([-45, -45])).toBeNull()
    expect(tree([0, 0])).toBe('That is in a building')
    expect(tree([-100, 0])).toBe('That is not on the lot any more')
    const { line } = around(f).walks[0]
    expect(tree(line.at(-1)!)).toBe('That is on the walk')
  })
  it('lie with their front away from the house, and count for the garden', () => {
    const bare_ = { ...home(), things: home().things.filter((t) => t.kind !== 'garden') }
    expect(lacks(form(bare_).plan).some((l) => l.id === 'garden')).toBe(true)
    const bed = bedOver(bare_, 'garden', [-50, -50], [-44.2, -46.1])
    expect(noBed(bare_, bed, LOT)).toBeNull()
    const f = does(bare_, { do: 'add_bed', kind: 'garden', ...bed })
    expect([...bed.size].sort()).toEqual([4, 6])
    expect(lacks(form(f).plan).some((l) => l.id === 'garden')).toBe(false)
    const t = raise(form(f).plan).THINGS.find((o) => o.kind === 'garden')!
    expect(t.y).toBeCloseTo(0, 3)
    // a flower bed is only nice to look at
    expect(lacks(form(does(bare_, { do: 'add_bed', kind: 'border', at: [-45, -45], size: [8, 3], turn: 0 })).plan).some((l) => l.id === 'garden')).toBe(true)
    expect(noBed(f, bed, LOT)).toBe('There is a bed already')
    const off = does(f, { do: 'remove_bed', bed: f.things.length - 1 })
    expect(off.things).toEqual(bare_.things)
    expect(off.gone).toContainEqual([f.things.at(-1)!.level, 'garden', expect.any(Number)])
  })
})
describe('two fences', () => {
  it('don’t stand on each other, but may meet', () => {
    const f = fence(home(), [[-50, -50], [-20, -50]])
    expect(noFence(f, { id: 'x', kind: 'iron', path: [[-45, -50.1], [-25, -50.1]] }, LOT)).toBe('There is a fence already')
    expect(noFence(f, { id: 'x', kind: 'iron', path: [[-35, -50], [-35, -70]] }, LOT)).toBeNull()
  })
})
