/** Finds the way through a house, over its stairs and through its doors, the way whoever walks there would fit. */
import type { Point } from './plan'
import { type Open, push, support } from '../play/walk'

export type Spot3 = { x: number; y: number; z: number }
const WIDE = 0.62 // half of somebody
const GIVE = 0.5 // how far a spot may be off its place on the grid, to slip through a door
const CLIMB = 1.05
type Node = Spot3 & { i: number; j: number; cost: number; guess: number; by: Node | null }

/** Where one stands next to a spot, or null where there is something in the way. */
function stand(x: number, z: number, y: number, open: Open, give = GIVE): Spot3 | null {
  const p = { x, y, z }
  push(p, open, WIDE)
  push(p, open, WIDE)
  if (Math.hypot(p.x - x, p.z - z) > give) return null
  const q = { ...p }
  push(q, open, WIDE)
  if (Math.hypot(q.x - p.x, q.z - p.z) > 0.08) return null // squeezed from both sides
  const floor = support(p.x, p.z, y)
  return Math.abs(floor - y) <= CLIMB ? { x: p.x, y: floor, z: p.z } : null
}
/** Whether there is room for somebody at a spot, on a floor that is about that high. */
export function room(at: Spot3, open: Open): Spot3 | null {
  for (const up of [0, 1, -1]) { const s = stand(at.x, at.z, at.y + up, open, 0.35); if (s) return s }
  return null
}
/** Whether one gets straight from one spot to another. */
export function straight(a: Spot3, b: Spot3, open: Open): boolean {
  const far = Math.hypot(b.x - a.x, b.z - a.z)
  const n = Math.ceil(far / 0.6)
  let y = a.y
  for (let i = 1; i <= n; i++) {
    const s = stand(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, y, open, 0.12)
    if (!s) return false
    y = s.y
  }
  return Math.abs(y - b.y) < 0.6
}
/** near: how close is close enough. most: how many spots to try before giving up. Stops now and then, for whoever has only a moment. */
export function* seek(from: Spot3, to: Spot3, open: Open, near = 1.3, most = 9000): Generator<undefined, Spot3[] | null> {
  const start: Node = { ...from, i: 0, j: 0, cost: 0, guess: 0, by: null }
  const guess = (p: Spot3) => Math.hypot(p.x - to.x, p.z - to.z) + Math.abs(p.y - to.y) * 1.2
  start.guess = guess(start)
  // a heap, since a house has some thousand spots
  const heap: Node[] = [start]
  const add = (n: Node) => {
    let i = heap.push(n) - 1
    for (let up; i > 0 && heap[(up = (i - 1) >> 1)].guess > n.guess; i = up) heap[i] = heap[up]
    heap[i] = n
  }
  const take = () => {
    const [top, last] = [heap[0], heap.pop()!]
    if (!heap.length) return top
    let i = 0
    for (let k; (k = 2 * i + 1) < heap.length; i = k) {
      if (k + 1 < heap.length && heap[k + 1].guess < heap[k].guess) k++
      if (heap[k].guess >= last.guess) break
      heap[i] = heap[k]
    }
    heap[i] = last
    return top
  }
  // one spot of the grid can be stood on at several heights
  const key = (i: number, j: number, y: number) => `${i} ${j} ${Math.round(y / 2)}`
  const best = new Map<string, number>([[key(0, 0, from.y), 0]])
  let end: Node | null = null
  for (let n = 0; heap.length && n < most; n++) {
    if (n % 8 === 7) yield
    const now = take()
    // close by, and not on the other side of a wall
    if (Math.hypot(now.x - to.x, now.z - to.z) <= near && Math.abs(now.y - to.y) < 1.2 && straight(now, to, open)) { end = now; break }
    if (now.cost > (best.get(key(now.i, now.j, now.y)) ?? Infinity)) continue
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const [i, j] = [now.i + di, now.j + dj]
      const [x, z] = [from.x + i, from.z + j]
      const mid = stand((now.x + x) / 2, (now.z + z) / 2, now.y, open)
      const next = mid && stand(x, z, mid.y, open)
      if (!next) continue
      const cost = now.cost + Math.hypot(next.x - now.x, next.z - now.z) + Math.abs(next.y - now.y) * 0.5
      const k = key(i, j, next.y)
      if (cost >= (best.get(k) ?? Infinity) - 1e-6) continue
      best.set(k, cost)
      add({ ...next, i, j, cost, guess: cost + guess(next), by: now })
    }
  }
  if (!end) return null
  const all: Spot3[] = []
  for (let o: Node | null = end; o; o = o.by) all.unshift({ x: o.x, y: o.y, z: o.z })
  // straight on where one can see the way
  const out = [all[0]]
  for (let i = 0; i < all.length - 1; ) {
    let k = Math.min(all.length - 1, i + 14)
    while (k > i + 1 && !straight(all[i], all[k], open)) k--
    out.push(all[(i = k)])
    yield
  }
  return out
}
/** All of it at once. */
export function path(...of: Parameters<typeof seek>): Spot3[] | null {
  const work = seek(...of)
  for (;;) { const { done, value } = work.next(); if (done) return value }
}
/** The next corner to walk to, once one is where one is. Takes the ones that are behind off the way. */
export function along(way: Spot3[], at: Spot3): Spot3 | null {
  while (way.length > 1 && Math.hypot(way[0].x - at.x, way[0].z - at.z) < 0.45 && Math.abs(way[0].y - at.y) < 1.5) way.shift()
  return way[0] ?? null
}
/** Where on a line of corners one is after some feet, which way that goes, and how long all of it is. */
export function onLine(line: Point[], feet: number): { at: Point; yaw: number; long: number } {
  let left = feet
  let long = 0
  let out: { at: Point; yaw: number } | null = null
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]]
    const l = Math.hypot(c - a, d - b)
    long += l
    if (l < 1e-6 || out) continue
    if (left <= l || i === line.length - 1) { const k = Math.min(1, left / l); out = { at: [a + (c - a) * k, b + (d - b) * k], yaw: Math.atan2(-(c - a), -(d - b)) } }
    left -= l
  }
  return { ...(out ?? { at: line[0] ?? [0, 0], yaw: 0 }), long }
}
