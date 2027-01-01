/** Houses with sides of walls that are painted by themselves, for the tests here and for the server. */
import { allAround, apply, edgesOn, facesOf } from './building'
import type { Form } from './form'
import { houseOver } from './roofs.fixture'

/** Two rooms side by side, 16 and 24 feet wide, and a storey if asked for. */
export function twoRooms(turn = 0, storey = false): Form {
  const box: [number, number][] = [[0, 0], [40, 0], [40, 20], [0, 20]]
  let f = houseOver(box, [{ pitch: 6 }], storey ? box : undefined)
  f.buildings[0].turn = turn
  f = apply(f, { of: 'house', do: 'add_wall', level: 'main', path: [[16, 0], [16, 20]] })
  return f
}
export function skinned(): Form[] {
  return [0, 90, 23].map((turn, i) => {
    let f = twoRooms(turn, i === 1)
    const now = () => f.buildings[0]
    const faces = facesOf(now(), now().levels[0])
    const inner = edgesOn(now(), 'main').find((e) => e.of !== 'low')!
    f = apply(f, { of: 'house', do: 'paint_wall', sides: allAround(now(), faces.find((s) => !s.room)!), to: { made: 'brick' } })
    f = apply(f, { of: 'house', do: 'paint_wall', sides: [{ at: { wall: inner.of, i: inner.i }, side: 'left' }], to: { color: '#3f69a8' } })
    return apply(f, { of: 'house', do: 'paint_wall', sides: [{ at: { wall: inner.of, i: inner.i }, side: 'right' }], to: { color: '#cfe0c8', made: 'paper' } })
  })
}
