import { expect, test } from 'vitest'
import { waiting } from './waiting'

test('says what is being done, in turns', () => {
  const say = waiting(() => 0)
  expect(say('Reading the map', 1000)).toBe('Unfolding the map')
  expect(say('Reading the map', 2000)).toBe('Unfolding the map')
  expect(say('Reading the map', 4300)).toBe('Asking the streets for their names')
})
test('leaves a line up long enough to be read, and passes on what it has no words for', () => {
  const say = waiting(() => 0)
  say('Shaping the hills', 1000)
  expect(say('Folding space', 1500)).toBe('Putting the hills back')
  expect(say('Folding space', 2000)).toBe('Folding space')
})
test('says why, once it takes long', () => {
  const say = waiting(() => 0)
  for (let now = 1000; now < 16_000; now += 100) say('Reading the map', now)
  const heard = new Set(Array.from({ length: 80 }, (_, i) => say('Reading the map', 16_000 + i * 100)))
  expect([...heard].some((l) => l.includes('only slow once'))).toBe(true)
})
