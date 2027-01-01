import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { areaOf, cells, holds, spotIn, whole } from '../base/cells'
import { readBlueprint } from './blueprint.schema'
import { CROOKED } from './crooked'
import { type Building, type Form, readForm } from './form'
import { apply, type Op } from './building'
import { form } from './forming'
import { inside, raise } from './house'
import { cornered } from './landings.fixture'
import { open } from './opening'
import type { Plan, Point } from './plan'
import { copied } from '../base/copies.fixture'
import { manyPorches } from './porches.fixture'
import { houseOver } from './roofs.fixture'
import { skinned } from './skins.fixture'
import { fencedIn } from './yard.fixture'

const box = (x: number, z: number, w: number, d: number): [Point, Point][] => { const q: Point[] = [[x, z], [x + w, z], [x + w, z + d], [x, z + d]]; return q.map((p, i) => [p, q[(i + 1) % 4]]) }
describe('the rooms that lines make', () => {
  it('finds each of them, and what is around', () => {
    const made = cells([...box(0, 0, 20, 10), [[8, 0], [8, 10]], [[8, 4], [20, 4]], [[2, 2], [5, 3]]])
    expect(made.cells.map((c) => areaOf(c.outline)).sort((a, b) => a - b)).toEqual([48, 72, 80])
    expect(made.around.map(areaOf)).toEqual([-200])
  })
  it('makes a hole for a room inside of a room', () => {
    const made = cells([...box(0, 0, 20, 10), ...box(5, 3, 4, 4)])
    const big = made.cells.find((c) => c.holes.length)!
    expect(made.cells).toHaveLength(2)
    expect(areaOf(whole(big))).toBeCloseTo(200 - 16)
    expect(inside(whole(big), 7, 5)).toBe(false)
    expect(inside(whole(big), 3, 5)).toBe(true)
    expect(holds(big, spotIn(big))).toBe(true)
  })
})

const read = (id: string) => { const p = readBlueprint(JSON.parse(readFileSync(`../../content/homes/starters/${id}.json`, 'utf8'))); return open(p).form }
const cabin = (more: Partial<Building> = {}, rest: Partial<Form> = {}): Form => readForm({
  format: 'exoverse-home', version: 1, name: 'Cabin', units: 'ft', things: [], devices: [], decks: [], steps: [], posts: [], rails: [], solids: [], site: { plants: [], fences: [], gates: [], solids: [] }, start: { at: [0, 40], turn: 0 }, colors: { wall: '#a8744a', roof: '#3f5a52', trim: '#f4e6ca', door: '#b5452f' },
  buildings: [{
    id: 'house', at: [0, 0], turn: 0, usual: { sill: 2.8, head: 6.8, door: 6.8 }, levels: [{ id: 'main', floor: 1, height: 9 }], corners: { a: [0, 0], b: [24, 0], c: [24, 16], d: [0, 16] }, walls: [{ id: 'around', level: 'main', path: ['a', 'b', 'c', 'd', 'a'], thick: 0.5 }], lines: [],
    openings: [{ id: 'way in', wall: 'around', at: 52, width: 3, kind: 'door', doors: [{ name: 'Front door', hinge: 'start', swing: 'right' }] }, { id: 'view', wall: 'around', at: 32, width: 6, kind: 'window' }], rooms: [{ id: 'all of it', level: 'main', at: [3, 3], finish: 'plank' }], stairs: [], roofs: [{ id: 'top', level: 'main', kind: 'gable', corners: ['a', 'b', 'c', 'd'], pitch: 6, eave: 1 }], ...more,
  }], ...rest,
})
const problems = (f: Form) => form(f).problems.map((p) => p.at)

