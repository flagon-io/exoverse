import { describe, expect, it } from 'vitest'
import { airlock, ASIDE, BEFORE, INSIDE, moves, opens, told as said, turns } from './airlock'
import { crossing, type Does, FAR_BANK, NEAR_BANK, over, SECONDS, boatAt, turnedBy, yawOf, type Way } from './crossing'
import { bottom, RIVER, spot } from '../places/downstairs'
import { QUESTS } from './story'
import { arrives, firstDoor, HELLO, OUT } from './firstdoor'
import { BACK, CRACK, DOOR, dropAt, DROPS, flown, high, HITS, LEAN, lump, MIDDLE, ownGreen, sizeOf, wide } from './owngreen'
import { cuesIn, endOf, eyesOf, HOLD, holding, mayBegin, MOMENTS, readFor, saidAt, seenAs, stillAt, through, toward, turning } from './moments'

const names = ['coin', 'pushes', 'stops', 'stirs', 'wakes', 'settles', 'bumps', 'lands'] as const
const told = () => { const all: string[] = []; return { all, does: Object.fromEntries(names.map((n) => [n, () => void all.push(n)])) as Does } }
const ways: Way[] = [1, -1]
/** Somebody with their feet on a bank, and whoever is taken along from there. */
const stands = (way: Way) => { const [x, z] = spot(RIVER.ferry.a, way > 0 ? 1131 : 1064); return { x, y: bottom(x, z) + 5.4, z, yaw: yawOf(way), pitch: 0 } }

describe('a way through some numbers', () => {
  it('is at each of them when it should be, and never past any of them', () => {
    const [t, v] = [[0, 1, 1.4, 5, 6], [0, 4, 4, -3, 9]]
    t.forEach((at, i) => expect(through(t, v, at)).toBeCloseTo(v[i]))
    for (let at = -1; at < 7; at += 0.01) {
      const i = Math.max(0, Math.min(t.length - 2, t.findLastIndex((o) => o <= at)))
      expect(through(t, v, at)).toBeGreaterThanOrEqual(Math.min(v[i], v[i + 1]) - 1e-9)
      expect(through(t, v, at)).toBeLessThanOrEqual(Math.max(v[i], v[i + 1]) + 1e-9)
    }
  })
})
describe('passing over it', () => {
  it('takes half a second of holding, and letting go begins again', () => {
    let had = 0
    for (let i = 0; i < 4; i++) had = holding(had, true, 0.1)
    expect(had).toBeLessThan(HOLD)
    expect(holding(had, false, 0.1)).toBe(0)
    expect(holding(had, true, 0.2)).toBe(HOLD)
  })
  it('leaves nothing out that happens, and does nothing twice', () => {
    for (const at of [0, 3.3, 12.4, 19.9]) {
      const { all, does } = told()
      const m = crossing(1, does)
      for (const what of [...cuesIn(m, -1, at), ...cuesIn(m, at, m.seconds)]) what()
      expect(all).toEqual([...names])
    }
  })
})
it('begins only when nothing else goes on', () => {
  const calm = { playing: false, talking: false, open: false, driving: false, flying: false }
  expect(mayBegin(calm)).toBe(true)
  for (const k of Object.keys(calm)) expect(mayBegin({ ...calm, [k]: true })).toBe(false)
})
it('is remembered by a name of its own', () => { for (const id of MOMENTS) expect(seenAs(id)).toBe(`moment/${id}`) })

describe.each(ways)('the crossing, way %i', (way) => {
  const m = crossing(way, told().does)
  const from = stands(way)
  it('is one that there is, and short enough to watch', () => { expect(MOMENTS).toContain(m.id); expect(m.seconds).toBe(SECONDS); expect(m.seconds).toBeLessThanOrEqual(20) })
  it('ends with both feet on the other bank', () => {
    // also for somebody who was just jumping
    const end = endOf(m, { ...from, y: from.y + 3 })
    expect(end.y - 5.4).toBeCloseTo(bottom(end.x, end.z))
    expect(bottom(end.x, end.z)).toBeGreaterThan(RIVER.y)
    const r = Math.hypot(end.x, end.z + 1720)
    expect(way > 0 ? r < RIVER.from : r > RIVER.to).toBe(true)
  })
  it('begins and ends in one’s own eyes', () => {
    const eyes = eyesOf(m, from)
    for (const [at, s] of [[0, from], [m.seconds, endOf(m, from)]] as const) eyes(at).from.forEach((v, i) => expect(v).toBeCloseTo([s.x, s.y, s.z][i]))
  })
  it('never looks from under the ink, and never leaps', () => {
    const eyes = eyesOf(m, from)
    let was = eyes(0)
    for (let t = 0; t <= m.seconds; t += 1 / 60) {
      const now = eyes(t)
      expect(now.from[1]).toBeGreaterThan(RIVER.y + 3)
      expect(Math.hypot(...now.from.map((v, i) => v - was.from[i]))).toBeLessThan(1)
      was = now
    }
  })
  it('goes from one bank to the other, and says one thing at a time', () => {
    expect(boatAt(0, way)).toEqual(boatAt(1, -way as Way))
    expect(over(0)).toBe(0); expect(over(m.seconds)).toBe(1)
    expect(Math.hypot(boatAt(0, way)[0] - boatAt(1, way)[0], boatAt(0, way)[2] - boatAt(1, way)[2])).toBeCloseTo(NEAR_BANK - FAR_BANK)
    // ahead of it is where it goes
    const [a, b, z] = [boatAt(0, way), boatAt(1, way), turnedBy([0, 0, 1], way)]
    expect((b[0] - a[0]) * z[0] + (b[2] - a[2]) * z[2]).toBeCloseTo(NEAR_BANK - FAR_BANK)
    m.says.forEach(([at, line], i) => { expect(saidAt(m, at)?.line).toBe(line); if (i) expect(m.says[i - 1][0] + readFor(m.says[i - 1][1])).toBeLessThanOrEqual(at) })
    expect(saidAt(m, m.still)).not.toBeNull()
  })
})

