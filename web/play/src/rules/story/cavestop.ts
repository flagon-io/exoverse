/** The stop on Sulawesi: a cave that nobody is in. Its rooms, its hands and the way up are in cave.ts. */
import { before, CAVE, HANDS, MARKS, PICTURE } from '../places/cave'
import type { Prop, Stop } from './stops'

const at = (id: string, name: string, s: number, y: number): Prop => { const [x, z] = before(s, y); return { id, kind: 'spot', x, z, y: CAVE, name } }
const NAMES: Record<string, string> = {
  large: 'A large hand', small: 'A narrow one, and it is a left hand', child: 'A child’s hand, at the height of a child', two: 'Two hands, one over the other', six: 'A hand with a finger too many',
}
export const MAROS: Stop = {
  on: { mark: 'maros' }, quest: 'hands', name: 'Sulawesi: a cave near Maros', say: 'Nobody there, for a very long time',
  land: [0, 226], look: [-4, -230], door: [40, 232, 0],
  props: [
    ...HANDS.flatMap((h) => (h.id ? [at(h.id, NAMES[h.id], h.s, h.y)] : [])),
    { ...at('picture', 'Something else is painted next to them', PICTURE.s, PICTURE.y), until: 'cave:picture' },
    { ...at('marks', 'Very small marks, in a row', MARKS.s, MARKS.y), from: 'cave:marks' },
  ],
  folk: [],
  tasks: {
    'visit:maros': { do: 'arrive' },
    'cave:climb': { do: 'reach', spot: [0, -243], y: CAVE, within: 9, hint: 'It is up there' },
    'cave:dark': { do: 'own', spot: [-50, -312], y: CAVE },
    'cave:hands': { do: 'touch', of: ['large', 'small', 'child', 'two', 'six'], hint: 'E to look at it', tell: {
      large: ['Somebody held a hand against the rock and blew paint around it. Then they took the hand away, and this stayed.', 'It is larger than yours. You don’t try it. Nobody touches anything in here.'],
      small: ['The fingers end in points. Hands like that have been found on this island, and nowhere else. Nobody knows what they meant by it.', 'The right one must have been busy. It held the paint.'],
      child: ['It is as high up as a child reaches.', 'Somebody has said: now hold still. It worked, for about as long as it always does.'],
      two: ['The one on top is a lot younger. It may be a few thousand years.', 'Whoever it was saw the first one, and put theirs next to it.'],
      six: ['A thumb, and five more. You count again.', 'There are people who have that. It says nothing about anybody. You count once more.'],
    } },
    'cave:picture': { do: 'touch', of: ['picture'], hint: 'E to look at it for a while', sound: 'chime', tell: { picture: ['Somebody small. A round head, two arms that hang, and the moon behind them.', 'One foot is in a boot. The other one is bare. Five toes, and you count the heels: three.', 'There is a line around all of it, and it is crooked. You know that line. You have it in your pocket, twice.', 'Next to them are four rows of signs. Where the water comes down they are only a brown stain.'] } },
    'cave:marks': { do: 'touch', of: ['marks'], hint: 'E to hold the light closer', sound: 'chime', tell: { marks: ['Eight of them. A wedge, as one makes it in clay. An eye. A letter. A knot. Six strokes of a knife. A square stamp. A cross. And the last one is a year, in very neat writing: 1774.', 'So that is all of them. It is a long way from any of those places to this one, and there was no good way to go.', 'You think of the thin spot in your own street. Nobody has ever asked how long there have been any.'] } },
  },
}
