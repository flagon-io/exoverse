/**
 * Where doors lead to. One that the portal gun shoots, or that stands in the ring of the lab, knows how far it goes, which is its color, but not where to: whoever walks in says so, on the map,
 * which opens by itself. Who has picked something on the map before gets a door that leads right there.
 */
import { useSyncExternalStore } from 'react'
import type { Where } from '@/rules/base/answers'
import { BLUE, farthest, type Fluid, fluidFor, FLUIDS, goes, noPortal, type Reach, TANK } from '@/rules/things/fluids'
import { groundOf } from '@/rules/space/footing'
import { body, siteNamed } from '@/rules/space/planets'
import { turned as turned_ } from '@/rules/home/house'
import { LOST, past, type Story } from '@/rules/story/story'
import { hud, letGo, note, playing, setHud, subscribe, voyaging } from '@/state/game'
import { comeOut } from './lab/hatchgate'
import { travel } from './portal'
import { startAt } from '@/engine/base/start'
import { deed, openTo, story } from '@/state/story'
import { capitolSite } from '@/rules/places/capitol'
import { take } from '@/game/hands/tools'
import { doors } from '@/state/palette'
import type { Bound } from './voyage'

export type Dial = { name: string; /** What the way there takes. Blue is built in, and free. */ reach: Reach | null; /** The number of the gate at the other end, for a blue one that doesn't go home. */ gate?: string; to: 'home' | 'ask' | { at: Where; yaw?: number } | { out: Bound }; /** Nothing is used up. */ free?: true; /** What is offered first, for one that asks, and why it doesn’t go somewhere else that is picked. */ known?: Dial[]; no?: (d: Dial) => string | null }
const HOME: Dial = { name: 'Home', reach: null, to: 'home' }
/** The shelves behind every closet. The keeper has stamped one's hand there, like a Bureau. */
export const SHELVES: Dial = { name: 'The Lost and Found', reach: null, gate: LOST.site, to: { out: LOST } }
/** Whether one's gun finds them. */
export const shelved = (s: Pick<Story, 'kit' | 'done'>) => s.kit.includes('portalgun') && past(s, 'lost')
/** One that asks. */
export const ASK: Dial = { name: 'Portal gun', reach: null, to: 'ask' }
/** The blue that every portal gun has in it. */
export const WAY_HOME = BLUE.color

type Asking = { color: string; known: Dial[]; /** Whether it goes to any spot on earth, and not only to gates. */ anywhere: boolean; go: (d: Dial) => boolean }
type State = { /** Somebody stands in a door, with the map open, and has not said yet where to. */ asking: Asking | null; dial: Dial; /** It was only just set, and shoots by itself as soon as it is in the hand. */ eager: boolean }
type Store = { state: State; listeners: Set<() => void> }
const fresh_ = (): Store => ({ state: { asking: null, dial: ASK, eager: false }, listeners: new Set() })
const store: Store = process.env.NODE_ENV === 'production' ? fresh_() : ((globalThis as { dial_?: Store }).dial_ ??= fresh_())
const set = (change: Partial<State>) => {
  store.state = { ...store.state, ...change }
  store.listeners.forEach((l) => l())
}
export const dial = () => store.state.dial
const hear = (l: () => void) => (store.listeners.add(l), () => void store.listeners.delete(l))
export const useDial = () => useSyncExternalStore(hear, dial, dial)
const asking = () => store.state.asking
export const useAsking = () => useSyncExternalStore(hear, asking, asking)
/** Whoever closes the map again has gone nowhere. The door is still there. */
function ask(q: Asking) {
  set({ asking: q })
  letGo()
  setHud({ over: voyaging() ? 'stars' : 'map' })
  const off = subscribe(() => { if (!hud().over || !asking()) off(), set({ asking: null }) })
}
/** Whether it still has to shoot by itself. Asking doesn't change that, calm() does. */
export const eager = () => store.state.eager
export const calm = () => void (store.state.eager && set({ eager: false }))
/** Whether the map is open to turn the dial from the wheel of the ship, where it would set a course otherwise. */
let turning = false
export const turned = (on: boolean) => void (turning = on)
export const isTurning = () => turning
/** Something was picked on the map. Whoever stands in a door goes there. For everybody else the portal gun is in their hand now, and shoots a door to it by itself. */
export function aimAt(d: Dial) {
  const no = !asking() && d.reach && noPortal(story(), d.reach)
  if (no) return note(no, 'goods')
  const to = typeof d.to === 'object' && 'out' in d.to ? d.to.out : null
  // whoever goes on foot comes out standing somewhere
  if (to && !to.site && !turning) {
    const site = to.above ? null : groundOf(to.space)
    if (!site) return note('There is nothing to stand on. That takes a ship', 'goods')
    d = { ...d, to: { out: { ...to, site } } }
  }
  const q = asking()
  if (q) return void (q.go(d) && set({ asking: null }))
  set({ dial: d, eager: true })
  doors()
  take('portalgun')
  setHud({ over: null })
}

