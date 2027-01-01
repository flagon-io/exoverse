import { afterEach,describe,expect,it } from 'vitest'
import { block,drive,leanOf,pace,parked } from './drive'
import { rect } from '../home/house'
import { packOf } from '../things/pack'
import { addGround,dropLot,looseWalk,moveLot,startWalk,walk } from './walk'

const FAR = 5000 // out of the way of everything
const on = (gas: number, steer = 0, hand = false) => ({ gas, steer, hand })
const car = () => parked('c', FAR, 0, FAR, 180, [6.2, 15, 4.9])
afterEach(() => (dropLot('t'), looseWalk([])))

describe('driving', () => {
  it('speeds up, goes where it points, and brakes', () => {
    const c = car()
    for (let i = 0; i < 180; i++) drive(c, on(1), 1 / 60)
    expect(pace(c)).toBeGreaterThan(25)
    expect(c.z).toBeLessThan(FAR - 40)
    expect(c.x).toBeCloseTo(FAR, 3)
    for (let i = 0; i < 90; i++) drive(c, on(-1), 1 / 60)
    expect(pace(c)).toBeLessThan(5)
  })
  it('steers to the right', () => {
    const c = car()
    for (let i = 0; i < 120; i++) drive(c, on(1, 1), 1 / 60)
    expect(c.x).toBeGreaterThan(FAR + 5)
  })
  it('stops at a wall instead of going through it', () => {
    addGround('t', [{ kind: 'wall', outline: rect(-40, -61, 80, 1), low: 0, high: 9 }], { x: 0, z: 0, turn: 0 })
    moveLot('t', { x: FAR, z: FAR, turn: 0 })
    const c = car()
    for (let i = 0; i < 300; i++) drive(c, on(1), 1 / 60)
    expect(c.z).toBeGreaterThan(FAR - 53)
  })
  it('is in the way of someone walking', () => {
    looseWalk([block(car())])
    const w = { ...startWalk(), x: FAR, z: FAR + 20 }
    for (let i = 0; i < 300; i++) walk(w, { forward: 1, right: 0, yaw: 0, run: false, jump: false }, 1 / 60)
    expect(w.z).toBeGreaterThan(FAR + 7.5)
  })
})

describe('off the ground', () => {
  it('lands on all its wheels', () => {
    const c = { ...car(), y: 3 }
    for (let i = 0; i < 180; i++) drive(c, on(1), 1 / 60)
    expect(c.y).toBeCloseTo(0, 1)
    expect(c.pitch).toBeCloseTo(0, 1)
  })
  it('leans a bike into the bend, and nothing with four wheels', () => {
    const [a, b] = [{ ...car(), kind: 'fuse' }, car()]
    for (const c of [a, b]) for (let i = 0; i < 90; i++) drive(c, on(1, 1), 1 / 60)
    expect(leanOf(a, pace(a))).toBeLessThan(-0.05)
    expect(leanOf(a, pace(a))).toBeGreaterThan(-0.61)
    expect(leanOf(b, pace(b))).toBe(0)
  })
  it('leaves a car on level ground alone', () => {
    const c = car()
    for (let i = 0; i < 240; i++) {
      drive(c, on(1, Math.sin(i / 20)), 1 / 60)
      expect(c.air).toBe(0)
    }
    expect(c.y).toBeCloseTo(0, 5)
  })
})
describe('a jetpack', () => {
  it('lifts someone off, and brings them down gently', () => {
    const w = { ...startWalk(), x: FAR, z: FAR }
    const go = (jump: boolean, n: number) => { for (let i = 0; i < n; i++) walk(w, { forward: 1, right: 0, yaw: 0, run: false, jump, fly: packOf({ kit: [] }) }, 1 / 60) }
    go(true, 180)
    expect(w.y).toBeGreaterThan(25)
    go(true, 60 * 20)
    expect(w.y).toBeGreaterThan(70)
    expect(w.y).toBeLessThan(81)
    go(false, 60 * 20)
    expect(w.y).toBe(0)
    expect(w.grounded).toBe(true)
  })
  it('goes down sooner for whoever asks, and no harder', () => {
    const lands = (down: boolean) => {
      const w = { ...startWalk(), x: FAR, z: FAR, y: 80, grounded: false }
      for (let i = 0; i < 1200; i++) { const was = w.vy; walk(w, { forward: 0, right: 0, yaw: 0, run: down, jump: false, down, fly: packOf({ kit: [] }) }, 1 / 60); if (w.grounded) return [i / 60, was] }
      throw new Error('it never landed')
    }
    const [[slow, hard], [fast, soft]] = [lands(false), lands(true)]
    expect(fast).toBeLessThan(slow * 0.8)
    expect(soft).toBeGreaterThan(hard)
  })
})
