import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Form } from './form'
import { form } from './forming'
import { inside, raise, turned } from './house'
import type { Plan } from './plan'
import { LIGHTS } from './switches'

const HOMES = new URL('../../../../../content/homes/', import.meta.url)
const all = readdirSync(HOMES, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.json')).map((file) => ({ file, data: JSON.parse(readFileSync(new URL(file.replaceAll('\\', '/'), HOMES), 'utf8')) as Plan | Form }))
  .map(({ file, data }) => ({ file, plan: data.format === 'exoverse-home' ? form(data).plan : data as Plan }))

describe('switches', () => {
  it.each(all)('work every light of $file', ({ plan }) => {
    const { DEVICES, zone, BLOCKS } = raise(plan)
    const worked = new Set(DEVICES.flatMap((d) => d.works ?? []))
    for (const d of DEVICES) if (LIGHTS.includes(d.kind) && !d.group) expect(worked, d.id).toContain(d.id)
    for (const d of DEVICES) for (const w of d.works ?? []) expect(DEVICES.some((o) => o.id === w), w).toBe(true)
    for (const d of DEVICES) if (d.id.startsWith('wall.for.')) {
      const [out, back] = [turned(d.at[0], d.at[1], d.turn, [0, 0.8]), turned(d.at[0], d.at[1], d.turn, [0, -0.15])]
      expect(zone(d.floor, ...out), `${d.id} is in no room`).toBeDefined()
      const at = (p: [number, number]) => BLOCKS.some((b) => b.kind === 'wall' && b.low < d.y && b.high > d.y && inside(b.outline, ...p))
      expect(at(back), `${d.id} is on no wall`).toBe(true)
      expect(at(out), `${d.id} is in a wall`).toBe(false)
    }
  })
  it('leaves the ones of a home as they are', () => {
    for (const { plan } of all) for (const k of ['base', 'main', 'up'] as const) for (const d of plan.floors[k].devices) expect(raise(plan).DEVICES.find((o) => o.id === d.id)).toMatchObject(d)
  })
})
