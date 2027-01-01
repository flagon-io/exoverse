/** What a face does: a few expressions, whose is whose, and how one turns into the next. It knows nothing about how eyes and mouths are drawn, or how many of them there are. */
import { dice } from '../base/rough'

/** What everybody can look like. Left always comes first, from where they look. */
export type Feeling = 'neutral' | 'happy' | 'bored' | 'suspicious' | 'annoyed' | 'surprised' | 'worried' | 'smug' | 'tired' | 'curious' | 'busy'
type Pair = [left: number, right: number]
export type Face = {
  /** How much of each eye the upper and the lower lid cover, and how far the upper one falls towards the nose. */
  lids: Pair; low: Pair; slant: Pair
  /** How far up the end of each brow is that is near the nose, and the other one, by how high an eye is. */
  inner: Pair; outer: Pair
  /** How large the dots in the eyes are. */
  dot: number
  /** The mouth: up at its ends or down, higher on one side, how much it wobbles, how wide it is and how far open, and whether it shows its teeth. */
  smile: number; skew: number; wave: number; wide: number; open: number; teeth: number
  /** The head: to one side, and with the chin up. */
  tilt: number; chin: number
  /** Where it looks if nobody is there, across and up. */
  aside: Pair
}
const face = (f: Partial<Face>): Face => ({ lids: [0.12, 0.15], low: [0.05, 0.04], slant: [0, 0], inner: [0, 0], outer: [0, 0], dot: 1, smile: 0, skew: 0.12, wave: 0.12, wide: 1, open: 0, teeth: 0, tilt: 0, chin: 0, aside: [0, 0], ...f })
/** Larger than life, since they have to be read from across a street. */
export const FACES: Record<Feeling, Face> = {
  neutral: face({ inner: [-0.04, 0.02], outer: [0.05, 0.09], smile: 0.12 }),
  happy: face({ lids: [0.1, 0.14], low: [0.3, 0.26], inner: [0.12, 0.16], outer: [0.08, 0.1], smile: 1, skew: 0.14, wave: 0, wide: 1.1, open: 0.2, teeth: 1, chin: 0.05, tilt: 0.03 }),
  bored: face({ lids: [0.5, 0.54], inner: [-0.05, -0.02], outer: [-0.03, 0], dot: 0.95, smile: -0.2, wave: 0, wide: 0.85, tilt: 0.12, chin: 0.02, aside: [0.22, 0.02] }),
  suspicious: face({ lids: [0.3, 0.06], low: [0.32, 0.12], slant: [0.3, 0.1], inner: [-0.2, 0.2], outer: [0, 0.24], dot: 0.85, smile: -0.25, skew: -0.3, wave: 0, wide: 0.75, tilt: -0.1, chin: -0.02, aside: [0.14, 0] }),
  annoyed: face({ lids: [0.2, 0.24], low: [0.08, 0.12], slant: [0.7, 0.6], inner: [-0.32, -0.28], outer: [0.16, 0.2], dot: 0.9, smile: -0.9, skew: 0.05, wave: 0, chin: -0.04 }),
  surprised: face({ lids: [0, 0], inner: [0.34, 0.4], outer: [0.26, 0.3], dot: 0.65, smile: -0.1, wave: 0, wide: 0.5, open: 0.8, chin: 0.05 }),
  worried: face({ lids: [0.08, 0.12], slant: [-0.6, -0.5], inner: [0.36, 0.3], outer: [-0.12, -0.14], dot: 0.75, smile: -0.45, wave: 1, wide: 0.9, tilt: 0.07, chin: -0.05 }),
  smug: face({ lids: [0.24, 0.08], low: [0.22, 0.24], slant: [0.12, 0], inner: [-0.12, 0.26], outer: [0, 0.3], smile: 0.55, skew: 0.5, wave: 0, chin: 0.08, tilt: -0.05 }),
  tired: face({ lids: [0.6, 0.5], low: [0.1, 0.06], slant: [-0.4, -0.45], inner: [0.1, 0.06], outer: [-0.16, -0.18], smile: -0.4, wave: 0.6, wide: 0.9, chin: -0.08, tilt: 0.05 }),
  curious: face({ lids: [0.1, 0.03], low: [0.1, 0.04], inner: [-0.02, 0.24], outer: [0.08, 0.34], dot: 1.05, smile: 0.45, skew: 0.3, wave: 0, tilt: 0.09, chin: 0.03 }),
  busy: face({ lids: [0.12, 0.14], low: [0.16, 0.14], slant: [0.25, 0.2], inner: [-0.16, -0.12], outer: [0.12, 0.16], smile: 0.05, skew: 0.45, wave: 0, wide: 0.7, chin: -0.03, aside: [0.12, 0.05] }),
}
export const FEELINGS = Object.keys(FACES) as Feeling[]
/** What people look like with nothing going on. Nobody walks down a street surprised, and only one in ten has eyes that are half shut: more of them, and the whole street looks as if it had smoked something. */
const RESTING: Feeling[] = ['neutral', 'neutral', 'neutral', 'neutral', 'curious', 'curious', 'curious', 'busy', 'busy', 'busy', 'happy', 'happy', 'happy', 'suspicious', 'suspicious', 'annoyed', 'smug', 'worried', 'bored', 'tired']
/** The face somebody has if nobody asks anything of them. The same one, always. */
export function restingFace(id: string | number): Feeling {
  const roll = dice([...`${id}`].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7))
  roll()
  return RESTING[Math.floor(roll() * RESTING.length)]
}
/** A bit of the way from one face to the other. */
export function blend(from: Face, to: Face, k: number): Face {
  const mix = (a: number, b: number) => a + (b - a) * k
  return Object.fromEntries(Object.entries(from).map(([n, a]) => { const b = to[n as keyof Face]; return [n, typeof a === 'number' ? mix(a, b as number) : a.map((v, i) => mix(v, (b as Pair)[i]))] })) as Face
}
/** What its lids do on a creature that has heavier ones than others: a face opens or closes them from there. Awake, half of what they are is enough. */
export const lidOf = (heavy: number, now: number) => { const [usual, own] = [FACES.neutral.lids[0], heavy / 2]; return now <= usual ? (own * now) / usual : own + ((1 - own) * (now - usual)) / (1 - usual) }

