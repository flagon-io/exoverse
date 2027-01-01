import { describe,expect,it } from 'vitest'
import { BLOCKS,DOORS,DOORWAYS,FLIGHTS,HOME,type House,inside,ROOFS,TREADS,turned,underRoofs,UNKNOWN,WELLS,zone,ZONES } from './house'
import { DEVICES,FLOOR_PLANS,FLOORS } from './plan'

// The 3D house is built from the same data as the drawings. These hold the two to each other, opening by opening.
describe('the 3D house and the plan', () => {
  const solid = (floor: string, x: number, z: number, y: number) => BLOCKS.some((b) => b.layer === floor && b.kind === 'wall' && y > b.low && y < b.high && inside(b.outline, x, z))
  for (const floor of FLOORS)
    it(`agree about every wall, door and window: ${floor}`, () => {
      for (const [x1, z1, x2, z2, gaps, windows] of FLOOR_PLANS[floor].walls) {
        const flat = z1 === z2
        const at = (u: number): [number, number] => (flat ? [u, z1 + 0.01] : [x1 + 0.01, u])
        const near = (u: number) => {
          const [x, z] = at(u)
          return Math.min(...[-0.6, 0.6].flatMap((o) => zone(floor, flat ? x : x + o, flat ? z + o : z)?.y ?? []))
        }
        const openings = [...gaps, ...windows].sort((a, b) => a[0] - b[0])
        for (const [p, q, a, b] of openings) {
          const u = (p + q) / 2
          if (near(u) === Infinity) continue
          const isWindow = windows.some((w) => w[0] === p)
          expect(solid(floor, ...at(u), near(u) + (isWindow ? ((a ?? 2.2) + (b ?? 6.9)) / 2 : 3)), `opening at ${at(u)}`).toBe(false)
        }
        let from = flat ? x1 : z1
        for (const [p, q] of [...openings, [flat ? x2 : z2, 0]]) {
          const u = (from + p) / 2
          if (p - from > 0.5 && near(u) !== Infinity) expect(solid(floor, ...at(u), near(u) + 0.5), `wall at ${at(u)}`).toBe(true)
          from = q
        }
      }
    })
  it('keep every roof above the rooms it covers', () => {
    for (const r of ROOFS)
      for (const [u, v] of r.outline) {
        // a few inches in from the corner, since a roof may end against a wall
        const [cx, cz] = [0, 1].map((k) => r.outline.reduce((sum, p) => sum + p[k], 0) / r.outline.length)
        const [x, z] = [u + Math.sign(cx - u) * 0.3, v + Math.sign(cz - v) * 0.3]
        if (!inside(r.outline, x, z)) continue
        for (const floor of FLOORS) {
          const q = zone(floor, x, z)
          if (q) expect(r.height(x, z), `${r.name} at ${x}, ${z}`).toBeGreaterThan(q.ceiling - 0.5)
        }
      }
  })
  it('know the look of every piece of furniture', () => {
    expect(UNKNOWN).toEqual([])
  })
  it('close the gates across the gaps in the fence, and swing them a quarter turn', () => {
    const gates = DOORS.filter((d) => d.gate)
    expect(gates).toHaveLength(HOME.SITE.gates.length)
    gates.forEach((d, i) => {
      const [, latch] = HOME.SITE.gates[i]
      const [x, z] = turned(d.x, d.z, d.closed, [d.width, 0])
      expect(Math.hypot(x - latch[0], z - latch[1])).toBeLessThan(0.01)
      expect(Math.abs(Math.abs(d.open - d.closed) - 90)).toBeLessThan(5)
      expect(BLOCKS.some((b) => b.device === d.id)).toBe(true)
    })
  })
  it('hang every door in a doorway', () => {
    for (const d of DOORS.filter((o) => !o.gate && !o.barn)) {
      const [x, z] = turned(d.x, d.z, d.closed, [d.width / 2, 0])
      expect(DOORWAYS.some((o) => o.layer === d.layer && inside(o.outline, x + 0.01, z + 0.01)), d.name).toBe(true)
    }
  })
  it('keep furniture out of the doorways', () => {
    const things = BLOCKS.filter((b) => b.kind === 'thing' || b.kind === 'furniture' || b.kind === 'counter')
    for (const d of DOORS) {
      const [x, z] = turned(d.x, d.z, d.closed, [d.width / 2, 0])
      for (const t of things) if (t.layer === d.layer && t.high > d.y + 0.5 && t.low < d.y + 6) expect(inside(t.outline, x, z), `${d.name} is blocked`).toBe(false)
    }
  })
  it('put every bulb in a light that exists, and every device on a door that exists', () => {
    for (const d of DEVICES) {
      if (d.group) expect(DEVICES.some((g) => g.id === d.group), d.id).toBe(true)
      if (d.door) expect(DOORS.some((o) => o.name === d.door), d.id).toBe(true)
    }
  })
  it('keep every step above the underside of its flight', () => {
    for (const t of TREADS) for (const w of WELLS) {
      const [xs, zs] = [0, 1].map((k) => t.outline.map((p) => p[k]))
      const [x0, x1, z] = [Math.min(...xs), Math.max(...xs), Math.max(...zs) - 0.05]
      if (t.layer === 'main' && inside(w.outline, x0 + 0.02, z) && inside(w.outline, x1 - 0.02, z)) for (const x of [x0, x1]) expect(t.low, `the step at ${x.toFixed(1)}`).toBeGreaterThan(w.height(x, z))
    }
  })
  it('leave room to stand up on every flight of stairs', () => {
    for (const f of FLIGHTS) {
      const [xs, zs] = [0, 1].map((k) => f.area.map((p) => p[k]))
      const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
      for (let x = x0 + 0.1; x < x1; x += 0.2)
        for (const z of [z0 + 0.6, (z0 + z1) / 2, z1 - 0.6]) {
          const y = f.height(x, z)
          const over = [
            ...BLOCKS.filter((b) => !b.device && inside(b.outline, x, z)).map((b) => b.low),
            ...ZONES.filter((q) => inside(q.outline, x, z)).flatMap((q) => [q.y, q.y - 1]), // floors are a foot thick
            ...ZONES.filter((q) => inside(q.under, x, z)).map((q) => q.ceiling),
            ...WELLS.filter((w) => inside(w.outline, x, z)).map((w) => w.height(x, z)),
          ].filter((h) => h > y + 0.4) // half a step: anything above that is in the way, whichever floor it belongs to
          expect(Math.min(Infinity, ...over) - y, `${f.layer} stairs at ${x.toFixed(1)}, ${z}`).toBeGreaterThan(6)
        }
    }
  })
})

it('ends a wall under the roof that lies on it, and not at one that only leans against it', () => {
  const wall = { kind: 'wall', layer: 'main', low: 1, high: 10, outline: [[0, 0], [8, 0], [8, 0.5], [0, 0.5]] }
  const under = (z0: number, z1: number) => underRoofs({ BLOCKS: [wall], GABLES: [], ROOFS: [{ name: 'roof', outline: [[-1, z0], [9, z0], [9, z1], [-1, z1]], height: () => 9.8 }] } as unknown as House).BLOCKS[0].high
  expect(under(-6, 6)).toBeCloseTo(9.6)
  expect(under(-6, 0)).toBe(10)
  expect(under(-6, 0.1)).toBe(10)
  expect(under(0.5, 6)).toBe(10)
})
