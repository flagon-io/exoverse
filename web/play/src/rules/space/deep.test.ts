import { describe, expect, it } from 'vitest'
import { BEYOND } from './beyond'
import { cubeOf, type Cube, deepAround, deepOf, deepSighted, dimAt, FIELD, FIELDS, type Galaxy, galaxiesAround, galaxyOf, galaxySighted, heapOf, HOME, isFar, keyOf, LIMIT, nameIn, QUIET, seenFrom, sift, SIGHT, spot, starIn, strew, wholeOf } from './deep'
import { LIGHT_YEAR, specks } from './galaxy'
import { type Body, body, type V3 } from './planets'
import { dice } from '../base/rough'
import { findOf, findsOn } from './species'
import { closest, rootOf, sighted, systemOf } from './systems'

const roll = dice(4711)
const away = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
/** The cube of a galaxy that a spot is in. */
const around = (g: Galaxy, at: V3) => cubeOf(g, ...(at.map((v, i) => Math.floor(v / g.side + g.many[i] / 2)) as V3))
/** Some stars of a galaxy, from wherever it has the most. */
function some(g: Galaxy, many: number) {
  const out: { c: Cube; n: number; at: V3 }[] = []
  while (out.length < many) {
    const c = around(g, strew(g.parts, roll).at)
    const n = c ? Math.floor(roll() * c.count) : 0
    if (c && starIn(c, n)) out.push({ c, n, at: [spot.x, spot.y, spot.z] })
  }
  return out
}
/** How many stars there are, from so many cubes. */
function count(g: Galaxy, tries: number) {
  let sum = 0
  for (let i = 0; i < tries; i++) sum += cubeOf(g, ...(g.many.map((m) => Math.floor(roll() * m)) as V3))?.count ?? 0
  return (sum / tries) * g.many[0] * g.many[1] * g.many[2]
}
const FAR = ['buhepdc00', 'buhemhz02', 'bupn89z00', 'buhemhz00', 'cxx9kh802', 'bwjremn0k'].map((k) => galaxyOf(k)!)

