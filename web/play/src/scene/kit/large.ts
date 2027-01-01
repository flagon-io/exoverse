/**
 * Where the large ones are, world by world. Each stands somewhere with room for it, off every path one needs, and is busy with something ordinary.
 * To add one: a line here. `room` is what has to be free on the ground, w across and d along, and it is worth measuring before a line is written.
 */
import type { Stage } from '@/game/places/towns'
import { giant, type GiantKind } from '@/scene/people/giants'
import { say } from './kit'

export type Spot = {
  kind: GiantKind
  at: [x: number, z: number]
  /** How high the ground is there, where that isn't level with where one arrives. */
  y?: number
  /** As with everybody: 0 looks to -z, half a turn (Math.PI) to where one arrives. */
  turn: number
  room: [w: number, d: number]
  /** What it is doing there, for whoever dresses the place. */
  doing: string
  /** What it says there, on top of what it says anywhere. */
  lines: string[]
}
const HALF = Math.PI

export const SPOTS: Record<'draft' | 'exo' | 'plaza' | 'dunes' | 'sugarfall' | 'downstairs' | 'thursday', Spot[]> = {
  draft: [
    { kind: 'slacks', at: [46, 48], turn: HALF / 4, room: [16, 16], doing: 'stands at the beginning, waiting for the rest to be drawn', lines: ['They ran out of paper at the belt'] },
  ],
  exo: [
    { kind: 'nine', at: [-13, -204], turn: 0, room: [14, 58], doing: 'waits at its own stop, in the middle of the avenue', lines: ['I am early. By an hour, or by all of them'] },
    { kind: 'lunch', at: [80, -352], turn: HALF / 2 + 0.3, room: [36, 32], doing: 'is open, next to the show', lines: ['We do breakfast at midnight. It is only over there'] },
  ],
  plaza: [
    { kind: 'constance', at: [-40, 46], turn: -0.93, room: [10, 10], doing: 'waits for a bus that is too small', lines: ['Three buses so far. I have tried them all on'] },
    { kind: 'bulbs', at: [-42, 18], turn: -HALF / 2, room: [18, 18], doing: 'changes the lamps of the car park, and one can walk through below', lines: ['Do you remember which one was flickering? Now it is me'] },
  ],
  dunes: [
    { kind: 'deputy', at: [-28, 38], turn: 0.9, room: [12, 12], doing: 'has a rest before the market. The staff does not', lines: ['Go on ahead. We have to go around the ribs'] },
    { kind: 'tuesday', at: [-118, -424], turn: HALF, room: [210, 160], doing: 'lies beside the tea house, and is a hill until it blinks', lines: [] },
  ],
  thursday: [
    { kind: 'bulbs', at: [-46, 6], turn: -HALF * 0.72, room: [18, 18], doing: 'hangs up the lanterns, every Wednesday', lines: ['They told me it was for one evening. That was a good while ago'] },
  ],
  downstairs: [
    { kind: 'bulbs', at: [470, -545], y: -100, turn: 0.38, room: [18, 18], doing: 'looks for a lamp to change on the first ring. There is only lava', lines: ['Nine miles of cavern, and not one bulb. I have asked. There is a form'] },
    { kind: 'slacks', at: [-225, -1048], y: -440, turn: -0.32, room: [16, 16], doing: 'is from the lower half of Human Resources', lines: ['My upper half is in a meeting'] },
  ],
  sugarfall: [
    { kind: 'lunch', at: [44, 54], turn: HALF / 2, room: [36, 32], doing: 'serves the only thing here with salt in it', lines: ['Soup. You look like somebody who misses soup', 'The one on Exo is my sister. We do not share a menu'] },
  ],
}

/** Puts them there. Last of all, when everything else has its place. */
export function large(s: Stage, name: keyof typeof SPOTS) {
  SPOTS[name].forEach((spot, i) => {
    const [x, z] = spot.at
    const far = spot.kind === 'tuesday'
    const [near, away] = [giant(spot.kind, { seed: i + name.length }), giant(spot.kind, { seed: i + name.length, light: true })]
    for (const g of [near, away]) { g.root.position.set(x, spot.y ?? 0, z); g.root.rotation.y = spot.turn; s.root.add(g.root); g.root.updateMatrixWorld(true); g.tick(0, 0, false) }
    s.pushes.push((a, b, y, wide) => near.push(a, b, y, wide))
    s.decks.push((a, b) => [...near.deck(a, b)])
    const reach = spot.kind === 'nine' ? 44 : near.size === 'big' ? 55 : 90
    let [talks, n] = [0, 0]
    s.turns.push((seconds) => {
      const close = far || Math.hypot(s.me.x - x, s.me.z - z) < reach
      near.root.visible = close; away.root.visible = !close
      talks -= seconds
      if (close) near.tick(seconds, 0, talks > 0)
    })
    if (far) return
    const lines = [...spot.lines, ...near.says]
    // in front of it, where one looks up
    const d = near.foot.d / 2 + 2
    s.act(x - Math.sin(spot.turn) * d, z - Math.cos(spot.turn) * d, near.size === 'big' ? 6 : 9, `E: talk to ${near.name}`, () => { talks = 3; say(`${near.name}: “${lines[n++ % lines.length]}”`) })
  })
}