/** A gate of a Bureau as somewhere to shoot at: one comes out at its front, a few steps from the door, and not in the closet. */
export function toGate(name: string, id: string, at: Where, turn: number, /** For the gate under a capitol, which is no gate to come out in front of: of which region. */ region?: string): Dial {
  if (region) return { name, reach: null, gate: id, to: { out: capitolSite(region) } }
  const [x, z] = turned_(at.x, at.z, turn, [0, 21])
  return { name, reach: null, gate: id, to: { at: { ...at, x, z }, yaw: (-turn * Math.PI) / 180 } }
}
/** Whether somebody could shoot blue at it: they have the gun, and it knows them. */
export const knownTo = (s: Pick<Story, 'kit' | 'stamps'>, id?: string) => !!id && s.kit.includes('portalgun') && s.stamps.includes(id)

/** What a door to there would be made of. Home and to a gate it is blue, and there is no pour at all where the jar is empty. */
export type Pour = { fluid: Fluid | 'blue' | null; color: string; left: number; /** It is a color that was mixed, and makes a puddle and no door. */ puddle?: true }
export function pourOf(s: Pick<Story, 'kit' | 'tank'>, d: Dial): Pour | null {
  const f = d.to === 'ask' ? farthest(s) : d.reach && fluidFor(s, d.reach)
  if (!f && !d.reach) return { fluid: 'blue', color: BLUE.color, left: TANK }
  return f && { fluid: f, color: FLUIDS[f].color, left: s.tank[f] ?? 0 }
}

/** Where the last doors have let one out, the newest first. That one is where somebody is, more or less, so the one before it is offered. */
let trail: Dial[] = []
const before = () => trail.slice(1).find((d) => d.to !== 'home' && d.name !== trail[0].name)
/** Where one had wanted to go before a door took one to the Ward, for nothing: home, if that was nowhere in particular. */
export const onward = (): Dial => { const d = dial(); return { ...(typeof d.to === 'object' && 'out' in d.to && d.to.out.space === 'ward' ? HOME : d), reach: null, free: true } }
/** Why no ship gets there, or null. */
export const narrow = (d: Dial) => (typeof d.to === 'object' && 'out' in d.to && body(d.to.out.space).pocket ? `No ship fits into ${d.name}. Get out first` : null)
/** Somebody walks through a door the portal gun has shot. Only now is anything used up. Says whether it let them. out: how one gets to somewhere off the earth from here, with all that is seen on the way. */
export function through(d: Dial, tint: string, again: () => void, out: (to: Bound, name: string, tint: string) => void, /** In the ship, which comes along. */ ship = false): boolean {
  if (d.to === 'ask') {
    turning = ship
    ask({ color: tint, anywhere: goes('green', story().kit, 'sun') && !d.no?.({ name: '', reach: 'sun', to: 'ask' }), known: d.known ?? [HOME, ...(shelved(story()) ? [SHELVES] : []), ...[before()].filter((o) => !!o).filter((o) => o.name !== SHELVES.name)], go: (to) => {
      const no = d.no?.(to) ?? (ship ? narrow(to) : null)
      if (no) return note(no, 'goods'), false
      setHud({ over: null })
      return through(d.free ? { ...to, reach: null } : to, pourOf(story(), d.free ? { ...to, reach: null } : to)?.color ?? tint, again, out, ship)
    } })
    return true
  }
  if (d.reach && !openTo(d.reach)) return false
  if (d.gate && !deed({ do: 'blue', to: d.gate })) return note('That gate doesn’t know you', 'goods'), false
  // the next one asks again
  trail = [d, ...trail].slice(0, 6)
  set({ dial: ASK, eager: false })
  if (typeof d.to === 'object' && 'out' in d.to) return out(ship ? { ...d.to.out, wheel: true } : d.to.out, d.name, tint), true
  const to = d.to
  const old = playing()
  // from the lab, home is where the hatch is
  const site = to === 'home' && !ship && voyaging()?.site()
  if (site && body(siteNamed(site)!.on).under) comeOut()
  travel({
    name: d.name, tint, inside: true,
    go: () => (to === 'home' ? startAt('home', undefined, ship) : startAt(to.at, to.yaw, ship), again()),
    // the game over there is a new one
    arrival: () => { const now = playing(); return !now || now === old ? null : now.arrival() },
    land: () => playing()?.land(),
  })
  return true
}
export const pourNow = () => pourOf(story(), dial())
/** For whoever has set it where nothing can be shot. */
export const later = (why: string) => (calm(), note(`The portal gun is set to ${dial().name}. ${why}`, 'dial'))
