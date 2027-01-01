import { expect, test } from 'vitest'
import type { Point } from '@/rules/home/plan'
import { paintsOf, paintsOn } from './tints'

const box = (u: number, v: number, w: number, d: number) => [[u, v], [u + w, v], [u + w, v + d], [u, v + d]] as const

test('a building has the same paint from afar as from its front door', () => {
  // a tile that is turned like a home's plan, and what stands on it in feet
  const [east, south]: Point[] = [[1400, 500], [-500, 1400]]
  let same = 0
  const seen = new Set<string>()
  for (let i = 0; i < 400; i++) {
    const [u, v] = [((i * 37) % 97) / 100, ((i * 61) % 89) / 100]
    const far = box(u, v, 0.02, 0.03)
    // the near one is measured in feet, to a tenth
    const outline = far.map(([a, b]): Point => [Math.round((a * east[0] + b * south[0]) * 10) / 10, Math.round((a * east[1] + b * south[1]) * 10) / 10])
    const [p, q] = [paintsOf(far, 0.02 * 0.03 * (1400 ** 2 + 500 ** 2)), paintsOn([east, south], outline)]
    if (JSON.stringify(p) === JSON.stringify(q)) same++
    seen.add(p.wall)
  }
  expect(same).toBeGreaterThan(390)
  expect(seen.size).toBeGreaterThan(8)
})
test('great ones are of stone or brick, and houses are not all alike', () => {
  const all = Array.from({ length: 300 }, (_, i) => paintsOf(box((i % 20) / 20, Math.floor(i / 20) / 15, 0.04, 0.04), 9000))
  const stone = all.filter((p) => p.stone).length
  expect(stone).toBeGreaterThan(150)
  expect(stone).toBeLessThan(250)
})
