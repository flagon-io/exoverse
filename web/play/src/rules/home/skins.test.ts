import { expect, it } from 'vitest'
import { allAround, apply, facesOf, type Face, type Op } from './building'
import type { Form } from './form'
import { form } from './forming'
import { open } from './opening'
import { skinAt } from './skins'
import { twoRooms } from './skins.fixture'

type Doing = Op extends infer O ? (O extends Op ? Omit<O, 'of'> : never) : never
const does = (f: Form, op: Doing) => apply(f, { of: 'house', ...op } as Op)
const b = (f: Form) => f.buildings[0]
const faces = (f: Form) => facesOf(b(f), b(f).levels[0])
/** The side of a wall that somebody sees who looks that way from there. */
const at = (f: Form, p: [number, number], out: [number, number]) => { const s = skinAt(form(f).plan.house.skins, 'main', p, out); return s && [s[3], s[4]] }
const only = ({ at, side }: Face): Face => ({ at, side })

it('knows which room each side looks into', () => {
  const f = twoRooms()
  const all = faces(f)
  expect(all.filter((s) => s.room === null).every((s) => (s.way[0] || s.way[1]) !== 0)).toBe(true)
  // the long walls are two pieces each since a wall ends in them
  expect(all).toHaveLength(14)
  expect(all.filter((s) => s.room === null)).toHaveLength(6)
  expect(new Set(all.map((s) => s.room)).size).toBe(3)
  const inside = all.find((s) => s.room)!
  expect(allAround(b(f), inside)).toHaveLength(all.filter((s) => s.room === inside.room).length)
})
it('paints one side, and leaves the other and the next piece as they were', () => {
  const f = twoRooms()
  const south = faces(f).find((s) => s.room === null && s.way[1] > 0.9 && b(f).corners[b(f).walls.find((w) => w.id === s.at.wall)!.path[s.at.i]][0] <= 40)!
  const g = does(f, { do: 'paint_wall', sides: [only(south)], to: { made: 'brick', color: '#a65443' } })
  const [left, right] = [at(g, [8, 20], [0, 1]), at(g, [30, 20], [0, 1])]
  expect([left, right].filter(Boolean)).toEqual([['#a65443', 'brick']])
  expect(at(g, [8, 20], [0, -1]) ?? at(g, [30, 20], [0, -1])).toBeUndefined()
  expect(form(g).problems).toEqual([])
  // the wall is in one piece no more, and the rooms are as before
  expect(form(g).plan.house.zones).toEqual(form(f).plan.house.zones)
  expect(faces(does(g, { do: 'paint_wall', sides: faces(g).map(only), to: null }))).toHaveLength(14)
  expect(form(does(g, { do: 'paint_wall', sides: faces(g).map(only), to: null })).plan.house.skins).toBeUndefined()
})
it('goes along with its wall, over a split, a thicker one and a room that moves', () => {
  let f = twoRooms()
  f = does(f, { do: 'paint_wall', sides: allAround(b(f), faces(f).find((s) => !s.room)!), to: { made: 'stone' } })
  expect(b(f).walls.filter((w) => w.left || w.right)).toHaveLength(1)
  for (const [p, out] of [[[8, 0], [0, -1]], [[30, 0], [0, -1]], [[40, 9], [1, 0]], [[8, 20], [0, 1]], [[0, 9], [-1, 0]]] as [[number, number], [number, number]][]) {
    expect(at(f, p, out)).toEqual([null, 'stone'])
    expect(at(f, p, [-out[0], -out[1]])).toBeUndefined()
  }
  const wall = b(f).walls.find((w) => w.left || w.right)!
  const i = wall.path.findIndex((c, k) => k < wall.path.length - 1 && [c, wall.path[k + 1]].every((o) => b(f).corners[o][0] === 40))
  f = does(f, { do: 'split_wall', at: { wall: wall.id, i }, from: 50 })
  f = does(f, { do: 'move_wall', at: { wall: wall.id, i }, by: [4, 0] })
  expect(skinAt(form(f).plan.house.skins, 'main', [44, 2], [1, 0]) ?? skinAt(form(f).plan.house.skins, 'main', [44, 18], [1, 0])).toBeDefined()
  expect(form(f).problems).toEqual([])
})
it('is kept when walls turn around to become one again', () => {
  let f = twoRooms()
  const inner = faces(f).find((s) => s.at.wall !== 'low')!
  const outside = faces(f).filter((s) => !s.room)
  // one by one, so that each piece becomes a wall of its own
  for (const p of outside.map((s) => s.way).flatMap((way): [number, number][] => (way[1] ? [[8, way[1] > 0 ? 20 : 0], [30, way[1] > 0 ? 20 : 0]] : [[way[0] > 0 ? 40 : 0, 9]]))) {
    const s = faces(f).find((o) => { const w = b(f).walls.find((e) => e.id === o.at.wall)!; const [c, d] = [b(f).corners[w.path[o.at.i]], b(f).corners[w.path[o.at.i + 1]]]; return !o.room && [0, 1].every((k) => p[k] >= Math.min(c[k], d[k]) && p[k] <= Math.max(c[k], d[k])) })!
    f = does(f, { do: 'paint_wall', sides: [only(s)], to: { color: '#b4d0dc' } })
  }
  expect(b(f).walls.length).toBeGreaterThan(5)
  const sides = () => ([[[8, 0], [0, -1]], [[30, 0], [0, -1]], [[8, 20], [0, 1]], [[30, 20], [0, 1]]] as [[number, number], [number, number]][]).map(([p, out]) => at(f, p, out))
  expect(sides()).toEqual(Array(4).fill(['#b4d0dc', null]))
  f = does(f, { do: 'remove_wall', at: inner.at })
  expect(b(f).walls.length).toBeLessThan(6)
  expect(sides()).toEqual(Array(4).fill(['#b4d0dc', null]))
})
it('comes along when the drawing of the game is made into a form', () => {
  let f = twoRooms()
  f = does(f, { do: 'paint_wall', sides: allAround(b(f), faces(f).find((s) => !s.room)!), to: { made: 'brick' } })
  const { plan } = form(f)
  expect(form(open(plan).form).plan.house.skins).toEqual(plan.house.skins)
})
