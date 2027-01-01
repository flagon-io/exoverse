import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Here } from '@/rules/base/here'
import { startLine } from './line'

/** A server that can hang up, and one that just stops talking. */
class Wire {
  static OPEN = 1
  static all: Wire[] = []
  readyState = 0
  onopen = () => {}
  onclose = () => {}
  onmessage: (e: { data: string }) => void = () => {}
  sent: string[] = []
  constructor(readonly url: string) { Wire.all.push(this) }
  send(s: string) { this.sent.push(s) }
  close() { this.readyState = 3; this.onclose() }
  up() { this.readyState = 1; this.onopen() }
  say(o: unknown) { this.onmessage({ data: JSON.stringify(o) }) }
}
const here = { at: { e: 0, s: 0, x: 0, z: 0 }, y: 0, yaw: 0, car: null } as Here
const about = (id: string) => ({ kind: 'here', id, who: id, name: id, here })
beforeEach(() => {
  vi.useFakeTimers()
  Wire.all = []
  vi.stubGlobal('WebSocket', Wire)
  vi.stubGlobal('location', { protocol: 'http:', host: 'here' })
})
/** What a page keeps while it is open. */
const shelf = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } }
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })
const now = () => Wire.all[Wire.all.length - 1]

it('comes back as the same player, and nobody who is still there seems to have left', () => {
  const [told, lost] = [[] as string[], vi.fn()]
  const line = startLine((t) => told.push(`${t.kind} ${t.id}`), lost)
  now().up()
  now().say(about('ada'))
  now().say(about('ben'))
  now().close()
  vi.advanceTimersByTime(1100)
  expect(Wire.all).toHaveLength(2)
  expect(Wire.all[1].url).toBe(Wire.all[0].url)
  now().up()
  now().say(about('ada'))
  vi.advanceTimersByTime(4000)
  expect(told).toEqual(['here ada', 'here ben', 'here ada', 'gone ben'])
  expect(lost).not.toHaveBeenCalled()
  line.close()
})
it('is alone when the line stays down, and gives a silent one up', () => {
  const lost = vi.fn()
  const line = startLine(() => {}, lost)
  now().up()
  now().say(about('ada'))
  vi.advanceTimersByTime(24_000)
  expect(Wire.all).toHaveLength(1)
  vi.advanceTimersByTime(8000)
  expect(Wire.all.length).toBeGreaterThan(1)
  vi.advanceTimersByTime(8000)
  expect(lost).toHaveBeenCalled()
  line.close()
})
it('says once that there is no room, and gets in when there is', () => {
  const full = vi.fn()
  const line = startLine(() => {}, () => {}, full)
  for (let i = 0; i < 3; i++) { now().up(); now().say({ kind: 'full', count: 2 }); now().close(); vi.advanceTimersByTime(30_000) }
  expect(full.mock.calls).toEqual([[2]])
  now().up()
  now().say({ kind: 'you', id: 'me' })
  expect(line.id()).toBe('me')
  line.close()
})
it('waits longer each time when a line opens and breaks at once', () => {
  const line = startLine(() => {}, () => {})
  for (let i = 0; i < 30; i++) { if (now().readyState === 0) { now().up(); now().close() } vi.advanceTimersByTime(1000) }
  expect(Wire.all.length).toBeLessThan(8)
  line.close()
})

it('is the same player after the page was loaded again, and another one in a second page', () => {
  vi.stubGlobal('sessionStorage', shelf())
  const first = startLine(() => {}, () => {})
  const url = now().url
  const second = startLine(() => {}, () => {})
  expect(now().url).not.toBe(url)
  second.close()
  first.close()
  startLine(() => {}, () => {}).close()
  expect(now().url).toBe(url)
})
it('says where one goes once a second while nobody is near, and hardly anything while one stands', () => {
  const line = startLine(() => {}, () => {})
  now().up()
  const at = (x: number) => ({ ...here, at: { ...here.at, x } })
  for (let i = 0; i < 50; i++) line.tell(at(i), 0.1)
  expect(now().sent.length).toBeGreaterThanOrEqual(5)
  expect(now().sent.length).toBeLessThan(8)
  const so_far = now().sent.length
  for (let i = 0; i < 100; i++) line.tell(at(49), 0.1)
  expect(now().sent.length).toBeLessThanOrEqual(so_far + 1)
  line.close()
})
