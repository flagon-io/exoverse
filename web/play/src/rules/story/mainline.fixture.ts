/** The whole main line, played by what a player can do and nothing else: for the tests here, and for the server, which has to come to the same end. */
import { after, type Deed } from './deeds'
import { ALL_GOODS } from '../things/goods'
import { MINE } from '../lab/mine'
import { IDEAS } from './notebook'
import { reached } from '../space/range'
import { NEW, open, QUESTS, shut, type Story } from './story'
import { TAPS } from './taps'

const START = 1_800_000_000
/** What lies in the bins at home from the first cut on, so that this is about the way and not about digging. */
export const FILL = Object.fromEntries(ALL_GOODS.map((g) => [g, 40]))
const tell = (what: string): Deed => ({ do: 'tell', what, many: 1 })

/** What a player does for a step, the way the game does it. */
function deedFor(on: string, s: Story): Deed[] {
  const [what, which] = on.split(':')
  if (on === 'stamp') return [tell('stamp:0123456789ab')]
  if (on === 'sold') return [{ do: 'cut', what: { rock: 1 } }, { do: 'sell', what: { rock: 1 } }]
  // somebody's parcel pays for it
  if (what === 'bought') return [{ do: 'earn', by: 'parcel', cash: 80 }, { do: 'fetch', item: which as 'plug' }]
  if (on === 'mail') return [{ do: 'read', letter: s.read.length ? 'thursday' : 'lawn' }]
  if (what === 'cut') return [{ do: 'cut', what: { [which]: 1 } }]
  if (on === 'take') return [{ do: 'move', what: { rock: 5 }, to: 'goods' }]
  if (on === 'store') return [{ do: 'move', what: s.goods, to: 'stash' }]
  if (on === 'mother:shelf') return [{ do: 'shelf' }]
  if (on === 'made') return [{ do: 'make', part: 'blade' }]
  if (what === 'made') return [{ do: 'make', part: which as 'coil' }]
  if (what === 'brew') return [{ do: 'brew', fluid: 'green' }]
  if (on === 'grow:sown') return [{ do: 'sow', bed: 'yard', square: 0, crop: 'l', q: 1 }]
  if (on === 'grow:wet') return [{ do: 'water', bed: 'yard', squares: [0] }]
  if (on === 'grow:picked') return [{ do: 'pick', bed: 'yard', square: 0 }]
  if (on === 'mother:green') return [{ do: 'feed', crop: 'l' }]
  if (on === 'mine:empty') return [{ do: 'empty' }]
  // up there it has to be in one's pockets, which hold only so much
  if (what === 'mine') return [{ do: 'move', what: s.goods, to: 'stash' }, { do: 'move', what: MINE.find((m) => m.id === which)!.cost, to: 'goods' }, { do: 'mend', what: which as 'drill' }]
  if (on === 'ring:dial') return [{ do: 'dial' }]
  if (what === 'ring') return [{ do: 'fit', what: which as 'left' }]
  if (what === 'idea') { const [a, b] = IDEAS.find((i) => i.id === which)!.of; return [{ do: 'pin', a, b }] }
  if (what === 'tap') return [{ do: 'move', what: s.goods, to: 'stash' }, { do: 'move', what: TAPS[which as 'loud'].levels[0].cost, to: 'goods' }, { do: 'tap', kind: which as 'loud', spot: '0123456789ab' }]
  if (on === 'drained') return [{ do: 'move', what: { rock: 40 }, to: 'goods' }, { do: 'drain' }, { do: 'move', what: { rock: 40 }, to: 'stash' }]
  if (on === 'drawn') return [{ do: 'chalk', x: 3, y: 0, z: -2, turn: 90 }]
  if (on === 'hatch:place') return [{ do: 'hatch', home: 'house', x: 12, y: 0.1, z: -20, turn: 90 }]
  if (on === 'leave') return [{ do: 'leave', what: 'mug' }]
  if (on === 'launch') return [{ do: 'launch' }]
  if (on === 'blue') return [{ do: 'blue', to: s.stamps[0] }]
  if (on === 'opened') return [{ do: 'portal', to: 'sun' }]
  return [tell(on)]
}

export type Played = { /** The bins are filled up before it. */ fill?: true; deed: Deed; at: number }
/** Plays it, and says what was done, where a step was out of reach, and how things are at the end. */
export function mainline() {
  let [s, at] = [NEW, START]
  const played: Played[] = []
  const stuck: string[] = []
  const can = (deed: Deed, fill = false) => {
    if (fill) s = { ...s, stash: FILL }
    const next = after(s, deed, at)
    played.push({ ...(fill && { fill: true as const }), deed, at })
    s = next?.story ?? s
  }
  can({ do: 'begin' })
  for (const q of QUESTS.filter((o) => !o.soon)) {
    if (!open(s).some((o) => o.id === q.id)) stuck.push(q.id)
    for (const t of q.steps) {
      if (!t.on.some((on) => reached(s, on))) stuck.push(`${q.id}: ${t.on[0]}`)
      for (let n = 0; n < (t.many ?? 1); n++) {
        at += t.on[0] === 'grow:picked' ? 3600 : 10
        deedFor(t.on[0], s).forEach((d, i) => can(d, !i && !n && !shut(s)))
      }
    }
    if (!s.done.includes(q.id)) stuck.push(`${q.id} isn’t done`)
  }
  return { played, stuck, story: s }
}