describe('a home that is changed', () => {
  it('takes along what is attached to a corner', () => {
    const f = cabin()
    f.buildings[0].corners = { a: [0, 0], b: [30, 0], c: [30, 16], d: [0, 16] }
    // openings count from the first corner, so those further on go along by as much
    f.buildings[0].openings = f.buildings[0].openings.map((o) => ({ ...o, at: o.at + 6 }))
    const { plan, problems } = form(f)
    expect(problems).toEqual([])
    expect(plan.site.house).toEqual([[0, 0], [30, 0], [30, 16], [0, 16]])
    expect(plan.house.zones.main).toEqual([[[[0, 0], [30, 0], [30, 16], [0, 16]], 1, 10]])
    expect(plan.house.roofs.house.flatMap(([q]) => q.map((p) => p[0])).sort((a, b) => a - b).at(-1)).toBe(31)
    expect(plan.floors.main.doors).toEqual([['Front door', 19.42, 16, 2.84, 180, 270, 1, true]])
    expect(readBlueprint(plan)).toBeTruthy()
  })
  it('has walls that run any way, with windows in them', () => {
    const f = cabin()
    f.buildings[0].corners.c = [30, 16]
    const { plan } = form(f)
    const [slanted] = plan.floors.main.free!
    expect(slanted.slice(0, 4)).toEqual([24, 0, 30, 16])
    expect(slanted[5]).toEqual([[5, 11]])
    const house = raise(readBlueprint(plan))
    expect(house.BLOCKS.filter((b) => b.kind === 'glass' && b.layer === 'main')).toHaveLength(1)
    expect(house.zone('main', 25, 14)?.y).toBe(1)
  })
  it('has half walls', () => {
    const f = cabin({ corners: { a: [0, 0], b: [24, 0], c: [24, 16], d: [0, 16], e: [4, 8], f: [12, 8] } })
    f.buildings[0].walls.push({ id: 'half', level: 'main', path: ['e', 'f'], thick: 0.4, high: 3.5 })
    const half = raise(form(f).plan).BLOCKS.filter((b) => b.kind === 'wall' && b.outline.every(([, z]) => z > 7 && z < 9))
    expect(half.map((b) => [b.low < 1.01, b.high])).toEqual([[true, 4.5]])
  })
  it('says what is wrong where it is, and builds the rest', () => {
    const f = cabin()
    f.buildings[0].openings.push({ id: 'wide', wall: 'around', at: 23, width: 8, kind: 'window' }, { id: 'over', wall: 'around', at: 35, width: 4, kind: 'window' })
    f.buildings[0].rooms.push({ id: 'twice', level: 'main', at: [20, 10] }, { id: 'nowhere', level: 'main', at: [60, 10] })
    expect(problems(f).sort()).toEqual(['nowhere', 'over', 'twice', 'wide'])
    expect(readBlueprint(form(f).plan)).toBeTruthy()
  })
  it('has as many levels as one likes, and the game builds three', () => {
    const levels = [{ id: 'cellar', floor: -8, height: 8, basement: true }, { id: 'main', floor: 1, height: 9 }, { id: 'up', floor: 11, height: 8 }, { id: 'attic', floor: 20, height: 7 }]
    const f = cabin({ levels }, { things: [{ level: 'attic', kind: 'sofa', at: [3, 3], size: [6, 3, 3], turn: 0, part: 'today' }] })
    expect(problems(f)).toEqual(['attic'])
    expect(Object.values(form(f).plan.floors).flatMap((o) => o.things)).toEqual([])
  })
  it('has another building on the lot, turned as it likes', () => {
    const f = cabin()
    const shed: Building = { ...structuredClone(f.buildings[0]), id: 'garage', at: [40, 0], turn: 90, levels: [{ id: 'garage', floor: 0.3, height: 8 }], openings: [], corners: { a: [0, 0], b: [20, 0], c: [20, 12], d: [0, 12] } }
    for (const o of [...shed.walls, ...shed.rooms, ...shed.roofs]) o.level = 'garage'
    f.buildings.push(shed)
    const plan = form(readForm(f)).plan
    expect(plan.site.house).toHaveLength(4)
    const house = raise(readBlueprint(plan))
    expect(house.zone('main', 34, 10)?.y).toBe(0.3)
    const roof = house.ROOFS.filter((r) => inside(r.outline, 34, 10)).map((r) => r.height(34, 10))
    // and a little more, so that no wall comes out through it
    expect(roof[0]).toBeGreaterThan(0.3 + 8 + 0.05 + 3)
    expect(roof[0]).toBeLessThan(0.3 + 8 + 0.05 + 3.5)
  })
  it('moves with its level', () => {
    const f = read('family')
    const main = f.buildings[0].levels.find((l) => l.id === 'main')!
    main.floor += 1
    const [a, b] = [form(read('family')).plan, form(f).plan]
    expect(b.floors.main.things.map((t) => t[6])).toEqual(a.floors.main.things.map((t) => t[6] + 1))
    expect(b.floors.main.doors.map((d) => d[6])).toEqual(a.floors.main.doors.map((d) => d[6] + 1))
    expect(b.floors.up.things).toEqual(a.floors.up.things)
  })
  it('is what the plan shows as an example', () => {
    const f = readForm(JSON.parse(/```json\r?\n([^]*?)```/.exec(readFileSync(new URL('../../../../../docs/guide/home-file.md', import.meta.url), 'utf8'))![1]))
    expect(form(f).problems).toEqual([])
    const plan = readBlueprint(form(f).plan)
    expect([plan.floors.main.doors.length, plan.floors.main.finishes.length, raise(plan).ROOFS.length]).toEqual([2, 2, 2])
  })
  it('refuses a file that says nothing sensible', () => {
    const bad = (change: (b: Building) => void) => () => { const f = cabin(); change(f.buildings[0]); readForm(f) }
    expect(bad((b) => b.walls[0].path.push('z'))).toThrow('the corner z')
    expect(bad((b) => void (b.openings[0].wall = 'gone'))).toThrow('no such wall')
    expect(bad((b) => void (b.rooms[0].level = 'attic'))).toThrow('no such level')
    expect(bad((b) => b.walls.push(b.walls[0]))).toThrow('two things')
    expect(() => readForm({ ...cabin(), lat: 12 })).toThrow()
  })
})

