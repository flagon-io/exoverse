/** Who or what E is about, of everything around somebody on foot: what they look at counts for more than what is closest. */
export type Around = { x: number; z: number; /** From how far it can be used at all. */ r: number; /** Only small talk: whatever else is within reach comes first. */ idle?: true; /** What the story waits for: it comes before small talk with whoever stands there. */ due?: true }
/** An arm and a counter: from this far one can talk to whoever one looks at, and from so close to anybody. */
export const [TALK, CLOSE] = [15, 6.5]
/** How far off the middle of the look something may be, in radians, and still be what is meant. */
const MEANT = 0.42
/** How far something lies from where one looks, in radians. What one stands right on is always a little off, so that a face across it wins when looked at. */
export function offLook(me: { x: number; z: number; yaw: number }, o: { x: number; z: number }) {
  const [dx, dz] = [o.x - me.x, o.z - me.z]
  const d = Math.hypot(dx, dz)
  if (d < 2) return MEANT * 0.6
  return Math.acos(Math.max(-1, Math.min(1, (-Math.sin(me.yaw) * dx - Math.cos(me.yaw) * dz) / d)))
}
/** How much something within reach asks for: less is more. Half a look away from it counts as much as a third of its reach. */
const pull = (me: { x: number; z: number; yaw: number }, a: Around) => Math.hypot(a.x - me.x, a.z - me.z) / a.r + Math.min(1.6, offLook(me, a)) * 0.45 + (a.idle ? 9 : 0)
/** seen: whether nothing is in between, to somebody. Things win over people only where they are looked at as well. */
export function meant<A extends Around, F extends { x: number; z: number }>(me: { x: number; z: number; yaw: number }, acts: readonly A[], folk: readonly F[], seen: (f: F) => boolean): { act?: A; folk?: F } {
  const far = (o: { x: number; z: number }) => Math.hypot(o.x - me.x, o.z - me.z)
  const act = acts.filter((a) => far(a) < a.r).sort((a, b) => pull(me, a) - pull(me, b))[0] as A | undefined
  const due = acts.filter((a) => a.due && far(a) < a.r).sort((a, b) => pull(me, a) - pull(me, b))[0] as A | undefined
  if (due) return { act: due }
  const who = folk.filter((f) => far(f) < TALK && offLook(me, f) < MEANT).sort((a, b) => offLook(me, a) - offLook(me, b)).find(seen)
  if (who && (!act || offLook(me, who) < offLook(me, act))) return { folk: who }
  if (act) return { act }
  const next = folk.filter((f) => far(f) < CLOSE).sort((a, b) => far(a) - far(b))[0]
  return next ? { folk: next } : {}
}
