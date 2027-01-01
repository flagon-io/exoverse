import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { apply } from './building'
import { readForm } from './form'
import { form } from './forming'
import { inside } from './house'
import { open } from './opening'
import type { Plan, Point } from './plan'
import { edge } from './plots'
import { exits, far, finished, frontDoor, frontOf, type Kerb, longOf, moved, outlineOf, pretended, shapeOf, tellsDrive, usualDrives, usualWalks, type Walk, walksOf, wantsWalks } from './walks'

const home = (name: string) => JSON.parse(readFileSync(`../../content/homes/starters/${name}.json`, 'utf8')) as Plan
const NAMES = ['family', 'bungalow', 'narrow', 'town']
const street = (z: number): Kerb => ({ a: [-200, z], b: [200, z], kind: 'walk' })
const walk = (more: Partial<Walk> & Pick<Walk, 'path'>): Walk => ({ id: 'walk 1', width: 4, made: 'concrete', ...more })

describe('the front door', () => {
  it.each(NAMES)('of %s is the one that leads out', (name) => {
    const plan = home(name)
    expect(frontDoor(plan)).toMatchObject(frontOf(exits(plan), [plan.house.start[0], plan.house.start[1]]))
  })
  it('is found under a roof that covers it, and not swapped for the one at the back', () => {
    const plan = home('family')
    const was = frontDoor(plan)!
    const [x, z] = was.mid
    const under: Point[] = [[x - 8, z - 1], [x + 8, z - 1], [x + 8, z + 9], [x - 8, z + 9]]
    const covered: Plan = { ...plan, site: { ...plan.site, more: [...(plan.site.more ?? []), under] } }
    expect(exits(covered).some((e) => e.name === 'Front door')).toBe(false)
    expect(frontDoor(covered)).toEqual({ mid: was.mid, out: was.out })
  })
})
describe('a home without a walk of its own', () => {
  it.each(NAMES)('gets one from the front door of %s to the street', (name) => {
    const plan = home(name)
    const [main] = usualWalks(plan, pretended(plan))
    const front = frontOf(exits(plan), [plan.house.start[0], plan.house.start[1]])
    expect(front.name).toBe('Front door')
    expect(main).toMatchObject({ from: { door: 'Front door' }, to: 'street' })
    // it starts at the edge of the step, and not under it
    expect(plan.house.outside.some(([q]) => inside(q, main.path[0][0], main.path[0][1] + 0.05))).toBe(false)
    expect(main.path.at(-1)![1]).toBeCloseTo(pretended(plan)[0].a[1], 2)
    const { strips } = shapeOf(main, null)
    for (const c of strips.flatMap((s) => s.cuts).slice(2)) for (const p of [c.a, c.b]) expect(inside(plan.site.house, ...p)).toBe(false)
  })
  it('goes around what stands in the way', () => {
    const plan = home('family')
    const [x, z] = usualWalks(plan, [street(50)])[0].path[0]
    const planted: Plan = { ...plan, site: { ...plan.site, trees: [[x, z + 12, 8]], shrubs: [[x + 4, z + 14, 2]] } }
    const [main] = usualWalks(planted, [street(50)])
    expect(main.path.length).toBeGreaterThan(2)
    expect(longOf(main.path)).toBeLessThan(50)
    const q = outlineOf(shapeOf(main, street(50)))
    expect(inside(q, x, z + 12)).toBe(false)
    expect(edge(q, x, z + 12)).toBeGreaterThan(0.8)
    // and still comes in square
    const [a, b] = main.path.slice(-2)
    expect(Math.abs(a[0] - b[0])).toBeLessThan(0.05)
  })
  it('goes through a gate, and not through a fence', () => {
    const plan = home('narrow')
    const [x, z] = usualWalks(plan, [street(44)])[0].path[0]
    const gate: Point[] = [[x + 14, z + 10], [x + 20, z + 10]]
    const fenced: Plan = { ...plan, site: { ...plan.site, fences: [[[-60, z + 10], [60, z + 10]]], gates: [gate] } }
    const [main] = usualWalks(fenced, [street(44)])
    const at = main.path.slice(1).flatMap((b, i) => { const a = main.path[i]; const k = (z + 10 - a[1]) / (b[1] - a[1]); return k >= 0 && k <= 1 ? [a[0] + (b[0] - a[0]) * k] : [] })
    expect(at).toHaveLength(1)
    expect(at[0]).toBeGreaterThan(x + 14)
    expect(at[0]).toBeLessThan(x + 20)
  })
  it('runs under the piece of walk that a house has at its door, and on from there', () => {
    const plan = home('narrow')
    const [, x, z, w, d] = plan.floors.main.things.find(([kind]) => kind === 'path')!
    const [main] = usualWalks(plan, pretended(plan))
    expect(main.width).toBeLessThan(w)
    expect(main.path.slice(1).every((p) => Math.abs(p[0] - x) < 0.05)).toBe(true)
    expect(main.path[0][1]).toBeLessThan(z - d / 2)
    expect(main.path[1][1]).toBeCloseTo(z + d / 2, 0)
  })
  it('has none where there is no street, and none where the yard was drawn with one', () => {
    const plan = home('family')
    expect(usualWalks(plan, [])).toEqual([])
    const drawn: Plan = { ...plan, site: { ...plan.site, grounds: [['walk', [[0, 20], [4, 20], [4, 40]]]] } }
    expect(wantsWalks(drawn)).toBe(false)
    expect(walksOf(drawn, [street(50)])).toEqual([])
    expect(walksOf({ ...plan, site: { ...plan.site, walks: [] } }, [street(50)])).toEqual([])
  })
})

