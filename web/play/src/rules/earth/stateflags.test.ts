import { readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { known } from '@/engine/paint/letters'
import { flagOf, LONG, USA } from './stateflags'

const regions = readdirSync('../../content/capitals').filter((f) => f.startsWith('us-')).map((f) => f.slice(0, -5).toUpperCase())
it('knows the flag of every state, and keeps each on its cloth', () => {
  expect(regions.length).toBe(51)
  for (const [id, flag] of [...regions.map((r) => [r, flagOf(r)] as const), ['US', USA] as const]) {
    expect(flag, id).not.toBe(null)
    for (const s of flag!) {
      if ('t' in s) expect(known(s.t), s.t).toBe(true)
      else for (const [x, y] of s.p) expect(x > -0.01 && x < LONG + 0.01 && y > -0.01 && y < 1.01, `${id} ${x} ${y}`).toBe(true)
    }
  }
  expect(flagOf('FR')).toBe(null)
})
