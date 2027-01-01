import { expect, it } from 'vitest'
import { boardAt, BUS, busAt, DOORS, FLOOR, LEAVES, MID, MIDNIGHT, PARTS, REGULARS, regularAt, standsNow, STANDS, TABLES, WEEK, weekAt } from './thursday'

const START = Math.floor(1_798_600_000 / WEEK) * WEEK
const at = (second: number) => weekAt((START + second) * 1000)

it('has a week of thirteen minutes, and four hundred years of them', () => {
  expect([WEEK, at(0).part, at(100).part, at(MIDNIGHT - 1).part, at(MIDNIGHT).part, at(WEEK - 0.01).part]).toEqual([780, 'setting', 'party', 'count', 'bus', 'after'])
  expect((at(0).nth * WEEK) / 86_400 / 365.25).toBeCloseTo(400, 0)
  expect(at(WEEK).nth).toBe(at(0).nth + 1)
})
it('counts down to nothing', () => {
  expect([boardAt(at(MIDNIGHT - 65)), boardAt(at(MIDNIGHT - 1)), boardAt(at(MIDNIGHT))]).toEqual(['THE END IN 1:05', 'THE END IN 0:01', 'THURSDAY'])
})
it('never has anybody jump from one place to another', () => {
  for (let n = 0; n < REGULARS.length; n++) {
    let was = regularAt(n, at(0))
    for (let t = 0.25; t <= WEEK; t += 0.25) {
      const p = regularAt(n, at(t))
      expect(Math.hypot(p.x - was.x, p.z - was.z), `${n} at ${t}`).toBeLessThan(1.6)
      was = p
    }
  }
})
it('has everybody take their own chair home, and bring it back', () => {
  for (let n = 0; n < REGULARS.length; n++) {
    expect(regularAt(n, at(WEEK - 1))).toMatchObject({ chair: 'home', gone: true })
    expect(regularAt(n, at(44)).chair).toBe('seat')
    const p = regularAt(n, at(300))
    expect(Math.hypot(p.x - MID.x, p.z - MID.z)).toBeLessThan(FLOOR)
  }
})
it('leaves nobody without somebody to dance with', () => {
  for (let n = 0; n < 20; n++) {
    const [a, b] = [regularAt(n, at(200)), regularAt(n + 20, at(200))]
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(3, 5)
  }
})
it('stops the bus where it stops, once a week, in one go', () => {
  expect(busAt(at(300))).toBeNull()
  let was = busAt(at(MIDNIGHT - 60))!
  for (let t = -59.9; t < PARTS[3][1] - 0.2; t += 0.1) {
    const b = busAt(at(MIDNIGHT + t))!
    const step = Math.hypot(...b.at.map((v, i) => v - was.at[i]))
    expect(step, `${t}`).toBeLessThan(120)
    expect(b.at[1]).toBeGreaterThanOrEqual(-0.01)
    // over the houses, and not through them
    const off = Math.hypot(b.at[0] - MID.x, b.at[2] - MID.z)
    if (off > DOORS - 4 && off < 210) expect(b.at[1], `${t}`).toBeGreaterThan(off > 125 ? 120 : 80)
    was = b
  }
  expect(busAt(at(MIDNIGHT + STANDS + 5))).toMatchObject({ at: [BUS.x, 0, BUS.z], door: 1, tail: 0 })
  expect([STANDS - 1, STANDS + 1, LEAVES + 1].map((t) => standsNow(at(MIDNIGHT + t)))).toEqual([false, true, false])
  // it does not stand on the dance floor, nor on a table
  expect(MID.z - TABLES - BUS.wide / 2).toBeGreaterThan(BUS.z + 5)
  expect(DOORS).toBeGreaterThan(TABLES + 20)
})
