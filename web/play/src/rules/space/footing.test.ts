import { expect, it } from 'vitest'
import { groundOf } from './footing'
import { BODIES, siteNamed } from './planets'

it('knows a place to stand on every world that has ground, and none where there is only sky', () => {
  for (const b of BODIES) { const at = groundOf(b.id); if (at) expect(siteNamed(at), b.id).toBeTruthy() }
  expect(groundOf('moon')).toBe('apollo11')
  expect(groundOf('sun')).toBe('umbra')
  expect(groundOf('layover')).toBe('layover')
  expect(['earth', 'jupiter', 'saturn', 'hole'].map((id) => groundOf(id as 'earth'))).toEqual([null, null, null, null])
})
