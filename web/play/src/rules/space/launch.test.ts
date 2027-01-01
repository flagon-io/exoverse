import { describe, expect, it } from 'vitest'
import { inside } from '../home/house'
import { type Aim, ARM, boarding, BUS, busAt, CREW, CUTS, descent, DOORS, FAR, floorAt, fly, type Flight, freightAt, freightHigh, FRONT, gaze, head, type Head, heard, HIGH, HOLD, IDLE, lasts, late, leads, LIFT, liftAt, LONG, LOOK, outside, PENCIL, type Phase, pressed, push, ramp, reads, roars, ROCKET, ROOMS, rose, SAID, sat, SEAT, shakes, skip, solids, SPOTS, STAND, SWITCH, TOP, toward, TOWER, WHITE, WINDOW } from './launch'

/** What a foot gets up on by itself: see walk.ts. */
const STEP = 1.05

/** Flies all of it, pressing whenever it is time to, and says what came when. */
function whole(short: boolean, press = true) {
  const f = boarding(short)
  const all: { phase: Phase; at: number; f: Flight }[] = []
  let time = 0
  for (; time < 900 && f.phase !== 'landed'; time += 1 / 30) {
    const next = sat(f, 1 / 30, +(press && f.t > 1.5 && pressed(f) !== 'early'), f.phase !== 'float' ? null : f.t < 20 ? null : f.switched ? 'window' : 'switch').now
    if (next) all.push({ phase: next, at: time, f: { ...f } })
  }
  return { f, all, time, of: (p: Phase) => all.find((o) => o.phase === p)! }
}

