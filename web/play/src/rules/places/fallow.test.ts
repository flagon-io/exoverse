import { expect, it } from 'vitest'
import { TRAYS } from '../story/assembly'
import { after } from '../story/deeds'
import { BUILT } from '../story/journey'
import { aroundRow, BULK, cartAt, edgeAt, GAP, HOSTS, hostAt, kindOf, lampAt, LEFT, machineNear, machineX, MANY, meadow, middleOf, NEW_AT, OLD, pieceOf, PIECES, ROUTE, ROW, SEATS } from './fallow'
import { TABLE } from './hall'
import type { Point } from '../home/plan'
import { NEW, QUESTS, type Story } from '../story/story'

const inside = (p: Point[], [x, z]: Point) => { let is = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) is = !is; return is }

it('has four hundred of them with the one in front, and a gap in the middle', () => {
  const all = Array.from({ length: MANY }, (_, i) => machineX(i))
  expect(MANY + 1).toBe(400)
  expect(all.every((x, i) => !i || x > all[i - 1])).toBe(true)
  expect([all[LEFT - 1], all[LEFT]].map(Math.abs)).toEqual([GAP + 15, GAP + 15])
  expect(all.every((x, i) => machineNear(x) === i && (!i || kindOf(i) !== kindOf(i - 1)))).toBe(true)
})
it('makes one table out of six trays, and the round one fits into the end of it', () => {
  const all = Array.from({ length: 6 }, (_, i) => pieceOf(i))
  // whatever is on the old table is on one tray, and never on two
  for (let x = OLD.x - 0.95; x < NEW_AT[0] + 5; x += 0.37) for (let z = OLD.z - OLD.half + 0.1; z < OLD.z + OLD.half; z += 0.29) {
    const [on, round] = [all.filter((p) => inside(p, [x, z])).length, Math.hypot(x - NEW_AT[0], z - NEW_AT[1]) < TABLE.r]
    if (Math.abs(Math.hypot(x - NEW_AT[0], z - NEW_AT[1]) - TABLE.r) < 0.05) continue
    expect(on).toBe(x > OLD.x + 1.25 && !round && x < NEW_AT[0] ? 1 : round || x < OLD.x || x > NEW_AT[0] ? 0 : on)
  }
  expect([...PIECES].sort()).toEqual([0, 1, 2, 3, 4, 5])
  // no two edges are alike, else a tray would seem to fit where it doesn't
  const shapes = [0, 1, 2, 3, 4].map((n) => Array.from({ length: 9 }, (_, k) => edgeAt(n, k / 8).toFixed(1)).join())
  expect(new Set(shapes).size).toBe(5)
  expect(middleOf(0)[0]).toBeGreaterThan(OLD.x)
})
it('keeps everybody off the table, and off each other', () => {
  const all = [SEATS.you, SEATS.next, SEATS.hark, SEATS.gus, ...SEATS.hosts]
  expect(SEATS.hosts.length).toBe(TRAYS.length)
  for (const [i, a] of all.entries()) {
    for (let s = 0; s < 6; s++) expect(inside(pieceOf(s), a)).toBe(false)
    expect(Math.hypot(a[0] - NEW_AT[0], a[1] - NEW_AT[1])).toBeGreaterThan(TABLE.r + 1)
    for (const b of all.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(2.9)
  }
})
it('lets nobody walk through a machine, and everybody up to a knee', () => {
  for (const i of [0, 197, 200, 398]) for (const [x, z] of [[0, 0], [3, 12], [-4, -3]]) { const [u, v] = aroundRow(machineX(i) + x, ROW + z, 0, 0.9); expect(aroundRow(u, v, 0, 0.9)).toEqual([u, v]); expect(Math.hypot(u - machineX(i) - x, v - ROW - z)).toBeGreaterThan(0.5) }
  for (let t = 0; t < 6; t++) { const [x, z] = hostAt(t); expect(HOSTS[t]).toBe(machineNear(x)); expect(ROW + BULK.front + 1 - z).toBeLessThan(15) }
  expect(aroundRow(0, ROW, 0, 0.9)).toEqual([0, ROW])
})
it('brings the mail down the whole row, and the light to its end', () => {
  const [from, to] = [cartAt(0), cartAt(ROUTE)]
  expect(from.x).toBeLessThan(-380)
  expect(Math.hypot(to.x - middleOf(0)[0], to.z - OLD.z)).toBeLessThan(25)
  for (let g = 0; g < ROUTE; g += 2) { const [a, b] = [cartAt(g), cartAt(g + 2)]; expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(3.4); expect(aroundRow(a.x, a.z, 0, 3)).toEqual([a.x, a.z]) }
  expect(lampAt(LEFT)).toBe(0)
  expect(lampAt(0)).toBeGreaterThan(12)
  expect(lampAt(0)).toBeLessThan(30)
})
it('has nothing growing where one walks', () => {
  for (const [x, z] of [[0, 14], [SEATS.you[0], SEATS.you[1]], [machineX(200), ROW + 3]]) expect(meadow(x, z)).toBe(0)
  expect(meadow(60, -40)).toBe(1)
})
it('has one sit down and listen, and writes nothing on the chair', () => {
  const q = QUESTS.find((o) => o.id === 'chair')
  expect(!!q).toBe(BUILT.fallow)
  const tell = (s: Story, what: string) => after(s, { do: 'tell', what, many: 1 }, 0)?.story ?? null
  if (!q) return
  const there: Story = { ...NEW, begun: true, done: QUESTS.filter((o) => o.id !== 'chair' && !o.soon).map((o) => o.id), at: { chair: q.steps.slice(0, -1).map((t) => t.many ?? 1) } }
  // what was chosen here once stays, and nobody can choose it here any more
  for (const seat of ['', 'map', 'blank'] as const) {
    for (const what of ['chair:map', 'chair:blank']) expect(tell({ ...there, seat }, what)?.seat ?? seat).toBe(seat)
    const s = tell({ ...there, seat }, 'chair:sit')!
    expect([s.seat, s.done.includes('chair')]).toEqual([seat, true])
  }
  // what Hark hints at can't be heard before somebody is gone
  expect(q.after).toContain('gone')
})
