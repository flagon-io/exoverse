import { expect, test } from 'vitest'
import { bend, BEND, caught, inside, UNIVERSES } from './culdesac'
import { dice } from '../base/rough'
import { placeOf, type V3 } from '../space/planets'

const minus = (a: V3, b: V3) => a.map((v, i) => v - b[i]) as V3
const plaza = UNIVERSES.find((u) => u.id === 'plaza')!
const exo = UNIVERSES.find((u) => u.id === 'exo')!

test('each universe has room of its own, short of where the road bends', () => {
  for (const u of UNIVERSES) {
    expect(Math.hypot(...u.middle) + u.wide).toBeLessThan(BEND * 0.98)
    for (const o of UNIVERSES) if (o !== u) expect(Math.hypot(...minus(u.middle, o.middle))).toBeGreaterThan(u.wide + o.wide)
  }
  expect([inside(placeOf('vega', 0))?.id, inside(placeOf('candy', 0))?.id, inside([BEND, 0, 0])]).toEqual(['earth', 'candy', null])
})
test('nobody is taken along who only wants to leave, or is home', () => {
  const out = minus(plaza.middle, exo.middle)
  expect(caught(plaza.middle.map((v, i) => v + out[i] * 0.01) as V3, out)).toBe(null)
  expect(caught(placeOf('andromeda', 0), [1, 0, 0])).toBe(null)
  // right by the world one steers oneself
  expect(caught([plaza.middle[0] + 90_000, plaza.middle[1], plaza.middle[2]], [-1, 0, 0])).toBe(null)
})
test('whichever way one goes, one ends up in a universe', () => {
  const roll = dice(4)
  const seen = new Set<string>()
  for (let n = 0; n < 400; n++) {
    const way = [roll() - 0.5, roll() - 0.5, roll() - 0.5] as V3
    let at = UNIVERSES[1 + (n % 4)].middle
    let to = null
    for (let i = 0; i < 400 && !to; i++) {
      at = at.map((v, k) => v + (way[k] / Math.hypot(...way)) * BEND * 0.02) as V3
      to = caught(at, way) ?? bend(at, way)?.to ?? null
    }
    expect(to).not.toBe(null)
    seen.add(to!.id)
  }
  expect(seen.size).toBe(UNIVERSES.length)
})
