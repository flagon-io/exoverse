import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { compare, CLOSE, type Part, same } from './alike'
import { readBlueprint } from './blueprint.schema'
import { readForm } from './form'
import { CROOKED } from './crooked'
import { form } from './forming'
import { planIn } from './homes.fixture'
import { original } from './layout'
import { open } from './opening'
import type { Plan } from './plan'

const HOMES = '../../content/homes'
const files = [...readdirSync(`${HOMES}/starters`).map((f) => `starters/${f}`), 'cottage.json']
/** Homes that don't belong in the repository can be held against themselves as well: MORE_HOMES names a folder of files like the cottage. It only ever says how many of what, and no measurement. */
const more = process.env.MORE_HOMES
const read = (path: string) => { const { craft: _, ...plan } = planIn(path); return plan as Plan }
/** What is built in the game from parts, which has a form of its own. */
const crafts = (JSON.parse(readFileSync('../../internal/craft/testdata/crafts.json', 'utf8')) as { craft: { name: string }; plan: Plan }[]).map((o, i): [string, () => Plan] => [`built in the game ${i + 1}: ${o.craft.name}`, () => { const { craft: _, ...plan } = readBlueprint(o.plan); return plan as Plan }])
const all: [string, () => Plan][] = [...files.map((f): [string, () => Plan] => [f, () => read(`${HOMES}/${f}`)]), ['a crooked house', () => readBlueprint(CROOKED)], ...crafts, ...(more ? readdirSync(more).filter((f) => f.endsWith('.json')).map((f, i): [string, () => Plan] => [`home ${i + 1}`, () => read(`${more}/${f}`)]) : [])]

describe.each(all)('%s', (name, load) => {
  const plan = load()
  const { form: f, left } = open(plan)
  const back = form(readForm(JSON.parse(JSON.stringify(f))))
  const found = compare(plan, readBlueprint(JSON.parse(JSON.stringify(back.plan))))
  it('comes out the same', () => {
    if (process.env.SAY) console.log(name, Object.entries(found).filter(([, t]) => t.of || t.extra).map(([k, t]) => `${k} ${t.of - t.lost.length}/${t.of}${t.extra ? ` +${t.extra}` : ''} (${(t.off * 12).toFixed(4)}")`).join(', '), '| kept:', left.map((l) => `${l.many} ${l.what}${l.level ? ` (${l.level})` : ''}`).join(', ') || 'nothing')
    expect((Object.keys(found) as Part[]).filter((k) => !same(found[k]))).toEqual([])
    expect(Math.max(...Object.values(found).map((t) => t.off))).toBeLessThan(CLOSE)
  })
  // or a home that is taken to another server would have its furniture mixed up
  it('calls its furniture the same', () => expect(original(readBlueprint(JSON.parse(JSON.stringify(back.plan)))).map((i) => i.key).toSorted()).toEqual(original(plan).map((i) => i.key).toSorted()))
  it('has nothing wrong with it', () => expect(back.problems).toEqual([]))
})

it('keeps what it has no word for, and says so', () => {
  const { form: f, left } = open(CROOKED)
  expect(left.map((l) => l.what)).toEqual(expect.arrayContaining(['lowered walls', 'openings between stairs', 'sides of stairs', 'posts of railings', 'roofs with a shape of their own', 'doors without an opening']))
  expect(f.kept?.house?.wells).toEqual(CROOKED.house.wells)
  expect(f.buildings[0].levels.map((l) => [l.id, l.floor, !!l.basement])).toEqual([['base', -7.5, true], ['main', 1.4, false], ['up', 10.6, false]])
})
it('gives each room its own piece of a ceiling that ends somewhere', () => {
  const plan = planIn(`${HOMES}/cottage.json`)
  const [all, ...rest] = [plan.house.zones.main[0], ...plan.house.zones.main.slice(1)]
  const one = { ...plan, house: { ...plan.house, zones: { ...plan.house.zones, main: [[[[0, 0], [36, 0], [36, 26], [0, 26]], all[1], all[2], [[0, 0], [10, 0], [10, 26], [0, 26]]]] } } } as Plan
  expect(rest).toHaveLength(1)
  const rooms = form(readForm(JSON.parse(JSON.stringify(open(one).form)))).plan.house.zones.main
  expect(rooms.map(([q, , , over]) => [Math.max(...q.map((p) => p[0])), over && Math.max(0, ...over.map((p) => p[0]))])).toEqual([[20, 10], [36, 0]])
})
it('shares corners, also where a wall stops at the face of the next', () => {
  const b = open(CROOKED).form.buildings[0]
  const middle = b.walls.find((w) => w.level === 'main' && Math.abs(w.thick - 5.5 / 17) < 0.001 && w.short?.[0] === 0.27)!
  expect(b.corners[middle.path[0]]).toEqual([18, 0])
  expect(b.walls.filter((w) => w.path.includes(middle.path[0])).length).toBe(2)
})
