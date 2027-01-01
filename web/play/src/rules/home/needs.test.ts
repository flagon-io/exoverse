import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { homeNamed as file } from './homes.fixture'
import { known } from './furniture'
import { raise } from './house'
import { CATALOGUE, type Layout, original, rulesOf } from './layout'
import { lackFor, lacks, NEEDS, tell, TOPS } from './needs'
import type { Plan } from './plan'
import { HOMES, shedless, starter } from './starters'
import { QUESTS } from '../story/story'
import { useOf } from './uses'

/** A home without some kinds of things. */
const without = (plan: Plan, ...kinds: string[]): Plan => ({ ...plan, floors: Object.fromEntries(Object.entries(plan.floors).map(([k, f]) => [k, { ...f, things: f.things.filter(([kind]) => !kinds.includes(kind)), devices: f.devices.filter((d) => !kinds.includes(d.kind)) }])) as Plan['floors'] })
const shell = (): Plan => { const p = file('cottage'); return { ...p, floors: Object.fromEntries(Object.entries(p.floors).map(([k, f]) => [k, { ...f, things: [], devices: [] }])) as unknown as Plan['floors'], site: { ...p.site, solids: [] } } }

describe('what the story needs at home', () => {
  // whatever chores.ts counts happens at home, and so does all that one does with the things in a house
  const chores = readFileSync('src/game/work/chores.ts', 'utf8')
  const said = new Set([...chores.matchAll(/\bdid\('([a-z:]+)'\)/g)].map(([, on]) => on))
  const home = (on: string) => said.has(on) || /^(use|grow|ship):/.test(on) || ['desk', 'store', 'drawn', 'out'].includes(on)
  it('has an entry for every step at home', () => {
    expect(said.size).toBeGreaterThan(12)
    const forgotten = QUESTS.flatMap((q) => q.steps.filter((t) => t.on.some(home) && !NEEDS.some((n) => n.steps.some(([quest, on]) => quest === q.id && t.on.includes(on)))).map((t) => `${q.id}: ${t.say}`))
    expect(forgotten).toEqual([])
  })
  it('names only quests and steps that there are, and things that can be drawn or bought', () => {
    for (const n of NEEDS) {
      for (const [quest, on] of n.steps) expect(QUESTS.find((q) => q.id === quest)?.steps.some((t) => t.on.includes(on)), `${n.id}: ${quest} ${on}`).toBe(true)
      if (n.add) expect(n.kinds, n.add).toContain(CATALOGUE.find((m) => m.name === n.add)?.kind)
      for (const k of n.kinds) expect(known(k) || TOPS.includes(k) || ['door', 'router', 'trashcan'].includes(k), k).toBe(true)
      expect(!!n.instead, n.id).toBe(n.how !== 'stops')
    }
  })
  it('counts what the steps count', () => {
    for (const q of QUESTS) for (const t of q.steps) {
      if (!t.on.every((o) => o.startsWith('use:')) || t.on.includes('use:hatch')) continue
      const need = NEEDS.find((n) => n.how === 'stops' && n.steps.some(([quest, on]) => quest === q.id && t.on.includes(on)))!
      // a pantry is on the list of the first one, but nobody can do anything with it
      expect(need.kinds.toSorted(), q.id).toEqual(t.on.map((o) => o.slice(4)).filter((k) => useOf(k)).toSorted())
    }
  })
  it('finds nothing to say about the homes we give away', () => {
    for (const id of Object.keys(HOMES) as (keyof typeof HOMES)[]) for (const plan of [starter(id), shedless(id)]) expect(lacks(plan).map((l) => l.what), id).toEqual([])
    expect(lacks(file('cottage')).filter((l) => l.stops)).toEqual([])
  })
  it('says where the story stops in an empty house, and one thing once', () => {
    const all = lacks(shell())
    expect(all[0]).toMatchObject({ id: 'kitchen', stops: true, name: 'Out of bed' })
    expect(all.filter((l) => l.stops).map((l) => l.id)).toEqual(['kitchen', 'table', 'dishes', 'bed', 'washer', 'dryer', 'computer'])
    expect(tell(all)).toBe('7 things missing. The story stops at “Out of bed”')
    expect(new Set(all.map((l) => l.add)).size).toBe(all.length)
    const doorless = { ...shell(), floors: Object.fromEntries(Object.entries(shell().floors).map(([k, f]) => [k, { ...f, doors: [] }])) as unknown as Plan['floors'] }
    expect(lacks(doorless).map((l) => l.id)).toContain('door')
  })
  it('takes whatever does the same', () => {
    const plan = starter('family')
    expect(lacks(without(plan, 'dishwasher', 'washer', 'dryer', 'fridge')).filter((l) => l.stops)).toEqual([])
    expect(lacks(without(plan, 'bed')).filter((l) => l.stops)).toEqual([])
    // a computer on a desk gets its screen by itself (settle.ts), and one without a desk doesn't
    expect(lacks(without(plan, 'monitor')).map((l) => l.id)).not.toContain('computer')
    expect(lacks(without(plan, 'monitor', 'computer')).map((l) => l.id)).toContain('computer')
  })
  it('counts how it is furnished, and not only what is on the plan', () => {
    const plan = without(starter('family'), 'bed', 'sofa')
    expect(lacks(plan)[0]).toMatchObject({ id: 'bed', quest: 'laundry' })
    expect(lacks(plan, [...original(plan), { kind: 'bed', x: 0, y: 1, z: 0 }]).filter((l) => l.stops)).toEqual([])
    expect(lackFor(lacks(plan), 'laundry', ['laundry'])?.id).toBe('bed')
    expect(lackFor(lacks(plan), 'dishes', ['dish'])).toBeUndefined()
  })
})

// the server says the same, in Go: internal/content/needs_test.go tries these again
it('writes down some homes and what they lack, for the server', async () => {
  const moved = (plan: Plan, kind: string) => original(plan).filter((i) => i.kind === kind)
  const tries = (['cottage', 'starters/family', 'starters/narrow', 'starters/bungalow', 'starters/town'] as const).flatMap((name) => [[], ['bed', 'sofa'], ['monitor', 'fridge', 'range', 'sink'], [...TOPS], ['chair', 'gamer', 'greenchair', 'redchair', 'stool', 'dryer', 'range', 'tub']].flatMap((drop) => {
    const plan = without(file(name), ...drop)
    const [chairs, beds] = [moved(plan, 'greenchair'), moved(plan, 'washer')]
    const layout: Layout = { moved: Object.fromEntries(chairs.map(({ key, layer, y, z, turn }) => [key, { layer, x: 400, y, z, turn }])), removed: beds.map((b) => b.key), added: drop.length % 2 ? [] : [{ key: 'new.1', kind: 'garden', layer: 'main', x: 30, y: 0, z: 30, turn: 0, w: 4, d: 4, h: 1 }] }
    return [null, layout].map((l) => ({ name, drop, layout: l, lacks: lacks(plan, l ? rulesOf(raise(plan)).furnish(l) : undefined).map((o) => o.id) }))
  }))
  await expect(`${JSON.stringify(tries, null, 1)}\n`).toMatchFileSnapshot('../../../../../internal/content/testdata/needs.json')
})
