import { afterEach, expect, it, vi } from 'vitest'
import { IDEA, ideaOf, WORKS } from './works'

/** All of the game's list of places, as somebody at that address has it. */
const at = async (hostname: string) => {
  vi.resetModules()
  vi.stubGlobal('location', { hostname })
  return { ...(await import('./culdesac')), ...(await import('../things/fluids')), ...(await import('../space/planets')), ...(await import('./works')) }
}
afterEach(() => void vi.unstubAllGlobals())

it('is a universe of its own, that one gets to like any other', async () => {
  const { body, inside, reachTo, siteAt, siteNamed, sure, UNIVERSES } = await at('worlds.localhost')
  for (const w of WORKS) {
    const b = body(w.id)
    expect([b.name, b.works, reachTo(w.id), sure(b), inside(b.at!)?.id], w.id).toEqual([w.name, true, 'beyond', 'made', w.id])
    expect(siteNamed(w.id), w.id).toMatchObject({ on: w.id, town: true })
    expect(UNIVERSES.filter((u) => u.id === w.id)).toHaveLength(1)
    // whoever comes down on the other side of it still ends up at the building site
    expect(siteAt(w.id, -70, 140).id, w.id).toBe(w.id)
  }
})
it('has service doors that lead around to all of them', async () => {
  const { nextTo, WORKS } = await at('worlds.localhost')
  const seen = [WORKS[0]]
  while (seen.length < WORKS.length) seen.push(nextTo(seen.at(-1)!.id)!)
  expect(new Set(seen).size).toBe(WORKS.length)
  expect(nextTo(seen.at(-1)!.id)).toBe(WORKS[0])
})
it('is nowhere to be found before it is ready', async () => {
  const { BODIES, SITES, UNIVERSES, VISITED } = await at('exoverse.io')
  for (const w of WORKS) for (const all of [BODIES, SITES, UNIVERSES, VISITED] as { id: string }[][]) expect(all.some((b) => b.id === w.id), w.id).toBe(w.ready)
})
it('says on its sign what fits on a sign', () => {
  for (const w of WORKS) {
    for (const line of [...w.coming, ...w.dates]) expect(line.length, line).toBeLessThan(44)
    expect(w.dates.length, 'a date that was painted over many times').toBeGreaterThan(2)
  }
})
it('takes an idea, if it is one', () => {
  expect(ideaOf('  A universe for left socks \n')).toEqual({ text: 'A universe for left socks' })
  expect(ideaOf('🧦'.repeat(IDEA.most))).toHaveProperty('text')
  for (const no of ['', '  a ', 'a'.repeat(IDEA.most + 1)]) expect(ideaOf(no)).toHaveProperty('wrong')
})
