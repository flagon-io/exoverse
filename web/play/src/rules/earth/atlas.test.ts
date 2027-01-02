import { describe, expect, it } from 'vitest'
import { boxAt, CLOSEST, DOT, fits, GAP, GROUPS, isOff, type Kind, type Show, KINDS, kindOf, layOut, NEARBY, type Node, openUp, type Pin, shelve, spotIn, stepOfScale, TRIP } from './atlas'
import { TRADES, type Trade } from './brands'

const pin = (id: string, kind: Kind, x: number, z: number, name = id, more: Partial<Pin> = {}): Pin => ({ id, kind, name, at: [x, z], ...more })
const wide = (t: string) => t.length * 8
/** A town full of things, always the same one. */
const town = (many: number, size = 12_000) => {
  let n = 7
  const dice = () => (n = (n * 48_271) % 2_147_483_647) / 2_147_483_647
  const kinds: Kind[] = ['bar', 'food', 'cafe', 'shop', 'fun', 'sight', 'service', 'home', 'gate']
  return Array.from({ length: many }, (_, i) => pin(`p${i}`, kinds[Math.floor(dice() * kinds.length)], (dice() - 0.5) * size, (dice() - 0.5) * size, `Place ${i}`))
}
const boxes = (n: Node) => {
  const [r, out] = [DOT / 2, [] as [number, number, number, number][]]
  out.push([n.x - r, n.y - r, n.x + r, n.y + r])
  if (n.side) { const [a, b, c, d] = boxAt(n.side, n.wide); out.push([n.x + a, n.y + b, n.x + c, n.y + d]) }
  return out
}

describe('kinds', () => {
  it('has one for every trade, in a group that is there', () => {
    for (const t of Object.keys(TRADES) as Trade[]) expect(KINDS[kindOf(t)].group, t).toBe('todo')
    for (const k of Object.values(KINDS)) if (k.group) expect(GROUPS[k.group]).toBeDefined()
    expect([kindOf('bowling'), kindOf('pub'), kindOf('pizza'), kindOf('coffee'), kindOf('hotel')]).toEqual(['fun', 'bar', 'food', 'cafe', 'bed'])
  })
  it('is off by its group or by itself', () => {
    expect(isOff(new Set(['todo']), 'bar')).toBe(true)
    expect(isOff(new Set(['bar']), 'bar')).toBe(true)
    expect(isOff(new Set(['bar']), 'food')).toBe(false)
  })
})

describe('looking for something', () => {
  const barstool = pin('a', 'bar', 0, 0, 'Quiet Barstool', { say: 'Bar' })
  it('puts a bar before a barcode, and wants all of the words', () => {
    expect(fits('bar', barstool)).toBeGreaterThan(fits('bar', pin('b', 'shop', 0, 0, 'Barcode', { say: 'Groceries' })))
    expect(fits('quiet bar', barstool)).toBeGreaterThan(0)
    expect(fits('quiet pizza', barstool)).toBe(0)
  })
  it('goes by the trade and by what one can do, and minds no accents', () => {
    expect(fits('bowling', pin('b', 'fun', 0, 0, 'Gutterball Lanes', { say: 'Bowling' }))).toBeGreaterThan(6)
    expect(fits('darts', pin('b', 'bar', 0, 0, 'X', { can: 'Throw three darts' }))).toBeGreaterThan(0)
    expect(fits('cafe', pin('c', 'cafe', 0, 0, 'X'))).toBeGreaterThan(0)
  })
  it('reads a spot on earth, and nothing that isn’t one', () => {
    expect(spotIn('48.858, 2.294')).toEqual({ lat: 48.858, lon: 2.294 })
    expect(spotIn('-33.8 151.2')).toEqual({ lat: -33.8, lon: 151.2 })
    for (const no of ['', 'bar 3', '95, 10', '10, 200', '12']) expect(spotIn(no), no).toBeNull()
  })
})

describe('the list', () => {
  const rows = (find: string, pins: Pin[], sort: 'near' | 'name' = 'near', from: [number, number] = [0, 0]) => Object.fromEntries(shelve(pins, { find, sort, from }).map((g) => [g.id, g.rows.map((r) => r.pin.id)]))
  it('sorts by what is near, from wherever one looks, or by name', () => {
    const pins = [pin('far', 'bar', 5000, 0, 'Anchor'), pin('close', 'bar', 100, 0, 'Zebra')]
    expect(rows('', pins).todo).toEqual(['close', 'far'])
    expect(rows('', pins, 'near', [5000, 0]).todo).toEqual(['far', 'close'])
    expect(rows('', pins, 'name').todo).toEqual(['far', 'close'])
  })
  it('ends where nearby ends, unless something is looked for', () => {
    const pins = [pin('bar', 'bar', NEARBY + 1, 0), pin('sight', 'sight', NEARBY + 1, 0), pin('trip', 'sight', TRIP + 1, 0)]
    expect(rows('', pins).todo).toEqual(['sight'])
    expect(rows('bar', pins).todo).toEqual(['bar'])
  })
  it('never lists or finds what nobody has found', () => {
    const pins = [pin('u', 'unknown', 0, 0, 'Something to see'), pin('o', 'other', 0, 0, 'Another player')]
    for (const find of ['', 'something', 'not found', 'player']) for (const all of Object.values(rows(find, pins))) expect(all).toEqual([])
  })
  it('has a shop one has been in twice: as a shop, and among those', () => {
    expect(rows('', [pin('s', 'bar', 0, 0, 's', { been: true })])).toMatchObject({ todo: ['s'], been: ['s'] })
  })
})

