import { afterEach, beforeEach, expect, it } from 'vitest'
import { HUNT } from '@/rules/story/huntstops'
import { CASTLE_STOP } from '@/rules/story/officestop'
import type { Mark } from '@/rules/earth/landmarks'
import type { Point } from '@/rules/home/plan'
import { ARCHIVES, BRICKS, CAGE, CASTLE, CELLARS, DEEP, HALL, HOURS, joints, LIBRARY, LIFT, SECTIONS, shadowOf, thatDay, THIRTEEN, TOWER, UP, VAULT } from '@/rules/places/sites'
import { addGround, type Bare, dropLot, startWalk, walk, type Walker } from '@/rules/play/walk'
import { archivesIn } from '@/scene/earth/famous/archives-in'
import { castleIn } from '@/scene/earth/famous/castle-in'
import { libraryIn } from '@/scene/earth/famous/library-in'
import { recordsIn } from '@/scene/earth/famous/records-in'
import { drawLandmark } from '@/scene/earth/landmarks'

/** Out at sea, where nothing else stands. */
const SPOT = { x: 9000, z: 9000, turn: 0 }
const still = { forward: 0, right: 0, yaw: 0, run: false, jump: false }
const INSIDE: Partial<Record<Mark, () => Bare[]>> = { archives: () => archivesIn().solids, library: () => libraryIn().solids, rushmore: () => recordsIn().solids, castle: () => castleIn().solids }
let up: string[] = []
beforeEach(() => void (up = []))
afterEach(() => up.forEach(dropLot))
async function stand(mark: Mark) {
  for (const [name, all] of [['outside', (await drawLandmark(mark)).solids], ['inside', INSIDE[mark]?.() ?? []]] as const) addGround(name, all, SPOT, mark === 'castle' ? { open: CELLARS, under: [] } : undefined), up.push(name)
}
const from = ([x, z]: Point, y = 0): Walker => ({ ...startWalk(), x: SPOT.x + x, z: SPOT.z + z, y, vx: 0, vy: 0, vz: 0 })
/** Walks in straight lines, as somebody would who knows the way, and fails if anything is in it. */
function go(w: Walker, points: Point[], near = 1.5) {
  for (const [u, v] of points) {
    const [x, z] = [SPOT.x + u, SPOT.z + v]
    let time = 0
    while (Math.hypot(w.x - x, w.z - z) > near) {
      walk(w, { ...still, forward: 1, yaw: Math.atan2(w.x - x, w.z - z) }, 1 / 30)
      if ((time += 1 / 30) > 60) throw new Error(`stuck at ${(w.x - SPOT.x).toFixed(1)}, ${w.y.toFixed(1)}, ${(w.z - SPOT.z).toFixed(1)} on the way to ${u}, ${v}`)
    }
  }
  return w
}
const stop = (mark: Mark) => [...HUNT, CASTLE_STOP].find((s) => 'mark' in s.on && s.on.mark === mark)!
/** Close enough to use it: nine feet. */
const reaches = (w: Walker, mark: Mark, id: string) => { const p = [...stop(mark).props, ...stop(mark).folk].find((o) => o.id === id)!; expect([id, Math.hypot(w.x - SPOT.x - p.x, w.z - SPOT.z - p.z) < 9, Math.abs(w.y - (p.y ?? 0)) < 4.5]).toEqual([id, true, true]) }

