import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { inTheWay, kerbsOf, TRUNK } from './clearing'
import { CROOKED } from './crooked'
import type { Plan, Point } from './plan'
import { exits, frontOf, shapeOf, walksOf } from './walks'

const home = (name: string) => JSON.parse(readFileSync(`../../content/homes/starters/${name}.json`, 'utf8')) as Plan
const HOMES: [string, Plan][] = [...['family', 'bungalow', 'narrow', 'town'].map((n): [string, Plan] => [n, home(n)]), ['a crooked one', CROOKED]]
const street = { line: [[-400, 95], [400, 95]] as Point[], width: 30, kind: 'street' as const }

describe('the way to the door of a home', () => {
  it.each(HOMES)('has no tree on it: %s', (_, plan) => {
    const kerbs = kerbsOf(plan, [street])
    expect(kerbs).toHaveLength(1)
    const stops = inTheWay(plan, kerbs)
    const walks = walksOf(plan, kerbs)
    for (const { walk, end } of walks) for (const p of shapeOf(walk, end).line) expect(stops(p)).toBe(true)
    const { at, out } = frontOf(exits(plan), [plan.house.start[0], plan.house.start[1]])
    for (let far = 0; far < 12; far++) expect(stops([at[0] + out[0] * far, at[1] + out[1] * far])).toBe(true)
  })
  it('is free right in front of the door even where there is no street', () => {
    const plan = home('town')
    expect(kerbsOf(plan, [])).toEqual([])
    const { at, out } = frontOf(exits(plan), [plan.house.start[0], plan.house.start[1]])
    expect(inTheWay(plan, [])([at[0] + out[0] * 8, at[1] + out[1] * 8])).toBe(true)
  })
  it('leaves the rest of the yard its trees', () => {
    const plan = home('family')
    const stops = inTheWay(plan, kerbsOf(plan, [street]))
    let kept = 0
    for (let x = -60; x <= 60; x += 4) for (let z = 20; z <= 75; z += 4) if (!stops([x, z])) kept++
    expect(kept / (31 * 14)).toBeGreaterThan(0.8)
    const [{ walk }] = walksOf(plan, kerbsOf(plan, [street]))
    const [x, z] = walk.path.at(-1)!
    expect(stops([x + walk.width / 2 + TRUNK + 1, z - 5])).toBe(false)
  })
  it('knows no street in a path that leads up to the house', () => {
    const path = { line: [[0, 20], [0, 90]] as Point[], width: 6, kind: 'walk' as const }
    expect(kerbsOf(home('family'), [path])).toEqual([])
    expect(kerbsOf(home('family'), [{ ...street, aisle: true as const }])).toEqual([])
  })
})
