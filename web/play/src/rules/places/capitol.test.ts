import { expect, it } from 'vitest'
import { bodyNamed, siteNamed } from '../space/planets'
import { capitolSite, CLOSETS, clearTo, COLUMNS, COMES, COUNTER, FLIGHT, floorsAt, FRONT, GATE, HALL, kept as keep, kindOf, MODEL, OFFICES, PILLARS, regionOf, ROOM, STAIRS, STATUES, SWITCH } from './capitol'

const kept = (x: number, z: number, wide: number) => keep(x, z, 0, wide)
/** Walks in a straight line from spot to spot, as the game does: a step, the walls, and the highest floor that is not over one's head. */
function walk(y: number, ...way: [number, number][]) {
  let [x, z] = way[0]
  for (const [a, b] of way.slice(1)) {
    for (let i = 0; i < 400 && Math.hypot(a - x, b - z) > 0.4; i++) {
      const d = Math.hypot(a - x, b - z)
      ;[x, z] = keep(x + ((a - x) / d) * 0.3, z + ((b - z) / d) * 0.3, y, 0.9)
      const on = floorsAt(x, z).filter((f) => f <= y + 2.2)
      expect(on.length, `a floor at ${x} ${z}`).toBeGreaterThan(0)
      y = Math.max(...on)
    }
  }
  return { x, y, z }
}

it('is there under every capitol, and under nothing else', () => {
  for (const region of ['US-UT', 'US-DC', 'FR']) {
    const { space, site } = capitolSite(region)
    expect(siteNamed(site)).toMatchObject({ id: site, on: space })
    expect(regionOf(site)).toBe(region)
  }
  expect(bodyNamed('capitol')).toMatchObject({ pocket: true })
  for (const no of ['capitol', 'capitol ut', 'capitol US-UT x', 'moon US-UT']) expect(siteNamed(no), no).toBe(null)
  expect(['US-UT', 'US-DC', 'FR'].map(kindOf)).toEqual(['state', 'district', 'country'])
})
it('has a clear view from the gate to the counter, and room to walk to all there is', () => {
  // nobody has to walk around a column to find the clerk
  for (const [x] of COLUMNS) expect(Math.abs(x)).toBeGreaterThan(ROOM.thick + 4)
  expect(kept(...COMES, 1)).toEqual(COMES)
  for (const [x, z] of [GATE.at, STAIRS.at, MODEL.at, SWITCH.at]) { const [a, b] = kept(x, z, 1); expect(Math.hypot(a - x, b - z)).toBeLessThan(3.5) }
  const ways = [...CLOSETS.map((c) => c.way), 0, GATE.way, STAIRS.way, MODEL.way, SWITCH.way].sort((a, b) => a - b)
  ways.slice(1).forEach((w, i) => expect(w - ways[i]).toBeGreaterThan(20))
})
it('keeps everybody in, and out of the columns', () => {
  const [x, z] = kept(0, -900, 1)
  expect(Math.hypot(x, z)).toBeLessThan(ROOM.wall)
  for (const [a, b] of COLUMNS) expect(Math.hypot(...(kept(a, b, 1).map((v, i) => v - [a, b][i]) as [number, number]))).toBeGreaterThan(ROOM.thick)
  expect(-COUNTER.z).toBeLessThan(-COUNTER.clerk[1])
})
it('has stairs that one can walk, from the front door down to the counter and back', () => {
  const down = walk(HALL.y, FRONT.comes, [0, 20], [24, 9.5], [75, 9.5], [75, 0], [30, 0], [0, -20])
  expect(down.y).toBe(0)
  expect(Math.hypot(down.x, down.z + 20)).toBeLessThan(1)
  const up = walk(0, [0, -20], [30, 0], [75, 0], [75, -9.5], [24, -9.5], [0, 20], FRONT.comes)
  expect(up.y).toBe(HALL.y)
  expect(Math.hypot(up.x - FRONT.comes[0], up.z - FRONT.comes[1])).toBeLessThan(1)
})
it('has a rail around the hole, a rope in front of the other stairs, and walls', () => {
  for (const from of [[36, 0], [55, 9], [55, -9]] as [number, number][]) expect(walk(HALL.y, from, [57, 0]).y, String(from)).toBe(HALL.y)
  expect(walk(HALL.y, [0, 9], [-60, 0]).x).toBeGreaterThan(-HALL.rope)
  for (const p of [[0, 300], [0, -300], [300, 9], [30, 30], [-200, -200]] as [number, number][]) { const [x, z] = keep(...p, HALL.y, 1); expect(floorsAt(x, z)).toContain(HALL.y) }
  for (const p of [...PILLARS, ...STATUES]) { const [x, z] = keep(...p, HALL.y, 1); expect(Math.hypot(x - p[0], z - p[1])).toBeGreaterThan(1) }
})
it('keeps a camera inside', () => {
  expect(clearTo([0, HALL.y + 5, 0], [0, 0, 1], 200)).toBeLessThan(HALL.south + 2)
  expect(clearTo([0, 5, 30], [0, 0, 1], 200)).toBeLessThan(14)
  expect(clearTo([FLIGHT.to - 8, HALL.y, 0], [1, 0, 0], 5)).toBe(5)
  expect(OFFICES.every((o) => o.far < HALL[o.wing] - 5)).toBe(true)
})
