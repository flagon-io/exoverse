import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ask, forgetServer, knownServers, rememberServer } from './servers'

const says = { game: 'exoverse', name: 'Sea Street', version: '0.1.0', players: 1, room: null, open: false }
beforeEach(() => {
  const m = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) })
  vi.stubGlobal('location', { protocol: 'http:' })
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

it('asks one address, and sends nothing of anybody’s', async () => {
  const fetched = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => Response.json(says))
  vi.stubGlobal('fetch', fetched)
  expect(await ask('http://b.example:3000')).toMatchObject({ is: 'there', about: { name: 'Sea Street', players: 1 } })
  const [url, init] = fetched.mock.calls[0]
  expect(url).toBe('http://b.example:3000/api/server')
  expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error' })
  expect(init).not.toHaveProperty('headers')
  expect(init).not.toHaveProperty('body')
})
it('tells apart what can be told apart', async () => {
  for (const [answer, is] of [
    [() => Promise.reject(new TypeError('Failed to fetch')), 'silent'], [async () => new Response('<html>'), 'silent'], [async () => Response.json({ game: 'chess' }), 'silent'], [async () => Response.json(says, { status: 500 }), 'silent'],
    [async () => new Response(JSON.stringify({ ...says, name: 'x'.repeat(9000) })), 'silent'], [async () => new Response('{}', { status: 429 }), 'busy'],
  ] as const) {
    vi.stubGlobal('fetch', answer)
    expect(await ask('http://b.example')).toEqual({ is })
  }
})
it('doesn’t wait forever, and doesn’t try what the browser forbids', async () => {
  vi.useFakeTimers()
  const fetched = vi.fn((_: string, { signal }: RequestInit) => new Promise<Response>((_, no) => signal!.addEventListener('abort', () => no(new DOMException('', 'AbortError')))))
  vi.stubGlobal('fetch', fetched)
  const answer = ask('http://b.example')
  await vi.advanceTimersByTimeAsync(6000)
  expect(await answer).toEqual({ is: 'silent' })
  vi.stubGlobal('location', { protocol: 'https:' })
  expect(await ask('http://b.example')).toEqual({ is: 'barred' })
  expect(fetched).toHaveBeenCalledOnce()
})
it('remembers servers in this browser until they are removed', () => {
  rememberServer({ at: 'https://a.example', name: 'A' })
  rememberServer({ at: 'http://b.example:3000', name: 'B' })
  expect(knownServers().map((k) => k.name)).toEqual(['B', 'A'])
  expect(forgetServer('http://b.example:3000')).toEqual([{ at: 'https://a.example', name: 'A' }])
  localStorage.setItem('exoverse:servers', '{broken')
  expect(knownServers()).toEqual([])
})
