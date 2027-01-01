/**
 * The first door there is, which opens in the air next to one's own workbench, and Tilda, who steps out of it. It plays by itself, in whatever home
 * somebody has. docs/progression.md says what it is for, and game/work/chores.ts has the door and Tilda.
 */
import { type Moment, type Spot, type Stood, toward, turning } from './moments'
import type { V3 } from '../space/planets'

type At = { x: number; y: number; z: number }
/** It is quiet first. Then there is a door, and then somebody is in it. */
export const [OPENS, OUT] = [1.7, 3.5]
/** How fast she walks, in feet a second, and how much longer it takes her because she doesn't walk into anybody. */
export const PACE = 4.6
export const arrives = (door: At, near: At) => OUT + Math.hypot(near.x - door.x, near.z - door.z) / PACE + 0.8
export const HELLO = 'Is this a bad time? It is always a bad time. Hello.'

/** door: where it opens, on the floor. near: where she comes to a stop. lean: how far one's head can go toward it. settles: she is there, whatever was passed over. */
export function firstDoor({ door, near, lean }: { door: At; near: At; lean: number }, settles: () => void): Moment {
  const there = arrives(door, near)
  const from = (s: Stood): V3 => [s.x, s.y, s.z]
  const [gate, face]: Spot[] = [() => [door.x, door.y + 4.2, door.z], () => [near.x, near.y + 4.3, near.z]]
  const closer: Spot = (s) => { const w = toward(from(s), gate(s)); return [s.x - Math.sin(w.yaw) * lean, s.y, s.z - Math.cos(w.yaw) * lean] }
  return {
    id: 'first-door', seconds: there + 3.6, still: there,
    eyes: [...turning(0, 1.5, gate), [OPENS + 0.2, from, gate], [OUT, closer, gate], [there, closer, face], [there + 2.4, closer, face]],
    says: [[there + 0.2, HELLO, 'Tilda']],
    cues: [[there + 3.6, settles]],
    // a little below her face, since what she says covers the lowest part
    faces: () => [near.x, near.y + 3.8, near.z],
  }
}
