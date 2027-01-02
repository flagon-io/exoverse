/**
 * Moments that play by themselves: a few seconds in which nobody has a key to press, and nothing can go wrong. What is in here knows nothing of a screen:
 * where the eyes are, what is said, what happens when, and what is left of it for whoever skips it. Which ones there are, and why there are
 * so few, is in docs/progression.md. game/moments.ts plays them.
 */
import type { V3 } from '../space/planets'

/** Where somebody stands, with their eyes at x, y, z, and where they look. */
export type Stood = { x: number; y: number; z: number; yaw: number; pitch: number }
/** A spot, for whoever stands where the player did when it began. */
export type Spot = (from: Stood) => V3
export type Moment = {
  /** One of MOMENTS: any other would never play, since the server doesn't know it. */
  id: (typeof MOMENTS)[number]
  seconds: number
  /** Where the eyes are when it begins, and what they look at, for one that begins behind a curtain. Otherwise they are the player's own. */
  starts?: [from: Spot, to: Spot]
  /** When the eyes are where, and what they look at, in the order in which they get there. The first and the last are the player's own, and are not in here (but see `starts`). */
  eyes: [at: number, from: Spot, to: Spot][]
  /** Who says it can be left out: then it is only told. */
  says: [at: number, line: string, who?: string][]
  /** What happens, and when. All of it happens, whatever is passed over. */
  cues: [at: number, what: () => void][]
  /** For the story. It goes out when it begins, so that nothing ever hangs on somebody having watched. */
  tells?: string
  /** Where one stands afterwards, for one that takes the player along. */
  ends?: Spot
  /** Which way one looks then, or at what. */
  faces?: number | Spot
  /** By how much all of it is carried along. */
  rides?: (at: number) => V3
  /** Where one is seen standing meanwhile, with one's feet, and which way one looks. */
  stands?: (at: number) => [x: number, y: number, z: number, facing: number] | null
  /** The one picture for whoever wants nothing to move. */
  still: number
  /** Or a few of them, one after the other, where one picture alone would belie the words: from when on, and what is seen then. */
  stills?: [from: number, shows: number][]
  /** What one holds stays in one's hand, and in view. */
  armed?: boolean
  /** It may play again for as long as the story still waits for it: whoever closed the browser in the middle of it hasn't had it. */
  again?: boolean
  /** How much one sees, in degrees from the top of the picture to the bottom, or null for what one always sees. */
  lens?: (at: number) => number | null
  /** What one can do meanwhile, by which key. Then it can't be skipped: whoever holds Space a moment too long would have decided something. */
  asks?: { of: { code: string; name: string }[]; press: (code: string) => void }
}
/** What the story remembers it by, so that it only plays once. */
export const seenAs = (id: string) => `moment/${id}`
/** All that there are, and what somebody did in the one that asks: whoever adds one adds it here, and `make content` tells the server. */
export const MOMENTS = ['first-door', 'layover', 'own-green', 'crossing', 'channel-twelve', 'lab-wakes', 'your-gun', 'door-greenhouse', 'door-mother', 'door-range', 'door-seat', 'door-dock', 'the-window', 'window-door', 'window-lowered', 'tower-lunch'] as const

/** How long Space is held to skip one, in seconds. */
export const HOLD = 0.5
/** How long somebody holds it, after another moment of holding it or not. */
export const holding = (had: number, down: boolean, seconds: number) => (down ? Math.min(HOLD, had + seconds) : 0)

const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
/** What lies straight ahead of somebody, so far off. */
export const ahead = (s: Stood, far = 12): V3 => [s.x - Math.sin(s.yaw) * Math.cos(s.pitch) * far, s.y + Math.sin(s.pitch) * far, s.z - Math.cos(s.yaw) * Math.cos(s.pitch) * far]
/** Which way to look from one spot to another. */
export function toward(from: V3, to: V3): { yaw: number; pitch: number } {
  const [x, y, z] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
  return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) }
}
/** Turning one's head from where one looks to something, however far around it is: what to look at, and when. */
export function turning(from: number, till: number, to: Spot): Moment['eyes'] {
  const steps = 6
  return Array.from({ length: steps }, (_, i): Moment['eyes'][number] => {
    const u = (i + 1) / steps
    // slow at both ends
    const k = u * u * (3 - 2 * u)
    return [from + (till - from) * u, (s) => [s.x, s.y, s.z], (s) => {
      const eyes: V3 = [s.x, s.y, s.z]
      const w = toward(eyes, to(s))
      const around = Math.atan2(Math.sin(w.yaw - s.yaw), Math.cos(w.yaw - s.yaw))
      return i === steps - 1 ? to(s) : ahead({ ...s, yaw: s.yaw + around * k, pitch: s.pitch + (w.pitch - s.pitch) * k }, 12 + (Math.hypot(...to(s).map((v, j) => v - eyes[j])) - 12) * k)
    }]
  })
}
/** Where one is when it is over. */
export function endOf(m: Moment, from: Stood): Stood {
  const [x, y, z] = m.ends?.(from) ?? [from.x, from.y, from.z]
  if (typeof m.faces === 'function') return { x, y, z, ...toward([x, y, z], m.faces(from)) }
  return { x, y, z, yaw: m.faces ?? from.yaw, pitch: m.faces === undefined ? from.pitch : 0 }
}

