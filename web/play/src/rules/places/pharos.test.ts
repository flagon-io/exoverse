import { afterEach, beforeEach, expect, it } from 'vitest'
import { landmark } from '../earth/landmarks'
import { beam, BLOCKS, breathe, BREATH, DEEP, FLOOR, inRock, JAR, lead, lost, MIRRORS, NOTCHES, PIT, pharosSolids, SLAB, SPHINX, type Spot3, STAIR, wet, YARD, YARDSPOT, GATE } from './pharos'
import { PHAROS } from '../story/pharosstop'
import type { Point } from '../home/plan'
import { addGround, dropLot, EYES, startWalk, support, swims, walk, type Walker } from '../play/walk'

/** Out at sea, where nothing else stands. */
const SPOT = { x: 9000, z: 9000, turn: 0 }
beforeEach(() => addGround('pharos', pharosSolids(), SPOT, { open: PIT, under: [] }))
afterEach(() => dropLot('pharos'))
const from = ([x, y, z]: Spot3): Walker => ({ ...startWalk(), x: SPOT.x + x, z: SPOT.z + z, y, vx: 0, vy: 0, vz: 0 })
const here = (w: Walker): Spot3 => [w.x - SPOT.x, w.y, w.z - SPOT.z]
const FRAME = 1 / 30
/** Goes where it is told to, on foot or swimming, and says for how long it was under water at most. */
function go(w: Walker, end: [number, number, number], secs = 120, near = 2.5) {
  let [breath, least, time] = [BREATH, BREATH, 0]
  for (; time < secs; time += FRAME) {
    const [x, y, z] = here(w)
    if (Math.hypot(x - end[0], z - end[1]) < near && Math.abs(y - end[2]) < 7) return { least, time }
    const to = lead([x, y, z], end)
    const water = wet(x, z, y)
    const [dx, dz] = [to[0] - x, to[1] - z]
    // straight up in the shaft, as there is nothing else to do there
    const rise = lead([x, y, z], end)[2] === FLOOR && y < -4.6 && x > 98
    walk(w, { forward: rise ? 0 : 1, right: 0, yaw: Math.atan2(-dx, -dz), run: false, jump: rise, swim: water && { top: water.top, pitch: Math.atan2((to[2] ?? 0) + 2 - y, Math.hypot(dx, dz)) } }, FRAME)
    breath = breathe(breath, !!water && w.y + EYES < water.top, FRAME)
    least = Math.min(least, breath)
  }
  throw new Error(`stuck at ${here(w).map((n) => n.toFixed(1))} on the way to ${end}, sent to ${lead(here(w), end)}`)
}

