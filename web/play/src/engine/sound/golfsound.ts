/** What golf sounds like: a dry click, nothing at all for as long as the ball is up, and a soft thud where it comes down. */

export type Knock = 'club' | 'land' | 'wall'
/** Seconds of each. Nothing here goes on for longer, and nothing loops. */
export const LASTS: Record<Knock, number> = { club: 0.07, land: 0.16, wall: 0.09 }

/** One of them, start to end. force: from 0 to 1. */
export function knock(what: Knock, rate: number, force: number, roll: () => number = Math.random): Float32Array<ArrayBuffer> {
  const n = Math.floor(rate * LASTS[what])
  const out = new Float32Array(n)
  const f = Math.max(0, Math.min(1, force))
  // the body: low, and falling. The grit: noise with its edge taken off
  const [hz, fall, long, body, grit, dull] = ({
    club: [620, 0.35, 0.007, 0.2, 0.55, 3200],
    land: [105, 0.4, 0.034, 0.5, 0.5, 420],
    wall: [240, 0.3, 0.014, 0.35, 0.5, 900],
  } as const)[what]
  const k = 1 - Math.exp((-2 * Math.PI * dull) / rate)
  const loud = (what === 'club' ? 0.16 : 0.08) + f * (what === 'club' ? 0.2 : 0.16)
  let [turn, a, b] = [0, 0, 0]
  for (let i = 0; i < n; i++) {
    const t = i / rate
    a += (roll() * 2 - 1 - a) * k; b += (a - b) * k
    turn += (2 * Math.PI * hz * (1 - fall * Math.min(1, t / long / 3))) / rate
    const edge = Math.min(1, t / (what === 'land' ? 0.004 : 0.0006)) * Math.min(1, (n - 1 - i) / (rate * 0.01))
    out[i] = loud * edge * Math.exp(-t / long) * (Math.sin(turn) * body + b * grit * 3)
  }
  return out
}

/** The least time between two sounds of one ball, and the most of them it ever makes. A ball in a corner touches it a hundred times a second, and nobody wants to hear that. */
export const [GAP, MOST] = [0.18, 5]
/** Whether a ball may be heard now. hard: how fast it hits, in feet a second. */
export function heard(of: { last: number; many: number }, time: number, hard: number) {
  if (hard < 5 || of.many >= MOST || time - of.last < GAP) return false
  of.last = time
  of.many++
  return true
}
