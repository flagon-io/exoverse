import { expect, it } from 'vitest'
import { raise } from '@/rules/home/house'
import { HOMES, starter } from '@/rules/home/starters'
import { little } from './little'

it.each(Object.keys(HOMES) as (keyof typeof HOMES)[])('draws %s in the middle of its card, with ink around it', (id) => {
  const { dots, wide, high } = little(raise(starter(id)))!
  const at = (x: number, y: number) => [...dots.slice((y * wide + x) * 4, (y * wide + x) * 4 + 3)].join()
  const [lawn, ink] = [at(2, 2), '29,23,51']
  let [house, lines] = [0, 0]
  for (let y = 0; y < high; y += 4) for (let x = 0; x < wide; x += 4) { const c = at(x, y); if (c !== lawn) house++; if (c === ink) lines++ }
  const all = (wide * high) / 16
  expect(house / all).toBeGreaterThan(0.2)
  expect(house / all).toBeLessThan(0.8)
  expect(lines).toBeGreaterThan(20)
  expect(at(wide - 3, 2)).toBe(lawn)
})
