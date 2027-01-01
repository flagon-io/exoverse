import { describe, expect, it } from 'vitest'
import { bare } from './bare'
import { bared, type Digging, digging, WHY } from './dig'
import { lockersOf, PAD, wayDown } from './hatch'
import { type House, raise, turned } from './house'
import { type Item, original } from './layout'
import type { Plan, Point } from './plan'
import { HOMES, shedless, starter } from './starters'

const IDS = Object.keys(HOMES) as (keyof typeof HOMES)[]
function home(plan: Plan, items = original(plan), lot?: Point[]): { house: House; items: Item[]; dig: Digging; lockers: Item[] } {
  const house = raise(plan, 'd.')
  const lockers = lockersOf(house, items, wayDown(house, items)).map((l) => l.item)
  return { house, items, lockers, dig: digging(house, items, lockers, { lot }) }
}
const at = (x: number, y: number, z: number, turn = 0) => ({ x, y, z, turn })

describe.each(IDS.flatMap((id) => [[id, 'a shed', starter(id)], [id, 'no shed', shedless(id)], [id, 'nothing around it', bare(shedless(id))]] as const))('the hatch in the starter %s with %s', (_, __, plan) => {
  const { house, items, dig, lockers } = home(plan)
  it('fits where it is suggested', () => expect(dig.why(dig.suggest().item)).toBe(''))
  it('fits into several rooms, upstairs as well: it is no hole', () => {
    const main = house.ZONES.filter((z) => z.layer === 'main' && z.y < 7)
    const spots = main.flatMap((z) => { const [xs, zs] = [0, 1].map((k) => z.outline.map((p) => p[k])); const out: Point[] = []; for (let x = Math.min(...xs) + 1; x < Math.max(...xs); x += 1) for (let v = Math.min(...zs) + 1; v < Math.max(...zs); v += 1) out.push([x, v]); return out.map(([x, v]) => at(x, z.y, v)) })
    expect(spots.some((s) => [0, 90, 180, 270].some((turn) => !dig.why({ ...s, turn })))).toBe(true)
  })
  it('goes on a wall that has room for it, and says why it doesn’t on another', () => {
    const outline = house.SITE.house
    const c = [0, 1].map((k) => outline.reduce((s, p) => s + p[k], 0) / outline.length)
    let fits = 0
    const said = new Set<string>()
    for (const z of house.ZONES.filter((z) => z.layer === 'main' && z.y < 7)) for (const [i, p] of z.outline.entries()) {
      const q = z.outline[(i + 1) % z.outline.length]
      for (const k of [0.2, 0.35, 0.5, 0.65, 0.8]) {
        const [x, v] = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]
        const [dx, dz] = [q[1] - p[1], p[0] - q[0]].map((n) => n / (Math.hypot(q[1] - p[1], q[0] - p[0]) || 1))
        for (const way of [1, -1]) {
          const on = dig.onWall(x, z.y, v, [dx * way, dz * way])
          if (!on) continue
          // its front is to whoever looks at it
          const front = turned(0, 0, on.turn, [0, 1])
          expect(front[0] * dx * way + front[1] * dz * way).toBeLessThan(0)
          const why = dig.why(on)
          said.add(why)
          if (!why) fits++
        }
      }
    }
    expect(fits, [...said].join()).toBeGreaterThan(0)
    expect(said.size).toBeGreaterThan(1)
    expect(dig.why({ ...at(c[0], 0, c[1]), up: true })).not.toBe('')
  })
  it('says why not: in a doorway, on the stairs, under the furniture, on the locker', () => {
    for (const d of house.DOORS.filter((d) => !d.gate && d.y < 3)) { const [x, z] = turned(d.x, d.z, d.closed, [d.width / 2, 0]); expect(dig.why(at(x, d.y, z)), d.name).not.toBe('') }
    for (const t of house.TREADS.filter((t) => t.high > 1.2 && t.high < 4)) { const q = t.outline; expect(dig.why(at(q.reduce((s, p) => s + p[0], 0) / q.length, 1, q.reduce((s, p) => s + p[1], 0) / q.length))).not.toBe('') }
    for (const i of items.filter((o) => o.y < 2 && o.h > 1.5 && o.h < 6)) expect(dig.why(at(i.x, i.y, i.z)), i.key).not.toBe('')
    // some hang on the wall over a bench
    for (const l of lockers) expect(dig.why(at(l.x, Math.min(l.y, 1), l.z)), l.key).toBe(WHY.locker)
  })
})

describe('the hatch', () => {
  const lot: Point[] = [[-40, -60], [40, -60], [40, 60], [-40, 60]]
  const plan = shedless('family')
  const { house, items, dig } = home(plan, original(plan), lot)
  it('goes on the lawn, and not over the line', () => {
    const { item } = dig.suggest()
    expect([item.y, dig.why(item)]).toEqual([PAD, ''])
    expect(dig.why(at(39, PAD, item.z))).toBe(WHY.lot)
    expect(dig.why(at(300, PAD, 0))).toBe(WHY.lot)
    // the map knows what is over the line
    const known = digging(house, items, [], { lot, why: () => WHY.street })
    expect(known.why(at(0, PAD, 64))).toBe(WHY.street)
    // and what is parked there now
    expect([known.why(item), known.whyNow(item)]).toEqual(['', WHY.street])
  })
  it('knows the height of what it lies on', () => {
    const z = house.ZONES.find((o) => o.layer === 'main' && o.y < 7)!
    const mid = [0, 1].map((k) => z.outline.reduce((s, p) => s + p[k], 0) / z.outline.length)
    expect(dig.high(mid[0], mid[1], z.y)).toBe(z.y)
    expect(dig.high(0, -50, 0)).toBe(PAD)
  })
  it('is never lost: when the house has changed around it, it is where there is room', () => {
    const { item } = dig.suggest()
    expect(dig.stands(item)).toEqual({ at: item, moved: false })
    const crate: Item = { key: 'new.a', kind: 'toolchest', layer: 'main', x: item.x, y: 0, z: item.z, turn: 0, w: 6, d: 6, h: 5 }
    const now = home(plan, [...items, crate], lot).dig
    const next = now.stands(item)
    expect([next.moved, now.why(next.at)]).toEqual([true, ''])
    expect([next.at.x, next.at.z]).not.toEqual([item.x, item.z])
  })
  it('takes one that is drawn in a plan as a wish', () => {
    const drawn = (x: number, z: number): Item => ({ key: 'own', kind: 'hatch', layer: 'main', x, y: PAD, z, turn: 90, w: 3.1, d: 3.1, h: 0.09 })
    const { item } = dig.suggest()
    expect(home(plan, [...items, drawn(item.x - 3, item.z)], lot).dig.suggest()).toMatchObject({ own: true, item: { x: item.x - 3, turn: 90 } })
    // in the middle of a wall it is no use
    const [x, z] = house.SITE.house[0]
    const other = home(plan, [...items, drawn(x, z)], lot)
    expect([other.dig.suggest().own, other.dig.why(other.dig.suggest().item)]).toEqual([false, ''])
    expect(bared(other.items)).toEqual(items)
    expect(bared(items)).toBe(items)
  })
})
