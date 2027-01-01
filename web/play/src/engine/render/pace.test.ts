import { expect, test } from 'vitest'
import { startPace } from './pace'
import { LADDER, quality, setStep } from './quality'

/** A machine that takes so long for a picture on each step, for so many seconds. */
const run = (cost: (step: number, second: number) => number, seconds: number, at = 0) => {
  const went: number[] = []
  let step = at
  const pace = startPace({ worth: LADDER.map((l) => l.worth), at, go: (n) => { step = n; went.push(n) } })
  for (let t = 0; t < seconds * 1000; ) { const ms = cost(step, t / 1000); pace(ms); t += ms }
  return { went, step }
}
test('a screen with 60 pictures a second is not slow graphics, whatever a few early pictures say', () => {
  let i = 0
  expect(run(() => (++i % 40 === 0 ? 5 : 16.7), 60).went).toEqual([])
})
test('graphics that were never any quicker are slow all the same', () => {
  const { went, step } = run((s) => [52, 39, 34, 29, 24, 20][s], 40)
  expect(step).toBe(4)
  expect(went.length).toBeLessThan(5)
})
test('it takes only seconds', () => {
  expect(run((s) => [70, 50, 45, 35, 30, 25][s], 14).step).toBeGreaterThan(3)
})
test('graphics that fall behind a quick screen give up what hardly shows, and no more', () => {
  expect(run((s, t) => (t < 5 ? 7 : s > 1 ? 7 : 12 + 4 * (1 - s)), 25).step).toBeGreaterThan(0)
  expect(run((_, t) => (t < 5 ? 7 : 16.7), 60).step).toBeLessThan(3)
})
test('where the picture is not what is slow, it stays as it was', () => {
  const { went, step } = run(() => 45, 90)
  expect(step).toBe(0)
  expect(went.length).toBeLessThan(8)
})
test('once it is quick again the picture gets better, and it does not go up and down all day', () => {
  expect(run(() => 8, 60, 3).step).toBe(0)
  const { went } = run((s) => (s < 2 ? 30 : 16.7), 600)
  expect(went.length).toBeLessThan(14)
})
test('every step asks for less than the one before', () => {
  for (const [i, l] of LADDER.entries()) if (i) for (const k of ['ratio', 'samples', 'sparse', 'inked'] as const) expect(l[k]).toBeLessThanOrEqual(LADDER[i - 1][k])
  setStep(99)
  expect(quality.ratio).toBe(LADDER.at(-1)!.ratio)
  setStep(0)
})
