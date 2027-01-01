import { createHash } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { readGlb } from '../../base/glb'
import { broken, FORM, type Form } from '../form'
import { form as compile } from '../forming'
import { inside, raise } from '../house'
import { filed, gather, guessed, MOST, plate, restood, stood } from './bring'
import { carved, placed, room } from './carve'
import { measured } from './measure'
import { castle, cottage, studio } from './outer.fixture'

const stand = async (bytes: Uint8Array, storeys?: 1 | 2) => {
  const g = await gather(bytes, [])
  const at = { high: guessed(g), turn: 0, tip: 0 as const, off: 0 }
  const off = plate(stood(g, at))
  const s = stood(g, { ...at, off })
  return { g, s, off, made: measured(s, g.colors, g.kinds, 'Test', undefined, storeys) }
}
const fine = (f: Form) => { FORM.parse(f); expect(broken(f)).toBeNull(); const { plan, problems } = compile(f); expect(problems).toEqual([]); return plan }

describe('somebody’s own model', () => {
  test('a house in meters becomes one in feet, with its colors, its windows and its door', async () => {
    const { g, s, made } = await stand(cottage())
    expect(s.high).toBeCloseTo(9.05 * 3.28, 0)
    expect(g.colors).toContain('#a8452f')
    expect(g.askew).toBe(0)
    expect(made.rooms).toHaveLength(2)
    // 39 by 29.5 feet outside
    expect(made.rooms[0]).toBeGreaterThan(900)
    expect(made.rooms[0]).toBeLessThan(39.4 * 29.5)
    expect(made.doors).toBe(1)
    expect(made.windows).toBe(8)
    expect(made.form.buildings[0].corners['main 1']).toBeDefined()
    expect(made.form.buildings[0].walls).toHaveLength(8)
    expect(made.form.buildings[0].stairs).toHaveLength(1)
    expect(made.form.colors).toMatchObject({ wall: '#e2c9a0', roof: '#a8452f', door: '#3f6b52' })
    // the walls end under the eaves, 19.7 feet up, or they would come out through the roof
    const up = made.form.buildings[0].levels.at(-1)!
    expect(up.floor + up.height).toBeGreaterThan(17)
    expect(up.floor + up.height).toBeLessThan(20.3)
    const house = raise(fine(made.form))
    expect(new Set(house.ZONES.map((r) => r.layer))).toEqual(new Set(['main', 'up']))
    expect(house.DOORS.some((d) => d.name === 'Front door')).toBe(true)
  })
  test('a wall behind it for a picture is left out, and any part can be', async () => {
    const g = await gather(studio(), [])
    expect(g.parts.map((p) => p.name)).toEqual(['plaster', 'roof tiles', 'window glass', 'front door', 'backdrop'])
    expect(g.out).toEqual([4])
    expect(g.size[1]).toBeCloseTo(9.05)
    const all = await gather(studio(), [], undefined, MOST, [])
    expect(all.size[1]).toBeCloseTo(40)
    // it stays as large as it was
    const at = { high: 131.2, turn: 90, tip: 0 as const, off: 0 }
    expect(restood(at, all, g)).toMatchObject({ turn: 90, high: expect.closeTo(29.7, 1) as number })
    expect((await gather(cottage(), [])).out).toEqual([])
    await expect(gather(cottage(), [], undefined, MOST, [0, 1, 2, 3])).rejects.toThrow('nothing in it')
  })
  test('a castle loses the plate it stands on, and its rooms stay inside', async () => {
    const { s, off, made } = await stand(castle())
    expect(off).toBeGreaterThan(1)
    expect(s.wide).toBeLessThan(80)
    fine(made.form)
    expect(made.rooms[0]).toBeGreaterThan(MOST.wide)
    // no corner of a wall comes out of a round tower, and the door is in the long wall between them
    const { corners, walls, openings } = made.form.buildings[0]
    for (const [x, z] of Object.values(corners)) if (Math.abs(x) > 26.3 && Math.abs(z) > 19.7) expect(Math.hypot(Math.abs(x) - 26.25, Math.abs(z) - 19.69)).toBeLessThan(8.2 - 0.25)
    const [p, q] = walls.find((w) => w.id === openings[0].wall)!.path.map((c) => corners[c])
    expect(Math.abs(p[0] + q[0]) / 2).toBeLessThan(4)
  })
  test('there is a hole for every door and window, and nothing of it in a room', async () => {
    const { g, s, made } = await stand(cottage())
    const file = filed(s, g)
    expect(file.length).toBeLessThan(40_000)
    const parts = readGlb(file)
    const house = raise(fine(made.form))
    const { prisms, holes } = room(house, parts)
    expect(holes).toHaveLength(9)
    for (const h of holes) expect(h.deep).toBeGreaterThan(0.15)
    const left = carved(parts, prisms)
    const mid = holes[0]
    for (const { faces } of left) for (let i = 0; i < faces.length; i += 9) {
      const [x, y, z] = [0, 1, 2].map((k) => (faces[i + k] + faces[i + 3 + k] + faces[i + 6 + k]) / 3)
      for (const r of house.ZONES) expect(y > r.y && y < r.ceiling && inside(r.outline, x, z)).toBe(false)
      const along = ((x - mid.a[0]) * (mid.b[0] - mid.a[0]) + (z - mid.a[1]) * (mid.b[1] - mid.a[1])) / ((mid.b[0] - mid.a[0]) ** 2 + (mid.b[1] - mid.a[1]) ** 2)
      const out = (x - mid.a[0]) * mid.out[0] + (z - mid.a[1]) * mid.out[1]
      expect(along > 0.01 && along < 0.99 && y > mid.low + 0.01 && y < mid.high - 0.01 && out > -1 && out < mid.deep + 0.5).toBe(false)
    }
    // what goes is what it says, and no more
    const size = (all: { faces: Float32Array }[]) => all.reduce((n, { faces: f }) => { for (let i = 0; i < f.length; i += 9) { const [a, b, c, d, e, g] = [f[i + 3] - f[i], f[i + 4] - f[i + 1], f[i + 5] - f[i + 2], f[i + 6] - f[i], f[i + 7] - f[i + 1], f[i + 8] - f[i + 2]]; n += Math.hypot(b * g - c * e, c * d - a * g, a * e - b * d) / 2 } return n }, 0)
    const [whole, rest] = [size(carved(parts, [])), size(left)]
    expect(rest).toBeLessThan(whole)
    expect(rest).toBeGreaterThan(whole * 0.8)
  })
  test('one with far too many faces gets few of them, and keeps its shape', async () => {
    // a dome of 130,000 faces on a box
    const n = 256
    const corners: number[] = []
    const triangles: number[] = []
    for (let i = 0; i <= n; i++) for (let k = 0; k <= n; k++) { const [a, b] = [(i / n) * Math.PI * 2, (k / n) * (Math.PI / 2)]; corners.push(Math.cos(a) * Math.cos(b) * 8, 3 + Math.sin(b) * 6, Math.sin(a) * Math.cos(b) * 8) }
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const o = i * (n + 1) + k; triangles.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1) }
    const { writeGlb } = await import('../../base/glb')
    const g = await gather(writeGlb([{ color: '#c0a080', corners: Float32Array.from(corners), triangles: Uint32Array.from(triangles) }], {}), [])
    expect(g.faces).toBe(n * n * 2)
    expect(g.mesh.paint.length).toBeLessThanOrEqual(MOST.faces)
    const s = stood(g, { high: 20, turn: 0, tip: 0, off: 0 })
    for (let i = 0; i < s.corners.length; i += 3) {
      const [x, y, z] = [s.corners[i] / (20 / 6), s.corners[i + 1] / (20 / 6), s.corners[i + 2] / (20 / 6)]
      expect(Math.hypot(x / 8, y / 6, z / 8)).toBeCloseTo(1, 1)
    }
  })
  test('a model that is turned stands straight, and one that is no house says so', async () => {
    const [part] = placed([{ corners: Float32Array.from([1, 0, 0]) }], { at: [10, 2, 0], turn: 90 })
    expect([...part.corners].map((v) => Math.round(v))).toEqual([10, 2, 1])
    const g = await gather(cottage(), [])
    expect(() => measured(stood(g, { high: 5, turn: 0, tip: 0, off: 0 }), g.colors, g.kinds, 'Test', undefined)).toThrow(/No room fits/)
    await expect(gather(new Uint8Array(40), [])).rejects.toThrow(/not a GLB/)
  })
  test('writes down two of them, for the server to do the same', async () => {
    const all = []
    for (const [model, where] of [[cottage(), { at: [1, 0, -2], turn: 90 }], [castle(), {}]] as const) {
      const { g, s: standing, made } = await stand(model)
      const glb = filed(standing, g)
      const f = { ...made.form, name: all.length ? 'Castle' : 'Cottage', model: { id: createHash('sha256').update(glb).digest('hex'), ...where } } as Form
      all.push({ form: f, ...compile(f), glb: Buffer.from(glb).toString('base64') })
    }
    mkdirSync('../../internal/hull/testdata', { recursive: true })
    await expect(`${JSON.stringify(all)}\n`).toMatchFileSnapshot('../../../../../../internal/hull/testdata/homes.json')
  })
})
