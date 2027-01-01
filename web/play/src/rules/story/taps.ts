/**
 * Taps on thin spots: real places around a home where the world has worn through a little. The places are the same for everybody and
 * the server picks them; what somebody has built there is theirs alone. Nothing runs while nobody looks: what a line has brought home
 * is worked out from the time that has passed. Time is in seconds. The plan behind it is in docs/progression.md.
 */
import { covers, type Load, plus, count } from '../things/goods'
import { past, roomAtHome, type Story, wants } from './story'

export type Thin = 'loud' | 'wet' | 'hot'
export type Level = { cost: Load; /** Seconds for one. */ every: number; holds: number }
export const TAPS: Record<Thin, { name: string; /** What it is for, under the hatch. */ line: string; say: string; gives: 'fiber' | 'goo' | 'crystal'; levels: Level[] }> = {
  loud: { name: 'The loud spot', line: 'A line out', say: 'A hundred and forty-four strands, and one of them is talking', gives: 'fiber', levels: [{ cost: { fiber: 10, rock: 8 }, every: 600, holds: 12 }, { cost: { metal: 14, fiber: 20 }, every: 400, holds: 24 }, { cost: { metal: 24, crystal: 6 }, every: 240, holds: 40 }] },
  wet: { name: 'The wet spot', line: 'Coolant', say: 'Three valves, one gauge, and something that swims past', gives: 'goo', levels: [{ cost: { rock: 16, fiber: 12 }, every: 900, holds: 8 }, { cost: { metal: 16, goo: 6 }, every: 600, holds: 16 }, { cost: { metal: 24, crystal: 8 }, every: 360, holds: 28 }] },
  hot: { name: 'The hot spot', line: 'Power', say: 'Five breakers. They would like to be asked in the right order', gives: 'crystal', levels: [{ cost: { rock: 24, fiber: 8 }, every: 2400, holds: 4 }, { cost: { metal: 20, crystal: 4 }, every: 1600, holds: 8 }, { cost: { metal: 30, crystal: 10 }, every: 1000, holds: 14 }] },
}
export const THIN = Object.keys(TAPS) as Thin[]
/** The number of a spot, which is the same for everybody. */
export const SPOT_ID = /^[0-9a-f]{12}$/
export type Tap = { /** Where it is. */ spot: string; level: number; /** When what it brought was last taken. */ at: number }

/** What the next level takes, or nothing once it can't get any better. */
export const nextLevel = (s: Story, kind: Thin): Level | null => TAPS[kind].levels[s.taps[kind]?.level ?? 0] ?? null
/** How much of its line has come home by now. */
export function brought(s: Story, kind: Thin, now: number): number {
  const t = s.taps[kind]
  const l = t && TAPS[kind].levels[t.level - 1]
  return l ? Math.min(l.holds, Math.floor(Math.max(0, now - t.at) / l.every)) : 0
}
/** Puts a tap on a spot while the story asks for it, or makes the one that is there better. There is one of each kind: whoever has moved takes theirs along to the new neighborhood as it is. */
export function tap(s: Story, kind: Thin, spot: string, now: number): Story | null {
  const there = s.taps[kind]
  if (there && there.spot !== spot) return { ...s, taps: { ...s.taps, [kind]: { ...there, spot } } }
  const [old, l] = [there, nextLevel(s, kind)]
  if (!l || (!old && !wants(s, `tap:${kind}`) && !past(s, kind)) || !covers(s.goods, l.cost)) return null
  // what is on its way is not lost over it. A first one has had a little time to fill already
  const had = old ? brought(s, kind, now) : Math.ceil(l.holds / 2)
  return { ...s, goods: plus(s.goods, l.cost, -1), taps: { ...s.taps, [kind]: { spot, level: (old?.level ?? 0) + 1, at: now - Math.min(had, l.holds) * l.every } } }
}
/** Takes all that the lines have brought, as far as there is room in the bins at home. */
export function drain(s: Story, now: number): { story: Story; got: Load } | null {
  const taps = { ...s.taps }
  let got: Load = {}
  let room = roomAtHome(s) - count(s.stash)
  for (const kind of THIN) {
    const t = taps[kind]
    const has = brought(s, kind, now)
    const many = Math.min(has, Math.max(0, room))
    if (!t || !many) continue
    const { every, holds } = TAPS[kind].levels[t.level - 1]
    room -= many
    got = plus(got, { [TAPS[kind].gives]: many })
    // a full one has stood still for a while, any other goes on where it was
    taps[kind] = { ...t, at: has === holds ? now - (has - many) * every : t.at + many * every }
  }
  return count(got) ? { story: { ...s, taps, stash: plus(s.stash, got) }, got } : null
}
