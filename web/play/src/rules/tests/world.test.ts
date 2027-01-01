import { describe,expect,it } from 'vitest'
import { fit,lie } from '../home/fit'
import { corner,frameOf,sides,step,steps,tileOf,toEarth,toPlan } from '../base/geo'
import { inside,rect,turned } from '../home/house'
import { type Point } from '../home/plan'
import { nearestRoad,offWalks,rectangles,rough } from '../base/rough'
import { area,type Building,clip,type Element,readTile,rings,type Road } from '../earth/tile'

// somewhere at sea, so that no home is given away
const SEA = { lat: 10.001, lon: -30.002, turn: 33 }
const L: Point[] = [[0, 0], [40, 0], [40, 25], [22, 25], [22, 50], [0, 50]]
const STREET: Road = { kind: 'street', width: 30, line: [[-200, 110], [200, 110]] }

describe('the map', () => {
  it('goes from the earth to the plan and back', () => {
    for (const p of [[0, 0], [500, -900], [-4000, 2500]] as Point[]) {
      const [x, z] = toPlan(SEA, toEarth(SEA, p))
      expect(x).toBeCloseTo(p[0], 3)
      expect(z).toBeCloseTo(p[1], 3)
    }
    const c = corner(tileOf(SEA))
    expect(c.lat).toBeGreaterThanOrEqual(SEA.lat)
    expect(c.lon).toBeLessThanOrEqual(SEA.lon)
  })
  it('turns the front of a small plan to the street, whichever way that is', () => {
    const plan = rect(0, 0, 36, 26)
    for (const turn of [0, 90, 180, 270]) {
      const street = nearestRoad([{ ...STREET, line: [turned(0, 0, turn, [-200, 60]), turned(0, 0, turn, [200, 60])] }], 0, 0)
      const f = fit(plan, rect(-24, -24, 48, 48), 0, street)
      expect((f.turn - turn + 720) % 360).toBeCloseTo(0)
    }
  })
  it('goes by the street when an outline is a little crooked', () => {
    const road = (turn: number, z: number): Road => ({ kind: 'street', width: 30, line: ([[-90, z], [90, z]] as Point[]).map((p) => turned(0, 0, turn, p)) })
    const street = lie([road(10, 60), road(100.2, 70)], [0, 0])!
    expect(street).toBeCloseTo(10, 0)
    expect(fit(L, L.map((p) => turned(50, 0, 12.5, p)), street).turn % 90).toBeCloseTo(street, 1)
    expect(lie([road(10, 900)], [0, 0])).toBeNull()
  })
  it('gives each street and house to one tile', () => {
    const g = (q: Point[]) => q.map((p) => toEarth(SEA, p))
    const all: Element[] = [{ type: 'way', id: 1, tags: { building: 'yes' }, geometry: g([...L, L[0]]) }, { type: 'way', id: 2, tags: { highway: 'residential' }, geometry: g([[-100, 80], [-10, 80], [90, 80]]) }]
    const parts = [(p: Point) => p[0] < 0, (p: Point) => p[0] >= 0].map((here) => readTile(all, (p) => toPlan(SEA, p), here))
    expect(parts.map((t) => t.buildings.length)).toEqual([0, 1])
    expect(parts.map((t) => t.roads.length)).toEqual([1, 1])
    expect(area(parts[1].buildings[0].outline)).toBeCloseTo(area(L), -1)
  })
})

describe('a world without an edge', () => {
  it('lays tiles side by side without a gap, anywhere', () => {
    for (const lat of [0, 45, -60, 80]) {
      const t = tileOf({ lat, lon: 12 })
      const [east, south] = sides(t, 33)
      const next = step(t, 1, 0)!
      const below = step(t, 0, 1)!
      // the same point of the earth, seen from three tiles
      const p = corner([t[0] + 1, t[1] + 1])
      const from = (tile: typeof t, by: Point) => { const [x, z] = toPlan(frameOf(tile, 33), p); return [x + by[0], z + by[1]] }
      const [a, b, c] = [from(t, [0, 0]), from(next, east), from(below, south)]
      for (const o of [b, c]) expect(Math.hypot(o[0] - a[0], o[1] - a[1]), `at ${lat}`).toBeLessThan(0.7)
    }
  })
  it('goes on around the earth, up to where maps end', () => {
    const t = tileOf({ lat: 10, lon: 179.999 })
    const over = step(t, 1, 0)!
    expect(corner(over).lon).toBeCloseTo(-180, 6)
    expect(steps(t, over)).toEqual([1, 0])
    expect(steps(over, t)).toEqual([-1, 0])
    expect(step([0, 0], 0, -1)).toBeNull()
  })
  it('is exact to a hair on the other side of the earth', () => {
    const f = frameOf(tileOf({ lat: -41.2, lon: 174.7 }), 12)
    expect(toPlan(f, toEarth(f, [700.25, 300.5]))[0]).toBeCloseTo(700.25, 5)
  })
  it('puts lakes together from pieces and cuts them to the tile', () => {
    const [a, b, c, d] = [[0, 0], [0, 1], [1, 1], [1, 0]].map(([lat, lon]) => ({ lat, lon }))
    expect(rings([[a, b, c], [a, d, c]])[0]).toHaveLength(5)
    expect(rings([[a, b], [c, d]])).toHaveLength(0)
    const cut = clip([[-10, -10], [30, -10], [30, 30], [-10, 30]], [[0, 0], [20, 0], [20, 20], [0, 20]])
    expect(area(cut)).toBeCloseTo(400)
  })
})

