import { expect, it } from 'vitest'
import { after } from '../story/deeds'
import { NEW } from '../story/story'

it('nobody has a pet to begin with, and one of each at most', () => {
  expect(NEW.pets).toEqual([])
  expect(after({ ...NEW, cash: 100 }, { do: 'adopt', pet: 'dog' })).toBe(null)
  const s = after({ ...NEW, cash: 300 }, { do: 'adopt', pet: 'dog' })!.story
  expect([s.pets, s.cash]).toEqual([['dog'], 180])
  expect(after(s, { do: 'adopt', pet: 'dog' })).toBe(null)
  expect(after(s, { do: 'adopt', pet: 'cat' })!.story.pets).toEqual(['dog', 'cat'])
})
