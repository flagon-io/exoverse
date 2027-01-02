/**
 * Plays the moments that play by themselves: takes the camera and the keys, and gives both back. Whoever runs the place one is in says where one stands and
 * puts one down again (play.ts at home, voyage.ts off the earth), asks once a picture where the eyes are, and leaves the keys alone for as long as `playing()`.
 * What a moment is, and all that can be worked out without a screen, is in rules/story/moments.ts.
 */
import { cuesIn, endOf, eyesOf, HOLD, holding, mayBegin, type Moment, saidAt, seenAs, stillAt, type Stood } from '@/rules/story/moments'
import type { V3 } from '@/rules/space/planets'
import { hud, setHud, type Talk } from '@/state/game'
import { once } from '@/engine/base/once'
import { deed, did, story } from '@/state/story'

export type Host = { /** Where one stands, or nothing for whoever drives or flies. */ stood: () => Stood | null; /** Puts one down where it ends. */ put: (at: Stood) => void }
type Film = { m: Moment; from: Stood; at: number; held: number; eyes: ReturnType<typeof eyesOf>; calm: boolean; talk: Talk | null; /** How long the last picture of it was, in seconds. */ step: number }
const own = once('moments', () => ({ host: null as Host | null, film: null as Film | null }))

/** Who runs the place one is in. Without anybody nothing plays, and what was playing is over. */
export function hostedBy(host: Host | null) {
  quit()
  own.host = host
}
export const playing = () => !!own.film
/** Where one stands, or nothing for whoever drives or flies. */
export const stood = () => own.host?.stood() ?? null
/** How far the one with that name is, for whoever moves things in it. For whoever wants no motion it stands still. */
export const timeOf = (id: string): number | null => (own.film?.m.id === id ? shown(own.film) : null)
const shown = (f: Film) => (f.calm ? stillAt(f.m, f.at) : f.at)
/** How much time goes by for whoever has a part in it: none while it waits. */
export const passing = (id: string, seconds: number) => (own.film?.m.id === id ? own.film.step : seconds)
/** Whether one could begin right now. It is worth waiting for that: whoever drives will stand still again. */
export function free(): boolean {
  const { talk, over, letter } = hud()
  return !!own.host?.stood() && mayBegin({ playing: playing(), talking: !!talk || !!letter, open: over !== null, driving: false, flying: false })
}
/** Whether what one holds is out of sight: in most of them it would only be in the way. */
export const hides = () => !!own.film && !own.film.m.armed
/** Whether it is still to come. */
export const unseen = (id: string) => !story().lore[seenAs(id)]

/** Begins one, if it hasn't been seen and nothing else goes on. Otherwise nothing happens, and one does whatever is done without it. */
export function play(m: Moment): boolean {
  const from = own.host?.stood()
  if (!from || (!m.again && !unseen(m.id)) || !free()) return false
  // it counts from here on, whatever becomes of it
  if (unseen(m.id) && !deed({ do: 'learn', what: seenAs(m.id) })) return false
  if (m.tells) did(m.tells)
  own.film = { m, from, at: -1e-6, held: 0, eyes: eyesOf(m, from), calm: matchMedia('(prefers-reduced-motion: reduce)').matches, talk: null, step: 0 }
  setHud({ film: 0, asks: m.asks?.of ?? null })
  return true
}
/** Another one right behind the one that plays, without anybody getting their keys back in between. */
export function goesOn(m: Moment) {
  const f = own.film
  if (!f) return
  if (f.talk && hud().talk === f.talk) setHud({ talk: null })
  own.film = { ...f, m, at: -1e-6, held: 0, eyes: eyesOf(m, f.from), talk: null }
  setHud({ film: 0, asks: m.asks?.of ?? null })
}
/** A key, for one that asks what to do. Returns whether it was one of those. */
export function presses(code: string): boolean {
  const asks = own.film?.m.asks
  if (!asks?.of.some((a) => a.code === code)) return false
  asks.press(code)
  return true
}
/** How much one sees right now, in degrees, or null. */
export const lens = (): number | null => (own.film ? (own.film.m.lens?.(shown(own.film)) ?? null) : null)
/** Once a picture. seconds: none while the menu is open. down: whether Space is. Says where the eyes are, or nothing if nothing plays. */
export function roll(seconds: number, down: boolean): { from: V3; to: V3; stands: ReturnType<NonNullable<Moment['stands']>> | null } | null {
  const f = own.film
  if (!f) return null
  const { m } = f
  f.step = seconds
  if (seconds > 0) {
    f.held = m.asks ? 0 : holding(f.held, down, seconds)
    const next = f.held >= HOLD ? m.seconds : Math.min(m.seconds, f.at + seconds)
    const due = cuesIn(m, f.at, next)
    f.at = next
    for (const what of due) what()
    // one of them may have ended all of it
    if (own.film !== f) return own.film ? { ...own.film.eyes(shown(own.film)), stands: null } : null
    if (next >= m.seconds) { quit(); own.host?.put(endOf(m, f.from)); return null }
    tell(f)
    setHud({ film: f.held / HOLD })
  }
  return { ...f.eyes(shown(f)), stands: m.stands?.(shown(f)) ?? null }
}
/** Its words, unless somebody else is talking. */
function tell(f: Film) {
  if (hud().talk && hud().talk !== f.talk) return
  const said = saidAt(f.m, f.at)
  if (said?.line === f.talk?.say) return
  f.talk = said && { who: said.who, say: said.line, more: false, plays: true }
  setHud({ talk: f.talk })
}
/** Ends it where it is, without anybody being put anywhere: for a place that goes away. */
export function quit() {
  const f = own.film
  if (!f) return
  own.film = null
  setHud({ film: null, asks: null, ...(f.talk && hud().talk === f.talk && { talk: null }) })
}
