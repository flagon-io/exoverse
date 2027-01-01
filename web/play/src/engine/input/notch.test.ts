import { expect, it } from 'vitest'
import { startNotches } from './notch'

const turn = (timeStamp: number, deltaY: number, more = {}) => ({ timeStamp, deltaY, deltaMode: 0, isTrusted: true, wheelDeltaY: -deltaY * 3, ...more })
const all = (turns: ReturnType<typeof turn>[]) => { const notch = startNotches(); return turns.map(notch).filter(Boolean) }

it('takes one step for a notch of a mouse, however large the system makes it', () => {
  for (const deltaY of [67, 100, 120, 300]) expect(all([0, 90, 180].map((t) => turn(t, deltaY, { wheelDeltaY: -120 })))).toEqual([1, 1, 1])
  expect(all([0, 400].map((t) => turn(t, -3, { deltaMode: 1, wheelDeltaY: 0 })))).toEqual([-1, -1])
  // one that spins freely
  expect(all(Array.from({ length: 30 }, (_, i) => turn(i * 5, 100, { wheelDeltaY: -120 }))).length).toBeLessThan(5)
})
it('takes one step for a short stroke of a finger, and a few for a long one', () => {
  const stroke = (many: number, size: number) => all(Array.from({ length: many }, (_, i) => turn(i * 8, size * (1 - i / many))))
  expect(stroke(20, 3)).toEqual([])
  expect(stroke(20, 14)).toEqual([1])
  expect(stroke(70, 40).length).toBeLessThanOrEqual(4)
})
it('does nothing for a stroke to the side, and everything a gamepad says', () => {
  expect(all([turn(0, 0), turn(10, -0)])).toEqual([])
  expect(all([0, 5, 10].map((t) => turn(t, -100, { isTrusted: false })))).toEqual([-1, -1, -1])
})
it('turns around at once', () => {
  expect(all([...Array.from({ length: 5 }, (_, i) => turn(i * 8, 15)), ...Array.from({ length: 6 }, (_, i) => turn(50 + i * 8, -16))])).toEqual([-1])
})