const flat = (all: Form['buildings'][number]['roofs'][number][]) => cabin({ roofs: all })
describe('roofs that find their own way', () => {
  const auto = { id: 'roof', level: 'main', kind: 'hip' as const, pitch: 5, eave: 1.3 }
  /** An L with a storey on the long part of it. */
  const ell = (over: Partial<Building> = {}) => {
    const f = cabin({
      levels: [{ id: 'main', floor: 1, height: 9 }, { id: 'up', floor: 11, height: 8 }],
      corners: { a: [0, 0], b: [40, 0], c: [40, 20], d: [22, 20], e: [22, 38], f: [0, 38], g: [0, 0], h: [40, 0], i: [40, 20], j: [0, 20] },
      walls: [{ id: 'low', level: 'main', path: ['a', 'b', 'c', 'd', 'e', 'f', 'a'], thick: 0.5 }, { id: 'high', level: 'up', path: ['g', 'h', 'i', 'j', 'g'], thick: 0.5 }],
      rooms: [{ id: 'hall', level: 'main', at: [5, 5] }, { id: 'attic', level: 'up', at: [5, 5] }], openings: [], roofs: [auto, { ...auto, id: 'top', level: 'up', kind: 'gable' }], ...over,
    })
    return f
  }
  const height = (f: Form, x: number, z: number) => Object.values(form(f).plan.house.roofs).flat().filter(([o]) => inside(o, x, z)).map(([, [a, p, q]]) => a + p * x + q * z)
  it('covers what no storey is over, and leans on the higher wall', () => {
    const f = ell()
    expect(problems(f)).toEqual([])
    expect(height(f, 11, 20.01)[0]).toBeGreaterThan(13)
    expect(height(f, 30, 10)[0]).toBeCloseTo(19.05 + 50 / 12, 2)
    expect(height(f, 11, 19)).toHaveLength(1)
  })
  it('goes over a cut corner, where four corners were', () => {
    const f = flat([{ ...auto, corners: ['a', 'b', 'c', 'd'] }])
    f.buildings[0].corners.c = [28, 19]
    expect(problems(f)).toEqual([])
    expect(height(f, 12, 8)).toHaveLength(1)
  })
  it('stays as it was over what it can’t cover, and says so', () => {
    const f = ell({ corners: { a: [0, 0], b: [40, 0], c: [40, 20], d: [22, 20], e: [22, 38], f: [0, 38], g: [3, 3], h: [15, 3], i: [15, 15], j: [3, 15] } })
    // a storey in the middle of the house only stands in the way
    expect(form(f).problems).toEqual([])
    expect(height(f, 35, 10)[0]).toBeGreaterThan(10)
    // but a roof over next to nothing is none
    f.buildings[0].roofs[0] = { ...auto, meets: true, corners: ['a', 'g', 'a', 'g'], last: [[[[0, 0], [40, 0], [40, 20], [0, 20]], [12, 0, 0]]] }
    expect(form(f).problems).toEqual([{ at: 'roof', say: 'The roof can’t follow these walls yet, and stays as it was' }])
    expect(height(f, 35, 10)).toEqual([12])
  })
})

