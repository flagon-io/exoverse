import { describe, expect, it } from 'vitest'
import { compare, same } from '../home/alike'
import { apply, facesOf, type Op } from '../home/building'
import { copied, sided, starter } from './copies.fixture'
import { blocked, clash, copyBuilding, heartOf, noCopy, noMirror, noRoomCopy, noRoomMirror, staysBehind } from './copies'
import { type Building, type Form, readForm } from '../home/form'
import { form, roomsOn } from '../home/forming'
import { raise } from '../home/house'
import type { Plan, Point } from '../home/plan'
import { faults } from '../home/roofs.fixture'
import { noLevel } from '../home/storeys'

const does = (f: Form, op: Op extends infer O ? (O extends Op ? Omit<O, 'of'> : never) : never, of = 'house'): Form => readForm(JSON.parse(JSON.stringify(apply(f, { of, ...op } as Op))))
const near = (a: Point, b: Point, by = 0.03) => Math.hypot(a[0] - b[0], a[1] - b[1]) < by
const bed = (b: Building) => b.rooms.find((r) => r.name === 'Bedroom')!.id
const unlike = (a: Plan, b: Plan) => Object.entries(compare(a, b)).filter(([, t]) => !same(t)).map(([k]) => k)
const HOMES: [string, Form][] = [...['bungalow', 'family', 'narrow', 'town'].map((id): [string, Form] => [id, starter(id)]), ['sided', sided()], ['sided and turned', sided(90)]]

describe('a building the other way around', () => {
  it.each(HOMES)('is the same again after going there and back: %s', (_, h) => {
    const f = { ...h, things: h.things.map((t) => ({ ...t, turn: t.turn % 360 })) }
    for (const across of [0, 1] as const) {
      const once = does(f, { do: 'mirror_building', across })
      expect(once).not.toEqual(f)
      expect(form(once).problems).toEqual(form(f).problems)
      expect(unlike(form(f).plan, form(does(once, { do: 'mirror_building', across })).plan)).toEqual([])
    }
  })
  it.each(HOMES)('has every wall and door where the mirror shows it: %s', (_, h) => {
    // which half of a glass door slides is said once for the whole house
    const f = { ...h, buildings: h.buildings.map((b) => ({ ...b, openings: b.openings.map((o) => (o.kind === 'slider' ? { ...o, kind: 'arch' as const } : o)) })) }
    const b = f.buildings[0]
    const k = b.turn ? 1 : 0 // right and left of the house on the plan of the lot
    const c = heartOf(b)
    const m = c[0]
    const [was, now] = [raise(form(f).plan), raise(form(does(f, { do: 'mirror_building', across: 0 })).plan)]
    const seen = ([x, z]: Point): Point => (k ? [x, 2 * m - z] : [2 * m - x, z])
    const blocks = now.BLOCKS.filter((o) => o.kind === 'wall' || o.kind === 'glass' || o.kind === 'sill')
    for (const o of was.BLOCKS) if (o.layer !== 'ground' && (o.kind === 'wall' || o.kind === 'glass')) {
      if (Math.abs(o.outline[0][1]) > 24 && f.site.shed) continue // the shed stays
      expect(blocks.some((p) => p.kind === o.kind && Math.abs(p.low - o.low) < 0.02 && Math.abs(p.high - o.high) < 0.02 && o.outline.every((q) => p.outline.some((r) => near(seen(q), r)))), `${o.kind} ${o.layer} ${JSON.stringify(o.outline)}`).toBe(true)
    }
    const tip = (d: (typeof was.DOORS)[number], t: number): Point => [d.x + Math.cos((t * Math.PI) / 180) * d.width, d.z + Math.sin((t * Math.PI) / 180) * d.width]
    for (const d of was.DOORS) if (!d.gate && !d.barn && Math.abs(d.z) < 24) {
      const e = now.DOORS.find((o) => o.name === d.name)!
      expect([near(seen([d.x, d.z]), [e.x, e.z]), near(seen(tip(d, d.closed)), tip(e, e.closed)), near(seen(tip(d, d.open)), tip(e, e.open))], d.name).toEqual([true, true, true])
    }
  })
  it('changes the sides of porch, paint, roof, stairs and what grows there', () => {
    const f = sided()
    f.site.plants = [{ kind: 'shrub', at: [2, 22], radius: 1 }, { kind: 'tree', at: [2, 40], radius: 5 }]
    const b = does(f, { do: 'mirror_building', across: 0 })
    const h = b.buildings[0]
    expect(h.openings.find((o) => o.porch?.kind === 'porch')!.porch).toMatchObject({ shift: -3, down: 'left' })
    expect(h.roofs.find((r) => r.kind === 'shed')!.falls).toBe('right')
    expect(h.roofs[0].on![0].at).toEqual([32, 14])
    expect(b.site.plants.map((p) => p.at)).toEqual([[38, 22], [2, 40]])
    expect(b.things.find((t) => t.kind === 'bed')).toMatchObject({ at: [36.5, 6], turn: 90 })
    const boards = (g: Form) => facesOf(g.buildings[0], g.buildings[0].levels[0]).filter((s) => g.buildings[0].walls.find((w) => w.id === s.at.wall)![s.side]?.made === 'boards').map((s) => [s.room, s.way.map((n) => Math.round(n) || 0)] as const)
    expect(boards(b)).toEqual(boards(f).map(([r, [x, z]]) => [r, [-x || 0, z]]))
    const climbs = (g: Form) => form(g).plan.house.flights.map((l) => [l[2], l[4]])
    expect(climbs(b)).toEqual(climbs(f))
    expect(climbs(does(f, { do: 'mirror_building', across: 1 }))).not.toEqual(climbs(f))
    expect(faults(b)).toEqual(faults(f))
  })
  it('says when its deck reaches the shed now', () => {
    const f = starter('family')
    expect(clash(f, does(f, { do: 'mirror_building', across: 0 }), 'house')).toMatch(/^Its deck/)
    expect(clash(f, does(f, { do: 'mirror_building', across: 1 }), 'house')).toBeNull()
  })
  it('leaves a house alone that keeps pieces nobody can turn', () => {
    const f = { ...sided(), kept: { house: { infill: [[[[2, 2], [6, 2], [6, 6], [2, 6]], 1, 2]] } } } as unknown as Form
    expect(noMirror(f, f.buildings[0])).toMatch(/kept the way they were drawn/)
    expect(apply(f, { of: 'house', do: 'mirror_building', across: 0 })).toBe(f)
    expect(staysBehind(f, f.buildings[0])).toBe('Without what was drawn by hand')
  })
})

