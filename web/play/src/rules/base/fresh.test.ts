import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { fresh } from './fresh'

it('gives names that look like any other, and never the same', () => {
  const all = Array.from({ length: 200 }, fresh)
  expect(new Set(all).size).toBe(200)
  for (const n of all) expect(n).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
})
it('is what everything uses that runs in a browser', () => {
  for (const dir of ['src']) for (const f of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
    if (!/\.tsx?$/.test(f) || /(^|[\\/])fresh/.test(f) || /\.test\./.test(f)) continue
    expect(readFileSync(join(dir, f), 'utf8'), f).not.toContain('randomUUID')
  }
})
