import { afterEach, describe, expect, it } from 'vitest'
import { readBlueprint } from './blueprint.schema'
import { apply, type Op } from './building'
import { within } from '../base/cells'
import { broken, type Form, readForm } from './form'
import { bendOf, form, middleOf, stairsOver } from './forming'
import { raise } from './house'
import { around, cornered, of, SIDES, tall, TURNS } from './landings.fixture'
import { open } from './opening'
import type { Point } from './plan'
import { like, meantStairs, stairsWrong } from './storeys'
import { addLot, dropLot, startWalk, walk } from '../play/walk'

const stairs = (f: Form) => f.buildings[0].stairs[0]
const set = (f: Form, to: Extract<Op, { do: 'set_stairs' }>['to']) => apply(f, { of, do: 'set_stairs', stairs: stairs(f).id, to })
/** Four spots just inside the corners of the box around them. */
const boxed = (q: Point[]): Point[] => { const [xs, zs] = [0, 1].map((k) => q.map((p) => p[k])); const [a, b, c, d] = [Math.min(...xs) + 0.5, Math.max(...xs) - 0.5, Math.min(...zs) + 0.5, Math.max(...zs) - 0.5]; return [[a, c], [b, c], [b, d], [a, d]] }
const middle = (q: Point[]): Point => [q.reduce((n, p) => n + p[0], 0) / q.length, q.reduce((n, p) => n + p[1], 0) / q.length]

/** Walks up one flight, turns on the landing, walks up the other and a bit on. */
const climb = (f: Form, sides = 0) => {
  const h = raise(form(f).plan, 't.')
  const s = stairs(f)
  const { first, second } = bendOf(s)
  addLot('t', h, { x: 3000, z: 3000, turn: 0 })
  const way = (turn: number): Point => [Math.sin((turn * Math.PI) / 180), -Math.cos((turn * Math.PI) / 180)]
  const [[u, v], [a, c]] = [way(first.turn), way(second.turn)]
  const ground = f.buildings[0].levels[0].floor
  const w = { ...startWalk(), x: 3000 + first.at[0] - u * 1.8 - v * sides, y: ground, z: 3000 + first.at[1] - v * 1.8 + u * sides }
  const go = (turn: number, there: () => boolean) => { let n = 0; for (; n < 900 && !there(); n++) walk(w, { forward: 1, right: 0, yaw: (-turn * Math.PI) / 180, run: false, jump: false }, 1 / 60, () => true); return n < 900 }
  const mid = middleOf(s)
  const up = go(first.turn, () => (w.x - 3000 - mid[0]) * u + (w.z - 3000 - mid[1]) * v > 0)
  const landing = w.y
  const on = go(second.turn, () => (w.x - 3000 - second.at[0]) * a + (w.z - 3000 - second.at[1]) * c > second.length + 1.5)
  return { up, on, landing, y: w.y }
}
afterEach(() => dropLot('t'))

