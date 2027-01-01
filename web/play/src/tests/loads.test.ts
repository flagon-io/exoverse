import { expect, it, vi } from 'vitest'

// the little of a page that is asked for while reading: anything, which answers with more of the same
const anything: unknown = new Proxy(() => anything, { get: (_, key) => (key === Symbol.toPrimitive ? () => '' : key === 'then' ? undefined : anything), set: () => true })
// nobody's home, see rules/base/early.ts
vi.stubGlobal('exoverse_', { whose: 'nobody' })
for (const name of ['document', 'getComputedStyle', 'addEventListener', 'matchMedia', 'requestAnimationFrame', 'location']) vi.stubGlobal(name, anything)
vi.stubGlobal('window', globalThis)
for (const name of ['localStorage', 'sessionStorage']) vi.stubGlobal(name, { getItem: () => null, setItem: () => {}, removeItem: () => {} })

// Files here import each other in circles, and that is fine as long as none of them needs another one while it is still being read.
// Types can't tell, and a browser stops at the title when it happens. So this reads the whole game from where the browser begins.
it('reads the whole game without needing a part that is not there yet', async () => {
  const game = await import('@/ui/Stack')
  expect(Object.keys(game).length).toBeGreaterThan(0)
}, 60_000)
