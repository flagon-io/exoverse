import { afterAll, describe, expect, it } from 'vitest'
import { arch, type Deck, spans } from './bridges'
import type { Point } from '../home/plan'
import { readTile } from './tile'
import { addDecks, addGround, deckOver, dropLot, landBy, support } from '../play/walk'

describe('bridges', () => {
  it('makes one bridge of ways that go on into each other, whichever way they were drawn', () => {
    const [a, b, c] = spans([
      { a: '1', b: '2', line: [[0, 0], [100, 0]] },
      { a: '3', b: '2', line: [[400, 0], [100, 0]] },
      { a: '3', b: '4', line: [[400, 0], [500, 0]] },
    ])
    expect([a.part, b.part, c.part]).toEqual([[0, 0.2], [0.8, 0.2], [0.8, 1]])
    for (const o of [a, b, c]) expect(o).toMatchObject({ ends: [[0, 0], [500, 0]], high: [0, 0], long: 500 })
    expect([arch(a, 0), arch(a, 1)]).toEqual([0, expect.closeTo(0)])
  })
  it('stays up where three of them meet', () => {
    const all = spans([{ a: '1', b: 'x', line: [[0, 0], [300, 0]] }, { a: 'x', b: '2', line: [[300, 0], [600, 0]] }, { a: 'x', b: '3', line: [[300, 0], [300, 300]] }])
    expect(all.map((o) => o.high)).toEqual([[0, 16], [16, 0], [16, 0]])
  })
  it('keeps its place on the bridge when a road is shared out over two tiles', () => {
    const way = { type: 'way', id: 1, tags: { highway: 'primary', bridge: 'yes' }, geometry: [0, 100, 200, 300].map((lon) => ({ lat: 0, lon })) }
    const { roads } = readTile([way], (p) => [p.lon, p.lat], ([x]) => x > 120)
    expect(roads[0]).toMatchObject({ line: [[100, 0], [200, 0], [300, 0]], over: { part: [0.3333, 0.6667, 1] } })
  })
  it('carries whoever is on it over a valley', () => {
    const [over] = spans([{ a: '1', b: '2', line: [[0, 0], [400, 0]] }])
    const deck: Deck = { line: [[0, 0], [400, 0]] as Point[], over, half: 20, rails: [] }
    landBy((x) => (x > 2020 && x < 2380 ? -40 : 0))
    addGround('valley', [], { x: 2000, z: 0, turn: 0 })
    addDecks('valley', [deck])
    expect(deckOver(2200, 0)).toBeCloseTo(40 + 12)
    expect(support(2200, 5, 52)).toBeCloseTo(52)
    expect(support(2200, 5, 3)).toBe(0) // under it
    expect(deckOver(2200, 30)).toBe(0)
  })
  afterAll(() => { dropLot('valley'); landBy(() => 0) })
})
