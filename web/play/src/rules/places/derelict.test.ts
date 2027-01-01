import { expect, it } from 'vitest'
import { type Cleaner, cleaners, clear, derelict, ENTRY, FAST, hurt, meets, roomAt, ROOMS, SIZE, way, work } from './derelict'
import { dice } from '../base/rough'

const MANY = Array.from({ length: 200 }, (_, i) => i * 37 + 1)
const awake = (seed: number) => { const s = derelict(seed); const all = cleaners(s); all.forEach((c) => (c.mood = 'rounds')); return { s, all } }
/** Follows the doors from one room to another, as somebody on foot would. */
const walk = (s: ReturnType<typeof derelict>, to: number) => way(s, s.rooms[0], s.rooms[to])

it('is the same ship for the same number, and another for another', () => {
  expect(derelict(5)).toEqual(derelict(5))
  expect(new Set(MANY.map((n) => JSON.stringify(derelict(n).rooms))).size).toBeGreaterThan(150)
})
it('has all that the story needs, wherever the rooms ended up', () => {
  for (const n of MANY) {
    const s = derelict(n)
    expect(s.rooms).toHaveLength(ROOMS)
    expect(new Set(s.rooms.map((r) => `${r.x} ${r.z}`)).size).toBe(ROOMS)
    for (const kind of ['lock', 'purser', 'cabin', 'bridge']) expect(s.rooms.filter((r) => r.kind === kind)).toHaveLength(1)
    // nobody gets past the purser, and there are more cleaners than the story asks for
    expect(s.rooms[1].kind).toBe('purser')
    expect(s.doors.filter((d) => d.of.includes(0))).toHaveLength(1)
    expect(cleaners(s).length).toBeGreaterThan(3)
    expect(Math.max(...s.rooms.map((r) => r.far))).toBe(s.rooms.find((r) => r.kind === 'bridge')!.far)
  }
})
it('can be walked through from end to end, and only through the doors', () => {
  for (const n of MANY) {
    const s = derelict(n)
    for (const r of s.rooms) {
      const all = walk(s, r.id)
      expect([all[0].id, all.at(-1)!.id, all.length]).toEqual([0, r.id, r.far + 1])
      for (let i = 1; i < all.length; i++) expect(clear(s, [all[i - 1].x, all[i - 1].z], [all[i].x, all[i].z])).toBe(true)
      // out of the ship there is no way: every wall is closed, but for the doors
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const to = [r.x + u * SIZE, r.z + v * SIZE] as const
        const next = roomAt(s, ...to)
        const door = next && s.doors.some((d) => d.of.includes(r.id) && d.of.includes(next.id))
        expect(clear(s, [r.x, r.z], [...to])).toBe(!!door)
      }
    }
  }
})
it('lets the cleaners sleep until somebody wakes them', () => {
  const s = derelict(3)
  const [c] = cleaners(s)
  const was = { ...c }
  for (let i = 0; i < 100; i++) expect(work(s, c, [c.x + 3, c.z], 0.1, dice(1))).toBe(null)
  expect(c).toEqual(was)
})
it('keeps a cleaner in its own room as long as there is no dirt', () => {
  for (const n of MANY.slice(0, 30)) {
    const { s, all } = awake(n)
    const roll = dice(n)
    for (const c of all) for (let i = 0; i < 600; i++) { work(s, c, ENTRY, 0.05, roll); expect(roomAt(s, c.x, c.z)!.id).toBe(c.home) }
  }
})
it('sees somebody, comes after them and sprays, but not all the time', () => {
  const { s, all: [c] } = awake(8)
  const r = s.rooms[c.home]
  const me: [number, number] = [r.x - 8, r.z + 8]
  const said: (string | null)[] = []
  for (let i = 0; i < 200; i++) said.push(work(s, c, me, 0.05, dice(1)))
  expect(said.find((o) => o)).toBe('seen')
  const sprays = said.filter((o) => o === 'spray').length
  expect(sprays).toBeGreaterThan(1)
  expect(sprays).toBeLessThan(6)
})
it('follows through doors, never through walls, and not onto the carpet', () => {
  for (const n of MANY.slice(0, 40)) {
    const { s, all } = awake(n)
    const c = all[0]
    const home = s.rooms[c.home]
    // somebody runs from that room all the way back to the lock
    const flee = way(s, home, s.rooms[0])
    let [x, z] = [home.x, home.z]
    let leg = 1
    let was: Cleaner = { ...c }
    for (let i = 0; i < 900; i++) {
      const to = flee[Math.min(leg, flee.length - 1)]
      const left = Math.hypot(to.x - x, to.z - z)
      if (left < 1) leg++
      else { x += ((to.x - x) / left) * Math.min(left, 0.75); z += ((to.z - z) / left) * Math.min(left, 0.75) }
      work(s, c, [x, z], 0.05, dice(2))
      if (c.x !== was.x || c.z !== was.z) expect(clear(s, [was.x, was.z], [c.x, c.z])).toBe(true)
      expect(Math.hypot(c.x - was.x, c.z - was.z)).toBeLessThan(FAST * 0.05 + 1e-6)
      expect(roomAt(s, c.x, c.z)!.far).toBeGreaterThan(0)
      was = { ...c }
    }
    expect(c.mood).toBe('rounds')
    expect(roomAt(s, c.x, c.z)!.id).toBe(c.home)
  }
})
it('is hit by what flies at it, and hurt most where it looks from', () => {
  const { s, all } = awake(8)
  const c = all[0]
  const r = s.rooms[c.home]
  Object.assign(c, { x: r.x, z: r.z - 10, yaw: Math.PI }) // it looks this way
  const p: [number, number, number] = [r.x, 3.7, r.z + 5]
  const ahead: [number, number, number] = [0, 0, -1]
  expect(meets(all, p, ahead, 60)).toMatchObject({ c: { id: c.id }, eye: true })
  expect(meets(all, [r.x, 1.5, r.z + 5], ahead, 60)).toMatchObject({ c: { id: c.id }, eye: false })
  expect(meets([c], [r.x, 5.4, r.z + 5], ahead, 60)).toBe(null)
  expect(meets([c], p, ahead, 5)).toBe(null)
  c.yaw = 0 // from behind there is no eye
  expect(meets([c], p, ahead, 60)).toMatchObject({ eye: false })
  const before = { ...all[1], x: r.x, z: r.z }
  expect(meets([c, before], p, ahead, 60)!.c).toBe(before)
  expect([hurt(c, false), hurt(c, false), hurt(c, false), c.mood, hurt(c, false), c.mood]).toEqual([false, false, false, 'dirt', true, 'gone'])
  expect(meets([c], p, ahead, 60)).toBe(null)
  expect(hurt(before, true)).toBe(true)
})
