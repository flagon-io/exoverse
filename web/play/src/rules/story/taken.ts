/**
 * The night they come for Tilda, as one sees it from one's own window: three pieces that play one after the other, and between the first and the last
 * one has a few seconds to do something, or not to. Nothing that one does saves her, and she says so herself. What was done is remembered
 * (`chosen`), since she will bring it up. Rules only: game/work/taken.ts has the vans and the people, and docs/progression.md says what it is for.
 */
import type { V3 } from '../space/planets'
import type { Point } from '../home/plan'
import { type Moment, readFor, seenAs, type Spot, turning } from './moments'

export type Choice = 'door' | 'lowered' | 'still'
/** What the story remembers. Whoever did nothing has nothing remembered of them. */
export const CHOSEN = { door: seenAs('window-door'), lowered: seenAs('window-lowered') } as const
/** What somebody did that night. */
export const chosen = (s: { lore: Record<string, number> }): Choice => (s.lore[CHOSEN.door] ? 'door' : s.lore[CHOSEN.lowered] ? 'lowered' : 'still')

/** How long one has, in seconds. */
export const WAITS = 14
/** Feet a second: with somebody who is explaining something, and by herself. */
export const [LED, ALONE] = [4.4, 5.4]
const most = (far: number, pace: number, least: number, long: number) => Math.max(least, Math.min(long, far / pace))

/** Degrees from the top of the picture to the bottom, so that whoever stands that far off is about a fourth of it. */
export const lensFor = (far: number) => Math.max(14, Math.min(50, (2 * Math.atan(12.5 / Math.max(10, far)) * 180) / Math.PI))

/** pane: where the eyes are once one leans toward the glass. gap: between the two vans. fence: where her hat is going to hang. */
export type Stage = { pane: V3; gap: V3; fence: V3; /** Feet that they have to walk before they are there. */ from: number }
const on = (p: V3, up = 0): Spot => () => [p[0], p[1] + up, p[2]]
const apart = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[2] - b[2])
const lens = (s: Stage) => lensFor(Math.hypot(...s.pane.map((v, i) => v - s.gap[i])))

/** How many seconds it takes her from the gap to the fence, and back again. */
export const walksFor = (s: Stage) => most(apart(s.gap, s.fence), ALONE, 2, 8)