describe('one that was drawn', () => {
  const plan = home('family')
  it('ends at the first street it comes to', () => {
    const { walk: w, end } = finished(plan, walk({ path: [[0, 18], [0, 60]], to: 'street' }), [street(40), street(55)])
    expect(w.path).toEqual([[0, 18], [0, 40]])
    expect(end).toMatchObject({ a: [-200, 40] })
  })
  it('goes on to one that is farther away, and stays where it is without', () => {
    expect(finished(plan, walk({ path: [[0, 18], [0, 30]], to: 'street' }), [street(40)]).walk.path).toEqual([[0, 18], [0, 40]])
    const on = finished(plan, walk({ path: [[0, 18], [0, 30], [9, 30]], to: 'street' }), [street(44)]).walk.path
    expect(on.at(-1)![1]).toBeCloseTo(44, 3)
    expect(finished(plan, walk({ path: [[0, 18], [0, 30]] }), [street(40)]).walk.path.at(-1)).toEqual([0, 30])
  })
  it('keeps its joints square at a mitered corner', () => {
    const s = shapeOf(walk({ path: [[0, 0], [0, 10], [10, 10]] }), null)
    expect(s.strips).toHaveLength(2)
    expect(s.miters).toHaveLength(1)
    expect(s.miters[0].map((p) => p.map((n) => Math.round(n * 100) / 100 + 0)).sort()).toEqual([[-2, 12], [2, 8]])
    expect(s.long).toBeCloseTo(20)
  })
  it('is as wide around a curve as anywhere', () => {
    const s = shapeOf(walk({ path: [[0, 0], [0, 14], [14, 14]], round: 5 }), null)
    expect(s.strips).toHaveLength(1)
    for (const c of s.strips[0].cuts) expect(far(c.a, c.b)).toBeGreaterThan(3.98)
    for (const c of s.strips[0].cuts) expect(far(c.a, c.b)).toBeLessThan(4.05)
    expect(s.long).toBeLessThan(28)
  })
  it('gets wider at the street and lies along it, however askew that is', () => {
    const kerb: Kerb = { a: [-50, 20], b: [50, 45], kind: 'walk' }
    const { walk: w, end } = finished(plan, walk({ path: [[0, 0], [0, 10]], to: 'street' }), [kerb])
    const last = shapeOf(w, end).strips.at(-1)!.cuts.at(-1)!
    for (const p of [last.a, last.b]) expect(edge([kerb.a, kerb.b], ...p)).toBeLessThan(0.02)
    expect(far(last.a, last.b)).toBeGreaterThan(5)
  })
})

