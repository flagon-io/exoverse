/** Animals that live with somebody. Nobody has one to begin with: they are adopted at a shop for pets, one of each. */
import type { Story } from '../story/story'

export const PETS = {
  dog: { name: 'A dog', price: 120, say: 'He is called Invoice. He fetches, and he will wait for you in the yard' },
  cat: { name: 'A cat', price: 80, say: 'She is called Tuesday. She has the house now, and lets you stay' },
} as const
export type Pet = keyof typeof PETS
export const ALL_PETS = Object.keys(PETS) as Pet[]
/** Takes one home. */
export const adopt = (s: Story, pet: Pet): Story | null => (s.pets.includes(pet) || s.cash < PETS[pet].price ? null : { ...s, cash: s.cash - PETS[pet].price, pets: [...s.pets, pet] })
