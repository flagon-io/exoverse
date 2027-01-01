/** What there is to read in a place: a plaque, a wall, a page or a slip of paper, each on a stand of its own, with E to read it. */
import type * as T from 'three'
import { rect } from '@/rules/home/house'
import { BUILT } from '@/rules/story/journey'
import { type Reading, readingsAt } from '@/rules/lore/readings'
import { found } from '@/state/learnt'
import { speak } from '@/state/story'
import { bar, thing } from '@/scene/space/surface'
import { board, type Stage } from './towns'
import { paint } from '@/scene/kit/kit'

/** Where they stand in the places that were there before, by the id of the note: x, z, and which way they look. Anywhere else it is next to where one gets out. */
const SPOTS: Record<string, [x: number, z: number, turn?: number]> = {
  layover: [-49, -52], slate: [-46, -66, 0.3], shelf: [43, -78, -0.4], introductions: [51, -75, -0.4],
  ...(BUILT.fallow ? { daisy: [-8, -7, 0.4], fallow: [-9, -40, 0.4] } as const : {}),
  oldmars: [-24, -75], umbra: [12, -30], lever: [24, -196], lostfound: [16, -46, -0.3], downstairs: [10, -6], beds: [10, -8], tally: [-12, -8],
}
/** Those that stand on a floor. */
const UP: Record<string, number> = { oldmars: 0.5 }
const NEXT: [number, number, number][] = [[10, -6, -0.35], [-13, -10, 0.4], [16, -20, -0.4], [-18, -24, 0.4]]
const WHAT = { plaque: 'the plaque', wall: 'what is on the wall', page: 'the page', slip: 'the slip' }
/** Two sentences or so at a time, as nobody reads more than that standing up. */
const bites = (t: string) => t.split(/(?<=[.!?:”]) (?=[“A-Z0-9])/).reduce<string[]>((o, s) => { const last = o.at(-1); if (last !== undefined && last.length + s.length < 150) o[o.length - 1] = `${last} ${s}`; else o.push(s); return o }, [])

const stand = (as: Reading['as']): T.Group => thing((q) => {
  const [post, face, line] = { plaque: ['#4a4a58', '#c8a45a', '#7a5a2c'], wall: ['#7a6f66', '#b8aa9a', '#4c443e'], page: ['#6d4a34', '#fbf3dd', '#a89a80'], slip: ['#6d4a34', '#a8743f', '#fbf3dd'] }[as].map(paint)
  if (as === 'wall') { q.prism(rect(-3, -0.5, 6, 1), 0, 6.4, post); q.prism(rect(-2.5, 0.5, 5, 0.12), 1.4, 5.7, face); for (let i = 0; i < 5; i++) q.prism(rect(-2 + (i % 2) * 0.3, 0.62, 3.6 - (i % 3) * 0.6, 0.05), 4.9 - i * 0.7, 5.1 - i * 0.7, line); return }
  if (as === 'page') { bar(q, [0, 0, 0], [0, 3.5, 0], 0.26, post); q.prism(rect(-1.3, -0.7, 2.6, 1.6), 3.5, 3.7, post); q.prism(rect(-1.05, -0.55, 2.1, 1.35), 3.7, 3.78, face); for (let i = 0; i < 4; i++) q.prism(rect(-0.8, -0.3 + i * 0.26, 1.6 - (i % 2) * 0.4, 0.08), 3.78, 3.81, line); return }
  bar(q, [-0.9, 0, 0], [-0.9, 5.4, 0], 0.2, post); bar(q, [0.9, 0, 0], [0.9, 5.4, 0], 0.2, post)
  q.prism(rect(-1.7, 0, 3.4, 0.24), 2.9, 5.2, face)
  if (as === 'slip') q.prism(rect(-0.8, 0.24, 1.5, 0.05), 3.3, 4.9, line)
  else for (let i = 0; i < 4; i++) q.prism(rect(-1.3, 0.24, 2.6 - (i % 2) * 0.6, 0.05), 4.6 - i * 0.45, 4.74 - i * 0.45, line)
})
/** Puts up all there is to read here. */
export function boards(s: Stage, place: string) {
  let n = 0
  for (const r of readingsAt(place)) {
    const [x, z, turn = 0] = SPOTS[r.id] ?? NEXT[n++ % NEXT.length]
    const o = stand(r.as)
    const mark = board('?', 1.1, '#fff6d8', '#2b2a3a')
    mark.position.y = 7.6
    mark.name = 'read me'
    o.add(mark)
    s.put(o, x, z, turn, r.as === 'wall' ? 2.6 : 1.2, UP[r.id] ?? 0, 'board')
    const [dx, dz] = [Math.sin(turn), Math.cos(turn)]
    s.act(x + dx * 2.4, z + dz * 2.4, 5, `E: read ${WHAT[r.as]}`, () => { speak(r.by.charAt(0).toUpperCase() + r.by.slice(1), bites(r.text)); found(`note/${r.id}`) })
  }
}