describe('the end that hangs on something', () => {
  it('goes along, and stays square', () => {
    expect(moved(walk({ path: [[0, 0], [0, 10], [8, 10]] }), 'from', [3, 2]).path).toEqual([[3, 2], [3, 10], [8, 10]])
    expect(moved(walk({ path: [[0, 0], [0, 10]], to: 'street' }), 'from', [3, 0]).path).toEqual([[3, 0], [3, 10]])
  })
  const f = open(home('bungalow')).form
  const of = f.buildings[0].id
  const door = f.buildings[0].openings.find((o) => o.doors?.[0].name === 'Front door')!
  const drawn = apply(f, { of, do: 'set_walk', walk: 'walk 1', to: { made: 'gravel' } })
  it('is there to be changed when it came by itself', () => {
    expect(f.site.walks).toBeUndefined()
    expect(drawn.site.walks![0]).toMatchObject({ made: 'gravel', from: { door: 'Front door' }, to: 'street' })
    expect(apply(drawn, { of, do: 'usual_walks' }).site.walks).toBeUndefined()
    expect(form(drawn).plan.site.walks).toEqual(drawn.site.walks)
    expect(open(form(drawn).plan).form.site.walks).toEqual(drawn.site.walks)
    readForm(JSON.parse(JSON.stringify(drawn)))
  })
  it('goes with the door', () => {
    const next = apply(drawn, { of, do: 'move_opening', opening: door.id, wall: door.wall, from: door.at + 1.5 })
    const now = next.buildings[0].openings.find((o) => o.id === door.id)!
    const [a, b] = [drawn, next].map((o) => o.site.walks![0].path)
    expect(Math.abs(b[0][0] - a[0][0])).toBeCloseTo(Math.abs(now.at - door.at), 2)
    expect(b[1][0]).toBeCloseTo(b[0][0], 2)
  })
  it('goes with the wall and the step in front of it', () => {
    const w = f.buildings[0].walls.find((o) => o.id === door.wall)!
    const next = apply(drawn, { of, do: 'move_wall', at: { wall: w.id, i: 0 }, by: [0, 4] })
    const [a, b] = [drawn, next].map((o) => o.site.walks![0].path)
    expect(b[0][1] - a[0][1]).toBeCloseTo(4, 2)
    expect(b.at(-1)).toEqual(a.at(-1))
  })
  it('lets go of a door that is gone', () => {
    const next = apply(drawn, { of, do: 'remove_opening', opening: door.id })
    expect(next.site.walks![0].from).toBeUndefined()
    readForm(JSON.parse(JSON.stringify(next)))
  })
  it('has to be there in a file', () => {
    const wrong = { ...drawn, site: { ...drawn.site, walks: [{ ...drawn.site.walks![0], from: { door: 'Barn door' } }] } }
    expect(() => readForm(wrong)).toThrow('walk 1 goes to Barn door, and there is no such door')
  })
})

describe('a home that says nothing of a drive', () => {
  const road = (z: number): Kerb => ({ a: [-200, z], b: [200, z], kind: 'road' })
  // none of the starters has a garage, so each gets a door for one, off to the side of its front
  const garage = NAMES.map(home).map((p): Plan => {
    const front = Math.max(...p.site.house.map((q) => q[1]))
    const xs = p.site.house.filter((q) => q[1] === front).map((q) => q[0])
    const [a, b] = [Math.min(...xs), Math.max(...xs)]
    const x = Math.abs(a - p.house.start[0]) > Math.abs(b - p.house.start[0]) ? a + 1 : b - 9
    return { ...p, floors: { ...p.floors, main: { ...p.floors.main, devices: [...p.floors.main.devices, { span: [x, front, x + 8, front] } as unknown as Plan['floors']['main']['devices'][number]] } } }
  })
  it('has none without a garage', () => { for (const n of NAMES) expect(usualDrives(home(n), [road(70)])).toEqual([]) })
  it('gets one from every garage door, over the sidewalk and to the road', () => {
    for (const plan of garage) {
      const drives = usualDrives(plan, [street(60), road(70)])
      expect(drives.length).toBeGreaterThan(0)
      for (const { walk, end } of drives) {
        expect(end!.kind).toBe('road')
        expect(walk.made).toBe('concrete')
        expect(walk.path.at(-1)![1]).toBeCloseTo(70, 0)
        for (const p of walk.path) expect(inside(plan.site.house, ...p)).toBe(false)
      }
      expect(walksOf(plan, [road(70)]).filter((w) => w.walk.id.startsWith('drive')).length).toBe(drives.length)
    }
  })
  it('has none where its file says how it is, or that there is nothing', () => {
    const [plan] = garage
    for (const more of [{ apron: [[0, 40], [20, 40], [20, 60]] as Point[] }, { grounds: [['walk', [[0, 40], [20, 40], [20, 60]]]] as Plan['site']['grounds'] }]) {
      const own: Plan = { ...plan, site: { ...plan.site, ...more } }
      expect(tellsDrive(own)).toBe(true)
      expect(usualDrives(own, [road(70)])).toEqual([])
    }
    expect(usualDrives({ ...plan, site: { ...plan.site, walks: [] } }, [road(70)])).toEqual([])
  })
  it('has none where the street is too far away', () => { for (const plan of garage) expect(usualDrives(plan, [road(400)])).toEqual([]) })
})
