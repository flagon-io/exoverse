import { describe, expect, it } from 'vitest'
import { homeNamed as file } from './homes.fixture'
import { known } from './furniture'
import { raise } from './house'
import { CATALOGUE, type Item, type Layout, EMPTY, original, rulesOf } from './layout'
import { NEEDS } from './needs'
import { ALL_PRICED, countPriced, owes, PRICED, pricedAs, priceOf, without } from './priced'
import { HOMES, starter } from './starters'

const at = (kind: string, n: number, w = 3): Item => ({ key: `new.${n}`, kind, layer: 'main', x: n * 5, y: 0, z: 0, turn: 0, w, d: 2, h: 3 })

describe('what costs money in a home', () => {
  it('is nothing that a quest needs', () => {
    for (const n of NEEDS) {
      if (n.add) { const m = CATALOGUE.find((o) => o.name === n.add)!; expect(priceOf({ kind: m.kind, w: m.size[0] }), n.add).toBe(0) }
      // whatever counts for it, some of that is free
      const kinds = n.kinds.filter((k) => CATALOGUE.some((m) => m.kind === k))
      if (kinds.length) expect(CATALOGUE.filter((m) => kinds.includes(m.kind) && !priceOf({ kind: m.kind, w: m.size[0] })).length, n.id).toBeGreaterThanOrEqual(n.many ?? 1)
    }
  })
  it('leaves the everyday things free', () => {
    for (const name of ['Queen bed', 'Dining table', 'Chair', 'Sofa', 'Fridge', 'Kitchen sink', 'Base cabinet', 'Plant', 'TV on a stand', 'TV on the wall', 'Monitor on a foot', 'Storage locker', 'Toilet', 'Bathtub', 'Rug', 'Raised bed, 4 × 4']) {
      const m = CATALOGUE.find((o) => o.name === name)!
      expect(priceOf({ kind: m.kind, w: m.size[0] }), name).toBe(0)
    }
  })
  it('can all be drawn, and be had in the catalogue', () => {
    for (const id of ALL_PRICED) {
      for (const kind of PRICED[id].kinds) expect(known(kind), kind).toBe(true)
      expect(CATALOGUE.some((m) => pricedAs({ kind: m.kind, w: m.size[0] }) === id), id).toBe(true)
      expect(Number.isInteger(PRICED[id].price) && PRICED[id].price > 0).toBe(true)
    }
    const kinds = ALL_PRICED.flatMap((id) => PRICED[id].kinds)
    expect(new Set(kinds).size).toBe(kinds.length)
  })
  it('charges nobody for the home they came with', () => {
    for (const id of Object.keys(HOMES) as (keyof typeof HOMES)[]) { const there = countPriced(original(starter(id))); expect(owes(there, there, {}).total, id).toBe(0) }
  })
  it('counts more than the home came with and more than one owns', () => {
    const there = countPriced([at('hottub', 1), at('hottub', 2), at('firepit', 3), at('sofa', 4), at('screen', 5, 5.6), at('screen', 6, 3.9)])
    expect(there).toEqual({ hottub: 2, firepit: 1, bigtv: 1 })
    expect(owes(there, { hottub: 1 }, { firepit: 4 })).toEqual({ all: [{ id: 'hottub', name: 'Hot tub', many: 1, price: 2400 }, { id: 'bigtv', name: 'Large TV', many: 1, price: 600 }], total: 3000 })
  })
  it('takes out what isn’t paid for, the last one first, and nothing else', () => {
    const layout: Layout = { ...EMPTY, added: [at('hottub', 1), at('sofa', 2), at('hottub', 3), at('firepit', 4)] }
    const short = owes(countPriced(layout.added), {}, { hottub: 1 })
    expect(without(layout, short).added.map((i) => i.key)).toEqual(['new.1', 'new.2'])
    expect(owes(countPriced(without(layout, short).added), {}, { hottub: 1 }).total).toBe(0)
  })
  it('lets a table stand under a pergola', () => {
    const { problem } = rulesOf(raise(starter('family')))
    const over = { ...at('pergola', 0, 11), x: 0, z: 0, d: 10, h: 8.6 }
    const under = { ...at('patiotable', 0, 4), key: 'new.t', x: 0, z: 0, d: 4, h: 2.4 }
    for (const [a, b] of [[over, under], [under, over]]) expect(problem(a, [a, b]) ?? '').not.toContain('Overlaps the pat')
    expect(problem({ ...over, key: 'new.o' }, [over])).not.toBeNull()
  })
})

// the server counts the same, in Go: internal/content/priced_test.go tries these again
it('writes down some homes and what they have that costs money, for the server', async () => {
  const tries = ['cottage', 'starters/family', 'starters/narrow', 'starters/bungalow', 'starters/town'].flatMap((name) => {
    const plan = file(name)
    const own = original(plan)
    const [out, big] = [own.filter((i) => pricedAs(i)).slice(0, 1), own.filter((i) => i.kind === 'television' || i.kind === 'screen').slice(0, 1)]
    const layout: Layout = { moved: Object.fromEntries(big.map(({ key, layer, x, y, z, turn }) => [key, { layer, x, y, z, turn }])), removed: out.filter((o) => !big.includes(o)).map((i) => i.key), added: [at('hottub', 1, 6), at('hottub', 2, 6), at('screen', 3, 4.5), at('screen', 4, 4.4), at('chair', 5), at('statue', 6)] }
    return [null, layout].map((l) => ({ name, layout: l, count: countPriced(l ? rulesOf(raise(plan)).furnish(l) : own) }))
  })
  await expect(`${JSON.stringify(tries, null, 1)}\n`).toMatchFileSnapshot('../../../../../internal/content/testdata/priced.json')
})