it('lets one walk through the whole burglary, up the steps and out through the shop', async () => {
  await stand('archives')
  const w = go(from(stop('archives').land!), [[4, 170], [4, 95], [6, 60], [9, 3]])
  expect(w.y).toBeCloseTo(UP, 0)
  reaches(w, 'archives', 'plaque')
  go(w, [[20, 30], [32, 44], [52, 45], [81, 58]]), reaches(w, 'archives', 'wax')
  go(w, [[86, 48]]), reaches(w, 'archives', 'archivist')
  go(w, [[62, 30], [54, 37]]), reaches(w, 'archives', 'cap')
  go(w, [[63, 30], [63, 13], [98, 13], [98, 2]])
  expect(w.y).toBeCloseTo(UP, 0)
  w.y -= LIFT.up
  go(w, [[98, 13], [7, 14]]), reaches(w, 'archives', 'keypad')
  go(w, [[1, 13], [1, 2], [6, -6]]), reaches(w, 'archives', 'night')
  go(w, [[5, -2]]), reaches(w, 'archives', 'lowered')
  go(w, [[1, 2], [1, 13], [63, 13], [63, 27], [54, 34]]), reaches(w, 'archives', 'pickles')
  go(w, [[55, 28], [70, 30], [70, 35]]), reaches(w, 'archives', 'slip'), reaches(w, 'archives', 'warmer')
  go(w, [[63, 28], [63, 13], [-100, 13], [-100.5, 40], [-109, 60], [-107, 80.5]]), reaches(w, 'archives', 'cashier')
  go(w, [[-117, 78], [-119.5, 100], [-119.5, 118], [-119, 180]])
  expect(w.y).toBeLessThan(1)
})
it('leads through the castle: behind the paint, down, past the guard, through the floor and to the gate', async () => {
  await stand('castle')
  const w = go(from(stop('castle').land!), [[-5.5, 80], [-5.5, 10], [-4, -9]])
  expect(w.y).toBeCloseTo(0.5, 0)
  for (const [id, spots] of [['step', [[-42, -9], [-51, -20]]], ['touch', [[-43, -9], [-51, 2]]], ['large', [[-19, -9], [-19, -19]]], ['larger', [[13, -9], [14, -19]]], ['back', [[20, -9], [29, 2]]], ['paint', [[43, -9], [55, -9]]]] as [string, Point[]][]) go(w, spots, 2.2), reaches(w, 'castle', id), go(w, [[spots[0][0], -9]], 2.2)
  go(w, [[CAGE.x, CAGE.z]])
  expect(w.y).toBeCloseTo(0.5, 0)
  w.y -= CAGE.up
  go(w, [[40, -9]])
  expect(w.y).toBeCloseTo(DEEP, 0)
  go(w, [[12, -8]]), reaches(w, 'castle', 'closet')
  go(w, [[12, 3.4]]), reaches(w, 'castle', 'ear')
  go(w, [[12, -8], [-10, -9], [-14, -14.5]]), reaches(w, 'castle', 'openings')
  go(w, [[-33, -9], [-33, -2.8]]), reaches(w, 'castle', 'glassworks')
  go(w, [[-52, -9], [-52, -14.5]]), reaches(w, 'castle', 'stones')
  go(w, [[-55, -9], [-70, -9], [-82, -9], [-87, -4]]), reaches(w, 'castle', 'glass')
  go(w, [[-87, -14]]), reaches(w, 'castle', 'signs')
  go(w, [[-83, -4]]), reaches(w, 'castle', 'bell')
  go(w, [[-74, 4]])
  for (const id of ['cup', 'plant', 'reports']) reaches(w, 'castle', id)
  go(w, [[-81, 11], [-92, 9]]), reaches(w, 'castle', 'head')
})
it('has a floor under every step of the castle, also in its doorways, for whoever wanders about', async () => {
  await stand('castle')
  let seed = 7
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const out: string[] = []
  for (const seconds of [1 / 60, 1 / 10])
    for (const [x, z, y] of [[66, -9, DEEP], [30, -9, DEEP], [12, 2, DEEP], [-3, -9, DEEP], [-33, -9, DEEP], [-58, -9, DEEP], [-75, -9, DEEP], [66, -9, 0.5], [55, -9, 0.5], [-5, 30, 0.5]])
      for (let k = 0; k < 12; k++) {
        const w = from([x, z], y)
        let yaw = dice() * 2 * Math.PI
        for (let t = 0; t < 25; t += seconds) {
          if (dice() < seconds / 2.5) yaw = dice() * 2 * Math.PI
          walk(w, { ...still, forward: 1, yaw, run: k % 2 > 0, jump: k % 4 > 1 && dice() < seconds }, seconds)
          // half a foot lower is the lawn, for whoever finds the way out
          if (w.y < y - 0.9) { out.push(`from ${x}, ${z}: ${(w.x - SPOT.x).toFixed(1)}, ${w.y.toFixed(1)}, ${(w.z - SPOT.z).toFixed(1)}`); break }
        }
      }
  expect(out).toEqual([])
}, 30000)
it('has a tower whose shadow says the hour, on five stones that one can tell apart', async () => {
  const at = HOURS.map((h) => BRICKS[h])
  at.forEach((a, i) => at.slice(i + 1).forEach((b) => expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(40)))
  for (const h of HOURS) expect(Math.hypot(...([0, 1].map((n) => shadowOf('independence', [TOWER.x, TOWER.z], TOWER.ball, thatDay(h))[n] - BRICKS[h][n]) as Point))).toBeLessThan(1)
  expect(HOURS).toContain(THIRTEEN)
  await stand('independence')
  const w = go(from(stop('independence').land!), [[26, 89]])
  reaches(w, 'independence', 'clock')
  for (const h of HOURS) go(w, [BRICKS[h]], 4), reaches(w, 'independence', `stone${h}`)
})
it('gets one into the reading room, to three lamps, eight figures and the desk', async () => {
  await stand('library')
  const w = from(stop('library').land!)
  go(w, ROUTES.library)
  reaches(w, 'library', 'librarian')
})
it('goes around the last head, down the canyon and into the hall', async () => {
  await stand('rushmore')
  const w = go(from([20, 440]), [[48, 430]])
  reaches(w, 'rushmore', 'scope3')
  go(w, [[148, 408], [215, 300], [254, 180], [254, -75], [HALL.x + 4, -75], [HALL.x + 2, HALL.z + 4]])
  reaches(w, 'rushmore', 'torch')
  go(w, [[HALL.x, HALL.z - 40], [VAULT.x, VAULT.z + 34]])
  for (const s of SECTIONS) go(w, [[VAULT.x + (s.x - VAULT.x) * 0.5, VAULT.z + (s.z - VAULT.z) * 0.5], [VAULT.x + (s.x - VAULT.x) * 0.84, VAULT.z + (s.z - VAULT.z) * 0.84]], 2.5), reaches(w, 'rushmore', s.id)
  go(w, [[VAULT.x + 17, VAULT.z], [VAULT.x + 14, VAULT.z + 6]]), reaches(w, 'rushmore', 'returns')
})
/** From where one lands to the round desk. */
const ROUTES: Record<string, Point[]> = { library: [[0, 200], [0, 60], [0, 14]] }

