import { describe, expect, it } from 'vitest'
import { backed, barred, carried, perched } from './backed'
import { raise, turned } from './house'
import { CATALOGUE, type Item, rulesOf } from './layout'
import { HOMES, starter } from './starters'

describe('what belongs against a wall', () => {
  it.each(Object.keys(HOMES) as (keyof typeof HOMES)[])('goes there with its back to it in the starter %s', (id) => {
    const house = raise(starter(id), 't.')
    const [back, rules] = [backed(house), rulesOf(house)]
    const make = (name: string, x: number, z: number, turn: number): Item => ({ ...rules.create(CATALOGUE.find((m) => m.name === name)!, 'main', x, z), turn })
    let some = 0
    for (const wall of house.BLOCKS.filter((b) => b.kind === 'wall' && b.layer === 'main' && b.outline.length === 4 && b.high - b.low > 6)) {
      const [p, q, r] = wall.outline
      const mid = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2]
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 5) continue
      for (const turn of [0, 90, 200]) for (const g of [1, -1]) {
        const way = [-(q[1] - p[1]), q[0] - p[0]].map((n) => (n * g) / Math.hypot(q[0] - p[0], q[1] - p[1]))
        const [x, z] = [mid[0] + way[0] * 2.6, mid[1] + way[1] * 2.6]
        const now = back(make('Kitchen sink', x, z, turn))
        expect([0, 90, 180, 270]).toContain(now.turn)
        // right behind it is a wall, and right in front of that none
        const at = (off: number) => turned(now.x, now.z, now.turn, [0, -now.d / 2 - off])
        const inWall = ([u, v]: number[]) => house.BLOCKS.some((b) => b.kind === 'wall' && b.layer === 'main' && b.low < 1.2 && b.outline.length === 4 && Math.min(...b.outline.map((o) => o[0])) <= u && Math.max(...b.outline.map((o) => o[0])) >= u && Math.min(...b.outline.map((o) => o[1])) <= v && Math.max(...b.outline.map((o) => o[1])) >= v)
        expect(inWall(at(0.1))).toBe(true)
        expect(inWall(at(0.01))).toBe(false)
        some++
      }
    }
    expect(some).toBeGreaterThan(3)
  })
  it('puts a screen on the cabinet that has none, and knows what bars a door', () => {
    const house = raise(starter('family'), 't.')
    const rules = rulesOf(house)
    const make = (name: string, x = 0, z = 0) => rules.create(CATALOGUE.find((m) => m.name === name)!, 'main', x, z)
    const [stand, screen] = [make('TV cabinet', 5, 5), make('Large TV, for on a cabinet')]
    const on = perched(screen, [stand])!
    expect([on.x, on.z, on.y]).toEqual([5, 5, stand.y + stand.h])
    expect(perched(screen, [stand, on])).toBeNull()
    // whoever moves the cabinet takes the screen along
    const [, there] = carried(stand, { ...stand, x: 9, z: 7, turn: 90 }, [stand, { ...on, x: 6 }])
    expect([there.x, there.z, there.y, there.turn]).toEqual([...turned(9, 7, 90, turned(0, 0, -stand.turn, [1, 0])).map((n) => Math.round(n * 1000) / 1000), on.y, (((90 - stand.turn + on.turn) % 360) + 360) % 360])
    expect(carried(stand, { ...stand, x: 9 }, [stand, { ...on, x: 40 }])).toHaveLength(1)
    const door = house.DOORS.find((d) => d.layer === 'main')!
    const [x, z] = turned(door.x, door.z, door.closed, [door.width / 2, 1.2])
    expect(barred(house, make('Chair', x, z))).toBe(true)
    expect(barred(house, make('Chair', x + 60, z))).toBe(false)
  })
  it('leaves alone what goes anywhere, and what is far from any wall', () => {
    const house = raise(starter('family'), 't.')
    const rules = rulesOf(house)
    const chair = rules.create(CATALOGUE.find((m) => m.name === 'Chair')!, 'main', 0, 0)
    expect(backed(house)(chair)).toBe(chair)
    const sink = { ...rules.create(CATALOGUE.find((m) => m.name === 'Kitchen sink')!, 'main', 0, 0), x: 200, z: 200 }
    expect(backed(house)(sink)).toBe(sink)
  })
})