// what the server has to make of the same homes: internal/form reads this
it('writes down what comes out, for the server to do the same', async () => {
  const turned = cabin()
  turned.buildings[0].corners.c = [30, 16]
  turned.buildings[0].openings.push({ id: 'wide', wall: 'around', at: 23, width: 8, kind: 'window' })
  const two = structuredClone(cabin())
  two.buildings.push({ ...structuredClone(two.buildings[0]), id: 'garage', at: [40, 3], turn: 25, levels: [{ id: 'garage', floor: 0.3, height: 8 }], openings: [], walls: two.buildings[0].walls.map((w) => ({ ...w, level: 'garage' })), rooms: [{ id: 'r', level: 'garage', at: [3, 3], paint: '#aabbcc', foot: null }], roofs: [{ id: 'q', level: 'garage', name: 'garage', kind: 'hip', corners: ['a', 'b', 'c', 'd'], pitch: 7, eave: [1, 0, 1, 2] }] })
  const stuck = cabin()
  for (const o of stuck.buildings[0].openings) for (const d of o.doors ?? []) d.jammed = true
  const walked = apply(read('narrow'), { of: 'house', do: 'set_walk', walk: 'walk 1', to: { made: 'flagstone', edge: 'stone', round: 0, color: '#aa9988' } })
  const ring = cabin({ corners: { a: [0, 0], b: [24, 0], c: [24, 16], d: [0, 16], e: [6, 5], f: [12, 5], g: [12, 11], h: [6, 11] } })
  ring.buildings[0].walls.push({ id: 'core', level: 'main', path: ['e', 'f', 'g', 'h', 'e'], thick: 0.4 })
  ring.buildings[0].rooms.push({ id: 'core room', level: 'main', at: [8, 8], floor: -0.5 })
  const crafts = (JSON.parse(readFileSync('../../internal/craft/testdata/crafts.json', 'utf8')) as { plan: Plan }[]).map((o) => open(o.plan).form)
  // roofs over all kinds of walls, some of them turned
  const shapes: Point[][] = [
    [[0, 0], [40, 0], [40, 20], [22, 20], [22, 38], [0, 38]], [[0, 0], [50, 0], [50, 36], [34, 36], [34, 16], [16, 16], [16, 36], [0, 36]], [[0, 0], [26, 0], [31, 5], [31, 20], [0, 20]], [[0, 0], [30, 4], [36, 22], [18, 30], [-4, 20]],
    [[14, 0], [28, 0], [28, 14], [42, 14], [42, 28], [28, 28], [28, 42], [14, 42], [14, 28], [0, 28], [0, 14], [14, 14]],
  ]
  const roofs = shapes.flatMap((q, k) => (['hip', 'gable', 'flat'] as const).map((kind) => {
    const f = cabin({ turn: k * 13, corners: Object.fromEntries([...q.map((p, i): [string, Point] => [`c${i}`, p]), ['x', [2, 5]], ['y', [16, 5]], ['z', [16, 17]], ['w', [2, 17]]]), openings: [], roofs: [{ id: 'roof', level: 'main', kind, pitch: 5 + k, eave: 1.25 }],
      walls: [{ id: 'w', level: 'main', path: [...q.keys(), 0].map((i) => `c${i}`), thick: 0.5 }], levels: [{ id: 'main', floor: 1, height: 9 }, { id: 'up', floor: 11, height: 8 }], rooms: [] })
    if (k > 1) return f
    // and with a storey over a part of it
    f.buildings[0].corners = { ...f.buildings[0].corners, x: [0, 0], y: [k ? 50 : 40, 0], z: [k ? 50 : 40, 16], w: [0, 16] }
    f.buildings[0].walls.push({ id: 'v', level: 'up', path: ['x', 'y', 'z', 'w', 'x'], thick: 0.5 })
    return f
  }))
  // storeys, stairs that climb each way, a basement and a garage
  const storeyed = [0, 90, 180, 270].map((turn) => {
    const steps: Op[] = [
      { of: 'house', do: 'add_level', where: 'above' }, { of: 'house', do: 'add_level', where: 'below' }, { of: 'house', do: 'add_stairs', level: 'main', at: [18, 13], turn }, { of: 'house', do: 'add_stairs', level: 'base', at: [18, 13], turn },
      { of: 'house', do: 'add_building', kind: 'garage', at: [70, 10], turn: turn + (turn > 90 ? 20 : 0) }, { of: 'house', do: 'add_building', kind: 'garage', at: [70, 60], turn }, { of: 'house', do: 'add_building', kind: 'shed', at: [-30, 10], turn },
    ]
    return steps.reduce((f, op) => apply(f, op), houseOver([[0, 0], [36, 0], [36, 26], [0, 26]], [{ corners: undefined }]))
  })
  const forms = [...readdirSync('../../content/homes/starters').map((n) => read(n.replace('.json', ''))), open(CROOKED).form, ...crafts, cabin(), stuck, walked, turned, two, ring, ...roofs, ...storeyed, ...manyPorches(), ...skinned(), ...copied(), fencedIn(), ...cornered()]
  mkdirSync('../../internal/form/testdata', { recursive: true })
  await expect(`${JSON.stringify(forms.map((f) => ({ form: f, ...form(f) })))}\n`).toMatchFileSnapshot('../../../../../internal/form/testdata/forms.json')
})
