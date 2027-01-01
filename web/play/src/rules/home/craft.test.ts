import { afterEach, describe, expect, it } from 'vitest'
import { readBlueprint } from './blueprint.schema'
import { addHole, addRoom, addWall, compile, CRAFT, cutWall, empty, hitAt, homeCraft, knock, STARTERS } from './craft'
import { raise } from './house'
import { HOME_PLAN } from './plan'
import { addLot, dropLot, startWalk, walk } from '../play/walk'

afterEach(() => dropLot('t'))
const step = (house: ReturnType<typeof raise>, from: [number, number, number], yaw: number, n = 240) => {
  addLot('t', house, { x: 3000, z: 3000, turn: 0 })
  const w = { ...startWalk(), x: 3000 + from[0], y: from[1], z: 3000 + from[2] }
  for (let i = 0; i < n; i++) walk(w, { forward: 1, right: 0, yaw, run: false, jump: false }, 1 / 60, () => true)
  return [w.x - 3000, w.y, w.z - 3000]
}
const box = () => addRoom(empty(), { floor: 'main', x: -10, z: -10, w: 20, d: 20, finish: 'plank' })

describe('building a house', () => {
  it.each(Object.entries(STARTERS))('%s makes a blueprint that stands', (_, { make }) => {
    const c = make()
    expect(CRAFT.safeParse(c).success).toBe(true)
    expect(() => raise(readBlueprint(compile(c)))).not.toThrow()
  })
  it('walks in through a door, and not through a wall', () => {
    const c = addHole(box(), 'door', 'main', 0, 10)!
    const house = raise(compile(c), 't.')
    expect(step(house, [0, 0, 20], 0)[2]).toBeLessThan(5)
    expect(step(house, [6, 0, 20], 0)[2]).toBeGreaterThan(9)
  })
  it('climbs its stairs', () => {
    const house = raise(compile(STARTERS.family.make()), 't.')
    const [x, y] = step(house, [-9, 1, 2.8], -Math.PI / 2, 360)
    expect(x).toBeGreaterThan(6)
    expect(y).toBeCloseTo(11, 0)
  })
  it('joins walls that meet, and knocks a stretch out of one with its window', () => {
    let c = addWall(addWall(empty(), { floor: 'main', along: 'x', line: 0, from: 0, to: 10 }), { floor: 'main', along: 'x', line: 0, from: 10, to: 20 })
    expect(c.walls).toHaveLength(1)
    c = addHole(c, 'window', 'main', 15, 0)!
    expect(c.openings).toHaveLength(1)
    c = cutWall(c, { floor: 'main', along: 'x', line: 0, from: 12, to: 18 })
    expect(c.walls.map((w) => [w.from, w.to])).toEqual([[0, 12], [18, 20]])
    expect(c.openings).toHaveLength(0)
  })
  it('knocks down the wall one points at, up to the next one', () => {
    const c = addWall(box(), { floor: 'main', along: 'z', line: 0, from: -10, to: 10 })
    const hit = hitAt(c, 'main', 5, 10)!
    expect(hit).toEqual({ what: 'wall', wall: { floor: 'main', along: 'x', line: 10, from: 0, to: 10 } })
    expect(knock(c, hit).walls.filter((w) => w.along === 'x' && w.line === 10)).toMatchObject([{ from: -10, to: 0 }])
  })
  it('copies the home without changing it', () => {
    const before = JSON.stringify(HOME_PLAN)
    const c = homeCraft()
    const plan = compile(c)
    expect(plan.floors.main.walls).toHaveLength(HOME_PLAN.floors.main.walls.length)
    expect(new Set(plan.floors.main.doors.map((d) => d[0]))).toEqual(new Set(HOME_PLAN.floors.main.doors.map((d) => d[0])))
    compile(knock(c, hitAt(c, 'main', 15, 12.5) ?? { what: 'things', index: 0 }))
    expect(JSON.stringify(HOME_PLAN)).toBe(before)
  })
})
