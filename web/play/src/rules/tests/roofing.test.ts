import { describe, expect, it } from 'vitest'
import { apply, canPart, type Op } from '../home/building'
import { type Form, readForm } from '../home/form'
import { form } from '../home/forming'
import type { Point } from '../home/plan'
import { dice, faults, houseOver } from '../home/roofs.fixture'
import { roofed } from '../home/roofs'

const L: Point[] = [[0, 0], [40, 0], [40, 20], [22, 20], [22, 38], [0, 38]]
const box = (x: number, z: number): Point[] => [[0, 0], [x, 0], [x, z], [0, z]]
type Doing = Op extends infer O ? (O extends Op ? Omit<O, 'of'> : never) : never
/** Does one thing after the other. What comes out is always a file that can be read, and whatever went in is as it was. */
const does = (f: Form, ...ops: Doing[]) => ops.reduce((g, op) => {
  const before = JSON.stringify(g)
  const next = apply(g, { of: 'house', ...op } as Op)
  expect(JSON.stringify(g)).toBe(before)
  return readForm(JSON.parse(JSON.stringify(next)))
}, f)
const roofs = (f: Form) => f.buildings[0].roofs
const sizes = (f: Form, id: string) => roofed(f.buildings[0]).get(id)!.rings.map((q) => [0, 1].map((k) => Math.max(...q.map((p) => p[k])) - Math.min(...q.map((p) => p[k]))))

describe('a part of a house with its own roof', () => {
  const f = houseOver(L, [{}])
  it('is the wing that one points at', () => {
    const g = does(f, { do: 'part_roof', level: 'main', at: [10, 30], like: { kind: 'hip', pitch: 9 } })
    expect(roofs(g).map((r) => [r.kind, r.pitch, !!r.corners])).toEqual([['gable', 6, false], ['hip', 9, true]])
    expect(sizes(g, 'roof 2')).toEqual([[22, 18]])
    expect(sizes(g, 'roof 1')).toEqual([[40, 20]])
    expect(faults(g)).toEqual([])
    expect(does(g, { do: 'remove_roof', roof: 'roof 2' }).buildings[0].roofs).toHaveLength(1)
  })
  it('is a room, where the house is of one piece, and nothing where there is no part', () => {
    const one = houseOver(box(40, 24), [{}])
    expect(canPart(one.buildings[0], 'main', [10, 10])).toBe(false)
    expect(does(one, { do: 'part_roof', level: 'main', at: [10, 10] })).toEqual(one)
    const two = does(one, { do: 'add_wall', level: 'main', path: [[16, 0], [16, 24]] })
    const g = does(two, { do: 'part_roof', level: 'main', at: [10, 10], like: { kind: 'shed', falls: 'left', pitch: 3 } })
    expect(sizes(g, 'roof 2')).toEqual([[16, 24]])
    expect(faults(g)).toEqual([])
    // and it goes along with the walls of that room
    const wider = does(g, { do: 'move_wall', at: { wall: 'low', i: g.buildings[0].walls.find((w) => w.id === 'low')!.path.length - 2 }, by: [-4, 0] })
    expect(sizes(wider, 'roof 2')).toEqual([[20, 24]])
    expect(faults(wider)).toEqual([])
  })
  it('goes back to the house in one step, with what is on it', () => {
    const on = [{ id: 'one', kind: 'skylight' as const, at: [5, 30] as Point, width: 2, high: 3 }, { id: 'two', kind: 'skylight' as const, at: [32, 5] as Point, width: 2, high: 3 }]
    const g = does(houseOver(L, [{ on }]), { do: 'part_roof', level: 'main', at: [10, 30] })
    expect(roofs(g).map((r) => r.on?.map((o) => o.id))).toEqual([['two'], ['one']])
    expect(roofs(does(g, { do: 'remove_roof', roof: 'roof 2' }))[0].on).toHaveLength(2)
  })
  it('never breaks anything, wherever one points', () => {
    let parts = 0
    const wrong: string[] = []
    for (let seed = 1; seed <= Number(process.env.MANY ?? 80); seed++) {
      const f = dice(seed)
      for (const at of [[6, 6], [20, 9], [12, 30]] as Point[]) {
        const g = does(f, { do: 'part_roof', level: 'main', at, like: { kind: (['gable', 'hip', 'shed', 'flat'] as const)[seed % 4] } })
        if (g.buildings[0].roofs.length === f.buildings[0].roofs.length) continue
        parts++
        const all = faults(g)
        if (all.length) wrong.push(`${seed} at ${at} (${all.length}): ${all[0]}`)
      }
    }
    expect(wrong).toEqual([])
    expect(parts).toBeGreaterThan(20) // the others are of one piece, or would leave a strip
  })
})

describe('what stands on a roof', () => {
  const f = does(houseOver(box(40, 28), [{ pitch: 9 }]), { do: 'add_on', roof: 'roof 1', on: { kind: 'dormer', at: [8, 22], width: 5, high: 3 } }, { do: 'add_on', roof: 'roof 1', on: { kind: 'skylight', at: [32, 6], width: 60, high: 0 } })
  const on = (g: Form) => roofs(g).flatMap((r) => r.on ?? [])
  it('gets a name and a size that there is', () => expect(on(f)).toEqual([{ id: 'dormer 1', kind: 'dormer', at: [8, 22], width: 5, high: 3 }, { id: 'skylight 1', kind: 'skylight', at: [32, 6], width: 12, high: 1 }]))
  it('goes with the walls, and keeps its distance to them', () => {
    const wall = (i: number, by: Point): Doing => ({ do: 'move_wall', at: { wall: 'low', i }, by })
    expect(on(does(f, wall(2, [0, 4]))).map((o) => o.at)).toEqual([[8, 26], [32, 6]])
    expect(on(does(f, wall(1, [-5, 0]))).map((o) => o.at)).toEqual([[8, 22], [27, 6]])
    expect(form(does(f, wall(2, [0, 4]), wall(1, [6, 0]))).problems).toEqual([])
  })
  it('is moved, changed and taken away', () => {
    const g = does(f, { do: 'set_on', on: 'dormer 1', to: { at: [20, 22], top: 'shed' } })
    expect(on(g)[0]).toEqual({ id: 'dormer 1', kind: 'dormer', at: [20, 22], width: 5, high: 3, top: 'shed' })
    expect(on(does(g, { do: 'remove_on', on: 'dormer 1' }, { do: 'remove_on', on: 'skylight 1' }))).toEqual([])
  })
})

describe('the look of a roof', () => {
  it('can be like the rest of the house again', () => {
    const f = houseOver(L, [{}])
    const g = does(f, { do: 'set_roof', roof: 'roof 1', to: { color: '#aa3322', made: 'metal', ridge: 'z', up: 2, gutters: true } })
    expect(roofs(g)[0]).toMatchObject({ color: '#aa3322', made: 'metal', ridge: 'z', up: 2, gutters: true, meets: true })
    expect(Object.keys(roofs(does(g, { do: 'set_roof', roof: 'roof 1', to: { color: null, made: null, ridge: null, up: null, gutters: false } }))[0]).sort()).toEqual(['eave', 'id', 'kind', 'level', 'meets', 'pitch'])
  })
  it('can be none at all, and come back', () => {
    const f = does(houseOver(L, [{}]), { do: 'remove_roof', roof: 'roof 1' })
    expect(form(f).plan.house.roofs.house ?? []).toEqual([])
    expect(faults(does(f, { do: 'set_roof', roof: 'roof 1', to: { kind: 'hip' } }))).toEqual([])
  })
})
