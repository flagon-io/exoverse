import { describe, expect, it } from 'vitest'
import { readBlueprint } from './blueprint.schema'
import { apply, type Op } from './building'
import { within } from '../base/cells'
import { broken, type Form, readForm } from './form'
import { form, stairsOver } from './forming'
import { raise } from './house'
import { open } from './opening'
import { box, faults, houseOver } from './roofs.fixture'
import { HOMES, starter } from './starters'
import { aside, keepsLevel, KINDS, type Kind, meantStairs, noLevel, ringsOf, stairsWrong, standsWrong } from './storeys'

const home = (id: keyof typeof HOMES) => open(starter(id)).form
const plain = () => houseOver(box(0, 0, 36, 26), [{ corners: undefined }])
/** Does it, and holds that a home came out of it that the game can draw. */
const go = (f: Form, op: Op) => {
  const next = apply(f, op)
  expect(broken(next)).toBeNull()
  readForm(JSON.parse(JSON.stringify(next)))
  const { plan, problems } = form(next)
  expect(problems).toEqual([])
  readBlueprint(JSON.parse(JSON.stringify(plan)))
  return next
}
const of = 'house'
const upstairs = (f = plain(), copy = false) => go(f, { of, do: 'add_level', where: 'above', copy })
/** The spot in the middle of a house, and stairs that fit there. */
const climb = (f: Form, turn: number, p: [number, number] = [18, 13]) => { const b = f.buildings[0]; const m = meantStairs(b, b.levels.find((l) => l.id === 'main')!.id, p, turn, {}, undefined, true)!; expect(m.wrong).toBeNull(); return go(f, { of, do: 'add_stairs', level: 'main', at: p, turn }) }

describe('storeys', () => {
  it('puts one on top, and the roof goes up with it', () => {
    for (const f of [plain(), home('bungalow')]) {
      const [before, after] = [raise(form(f).plan), raise(form(upstairs(f)).plan)]
      const top = (h: typeof before) => Math.max(...h.ROOFS.filter((r) => r.name !== 'shed').flatMap((r) => r.outline.map((p) => r.height(...p))))
      expect(top(after) - top(before)).toBeCloseTo(f.buildings[0].levels[0].height + 1, 1)
      expect(after.ZONES.some((z) => z.layer === 'up')).toBe(true)
      expect(faults(upstairs(f))).toEqual([])
      // the shed stays where it is
      const shed = (h: typeof before) => h.ROOFS.filter((r) => r.name === 'shed').map((r) => r.height(0, 0))
      expect(shed(after)).toEqual(shed(before))
    }
  })
  it('copies rooms, and nobody walks out of the house up there', () => {
    const f = home('bungalow')
    const next = upstairs(f, true)
    const b = next.buildings[0]
    const rooms = (l: string) => b.rooms.filter((r) => r.level === l).length
    expect(rooms('up')).toBe(rooms('main'))
    const walls = new Set(b.walls.filter((w) => w.level === 'up').map((w) => w.id))
    const up = b.openings.filter((o) => walls.has(o.wall))
    expect(up.length).toBe(b.openings.length / 2)
    expect(up.flatMap((o) => o.doors ?? []).map((d) => d.name)).not.toContain('Front door')
    expect(upstairs(f).buildings[0].rooms.filter((r) => r.level === 'up')).toHaveLength(1)
  })
  it('takes one away with everything on it, and puts the roof back', () => {
    for (const id of ['narrow', 'family', 'town'] as const) {
      const f = home(id)
      const next = go(f, { of, do: 'remove_level', level: 'up' })
      expect([...next.things, ...next.devices, ...next.rails].some((o) => o.level === 'up')).toBe(false)
      expect(next.buildings[0].stairs).toEqual([])
      expect(next.things.some((t) => t.kind === 'staircase')).toBe(false)
      expect(faults(next)).toEqual([])
    }
    const f = plain()
    const back = go(upstairs(f), { of, do: 'remove_level', level: 'up' })
    expect(raise(form(back).plan).ROOFS.map((r) => r.height(5, 5))).toEqual(raise(form(f).plan).ROOFS.map((r) => r.height(5, 5)))
  })
  it('says why not', () => {
    const f = upstairs()
    expect(noLevel(f, of, 'above')).toMatch(/two floors/)
    expect(apply(f, { of, do: 'add_level', where: 'above' })).toBe(f)
    expect(keepsLevel(f.buildings[0], 'main')).toBeTruthy()
    expect(apply(f, { of, do: 'remove_level', level: 'main' })).toBe(f)
  })
  it('digs a basement, and opens the ground over it', () => {
    const f = go(plain(), { of, do: 'add_level', where: 'below' })
    const h = raise(form(f).plan)
    expect(h.LEVEL.basement).toBe(-8)
    expect(within(h.PIT, [10, 10])).toBe(true)
    // and it follows its walls
    const wide = go(f, { of, do: 'move_wall', at: { wall: 'low', i: 1 }, by: [4, 0] })
    expect(Math.max(...raise(form(wide).plan).PIT.map((p) => p[0]))).toBeCloseTo(40)
    const deep = go(f, { of, do: 'set_level', level: 'base', to: { height: 10 } })
    expect(raise(form(deep).plan).LEVEL.basement).toBe(-10)
    expect(raise(form(go(f, { of, do: 'remove_level', level: 'base' })).plan).PIT).toEqual([])
  })
  it('makes a floor higher, with what is over it and what hangs from it', () => {
    const f = home('family')
    const next = go(f, { of, do: 'set_level', level: 'main', to: { height: 11 } })
    expect(next.buildings[0].levels.map((l) => [l.floor, l.height])).toEqual([[1, 11], [13, 9]])
    const flight = (g: Form) => raise(form(g).plan).FLIGHTS[0]
    expect(flight(next).b).toBe(13)
    expect(flight(next).steps).toBe(18)
    expect(next.things.find((t) => t.kind === 'staircase')!.size[2]).toBe(12)
    expect(faults(next)).toEqual([])
    const lamp = f.devices.findIndex((d) => d.level === 'main' && d.up > 6.5)
    if (lamp >= 0) expect(next.devices[lamp].up).toBeCloseTo(f.devices[lamp].up + 2)
  })
})

