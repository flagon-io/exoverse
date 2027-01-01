/** The stop in Antarctica. Everybody there is drawn by the place itself (game/places/assembly), as they all have something to do: what is where is in hall.ts, what they say in assembly.ts. */
import { concern } from './assembly'
import { ARRIVE } from '../places/hall'
import type { Stop, Task } from './stops'

/** The place looks after its own steps, and says itself where to go next. So none of them has a spot that one could stand on. */
const OWN: Task = { do: 'own', spot: [0, 0], y: 999 }
export const HALL: Stop = {
  on: { mark: 'concern' }, quest: 'concern', name: 'Antarctica: a room in crates', say: 'Nine people, one shovel, and instructions without words',
  land: ARRIVE.land, look: ARRIVE.look, door: ARRIVE.door, props: [], folk: [],
  tasks: Object.fromEntries(concern('').steps.map((s): [string, Task] => [s.on[0], s.on[0] === 'visit:concern' ? { do: 'arrive' } : OWN])),
}
