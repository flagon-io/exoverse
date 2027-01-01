import { describe, expect, it } from 'vitest'
import { CHARGE, cruise, type Engine, engineOf, GRACE, grip, minutes, push, shove, steady, still, times, TOP, worthIt } from './warp'

/** Moves the mouse by the same bit again and again, 60 times a second, and says after how many it lets go. */
const pull = (each: (i: number) => [number, number], many: number, time = 0) => {
  const g = grip()
  g.time = time
  for (let i = 0; i < many; i++) {
    if (shove(g, ...each(i))) return i + 1
    steady(g, 1 / 60)
  }
  return 0
}

/** Burns for some seconds with so much room, and says what happened when. */
const burn = (seconds: number, room: number, w = still()) => {
  const news: string[] = []
  let last = times(w)
  for (let i = 0; i < seconds * 60; i++) {
    const n = push(w, 1 / 60, true, room)
    if (n) news.push(n)
    expect(times(w)).toBeGreaterThanOrEqual(last - 1e-9)
    last = times(w)
  }
  return { w, news }
}
describe('the way into the jump', () => {
  it('lights one stage after the other, gets faster all the way, and jumps', () => {
    const { w, news } = burn(CHARGE + 0.1, 1000)
    expect(news).toEqual(['stage', 'stage', 'stage', 'jump'])
    expect(w.phase).toBe('on')
  })
  it('climbs evenly, without a kick at every stage', () => {
    const w = still()
    const heat = Array.from({ length: 60 }, () => (push(w, 1 / 60, true, 5), w.heat))
    const steps = heat.map((h, i) => h - (heat[i - 1] ?? 0))
    // it builds up once and dies down once
    const top = steps.indexOf(Math.max(...steps))
    expect(steps.every((s, i) => s >= 0 && (i === 0 || (i <= top ? s >= steps[i - 1] - 1e-9 : s <= steps[i - 1] + 1e-9)))).toBe(true)
    expect(heat[59]).toBeGreaterThan(0.8)
  })
  it('stays with the burner where something is close', () => {
    const { w, news } = burn(3, 5)
    expect([news, w.phase, w.stage]).toEqual([['stage', 'stage', 'stage'], 'off', 3])
  })
  it('falls out of it before it hits something, and does not jump right back in', () => {
    const { w } = burn(2, 1000)
    expect(push(w, 1 / 60, true, 10)).toBe('drop')
    expect(burn(1, 10, Object.assign(still(), w, { heat: 0, level: 0 })).news).toEqual([])
    push(w, 1 / 60, false, 1000)
    expect([w.stage, w.burn, w.phase]).toEqual([0, 0, 'off'])
  })
})
describe('a short way', () => {
  /** Flies from one thing to another as the ship does, and says how long that took and whether it jumped. */
  const fly = (far: number, [r1, r2]: [number, number]) => {
    const w = still()
    let [at, time, jumped] = [r1 * 1.2, 0, false]
    while (far - at > r2 * 3.6 && time < 60) {
      const gap = Math.min(at - r1, far - at - r2)
      jumped = push(w, 1 / 60, true, Math.min(at / r1, (far - at) / r2), worthIt(gap, far - at)) === 'jump' || jumped
      const fast = gap * 1.6 * times(w)
      at += (w.phase === 'on' ? fast : Math.min(fast, cruise(gap))) / 60
      time += 1 / 60
    }
    return { time, jumped }
  }
  it('is flown to the moon, in some seconds and without a jump', () => {
    const { time, jumped } = fly(384_400, [6371, 1737])
    expect(jumped).toBe(false)
    expect(time).toBeGreaterThan(5)
    expect(time).toBeLessThan(14)
  })
  it('still jumps to Mars, and does not take long to get going', () => {
    const { time, jumped } = fly(78e6, [6371, 3390])
    expect(jumped).toBe(true)
    expect(time).toBeLessThan(14)
  })
})
describe('the engine', () => {
  const [MARS, PLUTO, PROXIMA] = [225e6, 5.9e9, 4e13]
  it('gets better one part after the other, and not by leaving one out', () => {
    expect([[], ['burner'], ['burner', 'fold'], ['fold', 'throat'], ['burner', 'fold', 'throat']].map(engineOf)).toEqual([0, 1, 2, 0, 3])
  })
  it('makes a short trip of whatever is in its range', () => {
    expect([minutes(PROXIMA, 2) < 1, minutes(PROXIMA, 1) > 1000]).toEqual([true, true])
    // the first one is no slouch, and the second one is worth making
    expect(MARS / TOP[0]).toBeLessThan(70)
    expect(PLUTO / TOP[0]).toBeGreaterThan(20 * 60)
    expect(PLUTO / TOP[1]).toBeLessThan(70)
  })
  it('has one stage as it comes, and jumps only with something to fold space with', () => {
    const last = (e: Engine) => { const w = still(); for (let i = 0; i < 240; i++) push(w, 1 / 60, true, 1000, true, e); return [w.stage, w.phase] }
    expect(([0, 1, 2, 3] as const).map(last)).toEqual([[1, 'off'], [3, 'off'], [3, 'on'], [3, 'on']])
  })
})
describe('a ship that holds its course', () => {
  it('forgives a bump of the mouse', () => {
    expect(pull((i) => (i < 6 ? [0.05, 0.02] : [0, 0]), 200)).toBe(0)
    expect(pull((i) => (i < 6 ? [0.05, 0.02] : [0, 0]), 200, 9)).toBe(0)
  })
  it('forgives a hand that shakes, and one that drifts', () => {
    expect(pull((i) => [i % 2 ? 0.2 : -0.2, 0], 600, 9)).toBe(0)
    expect(pull(() => [0.004, 0.002], 600, 9)).toBe(0)
  })
  it('lets go when somebody means it', () => {
    expect(pull(() => [0.06, 0], 60, 9)).toBeGreaterThan(5)
  })
  it('takes more of a pull right after setting out', () => {
    expect(pull(() => [0.06, 0], 60, 0)).toBeGreaterThan(pull(() => [0.06, 0], 60, GRACE))
  })
})
