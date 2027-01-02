import { expect, it } from 'vitest'
import { rect } from '../home/house'
import { onGround, type Wall } from '../home/townhouse'
import { overlap, sunken, tops } from './tops'

const body = { outline: rect(0, 0, 100, 60), high: 59 }
it('puts a lid on what is under it, and keeps the columns below', () => {
  const lid = { outline: rect(0, 0, 100, 60), from: 56, high: 59, cover: '#884411' }
  const column = { outline: rect(4, 4, 3, 3), high: 59 }
  const [a, b, c] = tops([body, lid, column])
  expect(b).toBe(59)
  expect(a).toBe(56)
  expect(c).toBeLessThan(58)
})
it('leaves alone what stands next to it, what is as it is in color, and what comes to a point', () => {
  expect(tops([body, { outline: rect(100, 0, 40, 60), high: 59, cover: '#884411' }])).toEqual([59, 59])
  expect(tops([body, { outline: rect(20, 20, 40, 20), high: 59 }])).toEqual([59, 59])
  expect(tops([body, { outline: rect(20, 20, 40, 20), high: 59, cover: '#884411', pointed: true }])).toEqual([59, 59])
  expect(overlap(rect(0, 0, 10, 100), rect(-40, 40, 100, 10))).toBe(true)
})
it('puts the smaller of two buildings on top', () => {
  const [big, small] = sunken([{ outline: rect(0, 0, 100, 60), high: 29 }, { outline: rect(80, 20, 60, 20), high: 29 }])
  expect(small).toBe(0)
  expect(big).toBeGreaterThan(1)
})
it('has no wall where a building only bridges something', () => {
  const wall: Wall = { a: [0, 60], b: [100, 60], x: 50, z: 60, out: [0, 1], along: [1, 0], turn: 0, long: 100, low: 0, street: true }
  const parts = [{ outline: rect(0, 0, 30, 60), high: 50 }, { outline: rect(30, 0, 50, 60), from: 24, high: 50 }, { outline: rect(80, 0, 20, 60), high: 50 }]
  const on = onGround([wall], parts)
  expect(on.map((w) => [Math.round(w.x), Math.round(w.long)])).toEqual([[15, 30], [90, 20]])
  expect(on[0].b[0]).toBeCloseTo(30)
  expect(onGround([wall], [{ outline: rect(0, 0, 100, 60), high: 50 }])[0]).toBe(wall)
})
