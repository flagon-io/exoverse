import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { onRound, pushed, type Round } from '@/rules/home/vantage'
import { goOn, type Turning } from './turntable'

const from = [0.44, 0.5, 0.746] as const
const turn = (r: Round, gone: number) => { const p = onRound(r, from, gone); const a = Math.atan2(p[0], p[2]) - Math.atan2(from[0], from[2]); return Math.atan2(Math.sin(a), Math.cos(a)) }
const open: Round = { rise: Array(48).fill(0.5), left: Infinity, right: Infinity }
const tower: Round = { rise: Array(48).fill(0.5), left: 0.6, right: 1.4 }

it('turns as far as it is pushed', () => {
  for (const r of [open, tower]) for (const by of [0.3, -0.3, 1.1]) expect(turn(r, pushed(r, 0, by))).toBeCloseTo(by, 5)
  expect(turn(tower, pushed(tower, pushed(tower, 1.2, 0.2), -0.2))).toBeCloseTo(turn(tower, 1.2), 5)
})
it('is stopped where a tower begins', () => {
  expect(turn(tower, pushed(tower, 0, 9))).toBeCloseTo(1.4, 5)
  expect(turn(tower, pushed(tower, 0, -9))).toBeCloseTo(-0.6, 5)
})
it('goes on slowly the way it was pushed, and stays put while it is held', () => {
  const t: Turning = { at: new Vector3(), from, far: 100, way: open, gone: 1, pace: -2, to: -1, held: true }
  goOn(t, 1, false)
  expect(t.gone).toBe(1)
  t.held = false
  for (let i = 0; i < 600; i++) goOn(t, 1 / 60, false)
  expect(t.gone).toBeLessThan(0.3)
  expect(t.pace).toBeCloseTo(-0.042, 3)
  goOn(t, 1, true)
  expect(t.pace).toBe(0)
})
