/**
 * How somebody else gets from one word about them to the next: at an even pace, in the time that usually passes between two. So they are
 * one word behind, stand still where they stand, and never run past a corner they have turned at.
 */
const USUAL = 0.1 // seconds, and what a pause says nothing about
export type Glide = { from: [number, number, number, number]; since: number; span: number; pace: number; first: boolean }
export const glide = (at: [number, number, number, number]): Glide => ({ from: at, since: 0, span: USUAL, pace: USUAL, first: true })
/** Something new was heard while they are drawn at some spot. gap: seconds since the last word. */
export function heardAnew(g: Glide, at: Glide['from'], gap: number) {
  // whoever stood around for a while doesn't take as long over the first step
  if (gap < 0.35) g.pace += (gap - g.pace) * 0.2
  g.from = at
  g.since = 0
  // a little longer than it takes, or a word that is late by a hair makes them stop
  g.span = Math.max(0.05, g.pace * 1.4)
  g.first = false
}
const round = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** Where they are now on the way to x, y, z and yaw, and how many feet a second they make. */
export function along(g: Glide, to: Glide['from'], seconds: number): { at: Glide['from']; speed: number } {
  const far = Math.hypot(to[0] - g.from[0], to[2] - g.from[2])
  if (far > 120 || g.first) { g.from = to; g.since = g.span; return { at: to, speed: 0 } } // came out of a door somewhere else
  const before = g.since
  g.since = Math.min(g.span, g.since + seconds)
  const k = g.since / g.span
  return {
    at: [g.from[0] + (to[0] - g.from[0]) * k, g.from[1] + (to[1] - g.from[1]) * k, g.from[2] + (to[2] - g.from[2]) * k, g.from[3] + round(to[3] - g.from[3]) * k],
    speed: g.since > before ? far / g.span : 0,
  }
}
