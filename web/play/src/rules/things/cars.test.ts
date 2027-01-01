import { expect, it } from 'vitest'
import { archOf, type Look, trackOf, TURNS } from './bodies'
import { bodyOf, fits, LOOKS_OF, onWheels } from './cars'
import type { Part } from '../home/furniture'
import { type Ride, RIDES, type Street, STREET } from './vehicles'

type Name = Ride | Street
/** What things of each class measure in real life, in feet: length, width without mirrors, height, axle to axle, and a wheel from the road to its top. */
const CLASS: Record<Name, [d: [number, number], w: [number, number], h: [number, number], base: [number, number], wheel: [number, number]]> = {
  car: [[14.6, 16.2], [5.8, 6.3], [4.6, 4.95], [8.8, 9.6], [2, 2.3]],
  perennial: [[14.3, 15.6], [5.5, 5.9], [4.6, 4.9], [8.4, 9], [1.9, 2.15]],
  detour: [[15.6, 16.6], [5.9, 6.3], [4.5, 4.85], [9.2, 9.9], [2.1, 2.35]],
  sport: [[13.8, 15.5], [6.1, 6.7], [3.7, 4.3], [8, 9], [2.1, 2.4]],
  van: [[18, 20], [6.6, 6.9], [8, 9.1], [11, 12.4], [2.2, 2.45]],
  monster: [[17, 20], [10, 12.6], [10, 12.5], [10.5, 12], [5.4, 5.6]],
  cart: [[7.6, 8.6], [3.8, 4.2], [5.7, 6.2], [5.4, 5.6], [1.45, 1.6]],
  fuse: [[6.5, 7.1], [2.3, 2.8], [3.4, 3.9], [4.5, 4.9], [1.9, 2.1]],
  sunday: [[7.1, 8], [2.6, 3.2], [3.5, 4], [5, 5.6], [2, 2.2]],
  moto: [[6.8, 7.4], [2.4, 3], [3.7, 4.3], [4.7, 5.1], [2, 2.3]],
  hatch: [[13.4, 14.6], [5.8, 6], [4.7, 5], [8.5, 8.8], [2, 2.2]],
  sedan: [[14.6, 16.2], [5.8, 6.3], [4.6, 4.95], [8.8, 9.6], [2, 2.3]],
  wagon: [[15.2, 16.4], [5.9, 6.2], [4.75, 5.1], [9, 9.6], [2.05, 2.3]],
  crossover: [[14.5, 15.6], [6, 6.3], [5.3, 5.7], [8.6, 9], [2.25, 2.45]],
  family: [[15.8, 17], [6.3, 6.7], [5.7, 6.1], [9.3, 10], [2.45, 2.7]],
  pickup: [[17, 18.6], [6.1, 6.5], [5.8, 6.1], [10.4, 11.2], [2.5, 2.75]],
  shuttle: [[18, 20], [6.6, 6.9], [8, 9.1], [11, 12.4], [2.2, 2.45]],
}
const specOf = (n: Name) => STREET[n as Street] ?? RIDES[n as Ride]
const drawn = (n: Name, far = false) => { const [w, d, h] = specOf(n).size; return onWheels(n in STREET ? 'car' : n, w, h, d, far) }
const NAMES = Object.keys(CLASS) as Name[]
const BODIES = Object.entries(LOOKS_OF) as [Name, Look][]
/** How large all of it is together: mirrors stick out, and nobody counts them. */
const box = (all: Part[]) => (['x', 'y', 'z'] as const).map((k): [number, number] => [Math.min(...all.map((p) => p[k][0])), Math.max(...all.map((p) => p[k][1]))])
const close = (a: number, b: number, by: number) => expect(Math.abs(a - b), `${a.toFixed(2)} and ${b.toFixed(2)}`).toBeLessThanOrEqual(by)
/** What size a face is. */
const area = (f: [number, number, number][]) => { const n = [0, 0, 0]; f.forEach((a, i) => { const b = f[(i + 1) % f.length]; n[0] += a[1] * b[2] - a[2] * b[1]; n[1] += a[2] * b[0] - a[0] * b[2]; n[2] += a[0] * b[1] - a[1] * b[0] }); return Math.hypot(...n) / 2 }
const triangles = (all: Part[]) => all.reduce((n, p) => n + (p.form === 'mesh' ? p.faces!.reduce((s, f) => s + f.length - 2, 0) : p.form === 'box' ? 12 : 0), 0)