describe('the flight', () => {
  it('goes from the seat to the moon, one thing after the other', () => {
    const { all, time, f } = whole(false)
    expect(all.map((o) => o.phase)).toEqual(['ask', 'count', 'one', 'light1', 'drop1', 'two', 'light2', 'drop2', 'three', 'float', 'sit', 'cruise', 'brake', 'turn', 'down', 'dust', 'landed'])
    expect(f.dropped).toBe(2)
    expect(time).toBeGreaterThan(300)
    expect(time).toBeLessThan(720)
  })
  it('takes about a minute for whoever has been there, and asks nothing', () => {
    const { time, f } = whole(true, false)
    expect(f.phase).toBe('landed')
    expect(time).toBeGreaterThan(55)
    expect(time).toBeLessThan(100)
  })
  const ALL = ['ride:go', 'ride:stage', 'ride:stage', 'ride:switch', 'ride:window']
  /** Somebody in the seat, for as long as it takes. does: what they do in that frame. */
  const seated = (short: boolean, does: (f: Flight, h: Look2) => { presses: number; aim: Aim; seconds?: number }) => {
    const f = boarding(short)
    const look = { yaw: -1.4, pitch: 0.3 }
    let time = 0
    while (f.phase !== 'landed' && time < 2000) { const { presses, aim, seconds = 1 / 30 } = does(f, look); sat(f, seconds, presses, aim); time += seconds }
    return { f, time }
  }
  type Look2 = { yaw: number; pitch: number }
  it('ends on the moon with everything done when nobody touches anything', () => {
    const eyes = SEAT
    let h: Head | null = null
    const where: Record<string, number> = {}
    const { f, time } = seated(false, (f, look) => {
      h ??= head(look)
      const to = gaze(f)
      const at = to === 'front' ? FRONT : toward(eyes, to === 'switch' ? SWITCH : WINDOW)
      const was = { ...look }
      leads(h, look, at, 1 / 30)
      // never faster than somebody turns their head
      expect(Math.hypot(look.yaw - was.yaw, look.pitch - was.pitch) * 30).toBeLessThan(1.6)
      if (Math.hypot(look.yaw - at.yaw, look.pitch - at.pitch) < 0.1) where[`${f.phase} ${to}`] = (where[`${f.phase} ${to}`] ?? 0) + 1 / 30
      return { presses: 0, aim: to === 'window' && Math.hypot(look.yaw - at.yaw, look.pitch - at.pitch) < 0.2 ? 'window' : null }
    })
    expect(f.phase).toBe('landed')
    expect(f.owed).toEqual(ALL)
    expect(f.nudged).not.toBe(null)
    expect(time).toBeGreaterThan(300)
    expect(time).toBeLessThan(460)
    // and has seen what there is to see
    for (const [k, least] of [['one window', 20], ['float switch', 8], ['float window', 12], ['cruise window', 25], ['down window', 30]] as const) expect(where[k], k).toBeGreaterThan(least)
  })
  it('ends there as well when nobody ever looks out', () => {
    const { f, time } = seated(false, () => ({ presses: 0, aim: null }))
    expect(f.phase).toBe('landed')
    expect(f.owed).toEqual(ALL)
    expect(time).toBeLessThan(500)
  })
  it('ends there whatever anybody does, and in whatever order', () => {
    let seed = 7
    const dice = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
    for (let n = 0; n < 120; n++) {
      const [mash, slow] = [dice(), dice() < 0.3]
      const { f, time } = seated(n % 4 === 3, () => ({ presses: dice() < mash ? Math.floor(dice() * 6) : 0, aim: ([null, 'button', 'switch', 'window'] as const)[Math.floor(dice() * 4)], seconds: dice() < 0.1 ? 0 : slow ? dice() * 0.08 : 1 / 30 }))
      expect(f.phase).toBe('landed')
      expect(f.owed).toEqual(f.short ? [] : ALL)
      expect(time).toBeLessThan(500)
    }
  })
  it('leaves the head alone for a while once somebody has moved it', () => {
    const look = { yaw: 0, pitch: 0 }
    const h = head(look)
    look.yaw = -2
    for (let t = 0; t < IDLE - 0.5; t += 0.05) leads(h, look, FRONT, 0.05)
    expect(look.yaw).toBe(-2)
    for (let t = 0; t < 8; t += 0.05) leads(h, look, FRONT, 0.05)
    expect(look.yaw).toBeCloseTo(FRONT.yaw, 1)
    // the short way around
    look.yaw = 5.9
    for (let t = 0; t < 20; t += 0.05) leads(h, look, FRONT, 0.05)
    expect(look.yaw).toBeCloseTo(FRONT.yaw + 2 * Math.PI, 1)
  })
  it('minds nothing that is pressed too early', () => {
    const f: Flight = { ...boarding(), phase: 'one' }
    expect(pressed(f)).toBe('early')
    expect(fly(f, 0.1, true)).toBe(null)
    expect(f.phase).toBe('one')
  })
  it('leaves slowly: there is time to see the tower go by', () => {
    const f: Flight = { ...boarding(), phase: 'one' }
    let t = 0
    while (f.high < TOWER.top) fly(f, 1 / 60), (t += 1 / 60)
    expect(t).toBeGreaterThan(4)
    expect(t).toBeLessThan(9)
  })
  it('is over the air when the first stage is empty, and never goes down again', () => {
    const { of } = whole(false)
    expect(of('light1').f.high).toBeGreaterThan(80_000)
    expect(of('float').f.high).toBeGreaterThan(400_000)
    const f = boarding()
    let last = 0
    for (let t = 0; t < 400; t += 1 / 30) { fly(f, 1 / 30, f.t > 1 && ['go', 'stage'].includes(pressed(f)!)); expect(f.high).toBeGreaterThanOrEqual(last); last = f.high }
    expect(last).toBeLessThanOrEqual(FAR)
  })
  it('shakes on the way up, and is quiet out there', () => {
    expect(shakes({ phase: 'one', t: 20, short: false, high: 10_000 })).toBeGreaterThan(0.6)
    expect(shakes({ phase: 'one', t: 64, short: false, high: 200_000 })).toBeLessThan(0.25)
    for (const phase of ['float', 'cruise', 'drop1', 'poll'] as const) expect(shakes({ phase, t: 2, short: false, high: 300 })).toBe(0)
    expect(push({ phase: 'count', t: 2, short: false })).toBe(0)
    expect(push({ phase: 'count', t: 9.9, short: false })).toBe(1)
  })
  it('stays in the quiet until one has seen both, and not for ever', () => {
    const f: Flight = { ...boarding(), phase: 'float', high: 600_000 }
    for (let i = 0; i < 200; i++) fly(f, 0.1)
    expect(f.switched).toBe(false)
    for (let i = 0; i < 100; i++) fly(f, 0.1)
    expect(f.switched).toBe(true)
    expect(heard({ ...f, t: f.nudged! + 1 })).toBe(PENCIL)
    expect(f.phase).toBe('float')
    f.looked = LOOK
    expect(fly(f, 0.1)).toBe('sit')
  })
  it('can be passed over, and then ends in the same place', () => {
    const f = boarding(true)
    skip(f)
    for (let i = 0; i < 1500 && f.phase !== 'landed'; i++) fly(f, 0.1)
    expect(f.phase).toBe('landed')
  })
  it('comes down on its legs, slower and slower', () => {
    let [last, speed] = [descent(0).high, Infinity]
    for (let k = 0.02; k <= 1; k += 0.02) { const { high } = descent(k); expect(last - high).toBeLessThanOrEqual(speed + 1e-6); speed = last - high; last = high }
    expect(descent(1)).toMatchObject({ high: 9, side: 0 })
    expect(Math.abs(descent(1).lean)).toBeLessThan(1e-6)
  })
})
describe('what they say', () => {
  it('fits: nobody is cut off by the next one, nor by what comes next', () => {
    for (const [phase, lines] of Object.entries(SAID)) lines.forEach((l, i) => {
      const end = lines[i + 1]?.at ?? (LONG as Partial<Record<Phase, number>>)[phase as Phase] ?? Infinity
      expect(end - l.at, `${phase}: ${l.say}`).toBeGreaterThanOrEqual(Math.min(1, reads(l.say)))
      expect(Object.values(CREW)).toContain(l.who)
      expect(l.say).not.toMatch(/alien|your planet|your people|NASA/i)
    })
  })
  it('is silent while one looks at the earth', () => {
    expect(heard({ phase: 'float', t: 60, short: false })).toBe(null)
    expect(heard({ phase: 'poll', t: 1.2, short: false })?.who).toBe(CREW.boss)
  })
})
describe('the site', () => {
  it('has a rocket as high as a building of 35 stories, in one piece', () => {
    expect(ROCKET.top).toBeGreaterThan(340)
    const { bells, foot, one, two, neck, lander, capsule, nose, top } = ROCKET
    const all = [bells, foot, one, two, neck, lander, capsule, nose, top]
    expect(all).toEqual([...all].sort((a, b) => a - b))
    expect(HIGH).toBeGreaterThan(lander)
  })
  it('can be walked from the bus to the hatch', () => {
    const all = solids()
    /** The floor one stands on there, from about that height. */
    const stand = (x: number, z: number, y: number) => all.filter((b) => b.kind === 'wall' && inside(b.outline, x, z) && b.high <= y + STEP).reduce((h, b) => Math.max(h, b.high), -Infinity)
    const free = (x: number, z: number, y: number) => !all.some((b) => b.kind === 'wall' && inside(b.outline, x, z) && b.low < y + 5 && b.high > y + STEP)
    const go = (y: number, ...way: [number, number][]) => {
      way.slice(1).forEach(([x, z], i) => {
        const [a, b] = way[i]
        const n = Math.ceil(Math.hypot(x - a, z - b))
        for (let k = 0; k <= n; k++) {
          const [u, v] = [a + ((x - a) * k) / n, b + ((z - b) * k) / n]
          expect(free(u, v, y), `${u} ${v} at ${y}`).toBe(true)
          const next = stand(u, v, y)
          expect(Math.abs(next - y), `${u} ${v} from ${y}`).toBeLessThan(STEP)
          y = next
        }
      })
      return y
    }
    const y = go(1, [0, BUS.near], [0.5, 512], [-13, 500], [-13, 479], [-33, 479], [-33, 455], [-10, 450], [-10, 420], [0, 300], [0, 60], [-48, 40])
    expect(y).toBe(TOP)
    go(HIGH, [LIFT.x, 16], [-34, 3], [ARM.x1, 3], [WHITE.x1 - 1, 3])
    // through the side as well, for whoever carries something
    go(1.1, [-46, 479], [-30, 479])
  })
  it('has no step in it that is too high', () => {
    let last = TOP
    for (const s of ramp()) expect(last - s.y).toBeLessThan(STEP), (last = s.y)
    expect(last - 1).toBeLessThan(STEP)
    expect(floorAt(0, 0)).toBe(TOP)
    expect(floorAt(0, 3000)).toBe(1)
    expect(floorAt(400, 3000)).toBe(null)
  })
  it('has every door between two rooms', () => {
    for (const d of DOORS) expect(ROOMS.some((r) => inside(r.outline, d.x, d.z)), d.id).toBe(true)
  })
  it('has a bus and a lift that arrive', () => {
    expect([busAt(0), busAt(BUS.takes)]).toEqual([BUS.far, BUS.near])
    expect([busAt(0, true), busAt(BUS.takes, true)]).toEqual([BUS.near, BUS.far])
    expect([liftAt(0), liftAt(LIFT.takes)]).toEqual([LIFT.low, LIFT.high])
    let last = BUS.far
    for (let t = 0; t <= BUS.takes; t += 0.1) { const z = busAt(t); expect(z).toBeLessThanOrEqual(last + 1e-9); expect(last - z).toBeLessThan(13); last = z }
  })
  it('is far enough off that one sees it before one hears it', () => {
    expect(late(STAND.z0)).toBeGreaterThan(5)
    expect(freightAt(599)).toBe(-1)
    expect(freightAt(20)).toBe(20)
    expect(freightHigh(2)).toBe(0)
    expect(freightHigh(20)).toBeGreaterThan(1000)
    expect(HOLD).toBeGreaterThan(10)
    expect(lasts(boarding())).toBe(LONG.poll)
  })
})

