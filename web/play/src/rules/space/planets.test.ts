import { expect, it } from 'vitest'
import { BODIES, body, bodyNamed, daysAt, earthrise, fromGlobe, heightOf, moonlit, onGlobe, placeOf, POCKET_BODIES, POCKET_SITES, SITES, siteNamed, turnOf, type V3 } from './planets'

const day = (s: string) => daysAt(Date.parse(s))
const from = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
/** Degrees between two directions. */
const between = (a: V3, b: V3) => (Math.acos((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / Math.hypot(...a) / Math.hypot(...b)) * 180) / Math.PI

it('puts the moon in front of the sun during an eclipse', () => {
  for (const when of ['2017-08-21T18:26:00Z', '2024-04-08T18:18:00Z']) {
    const earth = placeOf('earth', day(when))
    expect(between(from(placeOf('sun', day(when)), earth), from(placeOf('moon', day(when)), earth))).toBeLessThan(2)
  }
})
it('has the planets where they were seen: Jupiter next to Saturn at the end of 2020', () => {
  const d = day('2020-12-21T18:00:00Z')
  const earth = placeOf('earth', d)
  expect(between(from(placeOf('jupiter', d), earth), from(placeOf('saturn', d), earth))).toBeLessThan(0.6)
})
it('has noon in London at noon', () => {
  const d = day('2024-03-20T12:00:00Z')
  const sun = from([0, 0, 0], placeOf('earth', d))
  // the sun is over the equator that day, and the axis leans neither to it nor away from it
  const facing = Math.atan2(-sun[2], sun[0]) - turnOf(body('earth'), d)
  expect(Math.abs(Math.atan2(Math.sin(facing), Math.cos(facing)))).toBeLessThan(0.06)
})
it('finds a spot on a globe again', () => {
  const { lat, lon } = fromGlobe(onGlobe(-33.8, 151.2))
  expect([lat, lon].map((v) => Math.round(v * 10) / 10)).toEqual([-33.8, 151.2])
})
it('hangs the earth high over the first landing', () => {
  const { up, way } = earthrise(SITES[0])
  expect((up * 180) / Math.PI).toBeCloseTo(66.5, 0)
  expect(Math.sin(way)).toBeLessThan(-0.9) // to the west
})
it('has the sun and the moon as high as they stood', () => {
  // London: noon in midsummer, and close to the horizon at sunrise
  expect(heightOf('sun', day('2024-06-20T12:02:00Z'), 51.5, -0.13)).toBeCloseTo(61.9, 0)
  expect(Math.abs(heightOf('sun', day('2024-06-20T03:43:00Z'), 51.5, -0.13))).toBeLessThan(1.5)
  // New York on New Year's Eve: the sun sets at 21:38, and noon is low
  expect(Math.abs(heightOf('sun', day('2023-12-31T21:38:00Z'), 40.71, -74.01))).toBeLessThan(1.5)
  // the total eclipse over Dallas, with the moon right in front of the sun
  const d = day('2024-04-08T18:42:00Z')
  expect(Math.abs(heightOf('sun', d, 32.78, -96.8) - heightOf('moon', d, 32.78, -96.8))).toBeLessThan(0.7)
})
it('knows the phases of the moon', () => {
  for (const full of ['2024-01-25T17:54:00Z', '2025-03-14T06:55:00Z']) expect(moonlit(day(full))).toBeGreaterThan(0.99)
  for (const none of ['2024-01-11T11:57:00Z', '2025-03-29T10:58:00Z']) expect(moonlit(day(none))).toBeLessThan(0.01)
  for (const half of ['2024-01-18T03:53:00Z', '2025-03-22T11:29:00Z']) expect(moonlit(day(half))).toBeCloseTo(0.5, 1)
})
it('has pockets that are found by name, and on no map', () => {
  for (const b of POCKET_BODIES) {
    expect([bodyNamed(b.id)?.pocket, BODIES.includes(b), SITES.some((s) => s.on === b.id)]).toEqual([true, false, false])
    expect(POCKET_SITES.filter((s) => s.on === b.id).map((s) => siteNamed(s.id))).toEqual(POCKET_SITES.filter((s) => s.on === b.id))
    // there is no other ground there to get lost on
    expect(siteNamed(`${b.id} 10 10`)).toBe(null)
  }
})