describe('stairs around a corner', () => {
  it('make a home that the game can draw, each way they go', () => {
    for (const f of cornered()) {
      expect(broken(f)).toBeNull()
      readForm(JSON.parse(JSON.stringify(f)))
      const { plan, problems } = form(f)
      expect(problems).toEqual([])
      readBlueprint(JSON.parse(JSON.stringify(plan)))
      expect(plan.house.flights).toHaveLength(2)
      expect(stairsWrong(f.buildings[0], stairs(f), stairs(f).id)).toBeNull()
    }
  })
  it('turn to the side they are asked to', () => {
    for (const side of SIDES) for (const turn of TURNS) {
      const { first, second } = bendOf(stairs(around(side, turn)))
      expect((second.turn - first.turn + 360) % 360).toBe(side === 'right' ? 90 : 270)
    }
  })
  it('are climbed: up to the landing, around, and out at the top', () => {
    for (const f of cornered()) for (const sides of [-0.8, 0, 0.8]) {
      const [s, [low, high]] = [stairs(f), f.buildings[0].levels.map((l) => l.floor)]
      const { up, on, landing, y } = climb(f, sides)
      expect([up, on]).toEqual([true, true])
      expect(landing).toBeCloseTo(low + ((high - low) * s.bend!.after) / s.steps, 1)
      expect(y).toBeCloseTo(high, 1)
    }
  })
  it('rise by the same bit with every step, and cut the opening they need', () => {
    for (const f of cornered()) {
      const h = raise(form(f).plan)
      const s = stairs(f)
      const treads = h.TREADS.slice(0, s.steps) // what closes them comes after
      const tops = treads.map((t) => t.high).toSorted((a, b) => a - b)
      const rise = (f.buildings[0].levels[1].floor - f.buildings[0].levels[0].floor) / s.steps
      for (const [i, y] of tops.slice(1).entries()) expect(y - tops[i]).toBeCloseTo(rise, 2)
      // and nothing of that comes up through a step
      for (const c of h.TREADS.slice(s.steps)) for (const t of treads) if (within(t.outline, middle(c.outline))) expect(c.high).toBeLessThan(t.high)
      const { first, landing, second } = bendOf(s)
      for (const q of [stairsOver(first), landing, stairsOver(second)]) expect(h.zone('up', ...middle(q))).toBeUndefined()
      // but the corner that they go around stays a floor
      const inner = boxed(stairsOver(s)).find((p) => ![first, second].some((o) => within(stairsOver(o), p)) && !within(landing, p))!
      expect(h.zone('up', ...inner)).toBeDefined()
      for (const o of [first, second]) for (let k = 0.2; k < o.length; k += 0.3) {
        const p: Point = [o.at[0] + Math.sin((o.turn * Math.PI) / 180) * k, o.at[1] - Math.cos((o.turn * Math.PI) / 180) * k]
        const y = Math.max(...h.FLIGHTS.filter((l) => within(l.area, p)).map((l) => l.height(...p)))
        const over = h.ZONES.filter((q) => within(q.outline, p)).map((q) => q.y - 1).filter((n) => n > y + 0.4)
        expect(Math.min(Infinity, ...over) - y).toBeGreaterThan(6)
      }
    }
  })
  it('have railings that are drawn as such', () => {
    for (const f of cornered()) for (const [, , , low, high] of form(f).plan.house.rails) { expect(high - low).toBeGreaterThan(2); expect(high - low).toBeLessThan(3.5) }
  })
  it('get a corner and lose it, and keep their landing where it is', () => {
    const f = around('right', 0)
    const s = stairs(f)
    const low = set(f, { bend: { to: 'right', after: 4 } })
    expect(stairs(low)).toMatchObject({ bend: { to: 'right', after: 4 }, length: s.length })
    expect(middleOf(stairs(low))).toEqual(middleOf(s).map((n) => expect.closeTo(n, 1)))
    expect(stairs(set(f, { bend: { to: 'left', after: 59 } })).bend).toEqual({ to: 'left', after: s.steps - 1 })
    const straight = set(f, { bend: null })
    expect(stairs(straight)).not.toHaveProperty('bend')
    expect(form(straight).plan.house.flights).toHaveLength(1)
    // moving, turning and widening them leaves the corner alone
    for (const to of [{ turn: 90 }, { width: 4.5 }, { at: [21, 17] as Point }]) expect(stairs(set(f, to)).bend).toEqual(s.bend)
  })
  it('go the other way in a mirror, and the same way in a copy', () => {
    const f = around('left', 90)
    const seen = apply(f, { of, do: 'mirror_building', across: 1 } as Op)
    expect(stairs(seen).bend!.to).toBe('right')
    expect(climb(seen)).toMatchObject({ up: true, on: true })
  })
  it('know where there is no room for them, and go into a corner by themselves', () => {
    const b = tall().buildings[0]
    const at = (p: Point, turn: number | null, bend: 'left' | 'right') => meantStairs(b, 'main', p, turn, { bend })!
    expect(at([2, 2], null, 'right').wrong).toBeNull()
    expect(at([20, 16], 0, 'left').wrong).toBeNull()
    expect(meantStairs(b, 'main', [0.5, 16], 0, { bend: 'left' }, undefined, true)!.wrong).toMatch(/through a wall/)
    // against both walls, and not into them
    const made = at([2, 2], null, 'right').stairs
    const q = stairsOver(made)
    const near = [0, 1].map((k) => Math.min(...q.map((p) => p[k])))
    for (const n of near) { expect(n).toBeGreaterThan(0.1); expect(n).toBeLessThan(0.6) }
    // and no others over or under them
    const f = around('left', 0)
    expect(stairsWrong(f.buildings[0], { ...stairs(f) })).toMatch(/Other stairs/)
    expect(like(stairs(f)).bend).toEqual(stairs(f).bend)
  })
  it('come out of a finished plan as two flights, and still stand', () => {
    for (const f of [around('left', 0), around('right', 270)]) { const made = open(form(f).plan); expect(broken(made.form)).toBeNull(); expect(form(made.form).plan.house.flights).toHaveLength(2) }
  })
})
