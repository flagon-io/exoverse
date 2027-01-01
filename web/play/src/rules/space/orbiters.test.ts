import { expect, it } from 'vitest'
import { aloft, along, CRAFT, type Elements, follow, seenOn, SWARMS, upright } from './orbiters'
import { body, daysAt, fromGlobe, placeOf, turnOf, type V3 } from './planets'

const minus = (a: V3, b: V3) => a.map((v, i) => v - b[i]) as V3
const long = (a: V3) => Math.hypot(...a)
const place = (id: (typeof CRAFT)[number]['id'], day: number) => minus(placeOf(id, day), placeOf(body(id).round!.id, day))
const DAY = 9860
/** A spot around the earth as the globe itself has it, which leans and turns. */
const turnedBack = ([x, y, z]: V3, now: number): V3 => {
  const [t, a] = [(body('earth').tilt * Math.PI) / 180, -turnOf(body('earth'), now)]
  const [v, w] = [y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)]
  return [x * Math.cos(a) + w * Math.sin(a), v, -x * Math.sin(a) + w * Math.cos(a)]
}

it('flies as high and as fast as the real ones', () => {
  for (const id of ['iss', 'tiangong', 'hubble', 'gps', 'starlink'] as const) {
    const { km, days } = body(id).round!
    for (const t of [0, 0.31, 0.77]) expect(long(place(id, DAY + t)) / km).toBeCloseTo(1, 6)
    // what holds them up is the pull of the earth, so their time follows from their height
    expect(2 * Math.PI * Math.sqrt(km ** 3 / 398_600.44) / 86_400 / days).toBeCloseTo(1, 1)
  }
  expect((long(minus(place('iss', DAY + 1 / 86_400), place('iss', DAY)))).toFixed(1)).toBe('7.7')
})
it('gets as far north as its way leans, and no farther', () => {
  const pole = upright([0, 1, 0])
  const { days } = body('iss').round!
  const north = Array.from({ length: 200 }, (_, i) => { const p = place('iss', DAY + (days * i) / 200); return (Math.asin((p[0] * pole[0] + p[1] * pole[1] + p[2] * pole[2]) / long(p)) * 180) / Math.PI })
  expect(Math.max(...north)).toBeCloseTo(51.63, 1)
  expect(Math.min(...north)).toBeCloseTo(-51.63, 1)
})
it('lets Chandra swing far out and come back close', () => {
  const { km, days, track } = body('chandra').round!
  const far = Array.from({ length: 400 }, (_, i) => long(along(km, days, track!, (days * i) / 400)))
  expect(Math.min(...far) - 6371).toBeGreaterThan(13_000)
  expect(Math.max(...far) - 6371).toBeLessThan(136_000)
  expect(Math.max(...far)).toBeGreaterThan(Math.min(...far) * 5)
})
it('keeps Webb on the dark side of us, and out of our shadow', () => {
  for (let day = DAY; day < DAY + 370; day += 23) {
    const [earth, webb] = [placeOf('earth', day), place('webb', day)]
    const out = (webb[0] * earth[0] + webb[1] * earth[1] + webb[2] * earth[2]) / long(earth)
    expect(out).toBeCloseTo(1_620_000, 0)
    expect(Math.sqrt(long(webb) ** 2 - out ** 2)).toBeGreaterThan(250_000)
  }
})
it('leaves the teapot between earth and Mars', () => {
  const [earth, mars, pot] = [placeOf('earth', DAY), placeOf('mars', DAY), placeOf('teapot', DAY)]
  expect((long(minus(pot, earth)) + long(minus(pot, mars))) / long(minus(mars, earth))).toBeCloseTo(1, 3)
})
it('has nobody down in the ground', () => {
  for (const b of CRAFT) expect(long(place(b.id, DAY))).toBeGreaterThan(body(b.round!.id).radius)
  for (const s of SWARMS) expect(s.km).toBeGreaterThan(6371 + 300)
})
it('the station is where radar says it is, a day later as well', () => {
  // measured on 27 December 2026, and where somebody else's tracker had it at three moments around then
  const seen: Elements = [9857.072303379631, 15.50017779, 0.0006527, 51.6325, 62.9168, 173.3983, 186.7093, 0.00004973]
  follow('iss', seen)
  for (const [at, lat, lon] of [[1_798_422_062, -50.7306, -167.0134], [1_798_402_062, 35.3903, 57.3551], [1_798_462_062, -26.8049, 105.7834]]) {
    const now = daysAt(at * 1000)
    const p = aloft('iss', body('iss').round!, now)
    const spot = fromGlobe(turnedBack(p, now))
    expect(Math.abs(spot.lat - lat)).toBeLessThan(0.25)
    expect(Math.abs(((spot.lon - lon + 540) % 360) - 180)).toBeLessThan(0.15)
    expect(Math.hypot(...p) - 6371).toBeGreaterThan(400)
    expect(Math.hypot(...p) - 6371).toBeLessThan(440)
  }
  expect(seenOn('iss')).toBe(seen[0])
  follow('iss', null)
  expect(seenOn('iss')).toBeUndefined()
})
it('whatever left for good keeps going at its pace', () => {
  const [a, b] = [0, 365.25].map((d) => Math.hypot(...placeOf('voyager1', 9856.5 + d)))
  expect(a / 149_597_870.7).toBeCloseTo(172.8, 0)
  // three and a half times as far as the sun, every year
  expect((b - a) / 149_597_870.7).toBeCloseTo(3.57, 1)
})
