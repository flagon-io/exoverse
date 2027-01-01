import { describe, expect, it } from 'vitest'
import { HEART, LIGHT_YEAR, MIDDLE, POLE, specks, TO_MIDDLE } from './galaxy'
import { onGlobe, placeOf } from './planets'

describe('the galaxy', () => {
  it('has its middle in the Archer, as far as it is', () => {
    // right ascension and declination of its middle, turned by the lean of the earth
    const [x, y, z] = onGlobe(-29.008, 266.417)
    const t = (23.44 * Math.PI) / 180
    const own = [x, y * Math.cos(t) + z * Math.sin(t), z * Math.cos(t) - y * Math.sin(t)]
    TO_MIDDLE.forEach((v, i) => expect(v).toBeCloseTo(own[i], 2))
    expect(Math.hypot(...HEART) / LIGHT_YEAR).toBeCloseTo(MIDDLE, 3)
    expect(placeOf('hole', 0)).toEqual(HEART)
  })
  it('lies flat about its pole', () => {
    expect(POLE.reduce((s, v, i) => s + v * TO_MIDDLE[i], 0)).toBeCloseTo(0, 9)
    const all = specks(3000)
    expect(all).toHaveLength(3000)
    for (const { at } of all) expect(Math.hypot(at[0], at[2])).toBeLessThan(62_000)
    expect(all.filter(({ at }) => Math.abs(at[1]) < 1500).length).toBeGreaterThan(2400)
  })
})
