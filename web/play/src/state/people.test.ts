import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const { call } = vi.hoisted(() => ({ call: vi.fn() }))
vi.mock('./live', () => ({ call, onChanged: () => () => {} }))
vi.mock('./party', () => ({ fellow: () => false }))

beforeEach(() => { vi.useFakeTimers(); vi.resetModules(); call.mockReset() })
afterEach(() => void vi.useRealTimers())

test('A face is asked for once, however often it is looked for', async () => {
  let answer = (_: unknown) => {}
  call.mockReturnValue(new Promise((r) => (answer = r)))
  const { face } = await import('./people')
  for (let i = 0; i < 20; i++) { expect(face('ann')).toBeUndefined(); face('bob'); await vi.advanceTimersByTimeAsync(50) }
  expect(call.mock.calls).toEqual([['GET', '/api/faces?who=ann,bob']])
  answer([{ id: 'ann', name: 'Ann', looks: null }])
  await vi.advanceTimersByTimeAsync(0)
  expect(face('ann')?.name).toBe('Ann')
  // the server knows no Bob, and isn't asked again
  expect(face('bob')).toBeUndefined()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(call).toHaveBeenCalledTimes(1)
})

test('A server that does not answer is left alone for a while', async () => {
  call.mockRejectedValueOnce(new Error('no')).mockResolvedValue([{ id: 'ann', name: 'Ann', looks: null }])
  const { face } = await import('./people')
  for (let i = 0; i < 100; i++) { face('ann'); await vi.advanceTimersByTimeAsync(50) }
  expect(call).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(10_000)
  expect(call).toHaveBeenCalledTimes(2)
  expect(face('ann')?.name).toBe('Ann')
})
