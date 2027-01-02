import { expect, it } from 'vitest'
import { inside } from '../home/house'
import type { Point } from '../home/plan'
import { dice } from './rough'
import { under } from './under'

it('finds what a spot is inside of, as if all of them were looked at', () => {
  const roll = dice(7)
  const all = Array.from({ length: 80 }, () => {
    const [x, z, n] = [roll() * 400, roll() * 400, 3 + Math.floor(roll() * 5)]
    return { outline: Array.from({ length: n }, (_, i): Point => { const r = 8 + roll() * 40; return [x + Math.cos((i / n) * 6.283) * r, z + Math.sin((i / n) * 6.283) * r] }) }
  })
  let found = 0
  for (let k = 0; k < 4000; k++) {
    const [x, z] = [roll() * 440 - 20, roll() * 440 - 20]
    const one = under(all, x, z)
    expect(one).toBe(all.find((o) => inside(o.outline, x, z)))
    found += +!!one
  }
  expect(found).toBeGreaterThan(500)
  all.push({ outline: [[1000, 1000], [1010, 1000], [1010, 1010]] })
  expect(under(all, 1008, 1003)).toBe(all[80])
})
