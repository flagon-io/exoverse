import { expect, test } from 'vitest'
import { folded } from './soil'

test('the pattern of the ground has no seam, above all not at zero', () => {
  const mod = (a: number, b: number) => a - b * Math.floor(a / b)
  const at = new Function('mod', 'abs', 'x', `return ${folded('x', 8192)}`).bind(null, mod, Math.abs) as (x: number) => number
  for (let x = -30_000; x < 30_000; x += 0.5) {
    expect(Math.abs(at(x + 0.5) - at(x))).toBeLessThanOrEqual(0.5)
    expect(at(x) >= 0 && at(x) <= 8192).toBe(true)
  }
  // and where one lands it runs the way it was drawn
  expect(at(1) - at(0)).toBe(1)
})
