import { describe, expect, it } from 'vitest'
import { wholeOf } from './deep'
import { HEART, kmOf, LIGHT_YEAR, yearsOf } from './galaxy'
import { type Body, body, bodyNamed, placeOf, siteNamed, starOf, type V3, wild } from './planets'
import { ALL_OF_IT, findOf, findsOn, lifeOf } from './species'
import { around, haltAt, hex, LAST, rootOf, sighted, starfield, systemOf } from './systems'

const some = Array.from({ length: 400 }, (_, i) => systemOf(`x${i * 101}`))
const apart = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

describe('the stars nobody looked at closely', () => {
  it('finds its way between light years and kilometers', () => {
    const p: V3 = [1200, -340, 25_000]
    yearsOf(kmOf(p)).forEach((v, i) => expect(v).toBeCloseTo(p[i], 3))
    kmOf([0, 0, 0]).forEach((v, i) => expect(v).toBeCloseTo(HEART[i], -3))
    // the sun is where the arms say it is: out along x
    expect(yearsOf([0, 0, 0])[0]).toBeCloseTo(26_670, 0)
  })
  it('knows a star by its number and nothing else', () => {
    expect(rootOf('x12c1')).toBe('x12')
    for (const no of ['x', 'x012', 'x-1', `x${LAST}`, 'x12z', 'x12b2', 'x1 ', 'sun']) expect(rootOf(no), no).toBeNull()
    expect(bodyNamed('x12zz')).toBeUndefined()
    expect(systemOf('x77')).toEqual(structuredClone(systemOf('x77b')))
  })
  it('gives every star a family with somewhere to stand, and room between them', () => {
    for (const all of some) {
      const [star, ...rest] = all
      expect(new Set(all.map((b) => b.id)).size).toBe(all.length)
      expect(all.every((b) => b.id.length <= 10)).toBe(true) // what goes over the line allows no more
      expect(rest.some((b) => b.gravity)).toBe(true)
      const reach = (b: Body) => b.radius * Math.max(1, b.rings?.[1] ?? 0)
      expect(haltAt(star)).toBeGreaterThan(15)
      for (const b of rest) {
        expect(starOf(b.id)).toBe(star.id)
        expect(!!b.gravity).toBe(!b.gas)
        expect(b.radius).toBeGreaterThan(300)
        expect(b.radius).toBeLessThan(80_000)
        for (const o of all) if (o !== b) expect(apart(placeOf(b.id, 1234), placeOf(o.id, 1234)), `${b.id} ${o.id}`).toBeGreaterThan((reach(b) + reach(o)) * 1.5)
        if (b.round!.id === star.id) expect(b.round!.km).toBeGreaterThan(star.radius * 12)
      }
    }
  })
  it('has every kind of world somewhere', () => {
    expect(new Set(some.flat().flatMap((b) => b.world?.kind ?? [])).size).toBe(9)
    for (const b of some.flat()) if (b.world) for (const c of [b.world.look.ground, b.world.look.sky ?? '#000000', b.world.paint.base]) expect(c).toMatch(/^#[0-9a-f]{6}$/)
    expect([hex(0, 1, 0.5), hex(120, 1, 0.5), hex(-120, 1, 0.5)]).toEqual(['#ff0000', '#00ff00', '#0000ff'])
  })
  it('sees the star that the nose points at', () => {
    const from = kmOf([20_000, 3000, 0])
    const { id } = around([20_000, 0, 0], 5, true)[2]
    const to = body(id).at!
    const got = sighted(from, to.map((v, i) => v - from[i]) as V3)!
    // that one, or one nearly in line and closer
    expect(apart(body(got).at!, from)).toBeLessThanOrEqual(apart(to, from) * 1.0001)
    // out of the galaxy there are no stars, only whole other galaxies
    const out = sighted(kmOf([0, 90_000, 0]), kmOf([0, 200_000, 0]).map((v, i) => v - HEART[i]) as V3)
    expect(out === null || !!wholeOf(out)).toBe(true)
  })
  it('has the closest ones first', () => {
    const near = around(starfield()[5].at, 20)
    expect(near[0]).toEqual({ id: 'x5', far: 0 })
    near.reduce((a, b) => (expect(b.far).toBeGreaterThanOrEqual(a.far), b))
    expect(LIGHT_YEAR).toBeGreaterThan(9e12)
  })
  it('names places on them like any other', () => {
    const b = some.flat().find((o) => o.gravity)!
    expect(siteNamed(wild(b.id, 12.34, -5).id)).toMatchObject({ on: b.id, lat: 12.3, lon: -5 })
    expect(siteNamed(`${some.flat().find((o) => o.gas)!.id} 1 1`)).toBeNull()
    expect(siteNamed('x99999b 1 1')).toBeNull()
  })
})
describe('what lives there', () => {
  it('is the same every time, with a name of its own', () => {
    for (const b of some.flat()) {
      const { plants, beasts } = lifeOf(b)
      if (b.gas || b.star) expect(plants.length + beasts.length).toBe(0)
      if (b.world?.kind === 'lush') expect(plants.length).toBeGreaterThan(2)
      for (const f of b.world ? findsOn(b) : []) expect(findOf(f.id)).toEqual(f)
    }
  })
  it('is nothing one can make up', () => {
    for (const no of ['x5/p0', 'x5b/p9', 'moon', 'mars/p0', 'x5b/', '', 'x5']) expect(findOf(no), no).toBeNull()
    expect(ALL_OF_IT).toBeGreaterThan(0)
  })
})
