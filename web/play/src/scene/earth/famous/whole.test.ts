import { beforeAll, describe, expect, it } from 'vitest'
import { at, BAYS, DEEP, PITS, whereIn } from '@/rules/places/colosseum'
import { BLACK, CHISEL, GATE, lead, LINE, NODES, ROPE, ROPE_Y, route, SQUARE, STEPS_DOWN, TRUNK, within } from '@/rules/places/eighty'
import type { Point } from '@/rules/home/plan'
import { addGround, dropLot, push, startWalk, support } from '@/rules/play/walk'
import { drawBlack } from './blackdoor'
import { Kit } from '@/scene/earth/landmarks'
import { buildTown, crowd } from './rome80'
import { buildWhole, isBelow, shows } from './whole'

const SEA = { x: 60_000, z: -60_000, turn: 0 }
let made: ReturnType<typeof buildWhole>
let town: ReturnType<typeof buildTown>
beforeAll(() => {
  const t = performance.now()
  made = buildWhole()
  if (process.env.SAY) process.stderr.write(`built in ${Math.round(performance.now() - t)} ms, ${made.pieces.reduce((s, p) => s + p.k.s.size, 0)} in all, ${made.under.s.size} below\n`)
  addGround('eighty', made.blocks, SEA, PITS)
  addGround('eighty below', made.under.blocks, SEA, STEPS_DOWN)
  town = buildTown()
  const doors = new Kit()
  drawBlack(doors, BLACK.lift, DEEP); drawBlack(doors, BLACK.forum, 0, true)
  addGround('eighty town', [...town.blocks, ...doors.blocks], SEA)
}, 60_000)

type Spot = [x: number, z: number, y: number]
/** As one walks in voyage.ts: as wide as at home, as the stairs in there are steep. */
function go(from: Spot, way: Spot[]) {
  const w = { ...startWalk(), x: from[0] + SEA.x, z: from[1] + SEA.z, y: from[2] }
  for (const [n, [x, z, y]] of way.entries()) {
    let left = 4000
    for (; left; left--) {
      const [dx, dz] = [x + SEA.x - w.x, z + SEA.z - w.z]
      const d = Math.hypot(dx, dz)
      if (d < 1.2 && Math.abs(w.y - y) < 3) break
      w.x += (dx / (d || 1)) * Math.min(d, 0.25); w.z += (dz / (d || 1)) * Math.min(d, 0.25)
      push(w, () => false)
      const floor = support(w.x, w.z, w.y)
      if (floor > w.y - 1.05) w.y = floor
      else w.y = Math.max(floor, w.y - 0.3)
      if (w.y < -60) return { stuck: n, at: [w.x - SEA.x, w.z - SEA.z, w.y] }
    }
    if (!left) return { stuck: n, at: [w.x - SEA.x, w.z - SEA.z, w.y].map(Math.round), to: way[n] }
  }
  return { stuck: -1, y: w.y }
}
describe('the Colosseum on the morning it opened', () => {
  it('never has more of it in a picture than one can pay for', () => {
    const size = made.pieces.map((p) => p.k.s.size)
    let most: [number, string] = [0, '']
    const look = (x: number, y: number, z: number) => {
      const see = shows(x, y, z)
      const n = made.pieces.reduce((s, p, i) => s + (see(p) ? size[i] : 0), 0) + made.steps.s.size + (isBelow(x, y, z) ? made.under.s.size : 0)
      if (n > most[0]) most = [n, [x, y, z].map(Math.round).join()]
    }
    for (let u = 0; u < BAYS; u += 1.5) for (const [d, y] of [[-120, 6], [-60, 6], [-12, 6], [4, 6], [16, 6], [38, 40], [30, 80], [48, 80], [70, 60], [98, 40], [160, 18], [172, 6]]) { const [x, z] = at(u, d); look(x, y, z) }
    for (const x of [-150, -60, 0, 69, 125, 200, 300, 330, 350]) look(x, DEEP + 5, 0)
    if (process.env.SAY) { const { rows, real } = crowd(); process.stderr.write(`most: ${most}, town: ${town.kits.map((k) => k.s.size)}, crowd: ${rows.length} rows, ${real.length} to touch\n`) }
    expect(most[0]).toBeLessThan(125_000)
  })
  it('can be walked through, from the door to the last rope, and back', () => {
    const [x, z] = BLACK.lift.at
    const start: Spot = [x, z - 3, DEEP]
    const gate: Spot = [...at(GATE + 0.5, -10), 0]
    const seat: Spot = [...at(GATE + 0.5, 163), 12]
    const rope: Spot = [...ROPE, ROPE_Y]
    const trunk: Spot = [TRUNK[0] - 4, TRUNK[1] + 2, DEEP]
    let from = start
    if (process.env.SAY) process.stderr.write(JSON.stringify(go(gate, route(gate, seat))) + '\n')
    const chisel: Spot = [CHISEL[0] - 4, CHISEL[1] + 6, 0]
    const other: Spot = [...BLACK.forum.at, 0]
    other[0] -= 4
    for (const to of [gate, seat, rope, trunk, [...LINE[4], 0] as Spot, chisel, other, start]) { expect({ to, ...go(from, [...route(from, to)]) }).toMatchObject({ to, stuck: -1 }); from = to }
    // and by whoever only follows the mark in front of them
    let me = start
    for (let n = 0; n < 60 && Math.hypot(me[0] - gate[0], me[1] - gate[1]) > 3; n++) { const next = lead(me, gate); expect(go(me, [next])).toMatchObject({ stuck: -1 }); me = next }
    expect(Math.hypot(me[0] - gate[0], me[1] - gate[1])).toBeLessThan(3)
  }, 60_000)
  it('leads from the sculptor to where one came in, and no further than the square', () => {
    const [a, b] = [BLACK.forum.at, NODES.at(-1)!]
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(40)
    for (const p of [[900, 0], [0, 700], [-500, -500]] as Point[]) expect(whereIn(...within(...p))[1]).toBeGreaterThan(-SQUARE)
    expect(within(0, 0)).toEqual([0, 0])
    dropLot('eighty'); dropLot('eighty below'); dropLot('eighty town')
  })
})
