/**
 * A way on foot to one's front door, for whoever brings something: over the ground as it really is, around fences, hedges, cars and the house, and through
 * a gate if there is no way around. It is looked for from the door outward, a little at a time, so that it also says how far each spot is from the door.
 * Nothing here knows what stands there: `stand` answers how high one's feet are at a spot, or null where nobody could be.
 */
import type { Point } from './plan'

/** A spot on the way: from the door, in feet, how high, how far it is to walk, and where one goes on from there. */
export type Spot = { u: number; v: number; y: number; far: number; to: Spot | null }
export type Stand = (u: number, v: number, was: number) => number | null
/** How far two spots are from each other, in feet. */
export const PACE = 1.5
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const

/** Every spot that somebody gets to from there, the nearest first. price: what a foot costs there, 1 where one likes to walk. far: how long a walk may get. Stops now and then, for whoever has something else to do, with what it has found until then. */
export function* spread(y: number, stand: Stand, price: (u: number, v: number) => number, far = 100): Generator<Spot[], Spot[], void> {
  const best = new Map<string, number>()
  const done = new Set<string>()
  const out: Spot[] = []
  type Next = Spot & { i: number; j: number; cost: number }
  const heap: Next[] = [{ u: 0, v: 0, y, far: 0, to: null, i: 0, j: 0, cost: 0 }]
  const put = (n: Next) => {
    let k = heap.push(n) - 1
    while (k > 0) { const up = (k - 1) >> 1; if (heap[up].cost <= n.cost) break; heap[k] = heap[up]; k = up }
    heap[k] = n
  }
  const take = () => {
    const [top, last] = [heap[0], heap.pop()!]
    if (!heap.length) return top
    let k = 0
    for (;;) {
      let next = 2 * k + 1
      if (next >= heap.length) break
      if (next + 1 < heap.length && heap[next + 1].cost < heap[next].cost) next++
      if (heap[next].cost >= last.cost) break
      heap[k] = heap[next]
      k = next
    }
    heap[k] = last
    return top
  }
  while (heap.length) {
    const p = take()
    const name = `${p.i} ${p.j}`
    if (done.has(name)) continue
    done.add(name)
    out.push(p)
    for (const [a, b] of AROUND) {
      const [i, j] = [p.i + a, p.j + b]
      const key = `${i} ${j}`
      if (done.has(key)) continue
      const long = Math.hypot(a, b) * PACE
      if (p.far + long > far) continue
      const [u, v] = [i * PACE, j * PACE]
      const cost = p.cost + long * price(u, v)
      if (cost >= (best.get(key) ?? Infinity)) continue
      const up = stand(u, v, p.y)
      // and nothing thin in between, such as a fence
      if (up === null || stand((u + p.u) / 2, (v + p.v) / 2, p.y) === null) continue
      best.set(key, cost)
      put({ u, v, y: up, far: p.far + long, to: p, i, j, cost })
    }
    yield out
  }
  return out
}
/** The way from a spot to the door, without the corners of the squares it was found by. */
export function wayFrom(spot: Spot, stand: Stand): Spot[] {
  const all: Spot[] = []
  for (let p: Spot | null = spot; p; p = p.to) all.push(p)
  /** Whether one can go straight from one to the other. */
  const straight = (a: Spot, b: Spot) => {
    const n = Math.ceil(Math.hypot(b.u - a.u, b.v - a.v) / 0.7)
    let y = b.y
    // from the door outward, as it was found
    for (let k = 1; k <= n; k++) { const up = stand(b.u + ((a.u - b.u) * k) / n, b.v + ((a.v - b.v) * k) / n, y); if (up === null) return false; y = up }
    return Math.abs(y - a.y) < 0.6
  }
  const out = [all[0]]
  for (let i = 0; i < all.length - 1;) {
    let next = i + 1
    for (let k = Math.min(all.length - 1, i + 9); k > next; k--) if (straight(all[i], all[k])) { next = k; break }
    out.push(all[(i = next)])
  }
  return out
}
export const longOf = (way: { u: number; v: number }[]) => way.slice(1).reduce((n, p, i) => n + Math.hypot(p.u - way[i].u, p.v - way[i].v), 0)

// ---------- when ----------
/** Feet a second: as he likes to walk, and as fast as he ever does. */
export const [STROLL, HURRY] = [4.6, 6.8]
/** How many boxes one can carry in one go, and how long he waits for the next one before he sets off, in seconds. */
export const [LOAD, WAITS] = [4, 12]
/** What he takes along now: how many, and when the last of it has arrived. dues: of whatever isn't at the door yet, in seconds. room: how many still fit on the pile he adds to. */
export function trip(dues: number[], room = LOAD): { many: number; due: number } | null {
  const all = dues.toSorted((a, b) => a - b)
  const some = all.filter((d, i) => i < Math.min(LOAD, room) && d <= all[0] + WAITS)
  return some.length ? { many: some.length, due: some.at(-1)! } : null
}
/** How fast he has to be to get that far in so many seconds. */
export const paceFor = (feet: number, seconds: number) => Math.min(HURRY, Math.max(STROLL * 0.75, seconds > 0 ? feet / seconds : HURRY))

/** Where the boxes of a pile stand: to the side, up, to the front, and how crooked. Four on top of each other, and then the next ones beside them. */
export const PILE = Array.from({ length: 8 }, (_, i): [number, number, number, number] => [Math.floor(i / LOAD) * 1.8 + [0, 0.06, -0.05, 0.04][i % LOAD], (i % LOAD) * 1.21, [0, -0.04, 0.05, 0][i % LOAD], [0.08, -0.07, 0.12, -0.04][i % LOAD]])
export const spotOf = (i: number): Point => [PILE[i][0], PILE[i][2]]
