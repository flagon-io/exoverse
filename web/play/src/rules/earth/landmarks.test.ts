import { readFile } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vitest'
import { PLACES } from '@/scene/earth/grand/places'
import { drawLandmark } from '@/scene/earth/landmarks'
import { cleared, LANDMARKS, without } from './landmarks'

// here a model is a file next door
vi.stubGlobal('fetch', async (at: URL) => new Response(await readFile(at)))

describe('landmarks', () => {
  it('takes the place of what the map has there, for whoever flies as well', () => {
    expect(cleared(41.89021, 12.49223)).toBe(true)
    expect(cleared(41.8915, 12.4945)).toBe(false)
    // the arch next to it, which is to the southwest
    expect(cleared(41.88978, 12.49057)).toBe(true)
  })
  it.each(LANDMARKS.map((l) => [l.id]))('%s is drawn whole, and not with more than a graphics card likes', async (id) => {
    const { mesh, solids } = await drawLandmark(id)
    expect(mesh.points.every(Number.isFinite)).toBe(true)
    expect(mesh.points.length / 9).toBeGreaterThan(300)
    // one can walk all through the one in Rome, and it has eighty of everything
    expect(mesh.points.length / 9).toBeLessThan(PLACES[id] ? 150_000 : id === 'colosseum' ? 120_000 : 40_000)
    expect(solids.every((s) => s.high > s.low && s.outline.flat().every(Number.isFinite))).toBe(true)
  })
  it('takes the road off the water under a bridge', () => {
    const parts = without([[0, -500], [0, 500]], [20, -100, 100], (p) => p)
    expect(parts).toHaveLength(2)
    expect(parts.flat().every(([, z]) => Math.abs(z) >= 99)).toBe(true)
    expect(without([[60, -500], [60, 500]], [20, -100, 100], (p) => p)).toHaveLength(1)
  })
})
