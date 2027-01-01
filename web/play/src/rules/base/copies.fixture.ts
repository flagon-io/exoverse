/** Houses that were copied and turned around, for the tests here and for the server, which has to build the same from them. */
import { readFileSync } from 'node:fs'
import { readBlueprint } from '../home/blueprint.schema'
import { apply } from '../home/building'
import type { Form, Porch } from '../home/form'
import { open } from '../home/opening'
import { box, houseOver } from '../home/roofs.fixture'

export const starter = (id: string): Form => open(readBlueprint(JSON.parse(readFileSync(`../../content/homes/starters/${id}.json`, 'utf8')))).form
/** Two bedrooms wide, with paint, furniture, lamps and a storey: everything that has a left and a right. */
export function sided(turn = 0): Form {
  let f = houseOver(box(0, 0, 40, 20), [{ level: 'up', pitch: 6 }, { kind: 'shed', falls: 'left' }], box(0, 0, 24, 20))
  f.buildings[0].turn = turn
  const go = (op: object) => { f = apply(f, { of: 'house', ...op } as Parameters<typeof apply>[1]) }
  go({ do: 'add_wall', level: 'main', path: [[14, 0], [14, 20]] })
  const wall = (x: number, z: number) => f.buildings[0].walls.find((w) => w.level === 'main' && w.path.slice(1).some((c, i) => { const [p, q] = [f.buildings[0].corners[w.path[i]], f.buildings[0].corners[c]]; return Math.abs((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0])) < 0.01 && x >= Math.min(p[0], q[0]) && x <= Math.max(p[0], q[0]) && z >= Math.min(p[1], q[1]) && z <= Math.max(p[1], q[1]) }))!
  const low = wall(20, 20)
  // the outer wall goes around from the back: 40, 20, 40 and 20 feet
  go({ do: 'add_opening', wall: low.id, from: 40 + 20 + 34, hole: 'window' })
  go({ do: 'add_opening', wall: low.id, from: 40 + 20 + 20, hole: 'door' })
  go({ do: 'add_opening', wall: low.id, from: 9, hole: 'window' })
  go({ do: 'add_opening', wall: wall(14, 10).id, from: 4, hole: 'door' })
  const front = f.buildings[0].openings.find((o) => o.kind === 'door' && o.wall === low.id)!
  go({ do: 'set_porch', opening: front.id, to: { kind: 'porch', width: 14, shift: 3, down: 'right' } as Porch })
  go({ do: 'paint_wall', sides: [{ at: { wall: wall(14, 10).id, i: 0 }, side: 'left' }], to: { made: 'boards', color: '#b9d3a4' } })
  go({ do: 'add_stairs', level: 'main', at: [18, 10], turn: 0 })
  go({ do: 'add_on', roof: 'roof 1', on: { kind: 'skylight', at: [8, 14], width: 3, high: 4 } })
  f.buildings[0].rooms.find((r) => r.level === 'main' && r.at[0] < 14)!.name = 'Bedroom'
  f.things = [
    { level: 'main', kind: 'bed', at: [3.5, 6], size: [5.1, 6.8, 4], turn: 270, part: 'today' }, { level: 'main', kind: 'nightstand', at: [1.2, 11], size: [1.6, 1.4, 2], turn: 270, part: 'today' },
    ...f.things,
  ]
  f.devices = [
    { id: 'light.bed', level: 'main', kind: 'bowl', name: 'Bedroom light', room: 'Bedroom', at: [7, 10], up: 8.4, turn: 0 },
    { id: 'wall.bed', level: 'main', kind: 'wallswitch', name: 'Bedroom switch', room: 'Bedroom', at: [13.7, 7], up: 3.6, turn: 90, works: ['light.bed'] },
  ]
  return f
}
export function copied(): Form[] {
  const out: Form[] = []
  for (const [i, turn] of [0, 90].entries()) {
    const f = sided(turn)
    out.push(f, apply(f, { of: 'house', do: 'mirror_building', across: i as 0 | 1 }), apply(f, { of: 'house', do: 'copy_building', at: [70, 10], flip: !i, turn: 90 }))
    const bed = f.buildings[0].rooms.find((r) => r.name === 'Bedroom')!.id
    out.push(apply(f, { of: 'house', do: 'copy_room', room: bed, level: 'main', at: [-7, 10], flip: true }), apply(f, { of: 'house', do: 'mirror_room', room: bed, across: 1 }))
  }
  return out
}
