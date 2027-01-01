import { expect, it } from 'vitest'
import { ACTS, alsoOn, bind, capOf, keyed, keyFor, meant, whyNot } from './binds'

it('names every key once', () => {
  const all = ACTS.flatMap((g) => g.acts.map((a) => a.key))
  expect(new Set(all).size).toBe(all.length)
})
it('swaps two keys, so that nothing loses its own', () => {
  const b = bind({}, 'KeyE', 'KeyF')
  expect(b).toEqual({ KeyE: 'KeyF', KeyF: 'KeyE' })
  expect([meant(b, 'KeyF'), meant(b, 'KeyE'), meant(b, 'KeyM')]).toEqual(['KeyE', 'KeyF', 'KeyM'])
  expect(bind(b, 'KeyE', 'KeyE')).toEqual({})
})
it('leaves a key without a job once its job has moved to a free one', () => {
  const b = bind({}, 'KeyE', 'Enter')
  expect([meant(b, 'Enter'), meant(b, 'KeyE')]).toEqual(['KeyE', null])
  expect(alsoOn({}, 'KeyE', 'KeyM')?.key).toBe('KeyM')
})
it('keeps out what has to stay', () => {
  expect(bind({}, 'KeyE', 'Escape')).toEqual({})
  expect(whyNot('Digit3')).not.toBe('')
  expect(whyNot('KeyE')).toBe('')
})
it('survives any number of changes without two things on one key', () => {
  let b = {}
  for (const [u, c] of [['KeyE', 'KeyF'], ['KeyM', 'KeyE'], ['KeyF', 'Comma'], ['KeyW', 'ArrowUp'], ['KeyE', 'KeyW'], ['KeyM', 'KeyM']]) b = bind(b, u, c)
  const now = ACTS.flatMap((g) => g.acts.map((a) => keyFor(b, a.key)))
  expect(new Set(now).size).toBe(now.length)
})
it('says the keys somebody uses', () => {
  const b = bind(bind({}, 'KeyE', 'Enter'), 'KeyA', 'ArrowLeft')
  expect(keyed(b, 'E to sit down, A and D to choose')).toBe('Enter to sit down, ← and D to choose')
  expect(keyed(b, 'E')).toBe('Enter')
  expect(keyed(b, 'A new plug, and Everything else')).toBe('A new plug, and Everything else')
  expect(keyed({}, 'E to sit down')).toBe('E to sit down')
  expect(capOf('KeyQ')).toBe('Q')
})
