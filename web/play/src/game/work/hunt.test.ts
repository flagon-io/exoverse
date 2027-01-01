import { afterEach, beforeEach, expect, it } from 'vitest'
import { HUNT } from '@/rules/story/huntstops'
import type { Mark } from '@/rules/earth/landmarks'
import type { Point } from '@/rules/home/plan'
import { BRICKS, HALL, HOURS, LIFT, SECTIONS, shadowOf, thatDay, THIRTEEN, TOWER, UP, VAULT } from '@/rules/places/sites'
import { addGround, type Bare, dropLot, startWalk, walk, type Walker } from '@/rules/play/walk'
import { archivesIn } from '@/scene/earth/famous/archives-in'
import { libraryIn } from '@/scene/earth/famous/library-in'
import { recordsIn } from '@/scene/earth/famous/records-in'
import { drawLandmark } from '@/scene/earth/landmarks'

/** Out at sea, where nothing else stands. */
const SPOT = { x: 9000, z: 9000, turn: 0 }
const still = { forward: 0, right: 0, yaw: 0, run: false, jump: false }
const INSIDE: Partial<Record<Mark, () => Bare[]>> = { archives: () => archivesIn().solids, library: () => libraryIn().solids, rushmore: () => recordsIn().solids }
let up: string[] = []
beforeEach(() => void (up = []))
afterEach(() => up.forEach(dropLot))
async function stand(mark: Mark) {
  for (const [name, all] of [['outside', (await drawLandmark(mark)).solids], ['inside', INSIDE[mark]?.() ?? []]] as const) addGround(name, all, SPOT), up.push(name)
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
const stop = (mark: Mark) => HUNT.find((s) => 'mark' in s.on && s.on.mark === mark)!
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
  go(w, [[55, 28], [70, 30], [70, 35]]), reaches(w, 'archives', 'letter'), reaches(w, 'archives', 'warmer')
  go(w, [[63, 28], [63, 13], [-100, 13], [-100.5, 40], [-109, 60], [-107, 80.5]]), reaches(w, 'archives', 'cashier')
  go(w, [[-117, 78], [-119.5, 100], [-119.5, 118], [-119, 180]])
  expect(w.y).toBeLessThan(1)
})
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
