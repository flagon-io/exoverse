/** Homes with stairs around a corner, for the tests in the browser and on the server. */
import { apply } from './building'
import type { Form } from './form'
import { box, houseOver } from './roofs.fixture'

export const of = 'house'
/** Two floors of one big room each. */
export const tall = (): Form => apply(houseOver(box(0, 0, 40, 32), [{ corners: undefined }]), { of, do: 'add_level', where: 'above' })
export const TURNS = [0, 90, 180, 270] as const
export const SIDES = ['left', 'right'] as const
export const around = (bend: 'left' | 'right', turn: number, f = tall()) => apply(f, { of, do: 'add_stairs', level: 'main', at: [20, 16], turn, bend })
/** Each way they can go; one of them with a landing that lies low, one without rails. */
export const cornered = (): Form[] => [
  ...SIDES.flatMap((side) => TURNS.map((turn) => around(side, turn))),
  ...[{ bend: { to: 'left' as const, after: 3 } }, { rails: false }].map((to) => { const f = around('left', 90); return apply(f, { of, do: 'set_stairs', stairs: f.buildings[0].stairs[0].id, to }) }),
]
