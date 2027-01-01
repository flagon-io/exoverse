/** How much is drawn of others when many of them stand around: all there is of the closest, a simpler figure of the rest, and nothing of whoever nobody could make out. */
export type Much = 'all' | 'less' | 'none'
/** One of them. far: feet from the eyes. was: how they are drawn now. first: whatever the distance, this one is needed in full. mine: a friend, a housemate or whoever shares one's ship, who is never left out for a stranger. */
export type Around = { id: string; far: number; was?: Much; first?: boolean; mine?: boolean }
/** all and less: how many there are of each at most. near and seen: from how many feet on nobody is drawn in full, and nobody at all. */
export type Limits = { all: number; less: number; near: number; seen: number }
export type Crowd = { people: Limits; ships: Limits; /** How many names are over their heads: more would only cover each other. */ names: number }
export const CROWD: Crowd = { people: { all: 12, less: 120, near: 150, seen: 2000 }, ships: { all: 6, less: 80, near: 1200, seen: 5000 }, names: 30 }
/** And on a small computer. */
export const FEWER: Crowd = { people: { all: 5, less: 50, near: 90, seen: 1500 }, ships: { all: 2, less: 30, near: 600, seen: 5000 }, names: 15 }

/** The same with fewer strangers, for a computer that can't keep up. share: from 0 to 1. */
export function thinned({ people, ships, names }: Crowd, share: number): Crowd {
  const some = (n: number) => Math.max(1, Math.round(n * share))
  const of = (l: Limits) => ({ ...l, all: some(l.all), less: some(l.less) })
  return { people: of(people), ships: of(ships), names: some(names) }
}

/** One's own people count as this much closer than they are. */
const MINE = 0.5
/** Whoever is drawn in some way counts as closer than they are, so that two who stand side by side don't take turns. */
const STAYS: Record<Much, number> = { all: 0.75, less: 0.9, none: 1 }
/** Who is drawn how, the closest first. */
export function crowd(around: readonly Around[], { all, less, near, seen }: Limits): Map<string, Much> {
  const list = around.map((a) => ({ id: a.id, first: !!a.first, mine: !!a.mine, real: a.far, far: a.far * STAYS[a.was ?? 'none'] * (a.mine ? MINE : 1) })).sort((a, b) => +b.first - +a.first || a.far - b.far)
  const out = new Map<string, Much>()
  let [full, simple] = [0, 0]
  for (const a of list) {
    const how: Much = a.first || (full < all && a.far <= near) ? 'all' : (a.mine ? a.real : a.far) <= seen && (a.mine || simple < less) ? 'less' : 'none'
    if (how === 'all') full++
    if (how === 'less' && !a.mine) simple++
    out.set(a.id, how)
  }
  return out
}
