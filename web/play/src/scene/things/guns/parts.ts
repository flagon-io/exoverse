/** What one makes at the bench, as it sits on a portal gun, or on the cutter. Each of them can be seen from across a room, and looks the same on every body. */
import * as T from 'three'
import type { OnGun } from '@/rules/things/guns'
import type { Frame } from './bodies'
import { c, type Metal } from './kit'

const [ICE, DIAMOND, FACET, STEEL, DARK, BRASS, ORANGE, VIOLET, EMBER, FROST, GOLD] = ['#dff6ff', '#8fe4ff', '#d4f7ff', '#c3ccd4', '#2a2838', '#e6b24a', '#ffa53a', '#8a63e8', '#ff6a2e', '#9fe3ff', '#ffc93a'].map(c)
/** How much farther out the front of the cutter is with the long arm. */
export const ARM = 0.24

/** What sits still on the body. Lamps are drawn apart, since they shine by themselves. */
export const still_: Partial<Record<OnGun, (m: Metal, lamps: Metal, f: Frame) => void>> = {
  // a pipe around its neck that is never warmer than Pluto
  coil(m, _, { axis, neck, tank }) {
    const [from, to, r] = [tank.f + tank.long / 2 + (tank.flat ? 0.1 : 0.14), neck.f - 0.005, neck.r + 0.022]
    const turns = 4.5
    m.hose(Array.from({ length: 46 }, (_, i) => { const a = (i / 45) * turns * Math.PI * 2; return [Math.cos(a) * r, axis + Math.sin(a) * r, from + ((to - from) * i) / 45] }), 0.0125, VIOLET, { sides: 8, steps: 90 })
    for (const [i, a] of [1.2, 1.9, 1.55].entries()) m.drop(0.02, [Math.cos(a) * r, axis + Math.sin(a) * r + 0.008, from + 0.03 + i * 0.035], ICE, [1.2, 0.7, 1.1], 10)
    for (const [i, a] of [4.4, 4.9, 4.65].entries()) m.hard(new T.ConeGeometry(0.0095, 0.05 + i * 0.012, 6).rotateX(Math.PI).translate(Math.cos(a) * r, axis + Math.sin(a) * r - 0.03, -(from + 0.03 + i * 0.035)), ICE)
  },
  near(m, lamps, { eye: [x, u, f] }) {
    const at: [number, number] = [x + 0.032, u + 0.032]
    m.turn([[0.02, f - 0.075], [0.026, f - 0.065], [0.026, f + 0.03], [0.036, f + 0.055], [0.036, f + 0.085], [0.028, f + 0.085]], c('#7a2f22'), at, 16)
    m.cut([[f - 0.02, u - 0.035], [f - 0.02, u + 0.012], [f + 0.03, u + 0.012], [f + 0.03, u - 0.035]], 0.011, DARK, { x: at[0], bevel: 0.004 })
    m.hoop(0.03, 0.006, BRASS, [...at, f + 0.03])
    lamps.turn([[0.018, f + 0.088], [0.029, f + 0.078]], EMBER, at, 16).turn([[0, f + 0.093], [0.018, f + 0.088]], GOLD, at, 16).turn([[0, f - 0.076], [0.02, f - 0.076]], EMBER, at, 16)
  },
  mid(m, lamps, { eye: [x, u, f] }) {
    const at: [number, number] = [x - 0.042, u + 0.042]
    m.turn([[0.026, f - 0.095], [0.034, f - 0.085], [0.034, f + 0.05], [0.048, f + 0.08], [0.048, f + 0.12], [0.038, f + 0.12]], c('#3f6fae'), at, 18)
    m.cut([[f - 0.02, u - 0.035], [f - 0.02, u + 0.015], [f + 0.03, u + 0.015], [f + 0.03, u - 0.035]], 0.013, DARK, { x: at[0], bevel: 0.004 })
    m.drop(0.024, [at[0], at[1] + 0.034, f - 0.01], ICE, [1.1, 0.5, 1.9], 10); m.drop(0.018, [at[0] - 0.008, at[1] + 0.046, f + 0.09], ICE, [1.2, 0.5, 1], 10)
    lamps.turn([[0.022, f + 0.125], [0.039, f + 0.112]], FROST, at, 18).turn([[0, f + 0.13], [0.022, f + 0.125]], c('#ffffff'), at, 18).turn([[0, f - 0.096], [0.026, f - 0.096]], FROST, at, 18)
  },
}
/** What sits at the front and goes along with it when that gets longer. */
export const front: Partial<Record<OnGun, (m: Metal, lit: Metal, glass: Metal, f: Frame) => void>> = {
  // a trumpet that a door comes out of. A ring in it is lit in the color of the tank
  door(m, lit, _, { axis, neck: { f, r } }) {
    m.turn([[r * 0.72, f - 0.03], [r * 1.02, f - 0.025], [r * 1.06, f + 0.01], [r * 0.86, f + 0.03], [r * 0.95, f + 0.07], [r * 1.35, f + 0.115], [r * 1.42, f + 0.13], [r * 1.24, f + 0.13], [r * 0.8, f + 0.075], [r * 0.7, f + 0.02]], BRASS, [0, axis], 28)
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.5; m.rod([Math.cos(a) * r * 1.0, axis + Math.sin(a) * r * 1.0, f + 0.03], [Math.cos(a) * r * 1.36, axis + Math.sin(a) * r * 1.36, f + 0.118], 0.007, DARK, 6) }
    lit.hoop(r * 1.12, 0.011, c('#ffffff'), [0, axis, f + 0.012], { n: 28 })
    lit.turn([[0, f + 0.022], [r * 0.7, f + 0.03]], c('#ffffff'), [0, axis], 24)
  },
  // a hoop of gold, and in it something that bends what should not bend
  lens(m, _, glass, { axis, slit, neck }) {
    const [f, r] = [slit.f - 0.055, Math.max(0.1, slit.high * 0.86)]
    m.hoop(r, 0.013, GOLD, [0, axis, f], { n: 32 })
    for (const s of [-1, 1]) { m.rod([s * neck.r * 0.9, axis, neck.f + 0.05], [s * r, axis, f], 0.008, GOLD, 8); m.gem(0.024, [s * (r + 0.012), axis, f], VIOLET, [1, 1.3, 0.8]) }
    const flat = new T.SphereGeometry(r * 0.96, 8, 5).scale(1, 1, 0.26).translate(0, axis, -f)
    glass.add(flat.toNonIndexed(), c('#ffffff'))
  },
}
/** The long arm: what is in front rides on two rods, and on a tube that comes out of another one. */
export function arm(m: Metal, axis: number, f: number) {
  m.turn([[0.05, f - 0.02], [0.05, f + ARM + 0.02]], STEEL, [0, axis], 16)
  m.turn([[0.05, f], [0.07, f], [0.07, f + 0.09], [0.05, f + 0.1]], DARK, [0, axis], 16)
  for (const s of [-1, 1]) {
    m.rod([s * 0.084, axis, f - 0.02], [s * 0.084, axis, f + ARM + 0.03], 0.014, STEEL)
    m.turn([[0.018, f + 0.005], [0.027, f + 0.012], [0.027, f + 0.06], [0.018, f + 0.07]], ORANGE, [s * 0.084, axis], 12)
  }
}
/** The sharper edge: a ring of stones around the tip, that turns. From its own middle, with the points to the front. */
export function crown(m: Metal) {
  m.turn([[0.064, -0.02], [0.088, -0.016], [0.088, 0.016], [0.066, 0.022], [0.064, -0.02]], DARK, [0, 0], 24)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    m.gem(0.034, [Math.cos(a) * 0.086, Math.sin(a) * 0.086, 0.03], i % 2 ? FACET : DIAMOND, [0.7, 0.6, 1.7], a)
  }
}
/** One of the ears, from where it turns. It opens to the front. */
export function ear(m: Metal, lamps: Metal, side: number) {
  m.rod([0, 0, 0], [side * 0.06, 0.03, 0], 0.011, STEEL)
  m.put({ x: side * 0.085, y: 0.045, turn: [0.1, -side * 0.35, 0] }, () => {
    m.turn([[0, -0.03], [0.032, -0.026], [0.068, 0.0], [0.092, 0.042], [0.086, 0.046], [0.06, 0.014], [0.026, -0.006], [0, -0.01]], c('#7a5fd0'), [0, 0], 20, 50)
    m.turn([[0, -0.006], [0.026, -0.003], [0.058, 0.017], [0.08, 0.043]], c('#ffb3c9'), [0, 0], 20, 90)
    m.rod([0, 0, 0], [0, 0, 0.055], 0.0055, STEEL, 6)
  })
  lamps.put({ x: side * 0.085, y: 0.045, turn: [0.1, -side * 0.35, 0] }, () => lamps.drop(0.013, [0, 0, 0.06], c('#ffe27a'), [1, 1, 1], 8))
}
/** The dial: a wheel at one's thumb, with a mark for each place. */
export const wheel = (m: Metal, lit: Metal, r: number, paint: Frame['paint']) => {
  m.wheel([[0, -0.018], [r * 0.9, -0.018], [r, -0.012], [r, 0.012], [r * 0.9, 0.018], [0, 0.018]], paint.dark, [0, 0, 0], 28)
  m.wheel([[r * 0.45, -0.026], [r * 0.5, -0.03], [0, -0.03]].reverse() as [number, number][], paint.metal, [0, 0, 0], 20)
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; m.box([0.044, 0.011, 0.012], [0, Math.sin(a) * r, Math.cos(a) * r], paint.metal, [-a, 0, 0]) }
  for (let i = 1; i < 10; i++) { const a = (i / 10) * Math.PI * 2; m.box([0.006, i % 5 ? 0.012 : 0.02, 0.005], [-0.02, Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72], paint.tip, [a, 0, 0]) }
  lit.box([0.01, 0.024, 0.013], [-0.02, r * 0.72, 0], c('#ffffff'))
}
