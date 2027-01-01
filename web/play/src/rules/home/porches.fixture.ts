/** Houses with everything that can stand in front of a door, for the tests here and for the server, which has to make the same of them. */
import type { Form, Porch } from './form'
import { houseOver } from './roofs.fixture'

const ell: [number, number][] = [[0, 0], [40, 0], [40, 20], [24, 20], [24, 34], [0, 34]]
/** An L of one storey or two, with a door to the street and one to the back. */
export function porched(front: Porch | undefined, storey = false, turn = 0): Form {
  const f = houseOver(ell, [{ pitch: 6, eave: 1 }, ...(storey ? [{ level: 'up', pitch: 6, eave: 1 }] : [])], storey ? [[0, 0], [24, 0], [24, 34], [0, 34]] : undefined)
  const b = f.buildings[0]
  b.turn = turn
  const w = b.walls[0]
  // from its first corner around: 40, 20, 16 and 14 feet, and then the front from right to left
  b.openings = [
    { id: 'front', wall: w.id, at: 102, width: 3, kind: 'door', doors: [{ name: 'Front door', hinge: 'start', swing: 'right' }], ...(front && { porch: front }) },
    { id: 'left', wall: w.id, at: 109, width: 3, kind: 'window' }, { id: 'right', wall: w.id, at: 94.5, width: 4, kind: 'window' }, { id: 'back', wall: w.id, at: 20, width: 6, kind: 'slider', porch: { kind: 'deck', down: 'left' } },
  ]
  return f
}
export function manyPorches(): Form[] {
  const kinds: Porch[] = [
    { kind: 'step' }, { kind: 'stoop' }, { kind: 'porch' }, { kind: 'deck' }, { kind: 'porch', width: 22, depth: 8, top: 'shed' }, { kind: 'porch', width: 24, down: 'right', made: 'brick' }, { kind: 'stoop', shift: 2, down: 'left', rails: true }, { kind: 'deck', roof: true, rails: false, shift: -1 },
  ]
  const all = kinds.flatMap((p, i) => [porched(p), porched(p, true, i * 23)])
  all.forEach((f, i) => { f.buildings[0].trim = i % 3 ? { corners: true, windows: i % 2 ? 'boards' : 'shutters', foot: true, band: true } : { windows: 'boards' } })
  const flat = porched({ kind: 'porch' })
  flat.buildings[0].roofs[0].kind = 'flat'
  const high = porched({ kind: 'porch' })
  high.buildings[0].levels[0].floor = 3.2
  // into a wing of the house: that has to be put right
  const tight = houseOver([[0, 0], [50, 0], [50, 36], [34, 36], [34, 16], [16, 16], [16, 36], [0, 36]], [{}])
  tight.buildings[0].openings = [{ id: 'way in', wall: 'low', at: 112, width: 3, kind: 'door', porch: { kind: 'deck', depth: 24 } }]
  tight.buildings[0].trim = { corners: true, foot: true }
  return [...all, flat, high, tight]
}
