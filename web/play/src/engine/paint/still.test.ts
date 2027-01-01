import { expect, test } from 'vitest'
import { TRINKETS } from '@/rules/things/shop'
import { Solid } from './solid'
import { still } from './still'
import { DRAW } from '@/scene/things/trinkets'

test('everything the shop sells has a picture, in the middle and with a border', () => {
  for (const id of TRINKETS) {
    const s = new Solid()
    DRAW[id](s)
    const size = 80
    const dots = still([{ shape: s.arrays() }], size, 2)
    let [full, colors] = [0, new Set<number>()]
    for (let i = 0; i < dots.length; i += 4) if (dots[i + 3]) { full++; colors.add((dots[i] << 16) | (dots[i + 1] << 8) | dots[i + 2]) }
    expect(full, id).toBeGreaterThan(size * size * 0.04)
    expect(colors.size, id).toBeGreaterThan(2)
    for (let i = 0; i < size; i++) expect(dots[i * 4 + 3] + dots[(size * i + size - 1) * 4 + 3], id).toBe(0)
  }
})