/** One wakes up, and there is a light where there shouldn't be one. */
export function wakes(s: Stage, does: { walks: () => void; stops: () => void; sees: () => void; over: () => void }): Moment {
  const there = 4 + most(s.from, LED, 4, 9)
  return {
    id: 'the-window', again: true, seconds: there + 3.4, still: there,
    eyes: [...turning(1.6, 3, on(s.gap, 3)), [4.6, on(s.pane), on(s.gap, 3)], [there + 3.39, on(s.pane), on(s.gap, 3)]],
    lens: (at) => (at < 3.4 ? null : lens(s)),
    says: [[1.2, 'There is a light in your street. It isn’t the streetlight.'], [4.6, 'No, under the arm. Like a loaf of bread. It doesn’t like to be pointed.', 'Tilda'], [there + 0.6, 'She looks up once, along the houses. She has found your window, and you in it.']],
    cues: [[1, does.walks], [there, does.stops], [there + 0.8, does.sees], [there + 3.4, does.over]],
  }
}
/** What one can do, and by which key. Everything else, and nothing at all, is the third one. */
export const ASKS = [{ code: 'KeyE', name: 'Open a door in front of her' }, { code: 'KeyQ', name: 'Lower it' }] as const
/** She looks up, and yours is loaded. */
export function waits(s: Stage, chose: (what: Choice) => void): Moment {
  return {
    id: 'the-window', again: true, seconds: WAITS, still: 1, armed: true, starts: [on(s.pane), on(s.gap, 3)], eyes: [[WAITS - 0.01, on(s.pane), on(s.gap, 3)]], lens: () => lens(s),
    says: [[0.2, 'Yours is loaded, and it goes home from anywhere. Between two of the vans is a gap, just as wide as she is.']],
    cues: [[WAITS, () => chose('still')]],
    asks: { of: ASKS.map((a) => ({ ...a })), press: (code) => chose(code === 'KeyE' ? 'door' : 'lowered') },
  }
}
export type Does = { opens: () => void; leans: () => void; aside: () => void; knocks: () => void; hands: () => void; nods: () => void; shakes: () => void; /** She goes to the fence. */ fence: () => void; hangs: () => void; /** And to the van. */ leaves: () => void; gone: () => void; coughs: () => void; starts: () => void; over: () => void }
/** What comes of it. What is the same for everybody comes after what is not. */
export function follows(s: Stage, what: Choice, does: Does): Moment {
  const [says, cues]: [Moment['says'], Moment['cues']] = [[], []]
  let t = 0
  const say = (line: string, who?: string) => { says.push([t, line, who]); t += readFor(line) + 0.3 }
  const does_ = (f: () => void, after = 0) => { cues.push([Math.max(0.01, t), f]); t += after }
  if (what === 'door') {
    does_(does.opens, 1.3)
    say('Your kitchen is on the other side, with the light on.')
    does_(does.leans, 0.4)
    say('For a second you think that she’s coming.')
    does_(does.aside, 2.2)
  } else if (what === 'lowered') {
    t += 0.5
    say('You take it down from the glass. She has seen that too.')
    does_(does.nods, 1.6)
  } else {
    t += 0.3
    say('You stand there. So does she, for as long as they let her.')
  }
  does_(does.knocks, 0.9)
  say('There. That’s what I was trying to tell you.', 'Tilda')
  does_(does.hands, 0.4)
  say('The one with the notebook takes it off her, very carefully. Neither of them looks up.')
  does_(does.shakes, 0.3)
  // whoever lowered it knows already
  say(what === 'lowered' ? 'She does, once more.' : 'She does. She shakes her head. It is so small that it could have been the cold.')
  const fence = t
  const far = walksFor(s)
  does_(does.fence, far)
  does_(does.hangs, 0.2)
  say('Then she takes off her hat, hangs it on your fence, and straightens it.')
  const back = t
  does_(does.leaves, far)
  does_(does.gone, 0.5)
  does_(does.coughs, 0.6)
  say('The van doesn’t start. She tells them what it is.')
  does_(does.starts, 5)
  const end = t
  does_(does.over)
  const [street, hat] = [on(s.gap, 3), on(s.fence, 3.6)]
  return {
    id: 'the-window', again: true, seconds: end, still: 1, starts: [on(s.pane), street],
    eyes: [[fence, on(s.pane), street], [fence + far, on(s.pane), hat], [back, on(s.pane), hat], [back + far, on(s.pane), street], [end - 0.01, on(s.pane), street]],
    lens: (at) => (at > fence && at < back + far * 0.5 ? lensFor(Math.hypot(...s.pane.map((v, i) => v - s.fence[i]))) : lens(s)),
    says, cues,
  }
}

/** A pane of glass that somebody could look out of: its middle, its lower and upper edge, how wide it is, and the way it faces, both ways. */
export type Pane = { at: Point; low: number; high: number; wide: number; out: Point }
export type Lookout = { /** Where one stands, on the floor. */ stand: V3; /** Where the eyes are, leaning toward the glass. */ pane: V3 }
/**
 * Where at home one sees best what happens in the street. to: what is to be seen. floor: what one would stand on at a spot, or null if nobody can.
 * free: whether nothing is between two spots outside. From upstairs, if there is one, and straight ahead rather than out of the corner of one's eye.
 */
export function lookout(panes: readonly Pane[], to: readonly V3[], tall: number, floor: (x: number, y: number, z: number) => number | null, free: (from: V3, to: V3) => boolean): Lookout | null {
  let best: (Lookout & { good: number }) | null = null
  for (const p of panes) {
    if (p.wide < 1.4 || p.high - p.low < 1.6) continue
    for (const side of [1, -1]) {
      const [u, v] = [p.out[0] * side, p.out[1] * side]
      const [dx, dz] = [to[0][0] - p.at[0], to[0][2] - p.at[1]]
      const far = Math.hypot(dx, dz) || 1
      const ahead = (dx * u + dz * v) / far
      if (ahead < 0.35) continue
      for (const back of [1.7, 2.4, 3.2]) {
        const [x, z] = [p.at[0] - u * back, p.at[1] - v * back]
        const y = floor(x, p.low, z)
        if (y === null) continue
        // one bends down a little, or stands on one's toes
        const up = Math.max(p.low + 0.5, Math.min(p.high - 0.5, y + tall))
        if (Math.abs(up - y - tall) > 1.4) continue
        const pane: V3 = [p.at[0] + u * 0.45, up, p.at[1] + v * 0.45]
        const seen = to.filter((o) => free([pane[0] + u * 0.6, up, pane[2] + v * 0.6], o)).length
        const good = (seen / to.length) * 10 + ahead * 2 + Math.min(12, y) * 0.25 - back * 0.1
        if (seen && (!best || good > best.good)) best = { stand: [x, y, z], pane, good }
        break
      }
    }
  }
  return best && { stand: best.stand, pane: best.pane }
}
