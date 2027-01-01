import { expect, test } from 'vitest'
import { farthest, noPortal, REACHES } from './fluids'
import { GODLY, NEW, type Story } from '../story/story'

test('god mode has a door to anywhere', () => {
  expect(REACHES.map((r) => noPortal(GODLY, r))).toEqual(['', '', ''])
})

test('a door that asks where to is of what goes the farthest', () => {
  const s = (kit: Story['kit'], tank: Story['tank']) => farthest({ ...NEW, kit, tank })
  expect(s(['portalgun'], {})).toBe(null)
  expect(s(['portalgun', 'door'], { green: 3 })).toBe('green')
  expect(s(['portalgun', 'door', 'coil'], { green: 3, purple: 1 })).toBe('purple')
  expect(s(['portalgun', 'door', 'coil'], { green: 3 })).toBe('green')
  expect(s(['portalgun', 'door', 'coil', 'lens'], { green: 3, purple: 1 })).toBe('green')
})
