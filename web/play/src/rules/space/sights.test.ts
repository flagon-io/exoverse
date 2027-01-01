import { describe, expect, it } from 'vitest'
import { AIMS } from './beyond'
import { kmOf, LIGHT_YEAR } from './galaxy'
import { body, placeOf, type V3 } from './planets'
import { ALL_EYES, isSight, lieOf, nextEye, NEST, PAINTS, sees, type SightId, SIGHTS, starsOf } from './sights'
import { closest, nestOf, NESTS, rootOf, sighted, systemOf, yearsBetween } from './systems'

const all = Object.keys(SIGHTS) as SightId[]
const dot = (a: V3, b: V3) => a.reduce((n, v, i) => n + v * b[i], 0)

describe('the places Webb took pictures of', () => {
  it('are places like any other, that nobody can stand on', () => {
    for (const id of all) expect([isSight(id), body(id).mist, body(id).gravity, !!body(id).at]).toEqual([true, true, undefined, true])
    expect(isSight('earth')).toBe(false)
  })
  it('say whose picture they were drawn after', () => {
    for (const id of all) expect([SIGHTS[id].credit.length > 10, SIGHTS[id].source.startsWith('https://')]).toEqual([true, true])
  })
  it('have a color for everything, for every eye', () => {
    for (const id of all) for (const eye of ALL_EYES) for (const s of PAINTS) expect(SIGHTS[id].paint[eye][s]).toMatch(/^#[0-9a-f]{6}$/)
  })
  it('have stars that are always the same ones, and places to go', () => {
    expect([...NESTS].sort()).toEqual([...all, 'andromeda'].sort())
    for (const id of all) {
      const stars = starsOf(id)
      expect(stars).toEqual(starsOf(id))
      expect(stars.length).toBeGreaterThan(300)
      expect(stars.length).toBeLessThanOrEqual(NEST)
      const { first, wide, middle } = nestOf(id)
      const [star, ...worlds] = systemOf(`x${first + 7}`)
      expect([rootOf(star.id), !!star.star, worlds.length > 1]).toEqual([star.id, true, true])
      expect(yearsBetween(star.at!, kmOf(middle)) / wide).toBeLessThan(3)
      // whoever is next to one finds it, and whoever looks at it sees it
      expect(closest(star.at!)!.id).toBe(star.id)
      expect(sighted(star.at!.map((v, i) => v + [0.3, 0.1, 0.2][i] * wide * LIGHT_YEAR) as V3, [-0.3, -0.1, -0.2], 1e-4)).toBeTruthy()
    }
  })
  it('keep a planet and its moon apart even in another galaxy', () => {
    const star = systemOf(`x${nestOf('cartwheel').first + 7}`)
    const [a, b] = [placeOf(star[1].id, 9000.5, star[0].at), placeOf(star[1].id, 9000.5001, star[0].at)]
    expect(Math.hypot(...a) / star[1].round!.km).toBeCloseTo(1, 2)
    expect(a).not.toEqual(b)
  })
  it('leave Andromeda no picture either: what shines there is a place', () => {
    const { first, stars, middle, wide } = nestOf('andromeda')
    const [star, ...worlds] = systemOf(`x${first + 4321}`)
    expect([stars.length, worlds.length > 1, closest(star.at!)!.id]).toEqual([30_000, true, star.id])
    expect(yearsBetween(star.at!, kmOf(middle))).toBeLessThan(wide * 1.5)
    expect(yearsBetween(body('andromeda').at!, kmOf(middle))).toBeLessThan(1)
  })
  it('stand the way they do in the sky at home', () => {
    for (const id of all) {
      const [right, up, home] = lieOf(...AIMS[id])
      expect(dot(right, up)).toBeCloseTo(0)
      expect(dot(home, body(id).at!)).toBeLessThan(0)
      expect(dot([right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]], home)).toBeCloseTo(1)
    }
  })
})
describe('eyes', () => {
  it('have to be made first, and go around', () => {
    expect([sees([], 'plain'), sees([], 'near'), sees(['near'], 'near')]).toEqual([true, false, true])
    expect(nextEye([], 'plain')).toBe('plain')
    expect([nextEye(['near'], 'plain'), nextEye(['near'], 'near'), nextEye(['near', 'mid'], 'near'), nextEye(['near', 'mid'], 'mid')]).toEqual(['near', 'plain', 'mid', 'plain'])
  })
})
