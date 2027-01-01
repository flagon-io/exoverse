/**
 * Faster than anything has a right to go. Whoever steps on it gets three stages of the afterburner, one after the other, each of them
 * faster than the last; and where there is room enough the third one goes straight over into the jump. It falls out of it again before it
 * hits something.
 */
export type Warp = {
  /** charge: burning, with room enough to jump. */
  phase: 'off' | 'charge' | 'on'; time: number
  /** How much of the jump there is to see, from 0 to 1. */
  level: number
  /** How long it has been burning, which stage that makes, and how much of all three is there by now, from 0 to 1: that climbs evenly. */
  burn: number; stage: 0 | 1 | 2 | 3; heat: number
}
/**
 * What the engine can do, by what is taped onto it. As it comes it runs on sunlight, and goes to Mars and back; what gets one to Pluto in a
 * minute, to other stars and out of the galaxy has to be made first, one after the other.
 */
export type Engine = 0 | 1 | 2 | 3
export const ENGINES = ['burner', 'fold', 'throat'] as const
export const engineOf = (kit: readonly string[]): Engine => { const n = ENGINES.findIndex((p) => !kit.includes(p)); return (n < 0 ? 3 : n) as Engine }
/** Kilometers a second at most: Mars in a minute or so, Pluto in one, across the galaxy in two, and then whatever there is. */
export const TOP = [4e6, 1e8, 1e16, Infinity] as const
/** Whether it can jump at all. */
export const jumps = (e: Engine) => e > 1
/** How long the way is at its fastest, in minutes. How far it goes at all is no matter of that: see range.ts. */
export const minutes = (km: number, e: Engine) => km / TOP[e] / 60
export const still = (): Warp => ({ phase: 'off', time: 0, level: 0, burn: 0, stage: 0, heat: 0 })
/** After how many seconds each stage lights, and when it jumps. */
export const LIGHTS = [0, 0.3, 0.65] as const
export const CHARGE = 1
/** How many radii of the closest thing there have to be to it before one can jump, and where one comes out again. */
const [ROOM, NEAR] = [32, 18]
/** Kilometers to the closest thing, and to where one is going, under which nobody jumps: the way to the moon would be over in the moment it began. */
const [CLEAR, WORTH] = [1.5e6, 3e6]
export const worthIt = (gap: number, left = Infinity) => gap > CLEAR && left > WORTH
/** As fast as one goes without a jump with something that close, in kilometers a second. It lets go the further out one is, and the moon is a flight of some seconds. */
export const cruise = (gap: number) => 60_000 * Math.max(1, gap / 200_000) ** 2
/** want: somebody is pushing. free: there is enough of a way ahead to jump at all; one that is under way goes on. room: how far the closest thing is, in its own radii. engine: the first one has a single stage, and no jump comes of the first two. Says when a stage lights, when it jumps and when it drops out. */
export function push(w: Warp, seconds: number, want: boolean, room: number, free = true, engine: Engine = 3): 'stage' | 'jump' | 'drop' | null {
  let news: 'stage' | 'jump' | 'drop' | null = null
  const was = w.stage
  w.time += seconds
  const to = (phase: Warp['phase']) => Object.assign(w, { phase, time: 0 })
  w.stage = !want ? 0 : !engine || w.burn < LIGHTS[1] ? 1 : w.burn < LIGHTS[2] ? 2 : 3
  w.burn = want ? w.burn + seconds : 0
  if (w.stage > was) news = 'stage'
  if (w.phase === 'on') { if (!want || room < NEAR) to('off'), (news = 'drop') }
  else if (!want || room < ROOM || !free || !jumps(engine)) { if (w.phase === 'charge') to('off') }
  else if (w.burn >= CHARGE) to('on'), (news = 'jump')
  else if (w.phase === 'off') to('charge')
  w.level += ((w.phase === 'on' ? 1 : 0) - w.level) * (1 - Math.exp(-(w.phase === 'on' ? 3 : 7) * seconds))
  // the stages are for the eye. What pushes is one engine that opens up, without a step in it
  w.heat += (Math.min(engine ? 1 : 0.4, w.burn / LIGHTS[2]) - w.heat) * (1 - Math.exp(-5 * seconds))
  return news
}
/** What becomes of the speed. It only ever gets faster on the way to the jump. */
export const times = (w: Warp) => 1 + 1.2 * w.heat + 0.8 * w.level

/** How firmly the ship holds the course it was given: what the mouse has lately pushed it aside, in radians, and how long it has been under way. */
export type Grip = { x: number; y: number; time: number }
export const grip = (): Grip => ({ x: 0, y: 0, time: 0 })
/** Seconds after setting out in which it takes more to push it off, and in which keys that are still held from before don't count. */
export const GRACE = 1.5
/** How much of a nudge gets through to the nose while the ship holds its course. */
export const GIVE = 0.3
/** The mouse moves. True when that was no accident: a long pull to one side. A hand that shakes goes back and forth and adds up to nothing. */
export function shove(g: Grip, x: number, y: number): boolean {
  g.x += x
  g.y += y
  return Math.hypot(g.x, g.y) > (g.time < GRACE ? 1.1 : 0.55)
}
/** Time goes by, and small nudges are forgotten. */
export function steady(g: Grip, seconds: number) {
  g.time += seconds
  const left = Math.exp(-3 * seconds)
  g.x *= left
  g.y *= left
}
