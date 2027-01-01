/** What rain sounds like. Even noise is a frying pan: rain is a low wash from far off, and in front of it drops, each of which lands by itself. */

/** How much of it there is, in seconds. Long enough that nobody hears it come around. */
const LONG = 7

/** One ear of it, without a seam. roof: from below a roof, where every drop knocks on wood and the wash stays outside. hard: from 0 to 1. A drizzle is hardly more than a few small drops, and only a downpour roars. */
export function rainfall(rate: number, roof: boolean, hard: number, roll: () => number = Math.random): Float32Array<ArrayBuffer> {
  const n = Math.floor(rate * LONG)
  const out = new Float32Array(n)
  const pass = (hz: number) => 1 - Math.exp((-2 * Math.PI * hz) / rate)
  // the wash: noise that has lost its edge twice, and that swells a little as the wind leans on it
  const [soft, softer, low] = [pass(roof ? 420 : 1500), pass(roof ? 700 : 2600), pass(110)]
  const wash = 0.12 + 0.88 * hard ** 1.5
  let [a, b, c] = [0, 0, 0]
  const lead = Math.floor(rate * 0.5)
  const swell = (i: number) => 1 + 0.16 * Math.sin((i / n) * Math.PI * 4) + 0.09 * Math.sin((i / n) * Math.PI * 10 + 1)
  const tail = new Float32Array(lead)
  for (let i = -lead; i < n + lead; i++) {
    a += (roll() * 2 - 1 - a) * soft; b += (a - b) * softer; c += (b - c) * low
    const v = (b - c) * (roof ? 0.5 : 0.62) * wash
    if (i >= 0 && i < n) out[i] = v * swell(i)
    else if (i >= n) tail[i - n] = v * swell(i - n)
  }
  // the end runs into the beginning
  for (let i = 0; i < lead; i++) { const k = i / lead; out[i] = out[i] * Math.sqrt(k) + tail[i] * Math.sqrt(1 - k) }
  // drops: many small ones, few that one would count
  const drops = Math.floor(LONG * (roof ? 95 : 210) * (0.12 + 0.88 * hard))
  for (let d = 0; d < drops; d++) {
    const at = Math.floor(roll() * n)
    const near = roll() ** 5 * (0.25 + 0.75 * hard)
    const loud = (roof ? 0.05 : 0.025) + near * (roof ? 0.3 : 0.2)
    // a big one is lower, and longer. It thuds more than it rings: a clear tone in there is a mouse
    const hz = roof ? 170 + roll() * 260 : 320 + (1 - near) * roll() * 700 + roll() * 200
    const long = (roof ? 0.018 : 0.006) + near * 0.018
    const bend = -0.25
    let turn = 0
    let dull = 0
    const many = Math.floor(rate * long * 6)
    for (let i = 0; i < many; i++) {
      const t = i / rate
      turn += (2 * Math.PI * hz * (1 + bend * Math.min(1, t / long / 3))) / rate
      dull += (roll() * 2 - 1 - dull) * soft
      out[(at + i) % n] += loud * Math.min(1, t / 0.0012) * Math.exp(-t / long) * (Math.sin(turn) * (roof ? 0.5 : 0.22) + dull * 1.8)
    }
  }
  // as loud as it is, and not as loud as it can be; only what would not fit is bent
  for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * 1.6)
  return out
}