describe('a house nobody has looked at', () => {
  const at = (turn: number): Building => ({ id: 42, kind: 'house', outline: L.map((p) => turned(0, 0, turn, p)) })
  it('covers its outline with wings, and nothing else', () => {
    for (const turn of [0, 20, 130]) {
      const { list, turn: t } = rectangles(at(turn).outline)
      const covers = (x: number, z: number) => { const [u, v] = turned(0, 0, -t, [x, z]); return list.some(([a, b, c, d]) => u > a && u < c && v > b && v < d) }
      for (let u = 1.5; u < 40; u += 3) for (let v = 1.5; v < 50; v += 3) { const [x, z] = turned(0, 0, turn, [u, v]); expect(covers(x, z), `${u}, ${v}`).toBe(inside(L, u, v)) }
    }
  })
  it('has its garage and front door on the street, and is the same every time', () => {
    const r = rough(at(0), [STREET])
    expect(r.garage?.z).toBeGreaterThan(20)
    expect(Math.max(...r.drive!.map((p) => p[1]))).toBeCloseTo(96.5, 0)
    expect(r.door).toBeDefined()
    expect(rough(at(0), [STREET])).toEqual(r)
  })
  it('keeps its windows on the outside', () => {
    const r = rough(at(0), [STREET])
    expect(r.windows.length).toBeGreaterThan(3)
    for (const w of r.windows) { const [ox, oz] = turned(0, 0, w.turn, [0, 0.7]); expect(inside(L, w.x + ox, w.z + oz)).toBe(false) }
  })
})
describe('what the map knows about a house', () => {
  const way = (id: number, tags: Record<string, string>, ...line: Point[]) => ({ type: 'way', id, tags, geometry: line.map(([x, z]) => ({ lat: z, lon: x })) })
  const box = (x: number, z: number, w: number, d: number): Point[] => [[x, z], [x + w, z], [x + w, z + d], [x, z + d], [x, z]]
  const read = (...elements: ReturnType<typeof way>[]) => readTile(elements, (p) => [p.lon, p.lat], () => true)
  const near = way(1, { highway: 'residential', name: 'Near Street' }, [-200, 70], [200, 70])
  const far = way(2, { highway: 'residential', name: 'Far Street' }, [120, -200], [120, 200])
  it('turns it to the street in its address', () => {
    const [b] = read(near, far, way(3, { building: 'yes', 'addr:street': 'Far Street' }, ...box(0, 0, 50, 40))).buildings
    expect(b.front).toEqual([120, 20])
    const r = rough(b, [])
    expect(r.garage!.x).toBeCloseTo(50, 0)
  })
  it('puts the garage at the end of its driveway, which is no street', () => {
    const t = read(near, far, way(3, { building: 'yes' }, ...box(0, 0, 50, 40)), way(4, { highway: 'service', service: 'driveway' }, [120, 10], [60, 10]))
    expect(t.drives).toHaveLength(1)
    expect(t.roads).toHaveLength(2)
    expect(rough(t.buildings[0], t.roads).garage!.x).toBeCloseTo(50, 0)
  })
  it('is as wide as the lanes of a big road', () => {
    expect(read(way(1, { highway: 'secondary', lanes: '5' }, [0, 0], [100, 0])).roads[0].width).toBe(67.5)
  })
})
describe('a tree that was measured from the air', () => {
  const walk: Road = { kind: 'walk', width: 5, line: [[-200, 88], [200, 88]] }
  const far = (p: Point | null) => Math.abs(p![1] - 88)
  it('never stands on a sidewalk', () => {
    expect(offWalks([10, 60], [STREET, walk])).toEqual([10, 60])
    for (const z of [85.6, 87, 88, 88.2, 90.4]) expect(far(offWalks([10, z], [STREET, walk]))).toBeCloseTo(3.6)
  })
  it('goes to the side it leans to, or away from the street', () => {
    expect(offWalks([10, 89], [STREET, walk])![1]).toBeGreaterThan(88)
    expect(offWalks([10, 88], [STREET, walk])![1]).toBeLessThan(88)
  })
  it('is left out where there is no room between two of them', () => expect(offWalks([10, 90], [walk, { ...walk, line: [[-200, 92], [200, 92]] }])).toBeNull())
})
