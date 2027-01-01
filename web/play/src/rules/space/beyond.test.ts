import { describe, expect, it } from 'vitest'
import { ANDROMEDA, EDGE, toward } from './beyond'
import { LIGHT_YEAR } from './galaxy'
import { BODIES, body, placeOf, starOf, turnOf, type V3 } from './planets'
import { STARS } from './stars'
import { CHARGE, push, still } from './warp'

const long = (a: V3) => Math.hypot(...a)
const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const angle = (a: V3, b: V3) => (Math.acos(Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / long(a) / long(b))) * 180) / Math.PI

describe('beyond the planets', () => {
  it('has the stars as far as they are, and where one sees them', () => {
    expect(long(placeOf('sirius', 9000)) / LIGHT_YEAR).toBeCloseTo(8.6, 2)
    expect(long(placeOf('andromeda', 0)) / LIGHT_YEAR / 2.5e6).toBeCloseTo(1, 6)
    for (const [id, h, up] of [['sirius', 6.752, -16.72], ['vega', 18.616, 38.78], ['betelgeuse', 5.919, 7.41], ['alpha', 14.66, -60.83]] as const) {
      expect(STARS.some(([a, b]) => Math.abs(a - h) < 0.01 && Math.abs(b - up) < 0.05)).toBe(true)
      expect(angle(placeOf(id, 0), toward(h, up))).toBeLessThan(0.1)
    }
    // the two closest are neighbors
    expect(long(minus(placeOf('alpha', 0), placeOf('proxima', 0))) / LIGHT_YEAR).toBeLessThan(0.3)
  })
  it('goes around what it belongs to', () => {
    for (const b of BODIES) if (b.round && !b.craft) {
      const d = minus(placeOf(b.id, 777), placeOf(b.round.id, 777))
      expect(Math.abs(long(d) / b.round.km - 1)).toBeLessThan(0.01)
      expect(b.round.km).toBeGreaterThan(body(b.round.id).radius + b.radius)
    }
    expect([starOf('twindunes'), starOf('earth'), starOf('vega'), starOf('plaza'), starOf('diner')]).toEqual(['kepler', 'sun', 'vega', null, null])
    expect(Number.isFinite(turnOf(body('trappiste'), 9000))).toBe(true)
  })
  it('keeps the other universes out of this one', () => {
    for (const b of BODIES) expect(long(placeOf(b.id, 0)) > EDGE).toBe(!!b.sky)
  })
  it('leans Andromeda as one sees it: nearly from its edge', () => {
    expect(long(ANDROMEDA.up)).toBeCloseTo(1, 9)
    expect(Math.abs(angle(ANDROMEDA.up, toward(0.7123, 41.2692)) - 90)).toBeCloseTo(12.5, 0)
    expect(angle(ANDROMEDA.up, ANDROMEDA.long)).toBeCloseTo(90, 5)
  })
})
describe('the warp', () => {
  const run = (w: ReturnType<typeof still>, seconds: number, want: boolean, room: number) => { const news = []; for (let t = 0; t < seconds; t += 0.02) { const n = push(w, 0.02, want, room); if (n) news.push(n) } return news }
  it('lights up, jumps once and drops out once', () => {
    const w = still()
    expect(run(w, 3, true, 20)).toEqual(['stage', 'stage', 'stage'])
    run(w, 0.1, false, 20)
    expect(run(w, CHARGE * 0.5, true, 1e6)).toEqual(['stage', 'stage'])
    expect(w.phase).toBe('charge')
    expect(run(w, 3, true, 1e6)).toEqual(['stage', 'jump'])
    expect(w.level).toBeGreaterThan(0.9)
    expect(run(w, 1, true, 10)).toEqual(['drop'])
    expect(w.level).toBeLessThan(0.05)
  })
  it('lets go when nobody pushes', () => {
    const w = still()
    run(w, CHARGE * 0.8, true, 1e6)
    expect(run(w, 1, false, 1e6)).toEqual([])
    expect(w.phase).toBe('off')
  })
})
