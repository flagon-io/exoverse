import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { BUILDS, CUTS, FIRST, LOOKS, type Looks, PLAIN, SKINS, someone, TOPS } from '@/rules/people/looks'
import { GUS, type Role, TILDA } from './cast'
import { body, buildPerson, nature, type Person } from './person'

/** How much air there is between the body and each forearm with its hand, in feet: left, then right. Below 0 it is inside. Only what is beside the body counts, as a hand may well be in front of it. */
function air(p: Person) {
  p.root.updateMatrixWorld(true)
  const trunk = p.root.getObjectByName('trunk')!
  const back = trunk.matrixWorld.clone().invert()
  const v = new T.Vector3()
  const read = (m: T.Mesh, to: T.Matrix4) => { const at = m.geometry.getAttribute('position'); return Array.from({ length: at.count }, (_, i) => v.fromBufferAttribute(at, i).applyMatrix4(to).toArray()) }
  const body = trunk.children.find((o) => o instanceof T.Mesh) as T.Mesh
  const at = read(body, new T.Matrix4())
  const index = body.geometry.index!.array
  /** How far the body goes to a side at some height, near some depth. */
  const wide = (k: number, y: number) => { let w = 0; for (let i = 0; i < index.length; i++) { const [a, b] = [at[index[i]], at[index[i % 3 === 2 ? i - 2 : i + 1]]]; const [lo, hi] = a[1] < b[1] ? [a, b] : [b, a]; if (lo[1] <= y && hi[1] >= y) w = Math.max(w, k * (lo[0] + (hi[0] - lo[0]) * (hi[1] > lo[1] ? (y - lo[1]) / (hi[1] - lo[1]) : 0))) } return w }
  const all: T.Object3D[] = []
  trunk.traverse((o) => { if (o.name === 'forearm') all.push(o) })
  return all.map((arm, i) => {
    const k = i ? 1 : -1
    let least = 9
    for (const [n, [x, y]] of read(arm.children.find((o) => o instanceof T.Mesh) as T.Mesh, back.clone().multiply(arm.matrixWorld)).entries()) if (n % 5 === 0 && y > 1.3) least = Math.min(least, k * x - wide(k, y))
    return least
  })
}
const everybody: [string, Looks | Role][] = [
  ...(Object.keys(BUILDS) as Looks['build'][]).flatMap((build) => (Object.keys(TOPS) as Looks['top'][]).flatMap((top) => [5, 6.2].map((tall): [string, Looks] => [`${build} in a ${top}, ${tall}`, { ...PLAIN, build, top, tall }]))),
  ...([[0.72, 0], [0.72, 1], [1.44, 0], [1.44, 1]] as const).flatMap(([wide, belly]) => (['shirt', 'coat', 'dress'] as const).map((top): [string, Looks] => [`${wide} wide with a belly of ${belly} in a ${top}`, { ...PLAIN, wide, belly, stoop: 1, top }])),
  ...([-1, 1] as const).flatMap((shape) => ([0.72, 1, 1.44] as const).flatMap((wide) => (['shirt', 'blouse', 'tank', 'sundress', 'gown', 'jacket'] as const).map((top): [string, Looks] => [`all ${shape > 0 ? 'hips' : 'shoulders'}, ${wide} wide in a ${top}`, { ...PLAIN, wide, shape, chest: shape > 0 ? 1 : 0, belly: 0.2, top, bottom: 'skirt' }]))),
  ...(['skirt', 'longskirt', 'leggings'] as const).map((bottom): [string, Looks] => [`in ${bottom}`, { ...PLAIN, bottom, shape: 0.6, chest: 0.5, top: 'blouse' }]),
  ['Tilda', TILDA], ['Gus', GUS],
]
describe('arms', () => {
  it.each(everybody)('hang clear of the body: %s', (_, who) => {
    // without whatever they usually do with them
    const p = buildPerson('#fffdf5', typeof who === 'object' && 'looks' in who ? { ...who, habit: undefined } : who)
    for (let i = 0; i < 20; i++) p.stride(0.05, 0, true)
    for (const gap of air(p)) expect(gap).toBeGreaterThan(0.03)
    for (let i = 0; i < 24; i++) { p.stride(0.05, 5, true); if (i > 12) for (const gap of air(p)) expect(gap).toBeGreaterThan(0.02) }
    for (let i = 0; i < 6; i++) { p.wave(0.1); expect(air(p)[0]).toBeGreaterThan(0.03) }
    if ('looks' in who) return
    for (let i = 0; i < 6; i++) { p.stride(0.1, 0, true); p.talk(true); expect(air(p)[0]).toBeGreaterThan(0.03) }
  })
  it('stay near it all the same', () => { const p = buildPerson('#fffdf5', { ...PLAIN, build: 'slim', top: 'shirt' }); for (let i = 0; i < 20; i++) p.stride(0.05, 0, true); for (const gap of air(p)) expect(gap).toBeLessThan(0.35) })
})
describe('a body one has chosen', () => {
  it('stays what it is, whatever the skin and the hair', () => {
    const mine = { ...PLAIN, wide: 1.32, belly: 0.6, stoop: 0.1, head: 'wedge', mood: 'smug' } as const
    for (const skin of SKINS) for (const cut of ['bun', 'short'] as const) expect(nature({ ...mine, skin, cut }, null)).toMatchObject({ wide: 1.32, belly: 0.6, stoop: 0.1, face: 'wedge', mood: 'smug' })
  })
  it('is the old one until then', () => { for (const [build, wide] of [['slim', 0.84], ['usual', 1], ['broad', 1.24]] as const) expect(nature({ ...PLAIN, build }, null).wide).toBe(wide) })
})
describe('whoever one starts from', () => {
  const taken = (o: Looks) => LOOKS.safeParse(JSON.parse(JSON.stringify({ ...o, ...body(o) }))).error?.message
  it('can be kept: the first one, and anybody else', () => { expect(taken(FIRST)).toBeUndefined(); for (let i = 0; i < 3000; i++) expect(taken(someone(i))).toBeUndefined() })
  it('can be kept with every skin, build and cut', () => { for (const skin of SKINS) for (const build of Object.keys(BUILDS)) for (const cut of Object.keys(CUTS)) expect(taken({ ...PLAIN, skin, build, cut } as Looks)).toBeUndefined() })
})
describe('a skirt', () => {
  /** The most a knee or a shin is outside of the cloth in front of it or behind it, over one step. */
  const out = (looks: Looks, act: (p: Person, i: number) => void) => {
    const p = buildPerson('#fffdf5', looks)
    let worst = -9
    const v = new T.Vector3()
    for (let i = 0; i < 40; i++) {
      act(p, i)
      p.root.updateMatrixWorld(true)
      const trunk = p.root.getObjectByName('trunk')!
      const cloth = trunk.children.find((o) => o instanceof T.Mesh) as T.Mesh
      const at = cloth.geometry.getAttribute('position')
      const all = Array.from({ length: at.count }, (_, n) => v.fromBufferAttribute(at, n).applyMatrix4(cloth.matrixWorld).toArray())
      const [leg] = (p.root.children[0].children[0] as T.Group).children.slice(1) as T.Group[]
      const thigh = leg.children.find((o) => o instanceof T.Mesh) as T.Mesh
      const knee = v.set(0, -0.75, 0).applyMatrix4(thigh.matrixWorld).toArray()
      const near = all.filter(([x, y]) => Math.abs(x - knee[0]) < 0.22 && Math.abs(y - knee[1]) < 0.3)
      worst = Math.max(worst, Math.min(...near.map((q) => q[2])) - knee[2], knee[2] - Math.max(...near.map((q) => q[2])))
    }
    return worst
  }
  it.each(['dress', 'sundress', 'gown'] as const)('covers the legs of whoever runs in it: %s', (top) => {
    for (const speed of [4, 9, 16]) expect(out({ ...PLAIN, top }, (p) => p.stride(0.04, speed, true))).toBeLessThan(-0.08)
  })
})
describe('a parcel in both hands', () => {
  const box = (p: Person, y: number, z: number, under: number) => {
    const at = [-1, 1].map((k) => new T.Vector3(k * 0.61, y, z)) as [T.Vector3, T.Vector3]
    p.bear(at, under)
    p.root.updateMatrixWorld(true)
    const arms: T.Object3D[] = []
    p.root.traverse((o) => { if (o.name === 'forearm') arms.push(o) })
    const v = new T.Vector3()
    return arms.map((arm, i) => {
      const m = arm.children.find((o) => o instanceof T.Mesh) as T.Mesh
      const skin = m.geometry.getAttribute('position')
      return Math.min(...Array.from({ length: skin.count }, (_, n) => v.fromBufferAttribute(skin, n).applyMatrix4(m.matrixWorld).distanceTo(at[i])))
    })
  }
  it.each([['at his chest', 2.95, -1.35, 1, 0], ['down on the floor', 0.35, -1.75, 0, 1]])('touches it %s', (_, y, z, under, low) => {
    const p = buildPerson('#fffdf5', GUS)
    for (let i = 0; i < 10; i++) p.stride(0.05, 0, true)
    p.stoop(low)
    for (const gap of box(p, y, z, under)) expect(gap).toBeLessThan(0.13)
  })
  it('leaves no letters in his hands, then or later', () => {
    const p = buildPerson('#fffdf5', GUS)
    const shown = () => { let n = 0; p.root.traverseVisible((o) => { if (o instanceof T.Mesh) n++ }); return n }
    p.stride(0.05, 0, true)
    const before = shown()
    box(p, 2.95, -1.35, 1)
    const during = shown()
    expect(during).toBeLessThan(before)
    p.bear(null)
    p.hand(1, new T.Vector3(0.3, 4.3, -1))
    p.hand(1, null)
    expect(shown()).toBe(during)
  })
})
