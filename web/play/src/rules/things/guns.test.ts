import { expect, it } from 'vitest'
import { BOUTIQUE } from './boutiques'
import { bodyOf, BODIES, BOUGHT_GUNS, isGun, ON_GUN } from './guns'
import { NEW, PARTS } from '../story/story'

it('is one\'s own from the first day on, and never Tilda\'s', () => {
  const s = { ...NEW, kit: ['portalgun' as const] }
  expect(bodyOf(s)).toBe('own')
  expect(bodyOf({ on: [] })).toBe('own')
  expect(bodyOf({ ...s, on: [BOUGHT_GUNS[0]] })).toBe(BOUGHT_GUNS[0])
})
it('knows every body from the stores, and only parts there are', () => {
  for (const g of BOUGHT_GUNS) expect([isGun(g), BOUTIQUE[g].slot, BODIES.includes(g)]).toEqual([true, 'gun', true])
  for (const p of ON_GUN) if (p !== 'door') expect(PARTS[p]).toBeDefined()
})
