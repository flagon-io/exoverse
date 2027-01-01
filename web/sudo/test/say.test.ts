import { expect, test } from 'vitest'
import { ago, called, facing, placeOf, spotIn, workAt } from '~/lib/say'

const ID = '01a2cfc7-a4be-764a-9a28-7cd4c9590648'

test('the address says what is open', () => {
  expect(placeOf('/')).toEqual({ at: 'reports' })
  expect(placeOf('/nowhere')).toEqual({ at: 'reports' })
  expect(placeOf('/lots')).toEqual({ at: 'lots' })
  expect(placeOf('/lots/21e4ff78b4e9')).toEqual({ at: 'lots', id: '21e4ff78b4e9' })
  expect(placeOf(`/players/${ID}`)).toEqual({ at: 'players', id: ID })
  expect(placeOf('/models/' + 'a'.repeat(64))).toEqual({ at: 'models', id: 'a'.repeat(64) })
  expect(placeOf(workAt('capitol US-CO'))).toEqual({ at: 'works', id: 'capitol_US-CO' })
  expect(placeOf(`/buildings/${ID}`)).toEqual({ at: 'buildings', id: ID })
  expect(placeOf('/players/../lots')).toEqual({ at: 'players' })
  expect(placeOf('/players/%2e%2e')).toEqual({ at: 'players' })
})

test('a lot goes by its address, or by where it is', () => {
  const lot = { id: 'a', since: 0, at: { lat: 10, lon: -30.0000012 } }
  expect(called(lot)).toBe('10.00000, -30.00000')
  expect(called({ ...lot, address: '12 Sea Street' })).toBe('12 Sea Street')
})

test('a spot as a map has it to copy', () => {
  expect(spotIn(' 40.7516, -73.9754 ')).toEqual({ lat: 40.7516, lon: -73.9754 })
  expect(spotIn('-5 120')).toEqual({ lat: -5, lon: 120 })
  for (const no of ['', '40.75', '89, 0', '10, 200', 'here, there', '1, 2, 3']) expect(spotIn(no)).toBeNull()
  expect([0, 29, 90, 180, -91].map((t) => facing(t))).toEqual(['south', 'southwest', 'west', 'north', 'east'])
})

test('how long ago', () => {
  const now = Date.UTC(2027, 0, 1), before = (min: number) => ago(now - min * 60_000, now)
  expect([0, 1, 59, 60, 150, 60 * 24, 60 * 24 * 45, 60 * 24 * 400].map(before)).toEqual(['just now', '1 minute ago', '59 minutes ago', '1 hour ago', '2 hours ago', '1 day ago', '1 month ago', '1 year ago'])
  expect(before(-5)).toBe('just now')
})
