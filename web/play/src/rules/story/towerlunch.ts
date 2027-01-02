/**
 * Lunch on the tower, which begins by itself: one sits and looks at the city, somebody counts the last steps aloud, and then Tilda is there. One never
 * sees her come: she is next to one once one turns one's head. docs/progression.md says what it is for; game/places/eiffel.ts plays it.
 */
import { type Moment, type Spot, type Stood, toward, turning } from './moments'
import type { V3 } from '../space/planets'

export const SECONDS = 14.5
/** As many as there are up to the second platform. */
export const STEPS = 674
/** When she is on which of the last ones, when she is there, and when one turns to her. */
export const COUNTS = [2.4, 4.3, 6.2, 8.1]
export const [COMES, TURNS, SEES] = [7.2, 10.2, 11.6]
const NUMBERS = ['Six hundred and seventy-one.', 'Six hundred and seventy-two.', 'Six hundred and seventy-three.', 'Six hundred and seventy-four. Nobody say anything.']

export type View = { /** What one looks at out there, from one end to the other. */ out: [V3, V3]; /** Her face. */ her: V3 }
export function towerLunch({ out, her }: View, does: { step: () => void; comes: () => void; ends: () => void }): Moment {
  const own: Spot = (s) => [s.x, s.y, s.z]
  const at = (p: V3): Spot => () => p
  /** Whoever has been looking out there for a while. */
  const then = (s: Stood): Stood => ({ ...s, ...toward([s.x, s.y, s.z], out[1]) })
  return {
    id: 'tower-lunch', seconds: SECONDS, again: true, still: SECONDS - 1,
    stills: [[0, 4], [TURNS, SECONDS - 1]],
    eyes: [...turning(0.3, 2.2, at(out[0])), [TURNS, own, at(out[1])], ...turning(TURNS, SEES, at(her)).map(([t, , to]): Moment['eyes'][number] => [t, own, (s) => to(then(s))])],
    says: COUNTS.map((t, i) => [t, `“${NUMBERS[i]}”`, 'Somebody on the stairs']),
    cues: [...Array.from({ length: 12 }, (_, i): [number, () => void] => [0.9 + i * 0.62, does.step]), [COMES, does.comes], [SECONDS, does.ends]],
    faces: at(her),
  }
}