describe('seen from outside', () => {
  it('in a few moments, never long, and never when something is asked of anybody', () => {
    const f = boarding()
    const seen: Record<string, number> = {}
    let order = ''
    for (let i = 0; i < 200_000 && f.phase !== 'landed'; i++) {
      const cut = outside(f)
      if (cut) {
        expect(['poll', 'ask', 'light1', 'light2']).not.toContain(f.phase)
        expect(cut.t).toBeLessThan(cut.takes)
        if (!(cut.view in seen)) order += ` ${cut.view}`
        seen[cut.view] = (seen[cut.view] ?? 0) + 0.02
      }
      sat(f, 0.02, 0, null)
    }
    expect(order).toBe(' pad water stage earth legs')
    expect(seen.pad + seen.water).toBeLessThan(13)
    for (const v of ['stage', 'earth', 'legs']) { expect(seen[v]).toBeGreaterThan(4.5); expect(seen[v]).toBeLessThan(6.5) }
  })
  it('the engines light in front of the eye, and the whole rocket is past the tower before one sits in it again', () => {
    expect(outside({ phase: 'count', t: LONG.count - 3, short: false })?.view).toBe('pad')
    const till = CUTS[1].parts[0][2]
    expect(ROCKET.bells + rose(till)).toBeGreaterThan(TOWER.top)
  })
  it('where it is by the clock is where it flies', () => {
    const f = boarding()
    while (f.phase !== 'one') sat(f, 1 / 60, 0, null)
    for (let i = 0; i < 60 * 9; i++) sat(f, 1 / 60, 0, null)
    expect(Math.abs(f.high - HIGH - rose(f.t))).toBeLessThan(3)
  })
  it('the sound comes later than the light', () => {
    expect(roars(5, SPOTS.water[2])).toBe(0)
    expect(roars(8, SPOTS.water[2])).toBe(1)
  })
  it('the short one has the first of them at most', () => {
    const f = boarding(true)
    const seen = new Set<string>()
    for (let i = 0; i < 50_000 && f.phase !== 'landed'; i++) { const c = outside(f); if (c) seen.add(c.view); sat(f, 0.02, 0, null) }
    expect([...seen]).toEqual(['pad'])
  })
})
