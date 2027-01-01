/** A home with everything around it that somebody can put there, for the tests here and for the server. The lot is made up. */
import { apply, type Op } from './building'
import { starter } from '../base/copies.fixture'
import type { Form } from './form'
import type { Point } from './plan'

export const LOT: Point[] = [[-60, -80], [60, -80], [60, 80], [-60, 80]]
export function fencedIn(): Form {
  let f = starter('family')
  const go = (op: object) => { f = apply(f, { of: f.buildings[0].id, ...op } as Op) }
  go({ do: 'add_fence', fence: { kind: 'picket', path: [[-50, 30], [50, 30]], high: 3, color: '#ffffff' } })
  go({ do: 'add_fence', fence: { kind: 'hedge', path: [[-50, -60], [-50, -40], [-30, -40]] } })
  go({ do: 'add_gate', fence: 'fence 2', at: 30, gap: true, width: 6 })
  go({ do: 'add_plant', plant: { kind: 'tree', at: [-30, -60], radius: 7 } })
  go({ do: 'add_bed', kind: 'border', at: [-40, -65], size: [10, 3], turn: 0 })
  return f
}
