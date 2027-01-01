/**
 * Something to read out there: what is on a plaque, a wall, a slip of paper. A few sentences each, and always by somebody. They are written
 * in content/lore/note. The one of a homeworld has the id of the home. The others are clues: they belong to a question that docs/lore.md has
 * the answer to, and none of them says it. This is for the game only. The site never shows one.
 */
import written from './written.json'

/** at: a home, or a place of planets.ts that is nobody's home. as: what it is written on. clue: the question that it belongs to. */
export type Reading = { id: string; at: string; as: 'plaque' | 'wall' | 'page' | 'slip'; by: string; text: string; clue?: string }
export const READINGS = written.notes as Reading[]
export const readingOf = (id: string) => READINGS.find((r) => r.id === id)
/** What there is to read in one place. */
export const readingsAt = (at: string) => READINGS.filter((r) => r.at === at)
/** The questions, as people out there put them. What is true is in docs/lore.md, and in no file that is shipped. */
export const QUESTIONS = written.questions
