/** Where to look at a house from, when there may be neighbors or a tower in the way. */
type V = readonly [x: number, y: number, z: number]
type Free = (x: number, y: number, z: number) => boolean

/** How far the view may turn aside, and how steeply it may look down, before it gives up the one it was made for: a little to the side first, then from higher up. */
const ASIDE = [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.9, -1.9]
const DOWN = [0, 0.7, 0.87, 1.08, 1.29]
/** The parts of a house that count, seen from the camera: across, and up. */
const PARTS = [[0, 0], [-1, 0], [1, 0], [-0.8, 1], [0.8, 1]] as const
const [WIDE, HIGH, STEP] = [24, 18, 5]

/** How much of a house can be seen from somewhere: 1 is all of it. free: whether a point is out in the open, or in the house itself. */
export function seen(at: V, from: V, free: Free) {
  const [dx, dz] = [from[0] - at[0], from[2] - at[2]]
  const flat = Math.hypot(dx, dz) || 1
  let sum = 0
  for (const [across, up] of PARTS) {
    const p = [at[0] + (dz / flat) * across * WIDE, at[1] + up * HIGH, at[2] - (dx / flat) * across * WIDE]
    const way = from.map((v, i) => v - p[i])
    const far = Math.hypot(...way)
    let d = STEP
    // a little past the camera as well, so that it doesn't hang right at a wall
    while (d <= far + 15 && free(p[0] + (way[0] / far) * d, p[1] + (way[1] / far) * d, p[2] + (way[2] / far) * d)) d += STEP
    // a part that is hidden counts for next to nothing, and a little more the further off what hides it is
    sum += d > far + 15 ? 1 : (d / (far + 15)) * 0.1
  }
  return sum / PARTS.length
}

/** The first way out from a house, one foot long, from where all of it can be seen; if there is none, the one that shows the most. from: the way one would like. */
export function vantage(at: V, from: V, far: number, free: Free): V {
  const [turn, rise] = [Math.atan2(from[0], from[2]), Math.asin(from[1])]
  let [best, most] = [from, -1]
  for (const down of DOWN)
    for (const aside of ASIDE) {
      const [a, b] = [turn + aside, Math.max(rise, down)]
      const way: V = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]
      const share = seen(at, [at[0] + way[0] * far, at[1] + way[1] * far, at[2] + way[2] * far], free)
      if (share > most + 1e-6) [best, most] = [way, share]
      if (share >= 1) return way
    }
  return best
}

/** A slow walk around a house: how steeply one looks down at each step of the circle, and how far round one gets either way before something is in front of it. */
export type Round = { rise: number[]; /** Radians from where it begins. Infinite where nothing is in the way all around. */ left: number; right: number }
const STEPS = 48
const wrap = (i: number) => ((i % STEPS) + STEPS) % STEPS

export function roundOf(at: V, from: V, far: number, free: Free): Round {
  const [turn, least] = [Math.atan2(from[0], from[2]), Math.asin(from[1])]
  const looks = Array.from({ length: STEPS }, (_, i) => {
    const a = turn + (i / STEPS) * Math.PI * 2
    let [best, most] = [least, -1]
    for (const down of DOWN) {
      const b = Math.max(least, down)
      const share = seen(at, [at[0] + Math.sin(a) * Math.cos(b) * far, at[1] + Math.sin(b) * far, at[2] + Math.cos(a) * Math.cos(b) * far], free)
      if (share > most + 1e-6) [best, most] = [b, share]
      if (share >= 1) break
    }
    return { best, most }
  })
  // up early and down late, and never with a jerk: an average of the highest around each step is never lower than the step itself
  const top = looks.map((_, i) => Math.max(...[-2, -1, 0, 1, 2].map((k) => looks[wrap(i + k)].best)))
  const rise = top.map((_, i) => [-2, -1, 0, 1, 2].reduce((sum, k) => sum + top[wrap(i + k)], 0) / 5)
  const enough = Math.min(0.75, looks[0].most)
  const until = (way: 1 | -1) => { let n = 0; while (n < STEPS && looks[wrap(way * (n + 1))].most >= enough) n++; return n >= STEPS ? Infinity : (n / STEPS) * Math.PI * 2 }
  return { rise, left: until(-1), right: until(1) }
}

/** How far round one is after so many radians of walking: it begins at rest where the picture was taken, and slows down before it turns back. */
function angleOf({ left, right }: Round, gone: number) {
  const wide = left + right
  if (wide === Infinity) return gone
  return wide < 0.05 ? 0 : -left + (wide / 2) * (1 - Math.cos(Math.acos(1 - (2 * left) / wide) + (gone * 2) / wide))
}
/** How far one has walked once somebody has turned it by so much, by hand: never further than the way goes. */
export function pushed(round: Round, gone: number, by: number) {
  const { left, right } = round
  const wide = left + right
  if (wide === Infinity) return gone + by
  if (wide < 0.05) return gone
  const a = Math.max(-left, Math.min(right, angleOf(round, gone) + by))
  return ((Math.acos(1 - (2 * (a + left)) / wide) - Math.acos(1 - (2 * left) / wide)) * wide) / 2
}

/** Where one looks from after so many radians of walking: all the way round, or to and fro where that doesn't go. */
export function onRound(round: Round, from: V, gone: number): V {
  const { rise } = round
  const a = angleOf(round, gone)
  const i = (a / (Math.PI * 2)) * STEPS
  const [k, part] = [Math.floor(i), i - Math.floor(i)]
  const b = rise[wrap(k)] + (rise[wrap(k + 1)] - rise[wrap(k)]) * part
  const t = Math.atan2(from[0], from[2]) + a
  return [Math.sin(t) * Math.cos(b), Math.sin(b), Math.cos(t) * Math.cos(b)]
}
