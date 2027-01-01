import { describe, expect, it } from 'vitest'
import { clear, countOf, covers, fits, places, tuck, WHOLE, advise, countdown, nextRipe, ripeIn, snapBed, CROPS, cropOf, cropParts, grown, life, middleOf, seasons, sow, spots, squareAt, squaresOf, water } from './garden'

const tomato = cropOf('t')!
describe('a bed of square feet', () => {
  it('has a square for every foot, and finds each by its middle', () => {
    expect(squaresOf(8, 4)).toEqual([8, 4])
    for (let i = 0; i < 32; i++) expect(squareAt(8, 4, ...middleOf(8, 4, i))).toBe(i)
    expect(squareAt(8, 4, 4.2, 0)).toBeNull()
  })
  it('plants every crop inside of its square', () => {
    for (const c of CROPS) {
      expect(spots(c.each)).toHaveLength(c.each)
      for (const [u, v] of spots(c.each)) expect(Math.max(Math.abs(u), Math.abs(v))).toBeLessThan(0.5)
      expect(cropParts(c, true).length).toBeGreaterThanOrEqual(cropParts(c, false).length)
    }
    expect(new Set(CROPS.map((c) => c.letter)).size).toBe(CROPS.length)
  })
  it('counts from the last frost', () => {
    const s = seasons(tomato, new Date(Date.UTC(2027, 4, 1)))
    expect([s.inside, s.out].map((d) => d?.toISOString().slice(0, 10))).toEqual(['2027-03-20', '2027-05-08'])
  })
})
describe('growing', () => {
  it('is slow without water and never goes past ripe', () => {
    const s = sow(tomato, 0)
    const [dry, wet] = [grown(s, 60), grown(water(s, 0), 60)]
    expect(wet).toBeCloseTo(60 / life(tomato))
    expect(dry).toBeLessThan(wet / 2)
    expect(grown(s, 1e9)).toBe(1)
  })
  it('keeps what it has when it is watered again', () => {
    const s = water(sow(tomato, 0), 0)
    expect(grown(water(s, 50), 50)).toBeCloseTo(grown(s, 50))
  })
})
describe('planning', () => {
  const four = { x: 0, z: 0, w: 4, d: 4 }
  it('keeps a path between two beds, and lines them up', () => {
    const b = snapBed({ x: 7.6, z: 0.7, w: 4, d: 4 }, [four], 3)
    expect([b.x, b.z, b.tight, b.over]).toEqual([7, 0, false, false])
    expect(b.gaps).toEqual([{ from: [5, 0], to: [2, 0], feet: 3 }])
  })
  it('stays on the grid of the bed nearby', () => {
    const b = snapBed({ x: 10.3, z: 12.2, w: 8, d: 4 }, [{ ...four, x: 0.4 }], 3)
    expect((b.x - 4 - 0.4 + 2) % 1).toBeCloseTo(0)
  })
  it('knows when it lies on another one, or too close to it', () => {
    expect(snapBed({ x: 1, z: 0, w: 4, d: 4 }, [four], 3).over).toBe(true)
    expect(snapBed({ x: 5.4, z: 0, w: 4, d: 4 }, [four], 3, 0.1).tight).toBe(true)
  })
  it('puts the tall ones to the north', () => {
    const bed = (crops: Record<number, string>) => [{ ...four, key: 'a', turn: 0, crops: Object.fromEntries(Object.entries(crops).map(([i, c]) => [i, [...c]])) }]
    const shade = (crops: Record<number, string>, north = 0) => advise(bed(crops), north).filter((a) => /sun/.test(a.say))
    expect(shade({ 0: 'p', 4: 't' })).toHaveLength(1)
    expect(shade({ 0: 't', 4: 'p' })).toHaveLength(0)
    expect(shade({ 0: 't', 4: 'p' }, Math.PI)).toHaveLength(1)
  })
  it('knows friends, foes, and lonely corn', () => {
    const said = (crops: Record<number, string>) => advise([{ ...four, key: 'a', turn: 0, crops: Object.fromEntries(Object.entries(crops).map(([i, c]) => [i, [...c]])) }], 0)
    expect(said({ 0: 't', 1: 'a' })).toMatchObject([{ good: true }])
    expect(said({ 0: 't', 1: 'k' })[0].good).toBeUndefined()
    expect(said({ 0: 'q', 1: 'q' }).some((a) => /Corn/.test(a.say))).toBe(true)
    expect(said(Object.fromEntries([0, 1, 2, 4, 5, 6, 8, 9, 10].map((i) => [i, 'q'])))).toEqual([])
  })
})
describe('sharing a square', () => {
  const [basil, carrot, radish, lettuce, cucumber] = ['a', 'r', 'd', 'l', 'c'].map((l) => cropOf(l)!)
  it('has room for half of one thing and half of another', () => {
    const half = tuck(tuck([], { c: 'r', q: WHOLE }), { c: 'l', q: covers('half', 0.3, 0, lettuce) })
    expect(half).toEqual([{ c: 'r', q: 5 }, { c: 'l', q: 10 }])
    expect([countOf(carrot, 5), countOf(lettuce, 10)]).toEqual([8, 2])
  })
  it('lets basil grow at the feet of a tomato, but not a cabbage', () => {
    const both = tuck([{ c: 't', q: WHOLE }], { c: 'a', q: 8 })
    expect(both).toHaveLength(2)
    expect(tuck(both, { c: 'a', q: 1 })[1].q).toBe(9)
    expect(tuck(both, { c: 'g', q: WHOLE })).toEqual([{ c: 'g', q: WHOLE }])
    expect(clear(both, 8)).toEqual([{ c: 't', q: WHOLE }])
  })
  it('gives nobody less room than they need', () => {
    expect(covers('quarter', 0.1, 0.1, tomato)).toBe(WHOLE)
    expect(covers('quarter', 0.3, 0.1, cucumber)).toBe(10)
    expect(tuck([{ c: 'c', q: 10 }], { c: 'd', q: 8 })).toEqual([{ c: 'd', q: 8 }])
  })
  it('keeps every plant in its own quarters', () => {
    for (const c of CROPS.filter((o) => o.each >= 4)) for (const [u, v] of places(c, 8)) expect(Math.min(u, v)).toBeGreaterThan(0)
    expect(fits([{ c: 'd', q: 1 }], radish, 2)).toBe(true)
    expect(fits([{ c: 'd', q: 1 }], basil, 1)).toBe(false)
  })
})
it('says how long it takes until something is ripe, and is right about it', () => {
  const c = cropOf('d')!
  const dry = sow(c, 1000)
  for (const s of [dry, water(dry, 1000), water(dry, 1100)]) {
    const left = ripeIn(s, 1100)
    expect(grown(s, 1100 + left)).toBeCloseTo(1)
    expect(grown(s, 1100 + left - 5)).toBeLessThan(1)
  }
  // a tomato drinks more than one can of water, and goes on slowly without
  const t = water(sow(cropOf('t')!, 0), 0)
  expect(ripeIn(t, 0)).toBe(300)
  expect(ripeIn(t, 300)).toBe(0)
  const o = water(sow(cropOf('o')!, 0), 0)
  expect(grown(o, ripeIn(o, 0))).toBeCloseTo(1)
  expect(nextRipe([o, t], 0)).toBe(300)
  expect(nextRipe([t], 300)).toBeNull()
  expect([0, 5, 65, 3729].map(countdown)).toEqual(['0:00', '0:05', '1:05', '1:02:09'])
})
it('an hour behind the black door is ten minutes out here', () => {
  const c = cropOf('t')!
  const [out, inside] = [water(sow(c, 0), 0), water(sow(c, 0, WHOLE, 'lab'), 0)]
  expect(ripeIn(out, 0)).toBeGreaterThanOrEqual(300)
  expect(ripeIn(inside, 0)).toBeCloseTo(life(c) / 6)
  expect(grown(inside, 30)).toBeCloseTo(grown(out, 180))
  const dry = sow(c, 0, WHOLE, 'lab')
  expect(grown(dry, ripeIn(dry, 0))).toBeCloseTo(1)
})
