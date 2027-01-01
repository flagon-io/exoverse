import { expect, it } from 'vitest'
import { spotIn } from '../base/cells'
import { type Form, readForm, type Roof } from './form'
import { form } from './forming'
import { raise } from './house'
import type { Point } from './plan'
import { at, box, dice, faults, houseOver } from './roofs.fixture'
import { roofed, standing } from './roofs'

const L: Point[] = [[0, 0], [40, 0], [40, 20], [22, 20], [22, 38], [0, 38]]
const wing = { a: [0, 20], b: [22, 20], c: [22, 38], d: [0, 38] } as Record<string, Point>
const split = (one: Partial<Roof>, two: Partial<Roof>) => houseOver(L, [{ corners: ['a', 'b', 'c', 'd'], ...one }, two], undefined, wing)
it('gives a part of a house its own roof, which runs into the one beside it', () => {
  const f = split({}, {})
  expect(faults(f)).toEqual([])
  const house = raise(form(f).plan)
  // the ridge of the wing goes on over its own end, to the valley
  expect(at(house, [11, 19])).toHaveLength(1)
  const seat = at(house, [30, 10])[0] - 10.05 - 5
  expect(seat).toBeGreaterThan(0)
  expect(seat).toBeLessThan(0.5)
  expect(at(house, [11, 19])[0]).toBeCloseTo(10.05 + 5.5 + seat, 2)
})
it.each(['gable', 'hip', 'shed', 'flat', 'none'] as const)('lays a wing with %s beside every other kind', (kind) => {
  for (const other of ['gable', 'hip', 'shed', 'flat'] as const) for (const up of [0.05, 4]) for (const pitch of [3, 9]) expect([other, up, pitch, faults(split({ kind, up, pitch }, { kind: other }))]).toEqual([other, up, pitch, []])
})
it('keeps a lower roof below the one above it, and below the windows there', () => {
  const f = houseOver(box(0, 0, 30, 32), [{ kind: 'shed', pitch: 12 }, { level: 'up' }], box(0, 0, 30, 18))
  expect(faults(f)).toEqual([])
  const least = roofed(f.buildings[0]).get('roof 1')!.least!
  expect(least).toBeLessThan(7)
  const g = readForm({ ...f, buildings: [{ ...f.buildings[0], openings: [{ id: 'view', wall: 'high', at: 63, width: 4, kind: 'window' }] }] })
  expect(roofed(g.buildings[0]).get('roof 1')!.least).toBeLessThan(least)
})
it('goes around a storey in the middle of the house', () => expect(faults(houseOver(box(0, 0, 40, 36), [{ kind: 'hip' }, { level: 'up' }], box(10, 9, 28, 25)))).toEqual([]))
it('has dormers and skylights where there is room for them, and says where there is none', () => {
  const on = [
    { id: 'one', kind: 'dormer' as const, at: [10, 22] as Point, width: 5, high: 3 }, { id: 'two', kind: 'dormer' as const, at: [26, 22] as Point, width: 7, high: 3, top: 'shed' as const },
    { id: 'sky', kind: 'skylight' as const, at: [18, 20] as Point, width: 2.5, high: 4 }, { id: 'over it', kind: 'skylight' as const, at: [18, 19] as Point, width: 2.5, high: 4 },
    { id: 'edge', kind: 'dormer' as const, at: [2, 22] as Point, width: 5, high: 3 }, { id: 'away', kind: 'skylight' as const, at: [80, 5] as Point, width: 2, high: 3 },
  ]
  const f = houseOver(box(0, 0, 40, 28), [{ pitch: 9, on }])
  expect(form(f).problems).toEqual([{ at: 'over it', say: 'This is in the way of what is next to it' }, { at: 'edge', say: 'This doesn’t fit on the roof here' }, { at: 'away', say: 'There is no roof under this any more' }])
  expect(form(f).plan.house.panes).toHaveLength(3)
  expect(standing(on[0], [10, 0, 0])).toBeNull()
  const only = houseOver(box(0, 0, 40, 28), [{ pitch: 9, on: on.slice(0, 3) }])
  expect(faults(only).filter((o) => !o.startsWith('two') && !o.startsWith('open'))).toEqual([])
})

/** The same with things on its roofs, as many as there is room for. */
function dressed(seed: number): Form {
  const f = dice(seed)
  const [b] = f.buildings
  const roofs = b.roofs.map((r, i): Roof => {
    const spots = roofed(b).get(r.id)!.faces.map(([q]) => spotIn({ outline: q, holes: [] }))
    return { ...r, ...(i % 2 && { color: '#884433', made: 'tiles' as const }), on: spots.map((p, k) => ({ id: `on ${i} ${k}`, kind: k % 3 === 2 ? 'skylight' as const : 'dormer' as const, at: p, width: 2.5 + (seed % 4), high: 2.5 + (seed % 2), ...(k % 2 && { top: 'shed' as const }) })) }
  })
  return readForm({ ...f, buildings: [{ ...b, turn: (seed % 5) * 17, at: [seed % 7, 3], roofs }] })
}
it('has room for dormers in some places and never lets one come out of a roof', () => {
  let stands = 0
  for (let seed = 1; seed <= 120; seed++) {
    const f = dressed(seed)
    const bad = new Set(form(f).problems.map((p) => p.at))
    const kept = f.buildings[0].roofs.map((r) => ({ ...r, on: r.on!.filter((o) => !bad.has(o.id)) }))
    stands += kept.reduce((s, r) => s + r.on.length, 0)
    expect([seed, faults(readForm({ ...f, buildings: [{ ...f.buildings[0], turn: 0, at: [0, 0], roofs: kept }] }))]).toEqual([seed, []])
  }
  expect(stands).toBeGreaterThan(60)
}, 60_000)
// what the server has to make of the same roofs: internal/form reads this
it('writes some of them down for the server', async () => {
  const forms = Array.from({ length: 90 }, (_, i) => (i % 3 ? dice(i + 1) : dressed(i + 1)))
  await expect(`${JSON.stringify(forms.map((f) => ({ form: f, ...form(f) })))}\n`).toMatchFileSnapshot('../../../../../internal/form/testdata/roofs.json')
})
it('holds for whatever somebody puts together', () => {
  const wrong = Array.from({ length: Number(process.env.MANY ?? 300) }, (_, i) => ({ seed: i + 1, all: faults(dice(i + 1)) })).filter((o) => o.all.length)
  expect(wrong.map((o) => `${o.seed} (${o.all.length}) ${o.all.slice(0, 2).join('; ')}`)).toEqual([])
}, 120_000)