describe('a building once more', () => {
  it.each(HOMES)('is as good as the first one, and takes nothing from it: %s', (_, f) => {
    for (const flip of [false, true]) for (const turn of [0, 90, 180, 270]) {
      const g = does(f, { do: 'copy_building', at: [120, 0], flip, turn })
      expect(g.buildings).toHaveLength(f.buildings.length + 1)
      expect(g.buildings[0]).toEqual(JSON.parse(JSON.stringify(f.buildings[0])))
      expect(g.things.slice(0, f.things.length)).toEqual(f.things)
      expect(new Set(g.devices.map((d) => d.id)).size).toBe(g.devices.length)
      expect(form(g).problems.length).toBe(form(f).problems.length * 2)
      const doors = g.buildings.flatMap((b) => b.openings.flatMap((o) => (o.doors ?? []).map((d) => d.name)))
      expect(new Set(doors).size).toBe(doors.length)
      expect(heartOf(g.buildings.at(-1)!).length).toBe(2)
    }
  })
  it('has lamps and switches that only know each other', () => {
    const g = does(sided(), { do: 'copy_building', at: [70, 10] })
    expect(g.devices.slice(2).map((d) => [d.id, d.works, d.level])).toEqual([['light.bed 2', undefined, 'main 2'], ['wall.bed 2', ['light.bed 2'], 'main 2']])
    expect(g.things.filter((t) => t.level === 'main 2').map((t) => t.kind)).toEqual(['bed', 'nightstand', 'staircase'])
  })
  it('comes without the basement, for there is one to a lot', () => {
    const f = does(sided(), { do: 'add_level', where: 'below' })
    expect(noLevel(f, 'house', 'below')).not.toBeNull()
    const g = does(f, { do: 'copy_building', at: [70, 10] })
    expect(g.buildings.map((b) => b.levels.length)).toEqual([3, 2])
    expect(staysBehind(f, f.buildings[0])).toBe('Without its basement')
    expect(form(g).problems).toEqual([])
  })
  it('stops at twenty', () => {
    const f = sided()
    const many = { ...f, buildings: Array.from({ length: 20 }, () => f.buildings[0]) }
    expect(noCopy(many, f.buildings[0])).toMatch(/Twenty/)
    expect(copyBuilding(many, f.buildings[0], [0, 0], {})).toBeNull()
  })
})