it('covers everything there is', () => expect(new Set(NAMES)).toEqual(new Set([...Object.keys(RIDES), ...Object.keys(STREET)])))
it.each(NAMES)('%s is as large as what it is', (n) => {
  const s = specOf(n)
  const [w, d, h] = s.size
  ;[d, w, h, s.base, s.wheel * 2].forEach((v, i) => { const [low, high] = CLASS[n][i]; expect(v, ['length', 'width', 'height', 'axles', 'wheels'][i]).toBeGreaterThanOrEqual(low); expect(v).toBeLessThanOrEqual(high) })
  // and is drawn that large
  const [, y, z] = box(drawn(n))
  close(z[1] - z[0], d, 0.26)
  close(y[1], h, 0.3)
  close(y[0], 0, 0.06)
})
it.each(BODIES)('%s has glass all around, in front and behind', (n, look) => {
  for (const far of [false, true]) {
    const all = drawn(n, far)
    const glass = (which: Part['glass']) => all.filter((p) => p.glass === which).flatMap((p) => p.faces!)
    expect(glass('front').reduce((s, f) => s + area(f), 0), 'windshield').toBeGreaterThan(5)
    expect(glass('back').reduce((s, f) => s + area(f), 0), 'behind').toBeGreaterThan(3.5)
    for (const k of [-1, 1]) expect(glass('side').filter((f) => f.every((c) => c[0] * k > 0)).reduce((s, f) => s + area(f), 0), 'a side').toBeGreaterThan(2)
    expect(look.side.filter(([what]) => what === 'pane').length).toBeGreaterThanOrEqual(look.doors.length > 2 ? 2 : 1)
  }
})
it('a van has windows in its doors, and one for passengers has a row of them', () => {
  expect(LOOKS_OF.van.side.filter(([w]) => w === 'pane')).toHaveLength(2)
  expect(LOOKS_OF.van.split).toBe(true)
  expect(LOOKS_OF.shuttle.side.filter(([w]) => w === 'pane').length).toBeGreaterThanOrEqual(4)
})
it.each(NAMES)('%s stands on its wheels', (n) => {
  const wheels = drawn(n).filter((p) => p.wheel)
  const s = specOf(n)
  const bike = RIDES[n as Ride]?.bike
  for (const front of [true, false]) for (const k of bike ? [0] : [-1, 1]) {
    const one = wheels.filter((p) => (p.z[0] + p.z[1]) / 2 > 0 === front && (bike || (p.x[0] + p.x[1]) * k > 0))
    const [, y, z] = box(one)
    close(y[0], 0, 0.06)
    close(y[1], s.wheel * 2, bike ? 0.16 : 0.03)
    // and they are where the spec says that its axles are
    close(((front ? 1 : -1) * (z[0] + z[1])) / 2, s.base / 2, 0.75)
  }
})
it.each(BODIES)('the wheels of %s stay in their arches, however they turn', (n, look) => {
  const s = specOf(n)
  expect([look.size, look.wheel, look.base]).toEqual([s.size, s.wheel, s.base])
  const arch = archOf(look)
  expect(arch.r - look.wheel).toBeGreaterThan(0.1)
  expect(arch.r - look.wheel).toBeLessThan(look.lift ? 0.5 : 0.25)
  // turned, a wheel takes up as much of the road as its length and its breadth have in it
  for (let a = 0; a <= TURNS; a += 2) { const t = (a * Math.PI) / 180; expect(look.wheel * Math.cos(t) + (look.tire / 2) * Math.sin(t), `at ${a} degrees`).toBeLessThan(arch.r) }
  // its outer side is a little under the paint, never outside of it
  if (!look.lift) { expect(trackOf(look)).toBeLessThan(look.size[0] / 2); expect(trackOf(look)).toBeGreaterThan(look.size[0] / 2 - 0.2) }
})
it.each(BODIES)('%s looks the same from far away', (n) => {
  const [near, far] = [drawn(n), drawn(n, true)]
  // by what is of any size: a thin rail is gone out there
  const bulk = (all: Part[]) => box(all.filter((p) => p.stop || p.wheel))
  bulk(near).flat().forEach((v, i) => close(bulk(far).flat()[i], v, 0.2))
  // and its outline from the side, foot by foot
  const top = (all: Part[], z: number) => Math.max(...all.filter((p) => p.stop).flatMap((p) => p.faces!).filter((f) => Math.min(...f.map((c) => c[2])) <= z && Math.max(...f.map((c) => c[2])) >= z).flatMap((f) => f.map((a, i) => { const b = f[(i + 1) % f.length]; const k = (z - a[2]) / (b[2] - a[2]); return k >= 0 && k <= 1 ? a[1] + (b[1] - a[1]) * k : -9 })))
  for (let z = -specOf(n).size[1] / 2 + 0.6; z < specOf(n).size[1] / 2 - 0.6; z += 0.5) close(top(near, z), top(far, z), 0.3)
  expect(triangles(far)).toBeLessThanOrEqual(n === 'monster' ? 700 : 600) // there is only ever one of those
  expect(triangles(near)).toBeLessThanOrEqual(9000)
})
it('keeps its proportions in whatever room somebody gives it', () => {
  // twice as wide as it is long, very flat, or much too large
  for (const [w, d, h] of [[12, 6, 4], [5, 15, 2], [9, 30, 12], [6, 16, 4.75]] as const) for (const kind of ['car', 'perennial', 'van', 'fuse']) {
    const { size, body, k } = fits(kind, [w, d, h])
    const own = specOf(body as Name).size
    size.forEach((v, i) => close(v / own[i], k, 1e-9))
    expect(k).toBeLessThanOrEqual(1)
    expect([size[0] <= w + 1e-9, size[1] <= d + 1e-9]).toEqual([true, true])
    const [, y, z] = box(onWheels(kind, w, h, d))
    close(z[1] - z[0], size[1], 0.2)
    close(y[1], size[2], 0.3)
  }
})
it('knows the cars of the street by their size', () => { for (const [name, { size }] of Object.entries(STREET)) if (name !== 'shuttle') expect(bodyOf('car', size)).toBe(name); expect(bodyOf('car', RIDES.car.size)).toBe('sedan') })
