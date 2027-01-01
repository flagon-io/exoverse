/** A ship that comes when it is called, with nobody in it: how high it is on the way, and how hard it works. How long the way takes is in calling.ts. */
import { along as share, RISES, SINKS } from './calling'

const smooth = (n: number) => { const k = Math.max(0, Math.min(1, n)); return k * k * (3 - 2 * k) }
/** Seconds for its engines to wake up. */
export const WAKE = 1.4
/** Feet over the ground where it hovers, before it goes and before it comes down. */
const HOVER = 42
/** Where it is after some of all its seconds, over so many feet of land. along: how much of the way lies behind it, high: feet over the ground, power: how hard it works. */
export function onTheWay(feet: number, gone: number, all: number) {
  const t = Math.max(0, Math.min(all, gone))
  const along = share(t, all)
  const top = Math.min(50_000, feet * 0.2)
  // it comes down on a slant, where one can see it coming
  const over = Math.min(top, feet * along * 0.5, feet * (1 - along) * 0.3)
  const high = (HOVER + over) * smooth((t - WAKE) / (RISES - WAKE)) * smooth((all - t) / SINKS)
  return { along, high, power: t < WAKE ? 0.35 * smooth(t / WAKE) : t < all ? 0.55 + smooth(along * 4) * smooth((1 - along) * 4) : 0, left: Math.max(0, all - t), there: t >= all }
}

/** For how many seconds it is seen in the sky, when it comes out of it or goes up into it. */
export const SKY = 11
/** The same between the ground and the end of the air: so many seconds before it stands there, or since it has left. back: feet that it is behind its spot, seen the way it faces. */
export function outOfTheSky(seconds: number) {
  const t = Math.max(0, seconds)
  const far = Math.max(0, t - SINKS)
  return { high: HOVER * smooth(t / SINKS) + far * far * 85, back: far * far * 48, power: t ? 0.55 + smooth(far / 3) : 0 }
}
