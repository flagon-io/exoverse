import { describe, expect, it } from 'vitest'
import { concern } from './assembly'
import { channelTwelve, closeTo, COMES, comesTo, gloveAt, HATS, LAYS, LEAVES, NEAR, RISES, roomFor, SECONDS, SEES, SPEAKS, told, TURNS } from './channeltwelve'
import { DECK, placeAt, SPOTS, TABLE } from '../places/hall'
import { cuesIn, endOf, eyesOf, MOMENTS, readFor, saidAt, stillAt, toward } from './moments'
import type { V3 } from '../space/planets'

const all = concern('').steps.find((s) => s.on.includes('concern:twelve'))!.then!
const nothing = { knocks() {}, stamps() {}, speaks() {}, ends() {} }
const [hx, hz] = SPOTS.hark
/** The hall with its door on either side: it goes wherever that wall was put. */
const room = (door: 1 | -1) => ({ glove: [hx * 0.84, DECK + 4.2, hz * 0.84] as V3, gus: [0, DECK, door * 12.4] as V3, table: [0, TABLE.high, 0] as V3, floor: DECK })
const from = (x: number, z: number, yaw = 0) => ({ x, y: DECK + 5.4, z, yaw, pitch: 0 })
const STANDS = [from(3, 10.5), from(-10, -2, 2), from(9, -4, -2), from(0, 9.8, 3)]

