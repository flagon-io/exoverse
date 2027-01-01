/**
 * Skulks: thought to be extinct, and standing behind that plant pot. What counts is having looked one in the eye, once for each hiding place and
 * day. It pays nothing, there is no mark on the map, and nobody mentions it. The server has the same in internal/story/skulks.go.
 */
import { FOUND_AT } from '../season/calendar'
import { dayOf } from '../story/money'
import type { Story } from '../story/story'

/** So many a day, and no more: then they have all moved. */
export const SPIED = 6
export const spiedToday = (s: Story, now: number) => (s.spied.day === dayOf(now) ? s.spied.spots : [])
/** now: in seconds. */
export function spy(s: Story, spot: string, now: number): Story | null {
  const spots = spiedToday(s, now)
  if (!s.begun || !FOUND_AT.test(spot) || spots.includes(spot) || spots.length >= SPIED) return null
  return { ...s, spied: { day: dayOf(now), spots: [...spots, spot] }, tally: { ...s.tally, skulks: (s.tally.skulks ?? 0) + 1 } }
}

// ---------- how one behaves ----------
/** Radians off the middle of what somebody sees, within which they look at it, and feet from which on it is curious. */
export const [STARE, CLOSE] = [0.2, 45]
/** up: how far it has come out, 0 to 1. held: how long it has been looked in the eye. sulk: how long it stays down there yet, once it was seen from close. */
export type Skulk = { up: number; held: number; sulk: number; seen: boolean; gone: boolean }
export const hidden = (): Skulk => ({ up: 0, held: 0, sulk: 1.4, seen: false, gone: false })
/**
 * It comes up while nobody is looking, and goes down when somebody does. From close it can't help it: after a while it has to know, and then the two of
 * them look at each other. That is when it counts (true, once). It takes a second to find its legs, and is never there again.
 */
export function skulking(k: Skulk, far: number, off: number, seconds: number): boolean {
  if (k.gone) return false
  const stared = off < STARE
  const ease = (to: number, fast: number) => { k.up += (to - k.up) * (1 - Math.exp(-fast * seconds)) }
  if (k.seen) {
    k.held += seconds
    if (k.held < 1.3) ease(1, 14)
    else { ease(-0.35, 13); if (k.up < -0.2) k.gone = true }
    return false
  }
  if (far > CLOSE) { k.sulk = 1.4; ease(stared ? 0 : 1, stared ? 16 : 2.5); return false }
  if (stared && k.up > 0.72) { k.seen = true; return true }
  if (stared) k.sulk -= seconds
  ease(!stared || k.sulk < 0 ? 1 : 0.12, stared && k.sulk >= 0 ? 16 : 7)
  return false
}