/** What is to be seen of it right now. */
export type Shown = Face & { /** From 0 to 1 while it blinks. */ shut: number; /** Where it looks, from -1 to 1. */ look: Pair; /** How far its mouth is open to talk. */ say: number }
export type Temper = {
  now: Shown
  /** Looks like that for a while, and then as always again. Without a time it stays that way. */
  feel: (what: Feeling, seconds?: number) => void
  /** Looks at something, across and up from -1 to 1, or again at whatever there is. */
  look: (at: Pair | null) => void
  /** Says whether anything about it has changed. */
  tick: (seconds: number, talking: boolean) => boolean
}
const near = (a: number, b: number, fast: number, seconds: number) => a + (b - a) * (1 - Math.exp(-fast * seconds))
/** Somebody's face over time. start: where in their day they are, so that no two blink together. own: what is different about theirs. slow: how many times as long everything takes them, for whoever is large. */
export function temper(rest: Feeling, start: number, own?: Partial<Face>, slow = 1): Temper {
  const turn = dice(Math.floor(start * 997))
  let [usual, left, passing]: [Feeling, number, Feeling | null] = [rest, 0, null]
  let [time, blink, eyed]: [number, number, Pair | null] = [start, turn() * 4, null]
  let [glance, beat, heard, still]: [Pair, number, boolean, number] = [[0, 0], 1 + turn() * 2, false, 1]
  // whoever has a face of their own has it whatever they feel, but most of all when they feel as usual
  const always = own && { ...FACES[rest], ...own }
  const faceOf = (f: Feeling) => (always && f === rest ? always : FACES[f])
  let feels = faceOf(rest)
  const now: Shown = { ...feels, shut: 0, look: [0, 0], say: 0 }
  return {
    now,
    feel(what, seconds) { if (seconds === undefined) [usual, passing] = [what, null]; else [passing, left] = [what, seconds] },
    look(at) { eyed = at },
    tick(spent, talking) {
      const seconds = spent / slow
      time += seconds
      // whoever is spoken to looks up for a moment
      if (talking && !heard && !passing) [passing, left] = ['surprised', 0.35]
      heard = talking
      if (passing && (left -= seconds) <= 0) passing = null
      const to = faceOf(passing ?? usual)
      const gap = Object.entries(to).reduce((n, [k, v]) => { const a = feels[k as keyof Face]; return Math.max(n, typeof v === 'number' ? Math.abs(v - (a as number)) : Math.max(Math.abs(v[0] - (a as Pair)[0]), Math.abs(v[1] - (a as Pair)[1]))) }, 0)
      if (gap) feels = gap < 0.004 ? to : blend(feels, to, 1 - Math.exp(-9 * seconds))
      const before = [now.shut, now.look[0], now.look[1], now.say]
      if ((blink -= seconds) < -0.18) blink = 1.6 + turn() * 4.2
      const shut = blink < 0 ? Math.sin((Math.min(0.18, -blink) / 0.18) * Math.PI) : 0
      if ((beat -= seconds) < 0) {
        beat = 0.9 + turn() * 2.4
        // most of the time they look at whoever is in front of them, and now and then at something better
        const away = !talking && turn() > 0.55
        glance = away ? [(turn() - 0.5) * 1.8, (turn() - 0.6) * 1.1] : [0, 0]
      }
      const at = eyed ?? (talking ? [0, 0] : [glance[0] + feels.aside[0] * 2, glance[1] + feels.aside[1] * 2])
      const look = at.map((v, i) => { const q = near(now.look[i], Math.max(-1, Math.min(1, v)), 20, seconds); return Math.abs(q - v) < 0.004 ? v : q }) as Pair
      const loud = talking ? 0.12 + 0.88 * Math.abs(Math.sin(time * 8.3) * Math.sin(time * 5.1 + 1)) : 0
      const say = !loud && now.say < 0.01 ? 0 : near(now.say, loud, 26, seconds)
      Object.assign(now, feels, { shut, look, say })
      const moves = !!gap || !!still || before.some((v, i) => v !== [shut, look[0], look[1], say][i])
      still = 0
      return moves
    },
  }
}
