import { expect, test } from 'vitest'
import { COLORS, compile } from './craft'
import { inside, raise } from './house'
import { indoorsOf } from './indoors'
import { stood } from './layout'
import type { Point } from './plan'
import { dice, rough } from '../base/rough'
import { dry, pours } from './settle'
import type { Building, Road } from '../earth/tile'

const road: Road = { kind: 'street', width: 30, line: [[-400, 80], [400, 80]] }
/** Houses the way they are on maps: a box, or two that meet, turned a little. */
function outline(seed: number): Point[] {
  const roll = dice(seed)
  const [w, d] = [26 + roll() * 34, 22 + roll() * 20]
  const [a, b] = [12 + roll() * (w - 20), 8 + roll() * 14]
  const flat: Point[] = roll() < 0.4 ? [[0, 0], [w, 0], [w, d], [0, d]] : roll() < 0.5 ? [[0, 0], [w, 0], [w, d], [a, d], [a, d + b], [0, d + b]] : [[0, 0], [w, 0], [w, d + b], [w - a, d + b], [w - a, d], [0, d]]
  const t = roll() * 6
  return flat.map(([x, z]) => [x * Math.cos(t) - z * Math.sin(t) , x * Math.sin(t) + z * Math.cos(t)])
}
const houses = Array.from({ length: 150 }, (_, i): Building => ({ id: 1000 + i * 37, kind: 'house', outline: outline(i), ...(i % 3 ? { levels: 1 + (i % 2) } : {}) }) as Building)

test('most houses have an inside, and always the same one', () => {
  const all = houses.map((b) => indoorsOf(b, rough(b, [road]), COLORS))
  const some = all.filter((o) => o !== null)
  expect(some.length).toBeGreaterThan(120)
  expect(indoorsOf(houses[5], rough(houses[5], [road]), COLORS)).toEqual(all[5])
})
test('every room can be reached from the front door', () => {
  let shut = 0
  let rooms = 0
  for (const b of houses) {
    const o = indoorsOf(b, rough(b, [road]), COLORS)
    if (!o) continue
    const at = (floor: string, x: number, z: number) => o.cells.find((c) => c.floor === floor && x > c.box[0] && x < c.box[2] && z > c.box[1] && z < c.box[3])
    const seen = new Set<unknown>()
    const ways = o.craft.openings.filter((q) => !q.sill).map((q) => { const m = (q.from + q.to) / 2; return q.along === 'x' ? [at(q.floor, m, q.line - 0.5), at(q.floor, m, q.line + 0.5)] : [at(q.floor, q.line - 0.5, m), at(q.floor, q.line + 0.5, m)] })
    for (const w of ways) if (!w[0] !== !w[1]) seen.add(w[0] ?? w[1])
    if (o.craft.stairs.length) seen.add(o.cells.find((c) => c.floor === 'up' && c.use === 'hall'))
    for (let n = -1; n !== seen.size;) { n = seen.size; for (const [p, q] of ways) if (p && q && (seen.has(p) || seen.has(q))) seen.add(p).add(q) }
    const all = o.cells.filter((c) => c.floor === 'main' || o.craft.stairs.length)
    rooms += all.length
    shut += all.filter((c) => !seen.has(c)).length
  }
  expect(shut / rooms).toBeLessThan(0.02)
})
test('it is a blueprint like any other', () => {
  for (const b of houses.slice(0, 40)) {
    const o = indoorsOf(b, rough(b, [road]), COLORS)
    if (!o) continue
    const house = raise(compile(o.craft), 'x.')
    for (const c of o.cells) { const [x, z] = [(c.box[0] + c.box[2]) / 2, (c.box[1] + c.box[3]) / 2]; expect(house.ZONES.some((q) => inside(q.outline, x, z)) || !!o.craft.stairs.length).toBe(true) }
  }
})
test('kitchens, bathrooms and screens make sense', () => {
  const [bad, few]: [string[], string[]] = [[], []]
  let rooms = 0
  houses.forEach((b, n) => {
    const o = indoorsOf(b, rough(b, [road]), COLORS)
    if (!o) return
    const plan = compile(o.craft)
    const all = stood(plan)
    for (const c of o.cells) {
      if (c.floor === 'up' && !o.craft.stairs.length) continue
      const here = all.filter((i) => i.layer === c.floor && i.x > c.box[0] && i.x < c.box[2] && i.z > c.box[1] && i.z < c.box[3])
      const has = (kind: string) => here.some((i) => i.kind === kind)
      if (c.use === 'kitchen') { rooms++; if (!has('sink') || !has('fridge') || !has('range')) few.push(`${n} ${c.use}`) }
      if (c.use === 'bath') { rooms++; if (!has('toilet') || !has('vanity')) few.push(`${n} ${c.use}`); if (has('tub') && !(has('toilet') && has('vanity'))) bad.push(`${n}: a tub alone`) }
      if (has('dishwasher') && !has('sink')) bad.push(`${n}: a dishwasher without water`)
      for (const i of here) {
        if (['sink', 'vanity'].includes(i.kind)) { const why = dry(i, all, plan); if (why || !pours(i)) bad.push(`${n} ${i.key}: ${why}`) }
        if (['television', 'monitor'].includes(i.kind) && i.as?.stand) bad.push(`${n} ${i.key}: on the floor`)
      }
    }
  })
  expect(bad).toEqual([])
  // a kitchen of four feet deep has room for nothing
  expect(few.length / rooms).toBeLessThan(0.08)
})
