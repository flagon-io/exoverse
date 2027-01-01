import { expect, test } from 'vitest'
import { NEW } from '../story/story'
import { hidden, SPIED, skulking, spy } from './skulks'

const NOW = 1_800_000_000
const run = (k: ReturnType<typeof hidden>, far: number, off: number, seconds: number) => { let seen = 0; for (let t = 0; t < seconds; t += 1 / 60) if (skulking(k, far, off, 1 / 60)) seen++; return seen }

test('each hiding place counts once a day, and only so many do', () => {
  const s = { ...NEW, begun: true }
  expect(spy(NEW, '1 2 0', NOW)).toBe(null)
  expect(spy(s, 'behind you', NOW)).toBe(null)
  let one = spy(s, '1 2 0', NOW)!
  expect([one.tally.skulks, one.cash, spy(one, '1 2 0', NOW)]).toEqual([1, s.cash, null])
  for (let i = 1; i < SPIED; i++) one = spy(one, `1 ${i + 2} 0`, NOW)!
  expect([one.tally.skulks, spy(one, '9 9 0', NOW), spy(one, '1 2 0', NOW + 86_400)?.tally.skulks]).toEqual([SPIED, null, SPIED + 1])
})
test('from afar it is only there while nobody looks', () => {
  const k = hidden()
  expect([run(k, 120, 0.6, 3), k.up > 0.9]).toEqual([0, true])
  expect([run(k, 120, 0.05, 3), k.up < 0.05]).toEqual([0, true])
})
test('whoever walks up to it and keeps looking gets to see it, once', () => {
  const k = hidden()
  run(k, 120, 0, 5)
  expect(run(k, 30, 0.05, 1)).toBe(0) // it holds out for a moment
  expect(run(k, 30, 0.05, 8)).toBe(1)
  expect(k.gone).toBe(true)
})