it('can be swum from the rocks to the sphinx, on to the room with the mirrors, and back, with breath to spare', () => {
  const [u, v] = PHAROS.land!
  const w = from([u, 0, v])
  const dive = go(w, [SPHINX.x, SPHINX.z + 13, DEEP])
  expect(dive.time).toBeLessThan(75)
  expect(dive.least).toBeGreaterThan(15)
  const into = go(w, [MIRRORS[0].x, MIRRORS[0].z + 0, FLOOR], 90, 5)
  expect(into.least).toBeGreaterThan(8)
  expect(here(w)[1]).toBeCloseTo(FLOOR, 1)
  expect(inRock(here(w)[0], here(w)[2], here(w)[1])).toBe(true)
  const out = go(w, [u, v, 0])
  expect(out.least).toBeGreaterThan(8)
})
it('has room to walk from the pool to every mirror and to every jar', () => {
  const w = from([84, FLOOR, -110])
  for (const [x, z] of [...MIRRORS.map((m): Point => [m.x, m.z]), [12, -110] as Point]) go(w, [x, z, FLOOR], 40, 3.6)
  for (const p of PHAROS.props) go(w, [p.x, p.z, FLOOR], 40, 4)
})
it('lets nobody out of the water but over the stairs, and nobody fall out of the world', () => {
  for (let a = 0; a < 24; a++) {
    const w = from([250, -4.4, -160])
    for (let t = 0; t < 60; t += FRAME) { const [x, y, z] = here(w); const s = wet(x, z, y); walk(w, { forward: 1, right: 0, yaw: (a / 24) * 2 * Math.PI, run: true, jump: a % 2 === 0, swim: s && { top: 0, pitch: a % 3 ? 0 : -0.8 } }, FRAME) }
    const [x, y, z] = here(w)
    expect([a, wet(x, z, y) !== null || y > 0, y > DEEP - 0.5]).toEqual([a, true, true])
  }
})
it('keeps whoever swims where they are, brings them up on a jump, and lets them stand where it is shallow', () => {
  const w = from([230, -15, -70])
  for (let i = 0; i < 60; i++) walk(w, { forward: 0, right: 0, yaw: 0, run: false, jump: false, swim: { top: 0, pitch: 0 } }, FRAME)
  expect(w.y).toBeCloseTo(-15, 1)
  for (let i = 0; i < 90; i++) walk(w, { forward: 0, right: 0, yaw: 0, run: false, jump: true, swim: { top: 0, pitch: 0 } }, FRAME)
  expect(w.y).toBeCloseTo(-4.4, 1)
  expect(swims(w, 0)).toBe(true)
  const s = from([STAIR.x + 2, -0.5, STAIR.z])
  expect(swims(s, 0)).toBe(false)
  expect([breathe(3, true, 5), breathe(3, false, 60)]).toEqual([0, BREATH])
})
it('passes the light on from one mirror to the next, and to the jar', () => {
  const start = MIRRORS.map((m) => m.notch)
  expect(beam(start, true).right).toBe(0)
  expect(beam([0, start[1], start[2]], true).right).toBe(1)
  expect(beam([0, 0, start[2]], true).right).toBe(2)
  const [shut, open] = [beam([0, 0, 0], true), beam([0, 0, 0], false)]
  expect([shut.right, open.right]).toEqual([3, 3])
  const [x, , z] = shut.line.at(-1)!
  // it lands on the slab, and goes through where that was
  expect(x).toBeCloseTo(SLAB.x1, 1)
  expect(z > SLAB.z0 + 1.5 && z < SLAB.z1 - 1.5).toBe(true)
  expect(open.line.at(-1)![0]).toBe(JAR[0])
  // none of them by chance: every other notch sends it to a wall
  for (let i = 0; i < 3; i++) for (let n = 1; n < NOTCHES; n++) expect(beam([0, 0, 0].map((_, j) => (j === i ? n : 0)), false).right).toBe(i)
  expect(start.every((n) => n > 0 && n < NOTCHES)).toBe(true)
})
it('has a heap of stones to swim over, and a yard one can walk up to', () => {
  expect(BLOCKS.length).toBeGreaterThan(38)
  expect(Math.max(...BLOCKS.map((b) => b.w))).toBeGreaterThan(28)
  const w = from([GATE.x, 0, GATE.z + 40])
  for (let i = 0; i < 400; i++) walk(w, { forward: 1, right: 0, yaw: 0, run: false, jump: false }, FRAME)
  expect(w.y).toBeCloseTo(YARD, 1)
  expect(support(SPOT.x + 60, SPOT.z - 110, FLOOR)).toBeCloseTo(FLOOR, 1)
})
it('stands where the map has the fort', () => {
  const l = landmark('pharos')
  expect([l.lat.toFixed(2), l.lon.toFixed(2)]).toEqual(['31.21', '29.89'])
})

it('leaves nobody in the hollow under the yard', () => {
  expect(lost(0, 0, 0)).toBe(true)
  for (const [x, y, z] of [[0, YARD, 200], [40, FLOOR, -110], [98, -4.4, -110], [226, DEEP, -100], [200, 0, 122], [GATE.x, 1, GATE.z + 24]] as const) expect(lost(x, z, y), `${x} ${y} ${z}`).toBe(false)
  expect(support(from(YARDSPOT).x, from(YARDSPOT).z, YARD + 0.1)).toBeCloseTo(YARD)
})