describe('a room once more', () => {
  const made = (f: Form, at: Point, more: { flip?: boolean; turn?: number } = {}) => does(f, { do: 'copy_room', room: bed(f.buildings[0]), level: 'main', at, ...more })
  it('shares the wall between, and brings all the rest along', () => {
    const f = sided()
    const g = made(f, [-7, 10], { flip: true })
    const b = g.buildings[0]
    expect(b.rooms.filter((r) => r.level === 'main').map((r) => r.name)).toContain('Bedroom 2')
    expect(roomsOn(b, b.levels[0]).rooms).toHaveLength(3)
    expect(form(g).problems).toEqual([])
    // mirrored, the bed is at the wall between, and the lamp in the middle
    expect(g.things.filter((t) => t.kind === 'bed').map((t) => [t.at, t.turn])).toEqual([[[3.5, 6], 270], [[-3.5, 6], 90]])
    expect(g.devices.at(-1)).toMatchObject({ id: 'wall.bed 2', works: ['light.bed 2'], at: [-13.7, 7] })
    // its door led into the house and leads outside now
    expect(b.openings.find((o) => o.doors?.[0].name === 'Door 1 2')?.porch).toEqual({ kind: 'step' })
    const [first, second] = ['Bedroom', 'Bedroom 2'].map((n) => roomsOn(b, b.levels[0]).rooms.find((r) => r.room.name === n)!.cell.outline.length)
    expect(second).toBe(first)
    // boards on the side that looks into it, and none for the lawn
    const boards = facesOf(b, b.levels[0]).filter((s) => b.walls.find((w) => w.id === s.at.wall)![s.side]?.made === 'boards')
    const before = facesOf(f.buildings[0], f.buildings[0].levels[0]).filter((s) => f.buildings[0].walls.find((w) => w.id === s.at.wall)![s.side]?.made === 'boards')
    expect(boards.length - before.length).toBe(before[0].room === bed(f.buildings[0]) ? 1 : 0)
  })
  it('can be turned, too', () => {
    const g = made(sided(), [-10, 10], { turn: 90 })
    const b = g.buildings[0]
    const r = roomsOn(b, b.levels[0]).rooms.find((o) => o.room.name === 'Bedroom 2')!
    const xs = r.cell.outline.map((p) => p[0])
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([-20, 0])
    expect(form(g).problems).toEqual([])
  })
  it('says why it can’t be somewhere', () => {
    const f = sided()
    const b = f.buildings[0]
    const why = (at: Point, g = f) => noRoomCopy(g, b, bed(b), 'main', at, {})
    expect(why([7, 10])).toBe('There is a room already')
    expect(why([-6, 10])).toBe('There is a room already')
    expect(why([-7, 10])).toBeNull()
    expect(why([-7, 10], { ...f, site: { ...f.site, lot: [[-10, -10], [60, -10], [60, 60], [-10, 60]] } })).toMatch(/not on the lot/)
    const shed = does(f, { do: 'add_building', kind: 'shed', at: [-10, 10] })
    expect(noRoomCopy(shed, shed.buildings[0], bed(b), 'main', [-7, 10], {})).toMatch(/stands there already/)
    expect(made(f, [7, 10])).toEqual(JSON.parse(JSON.stringify(f)))
  })
})

describe('a room the other way around', () => {
  it('keeps its walls and the doors to other rooms', () => {
    const f = sided()
    const id = bed(f.buildings[0])
    const g = does(f, { do: 'mirror_room', room: id, across: 0 })
    expect(g.things.find((t) => t.kind === 'bed')).toMatchObject({ at: [10.5, 6], turn: 90 })
    const at = (h: Form) => h.buildings[0].openings.map((o) => [o.kind, o.at])
    // the window in the back goes from 9 feet to 5, and the others stay
    expect(at(g).filter((o, i) => o[1] !== at(f)[i][1])).toHaveLength(2)
    expect(blocked(f, g, 'house', id)).toEqual(['bed'])
    expect(form(does(g, { do: 'mirror_room', room: id, across: 0 })).plan.floors.main.things).toEqual(form(f).plan.floors.main.things)
    expect(form(g).problems).toEqual([])
  })
  it('needs a shape that is the same on both sides', () => {
    const f = does(sided(), { do: 'add_wall', level: 'main', path: [[0, 5], [6, 5], [6, 0]] })
    const b = f.buildings[0]
    expect(noRoomMirror(b, bed(b), 0)).toMatch(/aren’t the same on both sides/)
    expect(apply(f, { of: 'house', do: 'mirror_room', room: bed(b), across: 0 })).toBe(f)
  })
})
it('builds all of them', () => { for (const f of copied()) expect(form(readForm(JSON.parse(JSON.stringify(f)))).problems).toEqual([]) })
