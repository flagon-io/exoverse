import { describe, expect, it } from 'vitest'
import { FACES, FEELINGS, lidOf, restingFace, temper } from './faces'

describe('faces', () => {
  it('gives everybody one of their own, and always the same one', () => {
    const all = Array.from({ length: 300 }, (_, i) => restingFace(`somebody ${i}`))
    expect(all).toEqual(Array.from({ length: 300 }, (_, i) => restingFace(`somebody ${i}`)))
    const many = FEELINGS.map((f) => all.filter((a) => a === f).length)
    // a street has all of them but the one for emergencies, and none of them has the street
    expect(FEELINGS.filter((_, i) => !many[i])).toEqual(['surprised'])
    expect(Math.max(...many)).toBeLessThan(120)
  })
  it('is no two the same', () => {
    for (const a of FEELINGS) for (const b of FEELINGS) if (a < b) expect(FACES[a], `${a} and ${b}`).not.toEqual(FACES[b])
  })
  it('goes over into the next one without a jump, and back', () => {
    const t = temper('bored', 3)
    t.tick(0.016, false)
    t.feel('surprised', 1)
    let was = t.now.lids[0]
    for (let i = 0; i < 50; i++) { t.tick(0.016, false); expect(Math.abs(t.now.lids[0] - was)).toBeLessThan(0.1); was = t.now.lids[0] }
    expect(was).toBeLessThan(0.02)
    for (let i = 0; i < 100; i++) t.tick(0.016, false)
    expect(t.now.lids[0]).toBeCloseTo(FACES.bored.lids[0], 2)
  })
  it('looks up when spoken to, moves its mouth, and shuts it again', () => {
    const t = temper('tired', 1)
    for (let i = 0; i < 20; i++) t.tick(0.016, true)
    expect(t.now.lids[0]).toBeLessThan(FACES.tired.lids[0] * 0.5)
    let most = 0
    for (let i = 0; i < 100; i++) { t.tick(0.016, true); most = Math.max(most, t.now.say) }
    expect(most).toBeGreaterThan(0.5)
    for (let i = 0; i < 60; i++) t.tick(0.016, false)
    expect(t.now.say).toBe(0)
  })
  it('blinks, and has quiet moments in which nothing has to be drawn again', () => {
    const t = temper('neutral', 5)
    let [shut, quiet] = [0, 0]
    for (let i = 0; i < 1200; i++) { if (!t.tick(0.016, false)) quiet++; shut = Math.max(shut, t.now.shut) }
    expect(shut).toBeGreaterThan(0.9)
    expect(quiet).toBeGreaterThan(400)
  })
  it('opens and shuts lids that hang anyway', () => {
    expect(lidOf(0.5, 0)).toBe(0)
    expect(lidOf(0.5, FACES.neutral.lids[0])).toBeCloseTo(0.25)
    expect(lidOf(0.2, 1)).toBeCloseTo(1)
  })
  it('has a street that is awake', () => {
    const all = Array.from({ length: 2000 }, (_, i) => restingFace(i))
    expect(all.filter((f) => FACES[f].lids[0] + FACES[f].lids[1] > 0.7).length / all.length).toBeLessThan(0.13)
    expect(new Set(all).size).toBeGreaterThan(8)
  })
  it('takes longer over everything when somebody is large', () => {
    const [small, large] = [temper('neutral', 3), temper('neutral', 3, undefined, 5)]
    for (const t of [small, large]) { t.feel('surprised'); t.tick(0.1, false) }
    expect(large.now.lids[0]).toBeGreaterThan(small.now.lids[0])
  })
})
