import { describe, expect, it } from 'vitest'
import { dug, floorOf, footing, heldBy, KINDS, type Module, nameFor, type Outpost, pushed } from './outposts'
import { siteAt, siteNamed, wild } from './planets'

const at = (kind: Module['kind'], x = 0, z = 0, turn = 0): Module => ({ id: `${kind} ${x}`, kind, x, z, turn })
const post = (who: string, lat: number, lon: number): Outpost => ({ site: wild('mars', lat, lon).id, on: 'mars', lat, lon, name: '', who, owner: who, x: 0, z: 0, modules: [] })

describe('building off the earth', () => {
  it('lets one into a dome by its door and nowhere else', () => {
    const r = 15
    expect(pushed(at('dome'), 0, r, 0.9)).toEqual([0, r])
    const [x, z] = pushed(at('dome'), 0, -r - 0.5, 0.9)
    expect([x, z].map((n) => Math.round(n * 10) / 10 + 0)).toEqual([0, -15.9])
    // turned a quarter to the right, the door is to the left
    expect(pushed(at('dome', 0, 0, 90), -r, 0, 0.9)).toEqual([-r, 0])
    expect(pushed(at('dome'), 3, 4, 0.9)).toEqual([3, 4])
    expect([floorOf(at('dome'), 3, 4), floorOf(at('dome'), 30, 4), floorOf(at('tank'), 0, 0)]).toEqual([KINDS.dome.shape.form === 'ring' ? KINDS.dome.shape.floor : 0, null, null])
  })
  it('keeps one out of what is solid, and lets one through a greenhouse', () => {
    expect(pushed(at('solar'), 5, 0, 0.9)[0]).toBeCloseTo(6.9)
    expect(pushed(at('greenhouse'), 0, 13, 0.9)).toEqual([0, 13])
    expect(pushed(at('greenhouse'), 3, 0, 0.9)[0]).toBeCloseTo(2.1)
    expect(pushed(at('greenhouse'), 0, 12, 4)[1]).toBeCloseTo(17)
  })
  it('digs while one is away, faster with power, and stops when it is full', () => {
    const [a, b, sun] = [{ ...at('drill', 1), at: 0 }, { ...at('drill', 2), at: 0 }, at('solar')]
    const all = [a, b, sun]
    expect([dug(a, all, 3.6e6 * 2), dug(b, all, 3.6e6 * 2), dug(a, all, 3.6e6 * 900)]).toEqual([30, 10, 360])
  })
})
describe('holding a planet', () => {
  const far = [0, 40, 80, 120, 160].map((lon) => post('one', 0, lon))
  it('takes five flags far apart, and more than anybody else', () => {
    expect(heldBy('mars', far.slice(1))).toBeNull()
    expect(heldBy('mars', far)?.who).toBe('one')
    expect(heldBy('moon', far)).toBeNull()
    expect(heldBy('mars', [...far, ...far.map((p) => post('two', 50, p.lon))])).toBeNull()
  })
  it('does not count outposts next to each other', () => expect(footing([0, 1, 2, 3, 4, 5].map((lon) => ({ lat: 0, lon })))).toBe(1))
})
describe('places without a name', () => {
  it('are the same ones for whoever comes back', () => {
    const s = wild('mars', -12.34, 179.98)
    expect(siteNamed(s.id)).toEqual(s)
    expect(wild('mars', 0.01, -180).id).toBe('mars 0 180')
    expect(wild('mars', -0.01, -0.02).id).toBe('mars 0 0')
    expect(nameFor(s.id)).toBe(nameFor(s.id))
    expect([siteNamed('jupiter 0 0'), siteNamed('mars'), siteNamed('earth 1 1')]).toEqual([null, null, null])
  })
  it('give way to a famous one close by', () => expect([siteAt('moon', 0.7, 23.5).id, siteAt('moon', 40, 23.5).id]).toEqual(['apollo11', 'moon 40 23.5']))
})
