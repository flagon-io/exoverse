import { expect, it } from 'vitest'
import { BUILT } from '../story/journey'
import { PEOPLES } from '../people/peoples'
import { NEW } from '../story/story'
import { CELL, hear, pieces, roughly, script, TONGUES, tongueOf, tuned, veiled } from './tongues'

it('knows who speaks what', () => {
  for (const t of Object.values(TONGUES)) for (const id of t.who) expect(PEOPLES.some((p) => p.id === id), id).toBe(true)
  expect([tongueOf('mycel'), tongueOf('moth'), tongueOf('nobody')]).toEqual(['rustle', 'glint', 'counter'])
})
it('lets nobody understand them before the headset is tuned', () => {
  expect(tuned({ ...NEW, done: ['layover', 'tune'] })).toBe(true)
  // whoever is through with the Layover and has not rung the bell still has the bell to ring
  expect(tuned({ ...NEW, done: ['layover'], at: { tune: [1] } })).toBe(!BUILT.headset)
  expect(hear({ ...NEW, done: ['tune'] }, 'Next!')).toBe('Next!')
  expect(hear(NEW, 'Next!', 'ours')).toBe('Next!')
})
it('keeps apart what one understands and what one does not', () => {
  expect(pieces('The cook: soup')).toEqual([{ text: 'The cook: soup', odd: false }])
  expect(pieces(`The cook: ${veiled('Next!')} They wave`)).toEqual([{ text: 'The cook: ', odd: false }, { text: 'Next!', odd: true }, { text: ' They wave', odd: false }])
  expect(roughly('Hello, friend. Friends!', 'drill')).toBe('Halt, one on the left. Row!')
})
it('writes a word the same way each time, as wide as it is long, and never two alike that aren’t', () => {
  const words = ['Next', 'soup', 'counter', 'friend', 'five', 'minutes', 'back', 'moment', 'please', 'four']
  for (const w of words) { expect(script(w)).toEqual(script(w)); expect(script(w).wide).toBe(w.length * CELL); expect(script(w).d).toMatch(/^M[\dMLHV .-]+$/) }
  expect(new Set(words.map((w) => script(w).d)).size).toBe(words.length)
  expect(script('Next!')).toEqual(script('next'))
})