describe('stairs', () => {
  it('go up all four ways, and cut their own opening', () => {
    for (const turn of [0, 90, 180, 270]) {
      const f = climb(upstairs(), turn)
      const h = raise(form(f).plan)
      const [s] = f.buildings[0].stairs
      const q = stairsOver(s)
      const foot: [number, number] = [s.at[0] + Math.sin((turn * Math.PI) / 180) * 0.3, s.at[1] - Math.cos((turn * Math.PI) / 180) * 0.3]
      const top: [number, number] = [s.at[0] + Math.sin((turn * Math.PI) / 180) * (s.length - 0.3), s.at[1] - Math.cos((turn * Math.PI) / 180) * (s.length - 0.3)]
      const at = (p: [number, number]) => h.FLIGHTS[0].height(...p)
      expect(at(foot)).toBeLessThan(1.5)
      expect(at(top)).toBeGreaterThan(10.5)
      // every tread lies in the flight and is higher than the one before
      expect(h.TREADS).toHaveLength(s.steps)
      for (const t of h.TREADS) for (const [x, z] of t.outline) expect(q[0][0] !== undefined && x > Math.min(...q.map((p) => p[0])) - 0.01 && x < Math.max(...q.map((p) => p[0])) + 0.01 && z > Math.min(...q.map((p) => p[1])) - 0.01 && z < Math.max(...q.map((p) => p[1])) + 0.01).toBe(true)
      expect(h.zone('up', 18, 13)).toBeUndefined()
      expect(h.zone('up', 3, 3)).toBeDefined()
      expect(h.HOUSE.rails.length).toBe(5)
      expect(open(form(f).plan).form.buildings[0].stairs[0]).toMatchObject({ turn, at: s.at, length: s.length, width: s.width, open: true })
    }
  })
  it('are moved, turned, widened and taken away with all that belongs to them', () => {
    const f = home('family')
    const [s] = f.buildings[0].stairs
    const board = (g: Form) => g.things.filter((t) => t.kind === 'staircase')
    const near = (g: Form) => g.rails.length + raise(form(g).plan).HOUSE.rails.length
    const by = apply(f, { of, do: 'set_stairs', stairs: s.id, to: { at: [1.25, 5.8] } })
    expect(board(by)[0].at[0] - board(f)[0].at[0]).toBeCloseTo(1)
    expect(by.rails.map((r) => r.from[0] - 1)).toEqual(f.rails.map((r) => expect.closeTo(r.from[0], 3)))
    expect(near(by)).toBe(near(f))
    const turned = apply(f, { of, do: 'set_stairs', stairs: s.id, to: { turn: 270 } })
    expect(board(turned)).toHaveLength(1)
    expect(board(turned)[0].turn).toBe(180)
    expect(turned.rails.some((r) => r.level === 'up')).toBe(false)
    const gone = go(f, { of, do: 'remove_stairs', stairs: s.id })
    expect([board(gone), gone.rails, gone.buildings[0].stairs]).toEqual([[], [], []])
    expect(raise(form(gone).plan).zone('up', 0, 5.8)).toBeDefined()
  })
  it('knows where there is no room for them', () => {
    const b = upstairs().buildings[0]
    const why = (p: [number, number], turn: number) => meantStairs(b, 'main', p, turn, {}, undefined, true)!.wrong
    expect(why([18, 13], 90)).toBeNull()
    expect(why([2, 13], 90)).toMatch(/through a wall/)
    expect(why([7, 13], 90)).toMatch(/first step/)
    expect(why([29.5, 13], 90)).toMatch(/step off/)
    const f = apply(upstairs(), { of, do: 'add_wall', level: 'up', path: [[18, 0], [18, 26]] })
    expect(meantStairs(f.buildings[0], 'main', [18, 13], 90, {}, undefined, true)!.wrong).toMatch(/upstairs/)
    expect(meantStairs(b, 'up', [18, 13], 90)).toBeNull()
    // those of every home are fine where they are, and near a wall they go against it
    for (const id of ['family', 'narrow', 'town'] as const) { const h = home(id).buildings[0]; expect(stairsWrong(h, h.stairs[0], h.stairs[0].id)).toBeNull() }
    expect(meantStairs(b, 'main', [18, 3], null)!.stairs.at[1]).toBeCloseTo(0.25 + 1.8)
  })
  it('go down to the basement under the ones that go up', () => {
    let f = go(upstairs(), { of, do: 'add_level', where: 'below' })
    f = climb(f, 90)
    const b = f.buildings[0]
    const under = meantStairs(b, 'base', [18, 13], 90, {}, undefined, true)!
    expect(under.wrong).toBeNull()
    f = go(f, { of, do: 'add_stairs', level: 'base', at: [18, 13], turn: 90 })
    const h = raise(form(f).plan)
    expect(h.zone('main', 18, 13)).toBeUndefined()
    expect(h.FLIGHTS.map((o) => o.layer).sort()).toEqual(['base', 'main'])
    expect(meantStairs(b, 'main', [18, 14], 0, {}, undefined, true)!.wrong).toMatch(/Other stairs/)
  })
  it('leaves the foot of the upper ones free, and no two rails in one place', () => {
    for (const turn of [0, 90, 180, 270]) {
      const f = go(climb(go(upstairs(), { of, do: 'add_level', where: 'below' }), turn), { of, do: 'add_stairs', level: 'base', at: [18, 13], turn })
      const s = f.buildings[0].stairs.find((o) => o.level === 'main')!
      const [u, v] = [Math.sin((turn * Math.PI) / 180), -Math.cos((turn * Math.PI) / 180)]
      const rails = form(f).plan.house.rails.filter(([floor]) => floor === 'main')
      // along the stairs, and to the side
      const at = ([x, z]: number[]) => [(x - s.at[0]) * u + (z - s.at[1]) * v, (z - s.at[1]) * u - (x - s.at[0]) * v]
      const spans = rails.map(([, p, q]) => [at(p), at(q)])
      expect(rails.length).toBeGreaterThan(2)
      expect(spans.filter(([p, q]) => Math.abs(p[1] - q[1]) > 0.1)).toEqual([])
      for (const [i, [a, b]] of spans.entries()) for (const [c, d] of spans.slice(0, i)) if (Math.abs(a[1] - c[1]) < 0.1) expect(Math.min(Math.max(a[0], b[0]), Math.max(c[0], d[0])) - Math.max(Math.min(a[0], b[0]), Math.min(c[0], d[0]))).toBeLessThan(0.1)
    }
  })
})

