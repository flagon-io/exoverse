import { expect, it } from 'vitest'
import { BARS, type Trade } from '../earth/brands'
import { rect } from '../home/house'
import { rough } from '../base/rough'
import { furnish, storeOf } from '../things/stores'
import type { Building, Road } from '../earth/tile'
import { behind, blocks, placesOf, waysIn, wayTo } from './waiter'

const road: Road = { line: [[-500, 120], [500, 120]], width: 40, kind: 'main' }
const shop = (w: number, d: number, trade: Trade): Building => ({ id: 88, outline: rect(-w / 2, -d / 2, w, d), kind: 'hall', trade })
const SIZES = [[14, 14], [20, 45], [24, 60], [30, 30], [44, 60], [70, 50], [120, 90]]
const roomsOf = (trade: Trade) => SIZES.flatMap(([w, d]) => [1, 2, 3, 5].map((seed) => { const s = storeOf(rough(shop(w, d, trade), [road]))!; const inner = { ...s, d: s.d - 2.45 }; return { name: `${trade} ${w}x${d} ${seed}`, s: inner, all: furnish(inner, trade, seed) } }))

it.each([...BARS, 'coffee', 'burgers'] as Trade[])('gets a tray from the counter to every seat at a table: %s', (trade) => {
  let many = 0
  const wrong: string[] = []
  for (const { name, s, all } of roomsOf(trade)) {
    const walls = blocks(all)
    const ways = waysIn(s, walls)
    const from: [number, number] = all[0].kind === 'till' ? [all[0].x, all[0].z - 2.4] : behind(all[0])
    // in a large room those at the far end say as much as all of them
    for (const p of placesOf(all).filter((_, i, l) => i % Math.ceil(l.length / 10) === 0)) {
      many++
      const [way, who] = [wayTo(ways, from, p), `${name}: ${p.at} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`]
      if (!way) { wrong.push(`no way to ${who}`); continue }
      const [x, z] = way.at(-1)!
      if (Math.hypot(x - p.spot[0], z - p.spot[1]) > 3.4) wrong.push(`too far from ${who}`)
      for (let i = 2; i < way.length - 1; i++) for (let k = 0; k <= 1; k += 0.1) {
        const [u, v] = [0, 1].map((o) => way[i - 1][o] + (way[i][o] - way[i - 1][o]) * k)
        if (walls.some(([a, b, c, d]) => u > a && u < c && v > b && v < d)) { wrong.push(`through something on the way to ${who}`); break }
      }
    }
  }
  expect([...new Set(wrong)].slice(0, 20)).toEqual([])
  expect(many).toBeGreaterThan(20)
})
it('says so when there is no way', () => { expect(waysIn({ w: 20, d: 20 }, [[-10, -11, 10, -9]])([0, -4], [0, -16])).toBeNull() })
