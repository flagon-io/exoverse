/**
 * The Visitors' Bureaus, from above. There is one under every gas station: behind the coolers is a door for the staff, and behind that are
 * stairs. What is down there is in bureau.ts, and the door itself is drawn with the shop: stores.ts. Here is who keeps the counter, which
 * blue door one stands at and where it leads, and where one is sent who looks for a Bureau.
 */
import * as T from 'three'
import type { Post } from '@/rules/base/answers'
import type { Point } from '@/rules/home/plan'
import { PLAIN } from '@/rules/people/looks'
import { waitsFor } from '@/rules/people/voices'
import { bureauSite } from '@/rules/places/bureau'
import { SAME_ROOM } from '@/rules/story/sameroom'
import { capitolSite } from '@/rules/places/capitol'
import { LOST, open, past, stepOf } from '@/rules/story/story'
import { hem, loft, stroke } from '@/engine/paint/clay'
import type { How } from '@/game/portal'
import type { Bound } from '@/game/voyage'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { buildAlien } from '@/scene/people/aliens'
import { buildPerson } from '@/scene/people/person'
import { call } from '@/state/live'
import { story } from '@/state/story'

export const CLERK = 'The clerk'
/** The one whose blue door is being looked at. */
let standing: Post | null = null
export const bureauHere = () => standing
export const standAt = (p: Post | null) => void (standing = p)
let goes: ((to: Bound, name: string, how?: How) => void) | null = null
/** Through the closet to the Lost and Found, for whoever picks it on the board next to the door. */
export const toShelves = () => goes?.(LOST, 'The Lost and Found')
/** Under a capitol, by its region. */
export const toCapitol = (region: string, name: string, front = false) => { entered = front; goes?.(capitolSite(region), name) }
let entered = false
/** Whether whoever comes to a capitol right now comes in by its front door. Only the first who asks is told. */
export const byFront = () => { const yes = entered; entered = false; return yes }
/** Into the hall in Antarctica, on the last evening. */
export const toSameRoom = () => goes?.(SAME_ROOM, 'The same room', { kind: 'ink' })
/** And under a gas station, by the number of the Bureau. stairs: down from the shop, and not by a blue door. */
export const toBureau = (id: string, stairs = false) => { walked = stairs; goes?.(bureauSite(id), 'The Visitors’ Bureau', stairs ? { kind: 'hatch' } : undefined) }
let walked = false
/** Whether whoever comes to a Bureau right now has come down the stairs. Only the first who asks is told. */
export const byStairs = () => { const yes = walked; walked = false; return yes }
/** Whose stairs somebody is coming up, until they stand in the shop. */
let rising: string | null = null
export const comesUp = (id: string | null) => void (rising = id)
export const comingUp = () => rising
/** Whether the door behind the coolers opens: somebody has to have said that there is one. */
export const letsDown = () => { const s = story(); return past(s, 'bureau') || open(s).some((q) => q.id === 'bureau') }

const paint = (c: string) => new T.Color(c)
export type Clerk = { root: T.Object3D; tick: (seconds: number, speed: number, talking: boolean) => void; dispose?: () => void }
/** Until somebody has seen the Layover, a person with sunglasses on indoors, and nothing else to see: nobody on earth looks like they are from elsewhere until then. After that, whoever was in that suit. */
export function clerkOf(shy: boolean, /** The one at the next counter up, who has the same mustache and a better coat. */ state = false): Clerk {
  if (shy) { const p = buildPerson('#fff6e2', { ...PLAIN, skin: '#e3b08c', hair: state ? '#8d8f96' : '#5a3a26', cut: 'short', beard: 'mustache', eyewear: 'shades', top: 'jacket', topColor: state ? '#33507f' : '#c9a873', bottomColor: '#4a4038', shoes: '#231c30', build: 'slim', tall: 6.3 }, 'neutral'); return { root: p.root, tick(s, v, t) { p.stride(s, v, true); p.talk(t) }, dispose: p.dispose } }
  const [felt, hair, black] = [paint('#4a4038'), paint('#5a3a26'), paint('#231c30')]
  return buildAlien('stilt', state ? '#b7a6dc' : '#8fc98a', state ? '#33507f' : '#c9a873', undefined, (b) => {
    const { on, at } = b.spots.hat!
    b.part([0, 0, 0], (c) => {
      const y = at[1]
      c.add(loft([[y - 0.12, 0.9, 0.86], [y - 0.04, 1.14, 1.1], [y + 0.04, 1.14, 1.1]], { soft: 2, sides: 22 }), felt).ink(hem([y + 0.04, 1.14, 1.1], { soft: 2, sides: 22 }))
      c.add(loft([[y, 0.74, 0.72], [y + 0.5, 0.66, 0.62], [y + 0.78, 0.4, 0.5]], { soft: 2.2, sides: 20 }), felt).add(loft([[y + 0.02, 0.77, 0.75], [y + 0.24, 0.74, 0.71]], { soft: 2.2, sides: 20 }), black)
      for (const k of [-1, 1]) c.add(stroke([[k * 0.03, 0.4], [k * 0.3, 0.46], [k * 0.62, 0.28]], [0.2, 0.2, 0.03], -0.72, 0.16), hair)
    }, on)
    // the collar is up
    b.part([0, 5.85, 0], (c) => { for (const k of [-1, 1]) c.add(loft([[0, 0.3, 0.2, 0.02, k * 0.42], [0.62, 0.05, 0.3, 0.08, k * 0.56]], { soft: 2.6, sides: 12 }), paint('#b08f5c')) })
  })
}

const step = (id: string) => { const s = story(); const q = open(s).find((o) => o.id === id); return q ? stepOf(s, q).i : -1 }
/** Whether somebody is wanted at the counter, or at the blue door behind it. */
export const called = (): 'counter' | 'door' | null => (step('bureau') >= 0 || waitsFor(story(), CLERK).length > 0 ? 'counter' : step('lost') === 0 || step('capital') >= 0 ? 'door' : null)

/** station: where the way down to one is right now, in the scene; null as long as its street isn't here, and 'none' where there is no shop to walk into. */
export function startBureaus(hood: Neighborhood, leave: (to: Bound, name: string, how?: How) => void, station: (id: string) => Point | 'none' | null) {
  let posts: Post[] = []
  let [asked, gone, again] = ['', false, 0]
  let me: Point = [0, 0]
  goes = leave
  const far = (p: Point) => Math.hypot(p[0] - me[0], p[1] - me[1])
  return {
    tick(x: number, z: number, seconds: number, fetch: boolean) {
      me = [x, z]
      again -= seconds
      const w = hood.where(x, z)
      const [e, s] = [w.e, w.s].map((n) => Math.round(n / 6) * 6)
      // the map may not have known of any the last time
      if (!fetch || (asked === `${e} ${s}` && (posts.length || again > 0))) return
      asked = `${e} ${s}`
      again = 30
      call<Post[]>('GET', `/api/world/bureaus?e=${e}&s=${s}`).then((all) => { if (!gone) posts = all }, (o: Error) => { console.warn('No Bureaus:', o.message); if (!gone) asked = '' })
    },
    /** Where one is wanted, if one is: the closest that can be walked into. */
    where(): Point[] {
      if (!called()) return []
      const all = posts.flatMap((p): Point[] => { const at = station(p.id); return at === 'none' ? [] : [at ?? hood.scene(p.at)] })
      return all.sort((a, b) => far(a) - far(b)).slice(0, 1)
    },
    /** All that are known around here. */
    all: () => posts,
    dispose() {
      gone = true
      if (goes === leave) goes = null
    },
  }
}
