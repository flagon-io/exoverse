import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })
it('loses no deed when the server counted some, but its answer never came', async () => {
  const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } }
  vi.stubGlobal('localStorage', store())
  vi.stubGlobal('sessionStorage', store())
  vi.useFakeTimers()
  const [known, counted] = [new Set<string>(), [] as { do: string; what?: string }[]]
  let lose = true
  vi.stubGlobal('fetch', async (_: string, o: { body: string }) => {
    const b = JSON.parse(o.body) as { id: string; deeds: { do: string; what?: string }[] }
    expect(Object.keys(b)).toEqual(['id', 'deeds'])
    if (!known.has(b.id)) counted.push(...b.deeds)
    known.add(b.id)
    if (lose) { lose = false; throw new TypeError('network') }
    return { ok: true, status: 200, json: async () => ({ story: {}, now: Date.now() / 1000 }) }
  })
  const { deed } = await import('./story')
  deed({ do: 'begin' })
  await vi.advanceTimersByTimeAsync(800)
  expect(deed({ do: 'tell', what: 'use:fridge', many: 1 })).not.toBeNull()
  await vi.advanceTimersByTimeAsync(20_000)
  expect(counted.map((d) => d.do)).toEqual(['begin', 'tell'])
})