describe('turning one’s head', () => {
  it.each([[0, 0, -20], [15, 2, 3], [0.5, 1, 20], [-9, -4, 9]])('goes the shorter way around, and never through one’s own head, to %i %i %i', (x, y, z) => {
    const from = { x: 0, y: 5.4, z: 0, yaw: 0, pitch: 0 }
    const eyes = eyesOf({ id: 'crossing', seconds: 3, still: 1, says: [], cues: [], eyes: turning(0, 1.5, () => [x, y, z]) }, from)
    let was = toward(eyes(0).from, eyes(0).to).yaw
    let around = 0
    for (let t = 0; t <= 1.5; t += 1 / 60) {
      const { from: a, to: b } = eyes(t)
      expect(Math.hypot(b[0] - a[0], b[2] - a[2])).toBeGreaterThan(3)
      const { yaw } = toward(a, b)
      const step = Math.abs(Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was)))
      expect(step).toBeLessThan(0.11)
      around += step
      was = yaw
    }
    expect(around).toBeLessThan(Math.PI + 0.05)
    expect(eyes(1.5).to).toEqual([x, y, z])
  })
})
describe('the first door', () => {
  const door = { x: 14, y: 1, z: -3 }
  const from = { x: 0, y: 6.4, z: 0, yaw: 2, pitch: 0.2 }
  const near = { x: 9, y: 1, z: -2 }
  const m = firstDoor({ door, near, lean: 2 }, () => {})
  it('takes about ten seconds, and is one that there is', () => { expect(MOMENTS).toContain(m.id); expect(m.seconds).toBeLessThan(13) })
  it('leaves one standing where one stood, looking at whoever has come', () => {
    const end = endOf(m, from)
    expect([end.x, end.y, end.z]).toEqual([0, 6.4, 0])
    const w = toward([0, 6.4, 0], [9, 6.4, -2])
    expect(end.yaw).toBeCloseTo(w.yaw)
  })
  it('stays within reach of one’s own head, and says hello once she is there', () => {
    const eyes = eyesOf(m, from)
    for (let t = 0; t <= m.seconds; t += 0.05) expect(Math.hypot(eyes(t).from[0], eyes(t).from[2])).toBeLessThan(2.01)
    expect(saidAt(m, OUT)).toBeNull()
    expect(saidAt(m, arrives(door, near) + 0.5)?.line).toBe(HELLO)
  })
})
describe('the first look at the Layover', () => {
  const all = QUESTS.find((q) => q.id === 'layover')!.steps[0].then!
  const does = () => { const ran: string[] = []; return { ran, does: Object.fromEntries((['locks', 'gives', 'parts', 'greets', 'lands'] as const).map((n) => [n, () => void ran.push(n)])) as Parameters<typeof airlock>[1] } }
  const from = { x: 0, y: 19.4, z: 14, yaw: 0.12, pitch: 0.04 }
  const m = airlock({ floor: 14, gate: 44, all }, does().does)
  const eyes = eyesOf(m, from)
  it('is one that there is, and takes twelve seconds', () => { expect(MOMENTS).toContain(m.id); expect(m.seconds).toBe(12) })
  it('says what the story says, and leaves nothing of it out', () => {
    const { during, after } = said(all)
    expect([...during, after].join(' ')).toBe(all)
    expect(after).not.toBe('')
    expect(m.says.map(([, line]) => line)).toEqual(during)
    m.says.forEach(([at, line], i) => expect(at + readFor(line)).toBeLessThanOrEqual(m.says[i + 1]?.[0] ?? m.seconds))
  })
  it('begins behind the door, and ends in the player’s own shoes', () => {
    expect(eyes(0).from[2]).toBeGreaterThan(44)
    const end = eyes(m.seconds)
    ;[0, 19.4, 14].forEach((v, i) => expect(end.from[i]).toBeCloseTo(v))
    expect(toward(end.from, end.to).yaw).toBeCloseTo(0.12)
  })
  it('goes through the door only once it is open, and under its frame', () => {
    for (let t = 0; t < m.seconds; t += 0.02) {
      const [x, y, z] = eyes(t).from
      if (Math.abs(z - 44.5) > 2) continue
      expect(opens(t)).toBeGreaterThan(0.95)
      expect(Math.hypot(x, y - 22)).toBeLessThan(6)
    }
    expect(eyes(INSIDE).from[2]).toBeLessThan(40)
    expect(opens(0)).toBe(0); expect(opens(m.seconds)).toBe(0)
  })
  it('keeps out of whoever makes room', () => {
    for (let t = 0; t <= m.seconds; t += 0.02) { const [x, y, z] = eyes(t).from; if (y < 14 + 8.6) expect(Math.hypot(x + ASIDE * moves(t), z - (14 - BEFORE))).toBeGreaterThan(4) }
    expect([turns(m.still), moves(m.still)]).toEqual([1, 1])
  })
  it('leaves nothing out that happens, whenever it is skipped', () => {
    for (const at of [0, 3, 8]) { const { ran, does: d } = does(); const k = airlock({ floor: 14, gate: 44, all }, d); for (const what of [...cuesIn(k, -1, at), ...cuesIn(k, at, k.seconds)]) what(); expect(ran).toEqual(['locks', 'gives', 'parts', 'greets', 'lands']) }
  })
})
describe('with reduced motion', () => {
  const m = airlock({ floor: 14, gate: 44, all: 'One. Two two. Three.' }, { locks() {}, gives() {}, parts() {}, greets() {}, lands() {} })
  it('shows somebody in the way when it says that they move over, and then aside', () => {
    const says = m.says[1][0]
    expect(moves(stillAt(m, says))).toBe(0); expect(turns(stillAt(m, says))).toBe(1)
    expect(moves(stillAt(m, m.seconds))).toBe(1)
    expect(saidAt(m, m.stills![2][0])?.line).toBe(m.says[1][1])
    expect(stillAt(m, -1e-6)).toBe(6)
  })
  it('is one picture where there is only one', () => expect(stillAt({ still: 3 }, 7)).toBe(3))
})
describe('one’s own green', () => {
  const door = { x: 0, y: 0, z: -17 }
  const from = { x: 0, y: 5.4, z: 0, yaw: 0.02, pitch: 0.05 }
  const ran: string[] = []
  const does = Object.fromEntries((['bursts', 'gathers', 'opens', 'settles'] as const).map((n) => [n, () => void ran.push(n)])) as Parameters<typeof ownGreen>[1]
  const m = ownGreen(door, does)
  it('is one that there is, takes eight seconds, and needs no words', () => { expect(MOMENTS).toContain(m.id); expect([m.seconds, m.says.length]).toEqual([8, 0]) })
  it('comes out of what was shot, and nothing is there before that', () => {
    expect([wide(0), wide(HITS), wide(BACK), high(BACK), sizeOf(0, 0)]).toEqual([0, 0, 0, 0, 0])
    expect([flown(0), flown(HITS)]).toEqual([0, 1])
    // all of it is back in the middle when there is a door
    for (let i = 0; i < DROPS; i++) { const [a, b] = dropAt(i, CRACK, MIDDLE); expect(Math.hypot(a, b)).toBeLessThan(0.01); expect(sizeOf(i, CRACK)).toBe(0); expect(dropAt(i, BACK, MIDDLE)[1]).toBeGreaterThan(-MIDDLE) }
    expect([wide(DOOR), high(DOOR), lump(DOOR)]).toEqual([1, 1, 0])
  })
  it.each([[0, -17], [2, -4], [0, -26]])('never goes further than a lean, nor into it (%i, %i)', (x, z) => {
    const eyes = eyesOf(ownGreen({ x, y: 0, z }, does), from)
    for (let t = 0; t <= 8; t += 0.05) { const [a, , b] = eyes(t).from; expect(Math.hypot(a, b)).toBeLessThan(LEAN + 0.01); expect(Math.hypot(a - x, b - z)).toBeGreaterThan(3.9) }
    expect(toward(eyes(8).from, eyes(8).to).yaw).toBeCloseTo(toward([0, 5.4, 0], [x, MIDDLE, z]).yaw)
  })
  it('leaves nothing out that happens', () => { for (const what of cuesIn(m, -1, 8)) what(); expect(ran).toEqual(['bursts', 'gathers', 'opens', 'settles']) })
})