describe('dots', () => {
  it('loses nobody, and none of them lie on top of each other', () => {
    const pins = town(900)
    for (const scale of [0.02, 0.05, 0.13, 0.4]) {
      const nodes = layOut(pins, { scale, turn: 0.3, wide })
      expect(nodes.reduce((n, o) => n + o.pins.length, 0)).toBe(pins.length)
      const wrong: string[] = []
      for (const [i, a] of nodes.entries()) for (const b of nodes.slice(i + 1)) {
        if (Math.hypot(a.x - b.x, a.y - b.y) < GAP) wrong.push(`${a.id} on ${b.id}`)
        // two dots are round, and a name is a box
        for (const [i, p] of boxes(a).entries()) for (const [j, q] of boxes(b).entries()) if (i + j && p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1]) wrong.push(`${a.name} over ${b.name}`)
      }
      expect(wrong).toEqual([])
    }
  })
  it('is the same whatever order they come in', () => {
    const pins = town(300)
    const of = (all: Pin[]) => layOut(all, { scale: 0.1, turn: 0, wide }).map((n) => `${n.id} ${n.side} ${n.pins.length}`)
    expect(of(pins.toReversed())).toEqual(of(pins))
  })
  it('keeps the dear ones, and the one that is picked', () => {
    const pins = [pin('home', 'home', 0, 0, 'Home'), pin('bar', 'bar', 1, 0), pin('food', 'food', 2, 0)]
    const [one] = layOut(pins, { scale: 0.1, turn: 0, wide })
    expect([one.id, one.crowd, one.name]).toEqual(['home', false, 'Home'])
    expect(layOut(pins, { scale: 0.1, turn: 0, wide, chosen: 'food' })[0].id).toBe('food')
  })
  it('lists places or things, and looks through both', () => {
    const pins = [pin('h', 'home', 0, 0), pin('s', 'ship', 1, 0), pin('c', 'car', 2, 0), pin('b', 'bar', 3, 0)]
    const ids = (show: Show, find = '') => shelve(pins, { find, sort: 'near', from: [0, 0], show }).flatMap((g) => g.rows.map((r) => r.pin.id)).join('')
    expect([ids('places'), ids('things'), ids('both')]).toEqual(['hb', 'sc', 'hscb'])
    expect(ids('places', KINDS.car.one)).toBe('c')
  })
  it('makes a number of the rest, and says of which kind if it is one', () => {
    const two = (b: Kind) => layOut([pin('a', 'bar', 0, 0), pin('b', b, 1, 0)], { scale: 0.1, turn: 0, wide })[0]
    expect(two('bar')).toMatchObject({ crowd: true, mixed: false, name: KINDS.bar.many })
    expect(two('food')).toMatchObject({ crowd: true, mixed: true, name: '' })
  })
  it('leaves shops out from far up, and gives what is unknown no name', () => {
    expect(layOut([pin('a', 'shop', 0, 0)], { scale: 0.001, turn: 0, wide })).toEqual([])
    expect(layOut([pin('u', 'unknown', 0, 0)], { scale: 0.1, turn: 0, wide })[0].name).toBe('')
  })
  it('works them out for a scale that is never larger than the real one', () => {
    for (const s of [0.0001, 0.13, 0.22, 1, 2.5]) { expect(stepOfScale(s)).toBeLessThanOrEqual(s * 1.0001); expect(stepOfScale(s) * 2 ** (1 / 3)).toBeGreaterThan(s * 0.9999) }
  })
  it('opens a number up until they are apart, or says that it can’t', () => {
    const pins = [pin('a', 'bar', 0, 0), pin('b', 'bar', 200, 0)]
    const to = openUp(pins, 900, 600)!
    expect(to.x).toBe(100)
    expect(layOut(pins, { scale: stepOfScale(to.scale), turn: 0, wide })).toHaveLength(2)
    expect(to.scale).toBeLessThanOrEqual(CLOSEST)
    expect(openUp([pins[0], pin('c', 'bar', 1, 0)], 900, 600)).toBeNull()
  })
})