it('leaves no doorway between two rooms open to what is behind the walls', () => {
  // the ones that lead out of the building, or are lined by whatever stands around them
  for (const [rooms, out] of [[ARCHIVES, ['vestibule 2', 'way out 2']], [CASTLE, ['entry 2']], [LIBRARY, ['hallway 2']]] as const) {
    const { all, loose } = joints(rooms)
    expect(loose).toEqual(out)
    for (const j of all) expect([j.of, j.same]).toEqual([j.of, true])
  }
  expect(joints(ARCHIVES).all.map((j) => j.of.join(' '))).toEqual(['service cabin above', 'cabin below corridor'])
  expect(joints(CASTLE).all).toHaveLength(6)
})
it('lets nobody fly out through a ceiling', async () => {
  for (const [mark, rooms] of [['archives', ARCHIVES], ['castle', CASTLE], ['library', LIBRARY]] as const) {
    await stand(mark)
    for (const r of rooms) {
      const mid = r.outline.reduce<Point>((s, p) => [s[0] + p[0] / r.outline.length, s[1] + p[1] / r.outline.length], [0, 0])
      const w = from(mid, r.y)
      for (let i = 0; i < 30 * 12; i++) walk(w, { ...still, jump: true, fly: { high: 400, fast: 40, flames: 1, fins: 1 } }, 1 / 30)
      expect([r.id, w.y < r.y + (r.over ?? r.high)]).toEqual([r.id, true])
    }
    up.splice(0).forEach(dropLot)
  }
})
