/** What one does in the Ward, for the mark over it: the place looks after all of it itself, see game/places/ward.ts. */
import type { Point } from '../home/plan'
import type { Stop } from './stops'
import { ARCH, bed, BLUE, GREEN, LONG, MINE, PLACE, WHITE } from '../places/ward'

const at = (n: number): Point => { const b = bed(n); return [b.foot[0] - b.side * 1.6, b.foot[1]] }
const last = at(GREEN)
export const WARD_STOP: Stop = {
  on: { site: PLACE.site }, quest: 'ward', name: 'The Ward', say: 'Nine hundred beds, and a door in each', props: [], folk: [],
  tasks: Object.fromEntries(([['up', at(MINE)], ['hall', [0, ARCH]], ['blue', at(BLUE)], ['white', at(WHITE)], ['cough', last], ['green', [last[0], last[1] - 4.6]], ['chart', last], ['ask', [last[0], last[1] + 5.4]], ['home', [6.2, -LONG - 4]]] as [string, Point][]).map(([on, spot]) => [`ward:${on}`, { do: 'own', spot }])),
}