describe('channel twelve', () => {
  it('is a moment that there is, and takes twelve seconds', () => {
    const m = channelTwelve(room(1), all, nothing)
    expect(MOMENTS).toContain(m.id)
    expect(m.seconds).toBe(12)
  })
  it('says what the story says, all of it, with time to read it', () => {
    expect(told(all).join(' ')).toBe(all)
    for (const s of told(all)) expect(s).not.toBe('')
    expect(told(all)[2]).toContain('Gus')
    const { says } = channelTwelve(room(1), all, nothing)
    says.forEach(([at, line], i) => expect(at + readFor(line)).toBeLessThanOrEqual(says[i + 1]?.[0] ?? SECONDS))
  })
  it('only plays for whoever is in the room', () => {
    expect(roomFor({ x: 3, z: 10 }, room(1))).toBe(true)
    expect(roomFor({ x: 0, z: 20 }, room(1))).toBe(false)
  })
  it.each([1, -1] as const)('looks at the glove, then at Gus, and ends in one’s own shoes: door %i', (door) => {
    const r = room(door)
    for (const s of STANDS) {
      const m = channelTwelve(r, all, nothing)
      const eyes = eyesOf(m, s)
      const near = eyes(4.4)
      expect(Math.hypot(near.from[0] - r.glove[0], near.from[2] - r.glove[2])).toBeCloseTo(NEAR)
      expect(near.to[0]).toBeCloseTo(r.glove[0]); expect(near.to[2]).toBeCloseTo(r.glove[2])
      const seen = eyes(SPEAKS + 1)
      expect(seen.to[0]).toBeCloseTo(r.gus[0]); expect(seen.to[2]).toBeCloseTo(r.gus[2])
      const end = endOf(m, s)
      expect([end.x, end.y, end.z]).toEqual([s.x, s.y, s.z])
      const last = eyes(SECONDS)
      expect(toward(last.from, last.to).yaw).toBeCloseTo(end.yaw)
      // never into the floor or the roof, nor through the glass
      for (let t = 0; t <= SECONDS; t += 0.05) {
        const [x, y, z] = eyes(t).from
        expect(y).toBeGreaterThan(DECK + 4.5); expect(y).toBeLessThan(DECK + 8)
        expect(Math.hypot(x, z)).toBeLessThan(13)
      }
    }
  })
  it('goes over the hats of whoever sits there', () => {
    const eyes = eyesOf(channelTwelve(room(1), all, nothing), from(0, 9.8))
    for (let t = 0; t < SECONDS; t += 0.02) {
      const [x, y, z] = eyes(t).from
      for (let i = 0; i < 9; i++) { const a = (i * 2 * Math.PI) / 9; if (Math.hypot(x - Math.sin(a) * 7, z - Math.cos(a) * 7) < 0.9) expect(y).toBeGreaterThan(DECK + HATS - 0.4) }
    }
  })
  it('turns around evenly, in less than half a turn', () => {
    for (const door of [1, -1] as const) {
      const eyes = eyesOf(channelTwelve(room(door), all, nothing), STANDS[0])
      let [around, was] = [0, NaN]
      for (let t = TURNS; t <= SEES; t += 1 / 60) {
        const { yaw } = toward(eyes(t).from, eyes(t).to)
        const step = Math.abs(Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was))) || 0
        expect(step).toBeLessThan(0.1)
        around += step; was = yaw
      }
      expect(around).toBeLessThan(Math.PI)
    }
  })
  it('has the glove on the glass while one is close, and back in its place at the end', () => {
    expect(gloveAt(0)).toEqual({ up: 0, flat: 0, tips: 0 })
    expect(gloveAt(SECONDS)).toEqual({ up: 0, flat: 0, tips: 0 })
    expect(gloveAt(RISES).up).toBeLessThan(-2)
    for (let t = LAYS; t < LEAVES; t += 0.1) expect(gloveAt(t).flat).toBe(1)
    expect(COMES).toBeLessThan(TURNS)
  })
  it('leaves nothing out that happens, whenever it is skipped', () => {
    for (const at of [0, 4, 9]) {
      const ran: string[] = []
      const m = channelTwelve(room(1), all, { knocks: () => ran.push('knocks'), stamps: () => ran.push('stamps'), speaks: () => ran.push('speaks'), ends: () => ran.push('ends') })
      for (const what of [...cuesIn(m, -1, at), ...cuesIn(m, at, m.seconds)]) what()
      expect(ran).toEqual(['knocks', 'stamps', 'stamps', 'speaks', 'ends'])
    }
  })
  it('is two pictures for whoever wants nothing to move', () => {
    const m = channelTwelve(room(1), all, nothing)
    expect(stillAt(m, 1)).toBeGreaterThan(LAYS); expect(stillAt(m, 1)).toBeLessThan(TURNS)
    expect(stillAt(m, SPEAKS + 1)).toBeGreaterThan(SEES)
    expect(saidAt(m, SPEAKS + 1)?.line).toContain('Gus')
  })
  it('stays between the glass and the table', () => {
    const [x, , z] = closeTo(room(1))
    expect(Math.hypot(x, z)).toBeGreaterThan(TABLE.r); expect(Math.hypot(x, z)).toBeLessThan(8)
  })
  it('has Gus stop at the door, where no hat is in between, wherever that wall was put', () => {
    // where the glove really is: to the side of the middle of its window
    const l = Math.hypot(hx, hz), [s, c] = [hx / l, hz / l]
    const eye = closeTo({ ...room(1), glove: [hx - s * 1.74 + c * 0.95, DECK + 4.2, hz - c * 1.74 - s * 0.95] })
    expect(comesTo([eye[0], eye[2]], 0)).toEqual([0, 12.4])
    for (const door of [0, Math.PI]) {
      const [x, z] = comesTo([eye[0], eye[2]], door)
      expect(Math.hypot(x - Math.sin(door) * 12.4, z - Math.cos(door) * 12.4)).toBeLessThan(3)
      for (let i = 0; i < 9; i++) for (let k = 0; k <= 1; k += 0.02) {
        const c = placeAt(i, 7)
        if (Math.hypot(c.x - eye[0], c.z - eye[2]) < 3) continue
        expect(Math.hypot(eye[0] + (x - eye[0]) * k - c.x, eye[2] + (z - eye[2]) * k - c.z)).toBeGreaterThan(1.75)
      }
    }
  })
})
