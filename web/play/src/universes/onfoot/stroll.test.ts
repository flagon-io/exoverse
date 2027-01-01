import * as T from 'three'
import { expect, it, vi } from 'vitest'
import { dice } from '@/rules/base/rough'
import { into, LAP, LONG, LONGS, onLap, type Outline, PARKED, stroll } from './stroll'

/** A page with nothing on it: signs want a canvas to be painted on. */
function blank() {
  const pen: unknown = new Proxy({}, { get: (_, k) => (k === 'measureText' ? (t: string) => ({ width: t.length * 40 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}), set: () => true })
  const canvas = () => ({ width: 1, height: 1, getContext: () => pen, style: {}, addEventListener() {} })
  vi.stubGlobal('document', { createElement: canvas, createElementNS: canvas, body: {}, documentElement: { dataset: {}, style: { setProperty() {} } }, addEventListener() {} })
  vi.stubGlobal('addEventListener', () => {})
  vi.stubGlobal('getComputedStyle', () => ({ fontFamily: 'sans-serif' }))
}
const corners = (o: Outline) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => { const [u, v] = [a * o.long, b * o.wide]; return [o.x + u * Math.sin(o.yaw) + v * Math.cos(o.yaw), o.z + u * Math.cos(o.yaw) - v * Math.sin(o.yaw)] })
/** Whether two outlines lie over each other: no line fits in between. */
function overlap(p: Outline, q: Outline) {
  const [a, b] = [corners(p), corners(q)]
  return [p.yaw, p.yaw + Math.PI / 2, q.yaw, q.yaw + Math.PI / 2].every((t) => {
    const on = (c: number[]) => c[0] * Math.sin(t) + c[1] * Math.cos(t)
    const [u, v] = [a.map(on), b.map(on)]
    return Math.max(...u) > Math.min(...v) && Math.max(...v) > Math.min(...u)
  })
}
const KINDS = ['car', 'van', 'car', 'car'] as const
/** Ten minutes on the street with somebody who wanders about on it, gets in the way, and whistles now and then. */
function watch(seed: number, each: (all: Outline[], me: { x: number; z: number }, t: number) => void) {
  const [roll, walk] = [dice(seed), stroll([...KINDS])]
  let [me, to, t, came] = [{ x: 14, z: -20 }, { x: 14, z: -20 }, 0, 0]
  const far = walk.cars.map(() => 0)
  for (; t < 600; ) {
    const dt = 1 / 60 + roll() * 0.05
    t += dt
    if (roll() < dt / 6) to = { x: (roll() - 0.5) * 34, z: -14 - roll() * 176 }
    if (roll() < dt / 25) walk.call(me.x, me.z)
    const [dx, dz] = [to.x - me.x, to.z - me.z]
    const l = Math.hypot(dx, dz)
    if (l > 1) me = { x: me.x + (dx / l) * 7 * dt, z: me.z + (dz / l) * 7 * dt }
    const [x, z] = walk.push(me.x, me.z, 0, 0.9)
    me = { x, z }
    const was = walk.cars.map((c) => c.at)
    if (walk.tick(dt, me.x, me.z)) came++
    walk.cars.forEach((c, i) => { far[i] += Math.max(0, c.at - was[i]) })
    each(walk.cars.map(walk.shape), me, t)
  }
  return { came, far }
}

it('leaves room for one behind another anywhere on the lap, the turns as well', () => {
  const sized = (at: number, long: number, sits: boolean): Outline => ({ ...onLap(at), wide: 3.8, long: long + (sits ? 1.5 : 0.5) })
  const wrong: string[] = []
  // from as close as they ever get, to all the way around
  for (const long of [LONGS.car, LONGS.van]) for (let at = 0; at < LONG; at += 0.5) for (let gap = long * 2 + 5; gap <= LONG / 2; gap += 0.5) for (const sits of [true, false]) if (overlap(sized(at, long, sits), sized(at + gap, long, !sits))) wrong.push(`${at} and ${gap} on`)
  expect(wrong.slice(0, 5)).toEqual([])
})
it('has no car walk through another one, a parked one or somebody on foot', () => {
  for (const seed of [1, 2, 3]) {
    const wrong = new Set<string>()
    const { came, far } = watch(seed, (all, me, t) => {
      const cars = [...all, ...PARKED]
      cars.forEach((p, i) => cars.slice(i + 1).forEach((q, j) => { if (overlap(p, q)) wrong.add(`${i} and ${i + 1 + j} at ${Math.round(t)} s`) }))
      // somebody who walks into one is put next to it, and one never walks into them by more than a step
      all.forEach((o, i) => { if (into(o, me.x, me.z, 0).deep > 0.3) wrong.add(`${i} over somebody at ${Math.round(t)} s`) })
    })
    expect([...wrong].slice(0, 5), `seed ${seed}`).toEqual([])
    // nor do they get there by all standing still
    expect(came, 'came when called').toBeGreaterThan(4)
    for (const f of far) expect(f).toBeGreaterThan(500)
  }
})
it('keeps them on a road with nothing on it', async () => {
  blank()
  vi.stubGlobal('location', { hostname: 'worlds.localhost' })
  const [{ startTown }, { siteNamed }] = [await import('@/game/places/towns'), await import('@/rules/space/planets')]
  const quiet = new Proxy({}, { get: () => () => {} }) as never
  const town = startTown(new T.Scene(), siteNamed('onfoot')!, { height: () => 0, dark: () => 0 } as never, { go() {}, home() {}, leave() {}, to() {}, sound: quiet, eyes: () => ({ x: 0, y: 5.4, z: 14, yaw: 0 }) as never, who: 1 })!
  // wherever any of them ever is
  const [road, start] = [new Set<string>(), stroll([...KINDS])]
  watch(4, (all) => { for (const o of all) for (const [x, z] of [...corners(o), [o.x, o.z]]) road.add(`${Math.round(x)},${Math.round(z)}`) })
  const spots = [...road].map((k) => k.split(',').map(Number)).filter(([x, z]) => !start.cars.some((c) => into(start.shape(c), x, z, 2).deep))
  expect(spots.length).toBeGreaterThan(400)
  expect(spots.filter(([x, z]) => { const [u, v] = town.push(x, z, 0, 0.1); return Math.hypot(u - x, v - z) > 0.01 }), 'walls').toEqual([])
  expect(spots.filter(([x, z]) => town.things.some((t) => Math.hypot(t.x - x, t.z - z) < t.r)), 'posts').toEqual([])
  expect(town.folk.filter((f) => f.x > -14 && f.x < 14 && f.z < LAP.near + 16 && f.z > LAP.far - 16)).toEqual([])
  town.dispose()
  vi.unstubAllGlobals()
})
