import { describe, expect, it } from 'vitest'
import { onRound, roundOf, seen, vantage } from './vantage'

const from = [0.45, 0.52, 0.726] as const
const box = (x0: number, x1: number, z0: number, z1: number, high: number) => (x: number, y: number, z: number) => !(x > x0 && x < x1 && z > z0 && z < z1 && y < high)
const eye = (way: readonly number[]) => way.map((v) => v * 350) as [number, number, number]

it('stays as it is where nothing is in the way', () => {
  const way = vantage([0, 0, 0], from, 350, () => true)
  way.forEach((v, i) => expect(v).toBeCloseTo(from[i], 2))
})
it('looks past a tower, or over it', () => {
  for (const free of [box(80, 140, 120, 220, 600), box(-400, 400, 90, 400, 120)]) {
    const way = vantage([0, 0, 0], from, 350, free)
    expect(Math.hypot(...way)).toBeCloseTo(1, 5)
    expect(seen([0, 0, 0], eye(way), free)).toBe(1)
  }
})
it('sees that the house next door hides half of it, though not the middle', () => {
  const next = box(34, 90, -20, 90, 45)
  expect(seen([0, 0, 0], eye(from), next)).toBeLessThan(1)
  expect(seen([0, 0, 0], eye(vantage([0, 0, 0], from, 350, next)), next)).toBe(1)
})
it('looks almost straight down from inside a ring of towers', () => {
  expect(vantage([0, 0, 0], from, 350, (x, _, z) => Math.hypot(x, z) < 70)[1]).toBeGreaterThan(0.9)
})

describe('a slow walk around the house', () => {
  const FROM_ = [0.44, 0.52, 0.73] as const
  const n = Math.hypot(...FROM_)
  const from = [FROM_[0] / n, FROM_[1] / n, FROM_[2] / n] as const
  const steps = Array.from({ length: 1200 }, (_, i) => i * 0.02)
  const apart = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((v, i) => v - b[i]))

  it('goes all the way round where nothing is in the way, and begins where the picture was taken', () => {
    const round = roundOf([0, 4, 0], from, 274, () => true)
    expect(round.right).toBe(Infinity)
    expect(apart(onRound(round, from, 0), from)).toBeLessThan(1e-6)
    expect(apart(onRound(round, from, Math.PI), from)).toBeGreaterThan(1)
  })
  it('rises over a neighbor without a jerk', () => {
    const free = (x: number, y: number, z: number) => !(x < -60 && x > -160 && Math.abs(z) < 60 && y < 90)
    const round = roundOf([0, 4, 0], from, 274, free)
    expect(Math.max(...round.rise)).toBeGreaterThan(Math.min(...round.rise) + 0.05)
    const way = steps.map((s) => onRound(round, from, s))
    for (let i = 1; i < way.length; i++) expect(apart(way[i], way[i - 1])).toBeLessThan(0.05)
  })
  it('turns back in front of a tower', () => {
    const inside = (x: number, z: number) => x < -40 && x > -400 && Math.abs(z) < 90
    const round = roundOf([0, 4, 0], from, 274, (x, _, z) => !inside(x, z))
    expect(round.left + round.right).toBeLessThan(Math.PI * 2)
    expect(round.right).toBeGreaterThan(0.3)
    for (const s of steps) { const p = onRound(round, from, s); expect(inside(p[0] * 274, p[2] * 274)).toBe(false) }
    expect(apart(onRound(round, from, 0), [from[0], onRound(round, from, 0)[1], from[2]])).toBeLessThan(0.35)
  })
})