describe('the stars that nobody counted', () => {
  it('has some hundred billion of them in our galaxy', () => {
    const n = count(HOME, 1_000_000)
    expect(n).toBeGreaterThan(0.9e11)
    expect(n).toBeLessThan(1.5e11)
  })
  it('has them where the painted ones are', () => {
    const rows = [0, 1].map(() => new Array<number>(12).fill(0))
    const all = specks(40_000).filter((s) => !('cloud' in s && s.cloud))
    const put = (row: number[], at: V3, by: number) => { const i = Math.floor(Math.hypot(at[0], at[2]) / 4500); if (i < 12) row[i] += by }
    for (const s of all) put(rows[0], s.at, 1 / all.length)
    for (let i = 0; i < 40_000; i++) put(rows[1], strew(HOME.parts, roll).at, 1 / 40_000)
    rows[0].forEach((v, i) => expect(Math.abs(v - rows[1][i]), `ring ${i}`).toBeLessThan(0.03))
  })
  it('gives back the same star for the same id, and the id for the star', () => {
    for (const g of [HOME, galaxyOf('andromeda')!, ...FAR]) for (const { c, n } of some(g, 60)) {
      const id = nameIn(c, n)
      expect(id.length).toBeLessThanOrEqual(22)
      const got = deepOf(id)!
      expect([got.cube.g.key, got.cube.ix, got.cube.iy, got.cube.iz, got.n]).toEqual([g.key, c.ix, c.iy, c.iz, n])
      const all = systemOf(id)
      expect(all).toEqual(structuredClone(systemOf(all.at(-1)!.id)))
      for (const b of all) {
        expect(b.id.length, b.id).toBeLessThanOrEqual(24)
        expect(rootOf(b.id)).toBe(id)
      }
      expect(all.slice(1).some((b) => b.gravity), id).toBe(true)
    }
  })
  it('never changes one', () => {
    const say = (id: string) => systemOf(id as Parameters<typeof systemOf>[0]).map((b: Body) => `${b.id} ${b.name} ${Math.round(b.radius)}`)
    // outposts stand on these. Whoever changes this list moves somebody's house
    expect(['x4szvjk1-37', 'x4ujcghz-1', 'x4trmmgp-4403', 'xbuhemhz00flogl7h-130', 'x12', 'x41000'].map(say)).toMatchSnapshot()
    expect(FAR.map((g) => [g.key, g.shape, Math.round(g.reach), body(`x${g.key}`).name])).toMatchSnapshot()
  })
  it('takes no id that is only nearly right', () => {
    const { c, n } = some(HOME, 1)[0]
    const id = nameIn(c, n)
    for (const no of [`${id} `, id.toUpperCase(), id.replace('-', ''), id.replace('-', '--'), id.replace(/-.*/, '-01'), id.replace(/-.*/, '-'), id.replace(/-.*/, '-10000'), id.replace(/-.*/, `-${c.count}`), id.replace(/-.*/, '--1'), `${id}a`, `${id}i`, `${id}b2`, `${id}b11`, 'xzzzzzzz-0', 'x0000000-0', `x0${id.slice(1)}`, `${id}\n`, 'x-0', 'xzzzzzzz000000000-0', 'xbuhepdczz', 'xbuhepdc0', 'xbuhepdc00b', 'xbuhepdc00-1', 'xandromeda', 'xhome']) {
      expect(rootOf(no), JSON.stringify(no)).toBeNull()
      expect(findOf(`${no}/p0`), no).toBeFalsy()
    }
    expect(findsOn(systemOf(id)[1]).length).toBeGreaterThan(0)
  })
  it('keeps its distance from what is really there', () => {
    for (const [at, r] of QUIET) for (const s of deepAround(HOME, at, 30)) expect(s.far).toBeGreaterThanOrEqual(r)
    // the closest one to the sun is still a real one
    expect(closest([0, 0, 0])!.km / LIGHT_YEAR).toBeGreaterThan(19)
  })
  it('finds the closest ones, and none closer that it missed', () => {
    for (const { at } of some(HOME, 12)) {
      const near = deepAround(HOME, at, 8)
      near.reduce((a, b) => (expect(b.far).toBeGreaterThanOrEqual(a.far), b))
      const last = near.at(-1)!.far
      const seen = new Set(near.map((s) => nameIn(s.cube, s.n)))
      const [ix, iy, iz] = at.map((v, i) => Math.floor(v / HOME.side + HOME.many[i] / 2))
      const r = Math.ceil(last / HOME.side)
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
        const c = cubeOf(HOME, ix + i, iy + j, iz + k)
        for (let n = 0; c && n < c.count; n++) if (starIn(c, n) && away([spot.x, spot.y, spot.z], at) < last * 0.999999) expect(seen.has(nameIn(c, n))).toBe(true)
      }
    }
  })
  it('sees the one the nose points at, and only what is bright enough to be drawn', () => {
    let hits = 0
    for (const { at } of some(HOME, 40)) {
      const dim = dimAt(HOME, at)
      const s = deepAround(HOME, at, 40).findLast((s) => s.far < seenFrom(s.rank, dim))
      if (!s) continue
      const way = s.at.map((v, i) => (v - at[i]) / s.far) as V3
      const got = deepSighted(HOME, at, way, 0.022)!
      expect(got).not.toBeNull()
      const { cube, n } = deepOf(got.id)!
      starIn(cube, n)
      expect(away([spot.x, spot.y, spot.z], at)).toBeLessThanOrEqual(seenFrom(spot.rank, dim))
      hits++
    }
    expect(hits).toBeGreaterThan(30)
  })
  it('draws what there is to see, all of it and in small steps', () => {
    const at = some(HOME, 1)[0].at
    const s = sift(48_000, 'stars')
    const dim = dimAt(HOME, at)
    s.begin(at, dim, 0, HOME)
    let steps = 0
    while (!s.step(performance.now() + 1)) steps++
    expect(steps).toBeLessThan(2000)
    let all = 0
    const [r, mid] = [Math.ceil(SIGHT / HOME.side), at.map((v, i) => Math.floor(v / HOME.side + HOME.many[i] / 2))]
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
      const c = cubeOf(HOME, mid[0] + i, mid[1] + j, mid[2] + k)
      for (let n = 0; c && n < c.count; n++) if (starIn(c, n) && away([spot.x, spot.y, spot.z], at) < seenFrom(spot.rank, dim)) all++
    }
    expect(s.many).toBe(all)
  })
  it('is quick enough to ask many times a second', () => {
    const spots = some(HOME, 200).map((s) => s.at)
    const start = performance.now()
    for (const p of spots) { deepAround(HOME, p, 1); deepSighted(HOME, p, [1, 0, 0], 0.022) }
    // a tenth of that here, but a busy machine counts as well
    expect((performance.now() - start) / spots.length).toBeLessThan(10)
  })
})

