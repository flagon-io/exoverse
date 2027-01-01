import { beforeEach, expect, it, vi } from 'vitest'
import type { Me } from '@/rules/base/answers'
import { ahead, asking, hillsUrl, streetAhead } from './ahead'

const fetched = vi.fn(async (url: string) => new Response(url))
const kept = () => { const all = new Map<string, string>(); return { getItem: (k: string) => all.get(k) ?? null, setItem: (k: string, v: string) => void all.set(k, v) } }
beforeEach(() => {
  vi.useRealTimers()
  fetched.mockClear()
  vi.stubGlobal('fetch', fetched)
  vi.stubGlobal('localStorage', kept())
  vi.stubGlobal('sessionStorage', kept())
})

it('asks once for what was asked ahead, and anew after that', async () => {
  ahead('/a')
  expect(await (await asking('/a')).r.text()).toBe('/a')
  expect(fetched).toHaveBeenCalledTimes(1)
  await asking('/a')
  expect(fetched).toHaveBeenCalledTimes(2)
})
it('says when it was asked, so that the clock of the server is not read wrong', async () => {
  vi.useFakeTimers({ now: 1000 })
  ahead('/b')
  vi.setSystemTime(3000)
  expect((await asking('/b')).asked).toBe(1000)
  expect((await asking('/b')).asked).toBe(3000)
})
it('asks again where the first try failed or is too old', async () => {
  fetched.mockRejectedValueOnce(new Error('no line'))
  ahead('/c')
  expect((await asking('/c')).r.ok).toBe(true)
  fetched.mockResolvedValueOnce(new Response('', { status: 503 }))
  ahead('/c')
  expect((await asking('/c')).r.ok).toBe(true)
  vi.useFakeTimers({ now: 0 })
  fetched.mockClear()
  ahead('/c')
  vi.setSystemTime(60_000)
  await asking('/c')
  expect(fetched).toHaveBeenCalledTimes(2)
})
it('never answers a change with something that was asked ahead', async () => {
  ahead('/d')
  await asking('/d', { method: 'POST' })
  expect(fetched).toHaveBeenCalledTimes(2)
})

const me = (at: object | null) => ({ home: at && { at, yaw: null, plot: 'house' } }) as unknown as Me
const urls = () => fetched.mock.calls.map(([u]) => u)
it('asks for the street one lives on, with every piece of its land', () => {
  streetAhead(me({ e: 0, s: 5, x: 1, z: 1 }))
  expect(urls()).toContain('/api/world/0/5')
  expect(urls().filter((u) => u.includes('hills')).sort()).toEqual([hillsUrl(-1, 0), hillsUrl(-1, 2), hillsUrl(0, 0), hillsUrl(0, 2)].sort())
})
it('asks for where one left the game, for whoever is still in it', () => {
  sessionStorage.setItem('house:mode', '"walk"')
  localStorage.setItem('house:walker', JSON.stringify({ at: { e: 9, s: 8, x: 0, z: 0 } }))
  streetAhead(me({ e: 0, s: 0, x: 1, z: 1 }))
  expect(urls()).toContain('/api/world/9/8')
  expect(urls()).not.toContain('/api/world/0/0')
})
it('asks for no street for somebody without a home', () => {
  streetAhead(me(null))
  expect(urls()).toEqual(['/api/world', '/api/blueprints'])
})