describe('homes that were saved before', () => {
  it('still have the stairs they had, with seven values to a flight', () => {
    const plan = starter('family')
    const [old] = plan.house.flights
    expect(old).toHaveLength(7)
    const read = readBlueprint(JSON.parse(JSON.stringify(plan)))
    expect(read.house.flights[0]).toEqual(old)
    const [f] = raise(read).FLIGHTS
    expect([f.height(f.from, 99), f.height(f.to, -99)]).toEqual([f.a, f.b])
    expect(form(open(read).form).plan.house.flights[0]).toHaveLength(7)
  })
})

describe('more than one building', () => {
  it('puts up a garage, a shed and a guest house, and takes them along', () => {
    for (const kind of Object.keys(KINDS) as Kind[]) for (const turn of [0, 90, 180, 270, 20]) {
      const f = go(plain(), { of, do: 'add_building', kind, at: [70, 10], turn })
      const b = f.buildings[1]
      expect(b.openings).toHaveLength(KINDS[kind].holes.length)
      expect(standsWrong(f, b.id)).toBeNull()
      expect(faults(f)).toEqual([])
      const { plan } = form(f)
      const covers = plan.floors.main.devices.filter((d) => d.span)
      expect(covers).toHaveLength(kind === 'garage' ? 1 : 0)
      const thing = { level: b.levels[0].id, kind: 'chair', at: [71, 11] as [number, number], size: [2, 2, 3] as [number, number, number], turn: 0, part: 'today' as const }
      const moved = go({ ...f, things: [thing] }, { of: b.id, do: 'set_building', to: { at: [80, 10], turn: turn + 90 } })
      expect(moved.things[0]).toMatchObject({ at: [79, 11], turn: 90 })
      expect(standsWrong(go(f, { of: b.id, do: 'set_building', to: { at: [30, 10] } }), b.id)).toMatch(/already/)
      const gone = go(moved, { of: b.id, do: 'remove_building' })
      expect([gone.buildings.length, gone.things.length]).toEqual([1, 0])
    }
  })
  it('steps aside for whoever points a little too close to the house', () => {
    const f = go(plain(), { of, do: 'add_building', kind: 'shed', at: [70, 10] })
    expect(aside(f, 'shed')).toEqual([0, 0])
    const at = (x: number, z: number) => ({ ...f, buildings: f.buildings.map((b) => (b.id === 'shed' ? { ...b, at: [x, z] as [number, number] } : b)) })
    const x = [...Array(70).keys()].map((n) => 70 - n).find((n) => standsWrong(at(n, 10), 'shed'))!
    const by = aside(at(x, 10), 'shed')!
    expect(Math.hypot(...by)).toBeLessThanOrEqual(1)
    expect(standsWrong(at(x + by[0], 10 + by[1]), 'shed')).toBeNull()
    expect(aside(at(x, 10), 'shed', 0)).toBeNull()
  })
  it('gives each its own storeys', () => {
    const f = go(go(plain(), { of, do: 'add_building', kind: 'garage', at: [70, 10] }), { of: 'garage', do: 'add_level', where: 'above' })
    expect(raise(form(f).plan).ZONES.filter((z) => z.layer === 'up')).toHaveLength(1)
    expect(noLevel(f, of, 'above')).toBeNull()
    go(f, { of, do: 'add_level', where: 'above' })
    expect(ringsOf(f.buildings[1])).toHaveLength(1)
  })
  it('leaves the house where it is, and the last one standing', () => {
    const f = plain()
    expect(apply(f, { of, do: 'remove_building' })).toBe(f)
    expect(apply(f, { of, do: 'set_building', to: { at: [9, 9] } }).buildings[0].at).toEqual([0, 0])
  })
})