describe('the galaxies that nobody counted', () => {
  it('has some thousand billion of them, more in some places than in others', () => {
    let [sum, bare, rich] = [0, 0, 0]
    const N = 200_000
    for (let i = 0; i < N; i++) {
      const c = [0, 0, 0].map(() => Math.floor(roll() * FIELDS)) as V3
      const n = Math.hypot(...c.map((v) => v + 0.5 - FIELDS / 2)) * FIELD < LIMIT ? heapOf(...c)!.count : 0
      sum += n
      if (n && n < 5) bare++
      if (n > 100) rich++
    }
    const all = (sum / N) * FIELDS ** 3
    expect(all).toBeGreaterThan(0.9e12)
    expect(all).toBeLessThan(1.4e12)
    expect(Math.min(bare, rich)).toBeGreaterThan(N / 500)
  })
  it('makes them of every shape and size, each with a name', () => {
    const near = galaxiesAround([2e9, 1e9, -3e9], 300, 2e8).map((g) => galaxyOf(g.key)!)
    expect(near.length).toBeGreaterThan(200)
    expect(new Set(near.map((g) => g.shape)).size).toBe(6)
    expect(new Set(near.map((g) => body(`x${g.key}`).name)).size).toBeGreaterThan(near.length * 0.8)
    const stars = near.map((g) => g.stars).sort((a, b) => a - b)
    expect(stars.at(-1)! / stars[0]).toBeGreaterThan(300)
    // what they say they hold is what one finds
    for (const g of FAR) expect(count(g, 60_000) / g.stars, g.key).toBeCloseTo(1, 0)
  })
  it('leaves room for the real ones', () => {
    const real = BEYOND.filter((b) => b.at && !b.sky && Math.hypot(...b.at) > 1e6 * LIGHT_YEAR)
    expect(real.length).toBeGreaterThan(2)
    for (const b of real) expect(galaxiesAround(b.at!.map((v) => v / LIGHT_YEAR) as V3, 1, 3.9e6), b.id).toEqual([])
    expect(galaxiesAround([0, 0, 0], 1, 1.1e7)).toEqual([])
  })
  it('can be pointed at, from afar and from over its stars', () => {
    const g = FAR[0]
    const at = g.at.map((v, i) => v / LIGHT_YEAR - [3e7, 1e7, 0][i]) as V3
    const way = [3, 1, 0].map((v) => v / Math.hypot(3, 1)) as V3
    expect(galaxySighted(at, way, 0.022)).not.toBeNull()
    expect(wholeOf(`x${g.key}`)?.key).toBe(g.key)
    // the one that one is at is nowhere to go
    const over = g.y.map((v, i) => g.at[i] + v * g.reach * 2 * LIGHT_YEAR) as V3
    expect(sighted(over, g.y.map((v) => -v) as V3)).not.toBe(`x${g.key}`)
  })
  it('still tells its worlds apart at the end of everything', () => {
    const g = galaxyOf('cxx9kh802')!
    const { c, n } = some(g, 1)[0]
    const [star, world] = systemOf(nameIn(c, n))
    expect(isFar(g)).toBe(true)
    // where a star is may be off by about as much as the earth is from the sun, but only ever the same way; its worlds are measured from it
    expect(Math.hypot(...star.at!) / LIGHT_YEAR).toBeGreaterThan(4e10)
    expect(world.round!.id).toBe(star.id)
    expect(world.at).toBeUndefined()
    const [ix, iy, iz] = g.at.map((v) => Math.floor(v / LIGHT_YEAR / FIELD + FIELDS / 2))
    expect(keyOf(ix, iy, iz, parseInt(g.key.slice(-2), 36))).toBe(g.key)
  })
})
