import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CAPITAL, highOf, markOf } from './capitals'
import { landmark, LANDMARKS } from './landmarks'

// What a pull request with a new capital has to pass, next to what the server checks. The messages are for whoever wrote the file.
const dir = new URL('../../../../../content/capitals/', import.meta.url)
const all = readdirSync(dir).filter((f) => f.endsWith('.json')).map((file) => ({ file, got: CAPITAL.safeParse(JSON.parse(readFileSync(new URL(file, dir), 'utf8'))) }))
describe('content/capitals', () => {
  it('has only files that can be read', () => expect(all.filter((c) => !c.got.success).map((c) => c.file)).toEqual([]))
  it.each(all.flatMap((c) => c.got.data ?? []).filter((c) => c.building))('$region: its building makes sense', (c) => {
    const b = c.building!
    expect(highOf(b), 'much higher than it is wide').toBeLessThan((b.wide + b.deep) * 1.6)
    if (b.drawn) expect(LANDMARKS.some((l) => l.id === b.drawn), `nothing in src/rules/earth/landmarks.ts is called ${b.drawn}`).toBe(true)
    if (b.drawn) return expect(Math.hypot(landmark(b.drawn as never).lat - c.at[0], landmark(b.drawn as never).lon - c.at[1]), 'far from what was drawn by hand').toBeLessThan(0.01)
    const m = markOf(c)!
    expect(m.clear.every(([x, , r]) => Math.abs(x) <= b.wide / 2 && r < 500)).toBe(true)
  })
})
