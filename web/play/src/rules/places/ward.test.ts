import { describe, expect, it } from 'vitest'
import { ALOFT, ARCH, BEDS, bed, between, BLUE, breath, COUGHS, CRAWL, flies, GREEN, LONG, MINE, NURSES, PITCH, REST, round, sees, sight, WHITE } from './ward'

describe('the hall', () => {
  it('has a hundred beds, each number once, and the ones that matter one after the other', () => {
    expect(new Set(BEDS.map((b) => b.n)).size).toBe(100)
    expect([Math.min(...BEDS.map((b) => b.n)), Math.max(...BEDS.map((b) => b.n))]).toEqual([1, 100])
    expect(BEDS[0].n).toBe(61)
    expect(BEDS.every((b) => (b.n % 2 ? -1 : 1) === b.side)).toBe(true)
    const z = [MINE, BLUE, WHITE, GREEN].map((n) => bed(n).foot[1])
    expect(z).toEqual([...z].sort((a, b) => b - a))
    expect(bed(BLUE).foot[1]).toBeLessThan(ARCH)
    expect(bed(GREEN).row).toBe(49)
  })
  it('has the corridor behind the beds on the left, next to one’s own', () => {
    expect(CRAWL.by.every((n) => bed(n).side === -1 && bed(n).foot[1] <= CRAWL.from && bed(n).foot[1] >= CRAWL.to)).toBe(true)
    expect(bed(CRAWL.by[0]).row).toBe(bed(MINE).row + 1)
  })
  it('breathes, and never jumps', () => {
    for (let t = 0; t < 12; t += 0.02) { expect(Math.abs(breath(t + 0.02, 7) - breath(t, 7))).toBeLessThan(0.05); expect(breath(t)).toBeGreaterThanOrEqual(0); expect(breath(t)).toBeLessThanOrEqual(1) }
  })
})

/** Somebody who walks along the aisle and gets out of it when a lamp comes. Says after how many seconds they are at the desk, and how often they were seen. */
function stroll(careful: boolean) {
  const nurses = NURSES()
  let [x, z, t, times] = [-5.8, bed(MINE).foot[1], 0, 0]
  const dt = 1 / 30
  while (z > REST && t < 900) {
    t += dt
    const near = nurses.some((n) => Math.abs(z - n.z) < sight(times) + 14 && (n.z < z ? n.way > 0 || Math.abs(z - n.z) < 20 : n.way < 0))
    const aside = careful && near
    const [toX] = aside ? [-12] : [0]
    // one only gets between two beds where there is room between them
    const gap = Math.round(z / PITCH) * PITCH
    let pace = 7
    if (aside && Math.abs(z - gap) > 1) z += Math.sign(gap - z) * 7 * dt
    else if (Math.abs(x - toX) > 0.5) x += Math.sign(toX - x) * 7 * dt
    else if (!aside) z -= 7 * dt
    else pace = 0
    for (const n of nurses) if (round(n, dt, { x, z, pace, gone: false, times }) === 'has') { times++; n.sure = 0; [x, z] = [-5.8, bed(MINE).foot[1]]; if (!careful && times > 3) return { t, times } }
  }
  return { t, times }
}
describe('the nurses', () => {
  it('let somebody by who gets out of the way', () => {
    const { t, times } = stroll(true)
    expect(times).toBeLessThan(2)
    expect(t).toBeLessThan(420)
  })
  it('see whoever walks right at them', () => expect(stroll(false).times).toBeGreaterThan(0))
  it('look twice, and see nobody between two beds, in bed, or at the desk', () => {
    const [n] = NURSES()
    n.yaw = 0
    const me = { x: 0, z: n.z - 20, pace: 0, gone: false, times: 0 }
    expect(sees(n, me)).toBe(true)
    expect(sees(n, { ...me, x: 11 })).toBe(false)
    expect(between(11)).toBe(true)
    expect(sees(n, { ...me, gone: true })).toBe(false)
    expect(sees({ ...n, z: REST + 10 }, { ...me, z: REST - 5 })).toBe(false)
    expect(sees(n, { ...me, z: n.z + 20 })).toBe(false)
    expect(round(n, 0.5, me)).toBe('wonders')
    expect(round(n, 0.5, me)).toBe(null)
    expect(round(n, 0.5, me)).toBe('has')
  })
  it('get less strict each time, but never blind', () => { expect(sight(2)).toBeLessThan(sight(0)); expect(sight(99)).toBeGreaterThan(20) })
  it('stay on their round', () => {
    const all = NURSES()
    for (let i = 0; i < 60_000; i++) for (const n of all) { round(n, 1 / 30, { x: 0, z: 0, pace: 0, gone: true, times: 0 }); expect(n.z >= n.round[0] - 1 && n.z <= n.round[1] + 1).toBe(true) }
  })
})
describe('what is coughed up', () => {
  it('is eight things that all land on the last bed', () => {
    expect(COUGHS.length).toBe(8)
    for (const c of COUGHS) {
      expect(flies(c.from, 1)[2]).toBeCloseTo(bed(GREEN).foot[1])
      expect(flies(c.from, 0)[2]).toBeCloseTo(bed(c.from).foot[1])
      // slow enough to walk up to
      expect(Math.hypot(flies(c.from, 1)[0] - flies(c.from, 0)[0], flies(c.from, 1)[2] - flies(c.from, 0)[2]) / ALOFT).toBeLessThan(13)
    }
    expect(-LONG).toBeLessThan(REST)
  })
})