/** A smooth way through some numbers at some times. It is quiet at both ends, stays where two are the same, and never goes past any of them. */
export function through(times: readonly number[], values: readonly number[], at: number): number {
  const last = times.length - 1
  if (at <= times[0]) return values[0]
  if (at >= times[last]) return values[last]
  let i = 0
  while (at > times[i + 1]) i++
  const slope = (k: number) => (values[k + 1] - values[k]) / (times[k + 1] - times[k])
  const lean = (k: number) => {
    if (k === 0 || k === last) return 0
    const [a, b] = [slope(k - 1), slope(k)]
    if (a * b <= 0) return 0
    const [g, h] = [times[k] - times[k - 1], times[k + 1] - times[k]]
    return (3 * (g + h)) / ((2 * h + g) / a + (h + 2 * g) / b)
  }
  const long = times[i + 1] - times[i]
  const u = (at - times[i]) / long
  const [uu, uuu] = [u * u, u * u * u]
  return (2 * uuu - 3 * uu + 1) * values[i] + (uuu - 2 * uu + u) * long * lean(i) + (3 * uu - 2 * uuu) * values[i + 1] + (uuu - uu) * long * lean(i + 1)
}

/** Works out once where the eyes go, for whoever stands there. Returns where they are at some time. */
export function eyesOf(m: Moment, from: Stood): (at: number) => { from: V3; to: V3 } {
  const end = endOf(m, from)
  const own = (s: Stood, at: number) => { const by = m.rides?.(at) ?? [0, 0, 0]; const off = (p: V3): V3 => [p[0] - by[0], p[1] - by[1], p[2] - by[2]]; return [off([s.x, s.y, s.z]), off(ahead(s))] as const }
  const all: [number, V3, V3][] = [m.starts ? [0, m.starts[0](from), m.starts[1](from)] : [0, ...own(from, 0)], ...m.eyes.map(([at, a, b]): [number, V3, V3] => [at, a(from), b(from)]), [m.seconds, ...own(end, m.seconds)]]
  const times = all.map(([at]) => at)
  const lists = [1, 2].map((k) => [0, 1, 2].map((i) => all.map((o) => (o[k] as V3)[i])))
  return (at) => {
    const t = Math.max(0, Math.min(m.seconds, at))
    const by = m.rides?.(t) ?? [0, 0, 0]
    const [a, b] = lists.map((l) => plus(l.map((v) => through(times, v, t)) as V3, by))
    return { from: a, to: b }
  }
}

/** What there is to see at some time, for whoever wants nothing to move. */
export const stillAt = (m: Pick<Moment, 'still' | 'stills'>, at: number) => m.stills?.findLast(([from]) => from <= Math.max(0, at))?.[1] ?? m.still

/** How long a line stays, in seconds: as long as it takes to read it. */
export const readFor = (line: string) => Math.max(2.4, line.length * 0.055)
/** What is being said, if anything. */
export function saidAt(m: Pick<Moment, 'says'>, at: number): { line: string; who: string } | null {
  const said = m.says.findLast(([t]) => t <= at)
  return said && at < said[0] + readFor(said[1]) ? { line: said[1], who: said[2] ?? '' } : null
}
/** What happens after one moment and up to another, in its order. The very first has nothing before it. */
export const cuesIn = (m: Pick<Moment, 'cues'>, after: number, upTo: number) => m.cues.filter(([at]) => at > after && at <= upTo).sort((a, b) => a[0] - b[0]).map(([, what]) => what)
/** Whether it may begin: never while something else goes on. */
export const mayBegin = (o: { playing: boolean; talking: boolean; open: boolean; driving: boolean; flying: boolean }) => !o.playing && !o.talking && !o.open && !o.driving && !o.flying
