import { describe, expect, it } from 'vitest'
import { SIGNED, sideOf } from '../things/cars'
import { cuesIn, eyesOf } from './moments'
import { ASKS, type Choice, chosen, CHOSEN, type Does, follows, lensFor, lookout, type Pane, type Stage, waits, wakes, WAITS } from './taken'

const STAGE: Stage = { pane: [0, 14, 0], gap: [20, 0, 60], fence: [8, 0, 18], from: 34 }
const DOES = ['opens', 'leans', 'aside', 'knocks', 'hands', 'nods', 'shakes', 'fence', 'hangs', 'leaves', 'gone', 'coughs', 'starts', 'over'] as const
function film(what: Choice) {
  const went: string[] = []
  const m = follows(STAGE, what, Object.fromEntries(DOES.map((k) => [k, () => went.push(k)])) as unknown as Does)
  return { m, went }
}
const from = { x: 0, y: 14, z: -2, yaw: Math.PI, pitch: 0 }

describe('the night at the window', () => {
  it('ends the same way whatever one does, and also for whoever skips it', () => {
    for (const what of ['door', 'lowered', 'still'] as const) {
      const { m, went } = film(what)
      for (const f of cuesIn(m, 0, m.seconds)) f()
      expect(went.slice(-9)).toEqual(['knocks', 'hands', 'shakes', 'fence', 'hangs', 'leaves', 'gone', 'coughs', 'starts', 'over'].slice(-9))
      expect(went.includes('opens')).toBe(what === 'door')
      expect(went.includes('nods')).toBe(what === 'lowered')
    }
  })
  it('says one thing at a time, and is not much longer than a minute in all', () => {
    for (const what of ['door', 'lowered', 'still'] as const) {
      const { m } = film(what)
      const times = m.says.map(([t]) => t)
      expect(times).toEqual([...times].sort((a, b) => a - b))
      expect(m.seconds + WAITS + wakes(STAGE, { walks() {}, stops() {}, sees() {}, over() {} }).seconds).toBeLessThan(95)
    }
  })
  it('stays at the glass from one piece to the next', () => {
    const none = () => {}
    for (const m of [wakes(STAGE, { walks: none, stops: none, sees: none, over: none }), waits(STAGE, none), film('door').m]) {
      const eyes = eyesOf(m, from as Parameters<typeof eyesOf>[1])(m.seconds - 0.02)
      for (const i of [0, 1, 2]) expect(eyes.from[i]).toBeCloseTo(STAGE.pane[i], 1)
    }
  })
  it('chooses by key, by button or not at all', () => {
    const got: Choice[] = []
    const m = waits(STAGE, (c) => got.push(c))
    for (const a of ASKS) m.asks!.press(a.code)
    for (const f of cuesIn(m, 0, WAITS)) f()
    expect(got).toEqual(['door', 'lowered', 'still'])
  })
  it('remembers what was done, and nothing of whoever did nothing', () => {
    expect(chosen({ lore: {} })).toBe('still')
    expect(chosen({ lore: { [CHOSEN.door]: 1 } })).toBe('door')
    expect(chosen({ lore: { [CHOSEN.lowered]: 1 } })).toBe('lowered')
  })
  it('has somebody far away as large as somebody close', () => {
    expect(lensFor(60)).toBeLessThan(lensFor(30))
    expect(lensFor(5)).toBeLessThanOrEqual(50)
  })
  it('looks out of the window from which one sees it, and from upstairs', () => {
    const pane = (z: number, low: number): Pane => ({ at: [0, z], low, high: low + 4, wide: 4, out: [0, 1] })
    const floor = (_x: number, y: number) => (y > 9 ? 9 : 0)
    const to = [[0, 3, 60]] as [number, number, number][]
    expect(lookout([pane(0, 3), pane(0, 12)], to, 5.4, floor, () => true)!.stand[1]).toBe(9)
    // nothing to be seen from up there
    expect(lookout([pane(0, 3), pane(0, 12)], to, 5.4, floor, (p) => p[1] < 9)!.stand[1]).toBe(0)
    expect(lookout([pane(0, 3)], to, 5.4, floor, () => false)).toBeNull()
  })
})

describe('what a van has on its side', () => {
  it('stays clear of its doors, its windows and its back', () => {
    const { side, slides, rear, doors } = sideOf()
    expect(SIGNED.from).toBeGreaterThan(Math.max(slides[1], ...doors) + 0.3)
    expect(SIGNED.to).toBeLessThan(rear - 0.3)
    let at = 0
    for (const [what, till] of side) {
      const end = till ? Math.max(...till) : rear
      if (what === 'pane') expect(end < SIGNED.from || at > SIGNED.to).toBe(true)
      at = end
    }
  })
})
