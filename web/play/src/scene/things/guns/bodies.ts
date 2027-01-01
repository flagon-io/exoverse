/**
 * The bodies of portal guns. Whatever they look like, all of them are built around the same idea: two jaws at the front hold a door open by a hair, and the
 * tank lies along the middle, where one sees what is in it. A body says where each part goes, and draws what is its own. The parts are in parts.ts.
 */
import * as T from 'three'
import type { Body } from '@/rules/things/guns'
import { deep } from '@/engine/paint/clay'
import { type At, band, c, type Cut, type Metal, swung } from './kit'

type Paint = { main: T.Color; trim: T.Color; metal: T.Color; dark: T.Color; jaw: T.Color; tip: T.Color }
export type Frame = {
  paint: Paint
  /** How high the line is on which the tank, the mouth and the door lie. */
  axis: number
  /** Its middle, how long it is in between its round ends, and how thick. */
  tank: { f: number; long: number; r: number; /** With flat ends. */ flat?: true }
  /** Where the neck ends and how wide it is: the nozzle goes on there. */
  neck: { f: number; r: number }
  /** Where the jaws turn, how far off the middle, and how far to the front they reach from there. */
  jaw: { f: number; off: number; long: number }
  /** The door between them. */
  slit: { f: number; high: number }
  dial: { at: At; r: number }
  screen: { at: At; tilt: number; wide: number }
  /** Where the eyes sit. */
  eye: At
  frame: (m: Metal) => void
  /** What the door comes out of as long as one has built nothing better. */
  nozzle?: (m: Metal, lit: Metal, f: Frame) => void
  /** One jaw, from where it turns: the upper one. The lower one is the same the other way up, unless it isn't. */
  bite: (m: Metal, low: boolean) => void
}
const grip = (m: Metal, color: T.Color, inlay: T.Color, { rough = false } = {}) => {
  const back: Cut[] = [[0.035, 0.0], [-0.13, 0.0], [-0.15, -0.07, 0.04], [-0.135, -0.2, 0.1], [-0.2, -0.4, 0.03], [-0.17, -0.445, 0.02], [-0.05, -0.43, 0.02], [-0.03, -0.38, 0.04], [0.0, -0.18, 0.08], [-0.005, -0.09, 0.05]]
  m.cut(back, 0.05, color, { bevel: 0.018 })
  const side: Cut[] = [[-0.035, -0.11, 0.03], [-0.105, -0.11, 0.03], [-0.1, -0.2, 0.06], [-0.155, -0.37, 0.03], [-0.07, -0.37, 0.03], [-0.035, -0.2, 0.05]]
  if (!rough) for (const s of [-1, 1]) m.cut(side, 0.008, inlay, { x: s * 0.052, bevel: 0.004 })
  // the trigger, and what keeps it from being pulled by a pocket
  m.cut([[0.05, 0.0], [0.02, 0.0], [0.03, -0.07, 0.03], [0.055, -0.115, 0.01], [0.065, -0.1, 0.01], [0.052, -0.06, 0.03]], 0.014, inlay, { bevel: 0.005 })
  m.hose([[0, 0.0, 0.14], [0, -0.1, 0.14], [0, -0.155, 0.08], [0, -0.15, 0.0]], 0.013, color)
}
/** Teeth on a strip, for whatever has been measured. */
const ticks = (m: Metal, n: number, from: number, step: number, u: number, x: number, color: T.Color) => { for (let i = 0; i < n; i++) m.box([0.004, i % 5 ? 0.018 : 0.034, 0.005], [x, u - (i % 5 ? 0 : 0.008), from + i * step], color) }

/** The nozzle that any of them comes with. Blue goes through it, and nothing else does. lit: is in the color of the tank. */
export function spout(m: Metal, lit: Metal, { axis, neck: { f, r }, paint }: Frame) {
  m.turn([[r * 0.7, f - 0.02], [r * 0.98, f - 0.016], [r * 0.98, f + 0.02], [r * 0.8, f + 0.04], [r * 0.92, f + 0.075], [r * 0.74, f + 0.075], [r * 0.6, f + 0.02]], paint.metal, [0, axis])
  lit.turn([[0, f + 0.03], [r * 0.62, f + 0.034]], c('#ffffff'), [0, axis], 20)
}

export const FRAMES: Record<Body, () => Frame> = {
  // ---------- Tilda's: it has been to a lot of places, and fell off something at most of them ----------
  old() {
    const p: Paint = { main: c('#e3a427'), trim: c('#b9402d'), metal: c('#aab2b8'), dark: c('#35323d'), jaw: c('#98a1a8'), tip: c('#e8ecee') }
    const [wood, tape, chip, wire] = [c('#8f5a36'), c('#c9c3b2'), c('#7d858c'), c('#3f7fb8')]
    return {
      paint: p, axis: 0.17, tank: { f: 0.08, long: 0.24, r: 0.082 }, neck: { f: 0.44, r: 0.075 }, jaw: { f: 0.4, off: 0.085, long: 0.4 }, slit: { f: 0.68, high: 0.12 },
      dial: { at: [-0.1, 0.05, -0.14], r: 0.07 }, screen: { at: [0, 0.27, -0.25], tilt: -0.62, wide: 0.2 }, eye: [0.075, 0.345, 0.08],
      frame(m) {
        grip(m, p.dark, p.metal, { rough: true })
        // wood on one side, tape around all of it
        for (const s of [-1, 1]) m.cut([[-0.02, -0.03], [-0.125, -0.03], [-0.125, -0.2, 0.06], [-0.18, -0.37], [-0.06, -0.37], [-0.02, -0.2, 0.05]], 0.012, s > 0 ? wood : deep(wood, 0.86), { x: s * 0.056, bevel: 0.006 })
        for (const [f, u] of [[-0.085, -0.235], [-0.1, -0.275], [-0.108, -0.315]]) m.box([0.142, 0.032, 0.145], [0, u, f], tape, [0.18, 0, f * 0.6])
        // the trough that everything lies in: an old corner plate, and a new one in another color
        m.cut([[0.36, 0.0, 0.03], [-0.2, -0.015, 0.02], [-0.26, 0.04, 0.02], [-0.26, 0.2, 0.05], [-0.2, 0.235, 0.03], [-0.13, 0.235], [-0.115, 0.1, 0.03], [0.24, 0.085, 0.03], [0.27, 0.12], [0.38, 0.12, 0.02]], 0.082, p.main, { bevel: 0.022 })
        m.cut([[0.2, 0.005], [0.02, 0.0], [0.02, 0.07], [0.2, 0.072]], 0.012, p.trim, { x: -0.084, bevel: 0.006 })
        m.cut([[0.16, 0.01], [0.05, 0.005], [0.06, 0.066], [0.16, 0.068]], 0.012, tape, { x: 0.084, bevel: 0.004 })
        m.bolts([[-0.097, 0.058, 0.185], [-0.097, 0.016, 0.182], [-0.097, 0.016, 0.036], [-0.097, 0.056, 0.038]], 0.0095, p.metal)
        // where the paint is gone
        for (const [x, f, u, s] of [[0.083, 0.29, 0.04, 1], [-0.083, 0.3, 0.05, 1.2], [0.083, -0.19, 0.15, 1.3], [-0.083, -0.21, 0.17, 0.8]] as const) m.cut([[f - 0.03 * s, u], [f - 0.008, u + 0.016 * s], [f + 0.012, u + 0.004], [f + 0.03 * s, u + 0.012], [f + 0.02, u - 0.014 * s], [f - 0.01, u - 0.008]], 0.003, chip, { x, bevel: 0 })
        // the rail over the tank took the worst of it
        m.cut([[-0.24, 0.225], [-0.22, 0.29, 0.03], [0.05, 0.3, 0.02], [0.12, 0.286, 0.03], [0.2, 0.3, 0.02], [0.37, 0.285, 0.03], [0.385, 0.2, 0.02], [0.35, 0.2, 0.02], [0.34, 0.25, 0.03], [0.2, 0.268, 0.02], [0.12, 0.254, 0.03], [0.05, 0.268, 0.02], [-0.18, 0.258, 0.03], [-0.19, 0.225]], 0.034, p.metal, { bevel: 0.01 })
        m.box([0.075, 0.052, 0.05], [0, 0.278, 0.12], tape, [0, 0, 0.05])
        // both lids of the tank, and the neck
        m.turn([[0.03, -0.155], [0.088, -0.15], [0.092, -0.09], [0.07, -0.085]], p.metal, [0, 0.17])
        m.turn([[0.07, 0.235], [0.092, 0.24], [0.092, 0.29], [0.06, 0.31], [0.055, 0.34], [0.078, 0.36], [0.078, 0.43], [0.06, 0.44], [0.055, 0.4]], p.metal, [0, 0.17])
        m.turn([[0, 0.402], [0.056, 0.402]], c('#17141f'), [0, 0.17])
        // a wire that goes around the outside, because the inside is full
        m.hose([[-0.07, 0.2, -0.2], [-0.13, 0.17, -0.1], [-0.125, 0.12, 0.06], [-0.115, 0.13, 0.22], [-0.09, 0.2, 0.33], [-0.05, 0.235, 0.385]], 0.011, wire)
        m.hose([[-0.07, 0.17, -0.21], [-0.115, 0.13, -0.08], [-0.13, 0.085, 0.08], [-0.105, 0.1, 0.25], [-0.075, 0.13, 0.385]], 0.009, p.trim)
        m.box([0.03, 0.055, 0.03], [-0.12, 0.112, 0.07], tape)
        // a tag on a string, with something about it on it
        m.hose([[0.05, 0.02, -0.255], [0.06, -0.03, -0.3], [0.05, -0.07, -0.29]], 0.004, p.dark, { sides: 5 })
        m.box([0.008, 0.09, 0.055], [0.05, -0.115, -0.29], c('#f0dfb4'), [0.2, 0.3, 0])
      },
      nozzle(m, lit, { axis, neck: { f, r } }) {
        // the one it was issued with: dented, held on by three bolts and a band of tape, and it works
        m.turn([[r * 0.72, f - 0.012], [r * 1.12, f - 0.01], [r * 1.12, f + 0.012], [r * 0.8, f + 0.02], [r * 0.78, f + 0.05], [r * 1.18, f + 0.105], [r * 1.24, f + 0.12], [r * 1.06, f + 0.12], [r * 0.64, f + 0.055], [r * 0.6, f + 0.01]], p.metal, [0, axis])
        for (const a of [0.5, 2.6, 4.7]) m.wheel([[0, -0.008], [0.013, -0.008], [0.013, 0.008], [0, 0.008]], p.dark, [Math.cos(a) * r * 1.12, axis + Math.sin(a) * r * 1.12, f + 0.001], 6, 80)
        m.turn([[r * 0.8, f + 0.024], [r * 0.87, f + 0.026], [r * 0.87, f + 0.05], [r * 0.8, f + 0.052]], tape, [0, axis], 20)
        m.box([0.03, 0.012, 0.034], [r * 0.5, axis + r * 1.0, f + 0.092], chip, [0.5, 0, -0.5])
        lit.turn([[0, f + 0.03], [r * 0.66, f + 0.036]], c('#ffffff'), [0, axis], 24)
        lit.hoop(r * 0.96, 0.008, c('#ffffff'), [0, axis, f + 0.098], { n: 26 })
      },
      bite(m, low) {
        // two halves that never belonged together
        if (low) {
          m.cut(band([[-0.03, 0.0], [0.08, 0.05], [0.2, 0.055], [0.31, 0.0], [0.38, -0.05]], [0.055, 0.075, 0.06, 0.045, 0.012]), 0.03, p.trim)
          m.wheel([[0, -0.045], [0.03, -0.045], [0.03, 0.045], [0, 0.045]], p.metal, [0, 0.0, 0.0], 8)
          // a splint, tied on
          m.cut([[0.09, 0.062], [0.09, 0.095], [0.26, 0.085], [0.26, 0.055]], 0.018, wood, { bevel: 0.005 })
          for (const f of [0.12, 0.225]) m.box([0.072, 0.095, 0.022], [0, 0.056, f], tape)
          return
        }
        m.cut(band([[-0.03, 0.0], [0.09, 0.065], [0.22, 0.06], [0.33, 0.0], [0.4, -0.055]], [0.05, 0.07, 0.06, 0.04, 0.01]), 0.026, p.jaw)
        m.wheel([[0, -0.042], [0.032, -0.042], [0.032, 0.042], [0, 0.042]], p.dark, [0, 0.0, 0.0], 8)
        m.box([0.06, 0.02, 0.05], [0, 0.103, 0.16], p.trim)
      },
    }
  },

  // ---------- one's own: a single swing from the hand over the tank to the front, and nothing on it that does not have to be there ----------
  own() {
    const p: Paint = { main: c('#342c80'), trim: c('#ff6244'), metal: c('#f0bd5e'), dark: c('#1c1836'), jaw: c('#4a3fae'), tip: c('#ffd27a') }
    return {
      paint: p, axis: 0.155, tank: { f: 0.085, long: 0.27, r: 0.088 }, neck: { f: 0.43, r: 0.072 }, jaw: { f: 0.4, off: 0.1, long: 0.48 }, slit: { f: 0.72, high: 0.15 },
      dial: { at: [-0.062, 0.155, -0.19], r: 0.075 }, screen: { at: [0, 0.335, -0.215], tilt: -0.72, wide: 0.19 }, eye: [0.0, 0.375, 0.06],
      frame(m) {
        grip(m, p.dark, p.trim)
        // over it
        m.cut(swung([[-0.2, -0.02], [-0.29, 0.07], [-0.3, 0.2], [-0.21, 0.3], [-0.05, 0.345], [0.16, 0.342], [0.36, 0.3], [0.47, 0.245], [0.4, 0.225], [0.26, 0.262], [0.05, 0.276], [-0.09, 0.255], [-0.135, 0.17], [-0.115, 0.075], [-0.06, 0.0]]), 0.055, p.main, { bevel: 0.02 })
        // under it
        m.cut(swung([[-0.2, -0.015], [0.05, -0.04], [0.25, -0.03], [0.42, 0.02], [0.48, 0.07], [0.38, 0.082], [0.2, 0.04], [0.0, 0.03], [-0.14, 0.055]]), 0.06, p.main, { bevel: 0.02 })
        // a line of coral all along its back, and gold where it is held together
        m.cut(swung([[-0.265, 0.24], [-0.17, 0.335], [0.0, 0.372], [0.18, 0.366], [0.36, 0.322], [0.34, 0.308], [0.16, 0.338], [-0.03, 0.34], [-0.18, 0.297]]), 0.022, p.trim, { bevel: 0.008 })
        m.cut(swung([[0.0, -0.045], [0.24, -0.04], [0.42, 0.01], [0.28, -0.07], [0.12, -0.085]]), 0.026, p.trim, { bevel: 0.01 })
        for (const s of [-1, 1]) m.cut(swung([[-0.24, 0.05], [-0.255, 0.16], [-0.2, 0.25], [-0.06, 0.305], [0.13, 0.31], [0.14, 0.296], [-0.05, 0.288], [-0.17, 0.235], [-0.215, 0.155], [-0.2, 0.06]]), 0.005, p.metal, { x: s * 0.055, bevel: 0.002 })
        m.turn([[0.02, -0.145], [0.06, -0.14], [0.094, -0.105], [0.096, -0.075], [0.084, -0.07]], p.metal, [0, 0.155])
        m.turn([[0.08, 0.232], [0.096, 0.24], [0.096, 0.268], [0.074, 0.3], [0.06, 0.34], [0.068, 0.385], [0.082, 0.405], [0.082, 0.43], [0.06, 0.43], [0.05, 0.38]], p.metal, [0, 0.155])
        m.turn([[0, 0.39], [0.055, 0.39]], c('#141026'), [0, 0.155])
        for (const s of [-1, 1]) m.wheel([[0, 0.0], [0.024, 0.0], [0.024, 0.014 * s], [0.012, 0.022 * s], [0, 0.022 * s]], p.metal, [s * 0.05, 0.285, 0.33], 12)
        // the end of the grip
        m.cut([[-0.03, -0.42, 0.01], [-0.205, -0.41, 0.02], [-0.21, -0.455, 0.02], [-0.045, -0.465, 0.015]], 0.056, p.metal, { bevel: 0.016 })
      },
      bite(m) {
        m.cut(band([[-0.05, 0.02], [0.07, 0.075], [0.2, 0.08], [0.33, 0.025], [0.42, -0.045], [0.48, -0.098]], [0.07, 0.09, 0.078, 0.06, 0.036, 0.004]), 0.034, p.jaw, { bevel: 0.013 })
        m.cut(band([[0.06, 0.122], [0.2, 0.128], [0.34, 0.063], [0.44, -0.03]], [0.006, 0.03, 0.024, 0.004]), 0.017, p.trim, { bevel: 0.006 })
        m.cut(band([[0.34, 0.004], [0.42, -0.057], [0.487, -0.112]], [0.05, 0.034, 0.004]), 0.04, p.metal, { bevel: 0.012 })
        m.wheel([[0, -0.05], [0.026, -0.05], [0.034, -0.04], [0.034, 0.04], [0.026, 0.05], [0, 0.05]], p.metal, [0, 0.022, 0.0], 16)
      },
    }
  },

  // ---------- slim: a neck, a beak, and a lot of patience ----------
  heron() {
    const p: Paint = { main: c('#1c5a63'), trim: c('#ff9db8'), metal: c('#e9dcc0'), dark: c('#17303a'), jaw: c('#f08a4b'), tip: c('#ffd0a0') }
    return {
      paint: p, axis: 0.12, tank: { f: 0.1, long: 0.4, r: 0.052 }, neck: { f: 0.45, r: 0.05 }, jaw: { f: 0.42, off: 0.05, long: 0.62 }, slit: { f: 0.8, high: 0.1 },
      dial: { at: [-0.05, 0.12, -0.2], r: 0.058 }, screen: { at: [0, 0.235, -0.25], tilt: -0.7, wide: 0.17 }, eye: [0, 0.255, 0.1],
      frame(m) {
        grip(m, p.dark, p.trim)
        m.cut(swung([[-0.2, 0.0], [-0.27, 0.09], [-0.25, 0.18], [-0.14, 0.215], [0.1, 0.212], [0.34, 0.19], [0.5, 0.15], [0.38, 0.168], [0.1, 0.186], [-0.11, 0.18], [-0.16, 0.12], [-0.13, 0.05], [-0.06, 0.02]]), 0.036, p.main, { bevel: 0.013 })
        m.cut(swung([[-0.18, -0.005], [0.08, -0.012], [0.3, 0.02], [0.48, 0.08], [0.3, 0.056], [0.08, 0.038], [-0.12, 0.035]]), 0.036, p.main, { bevel: 0.013 })
        // the feathers at the back of its head
        for (const [i, u] of [0.21, 0.17, 0.125].entries()) m.cut(band([[-0.2, u], [-0.3 - i * 0.03, u + 0.035 - i * 0.02], [-0.42 - i * 0.02, u + 0.02 - i * 0.055]], [0.034, 0.026, 0.002]), 0.012, i === 1 ? p.trim : p.main, { bevel: 0.004 })
        m.turn([[0.02, -0.155], [0.057, -0.145], [0.06, -0.1], [0.05, -0.095]], p.metal, [0, 0.12])
        m.turn([[0.05, 0.31], [0.06, 0.315], [0.056, 0.36], [0.044, 0.4], [0.056, 0.43], [0.056, 0.45], [0.04, 0.45], [0.034, 0.42]], p.metal, [0, 0.12])
        m.turn([[0, 0.425], [0.036, 0.425]], c('#141026'), [0, 0.12])
        for (const f of [-0.02, 0.1, 0.22]) m.hoop(0.055, 0.006, p.metal, [0, 0.12, f])
      },
      bite(m, low) {
        m.cut(low ? [[-0.05, -0.01, 0.02], [-0.03, 0.04, 0.02], [0.16, 0.05, 0.1], [0.56, -0.03, 0.1], [0.3, 0.006, 0.1]] : [[-0.06, -0.01, 0.02], [-0.03, 0.062, 0.03], [0.16, 0.07, 0.12], [0.44, 0.012, 0.1], [0.64, -0.052, 0.01], [0.3, 0.015, 0.1]], 0.024, p.jaw, { bevel: 0.01 })
        if (!low) m.cut([[-0.02, 0.05], [0.0, 0.074], [0.17, 0.078, 0.05], [0.4, 0.03], [0.16, 0.058, 0.05]], 0.014, p.dark, { bevel: 0.004 })
        m.wheel([[0, -0.034], [0.022, -0.034], [0.022, 0.034], [0, 0.034]], p.metal, [0, 0.015, 0], 12)
      },
    }
  },

  // ---------- heavy: for whoever moves house a lot ----------
  haul() {
    const p: Paint = { main: c('#e8742c'), trim: c('#ffd23f'), metal: c('#b9c1c8'), dark: c('#2c2e3a'), jaw: c('#3d4152'), tip: c('#ffd23f') }
    return {
      paint: p, axis: 0.2, tank: { f: 0.12, long: 0.2, r: 0.135, flat: true }, neck: { f: 0.44, r: 0.1 }, jaw: { f: 0.42, off: 0.13, long: 0.42 }, slit: { f: 0.7, high: 0.2 },
      dial: { at: [-0.125, 0.19, -0.17], r: 0.085 }, screen: { at: [0, 0.39, -0.24], tilt: -0.66, wide: 0.22 }, eye: [0.12, 0.38, 0.12],
      frame(m) {
        grip(m, p.dark, p.trim)
        m.cut([[0.08, -0.02], [-0.27, -0.02, 0.03], [-0.32, 0.05, 0.03], [-0.32, 0.3, 0.05], [-0.25, 0.37, 0.04], [-0.1, 0.37, 0.03], [-0.045, 0.32, 0.02], [-0.045, 0.09, 0.02], [0.08, 0.05, 0.02]], 0.11, p.main, { bevel: 0.03 })
        m.cut([[0.4, 0.0, 0.03], [0.0, -0.02], [0.0, 0.055], [0.28, 0.055], [0.3, 0.1], [0.42, 0.1, 0.02]], 0.1, p.main, { bevel: 0.025 })
        // it leans on one's shoulder
        m.rod([0.045, 0.2, -0.3], [0.045, 0.17, -0.48], 0.018, p.metal); m.rod([-0.045, 0.2, -0.3], [-0.045, 0.17, -0.48], 0.018, p.metal)
        m.cut([[-0.46, 0.29, 0.03], [-0.52, 0.27, 0.02], [-0.55, 0.05, 0.03], [-0.5, 0.03, 0.02], [-0.47, 0.12, 0.05]], 0.075, p.dark, { bevel: 0.025 })
        // two rails, and a handle for the other hand
        for (const s of [-1, 1]) m.rod([s * 0.115, 0.325, -0.12], [s * 0.115, 0.325, 0.36], 0.017, p.metal)
        m.cut([[0.33, 0.36], [0.33, 0.21], [0.38, 0.2], [0.4, 0.35]], 0.135, p.dark, { bevel: 0.02 })
        m.cut([[0.29, 0.0], [0.24, -0.02], [0.215, -0.24, 0.03], [0.24, -0.27, 0.02], [0.31, -0.26, 0.02], [0.32, -0.18, 0.05]], 0.042, p.dark, { bevel: 0.015 })
        for (const u of [-0.08, -0.125, -0.17, -0.215]) m.box([0.092, 0.018, 0.1], [0, u, 0.262], p.trim)
        // stripes: everybody walks around something with stripes
        for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.cut([[-0.285 + i * 0.062, 0.005], [-0.255 + i * 0.062, 0.005], [-0.225 + i * 0.062, 0.06], [-0.255 + i * 0.062, 0.06]], 0.005, i % 2 ? p.dark : p.trim, { x: s * 0.111, bevel: 0.002 })
        m.turn([[0, -0.05], [0.142, -0.045], [0.146, 0.0], [0.13, 0.02]], p.metal, [0, 0.2])
        m.turn([[0.13, 0.215], [0.146, 0.235], [0.142, 0.3], [0.1, 0.33], [0.1, 0.4], [0.115, 0.42], [0.115, 0.45], [0.085, 0.45], [0.075, 0.4]], p.metal, [0, 0.2])
        m.turn([[0, 0.402], [0.078, 0.402]], c('#141026'), [0, 0.2])
        for (const a of [0.8, 2.36, 3.93, 5.5]) m.rod([Math.cos(a) * 0.146, 0.2 + Math.sin(a) * 0.146, 0.0], [Math.cos(a) * 0.146, 0.2 + Math.sin(a) * 0.146, 0.24], 0.012, p.dark)
      },
      bite(m) {
        m.cut([[-0.07, -0.02, 0.02], [-0.06, 0.06, 0.03], [0.06, 0.1, 0.03], [0.24, 0.1, 0.05], [0.36, 0.01, 0.04], [0.42, -0.085, 0.01], [0.33, -0.05, 0.03], [0.22, 0.02, 0.05], [0.06, 0.02, 0.03]], 0.06, p.jaw, { bevel: 0.02 })
        m.cut([[0.29, 0.055], [0.375, -0.005], [0.43, -0.1], [0.33, -0.056], [0.27, -0.006]], 0.066, p.tip, { bevel: 0.018 })
        m.wheel([[0, -0.085], [0.038, -0.085], [0.038, 0.085], [0, 0.085]], p.metal, [0, 0.02, 0], 6)
        for (const s of [-1, 1]) m.rod([s * 0.045, 0.085, -0.04], [s * 0.045, 0.108, 0.16], 0.014, p.metal)
      },
    }
  },

  // ---------- from Sugarfall: somebody has licked it ----------
  taffy() {
    const p: Paint = { main: c('#ff8fbe'), trim: c('#fff0d2'), metal: c('#ffc65a'), dark: c('#8a4b2f'), jaw: c('#fff0d2'), tip: c('#ff4470') }
    const drops = ['#7fd8ff', '#ffd23f', '#a8e05f', '#c48bff', '#ff4470'].map(c)
    return {
      paint: p, axis: 0.17, tank: { f: 0.08, long: 0.18, r: 0.108 }, neck: { f: 0.42, r: 0.085 }, jaw: { f: 0.4, off: 0.105, long: 0.4 }, slit: { f: 0.68, high: 0.15 },
      dial: { at: [-0.085, 0.16, -0.18], r: 0.08 }, screen: { at: [0, 0.395, -0.245], tilt: -0.68, wide: 0.2 }, eye: [0.06, 0.37, 0.06],
      frame(m) {
        // a grip made of wafer
        m.cut([[0.035, 0.0], [-0.13, 0.0], [-0.15, -0.07, 0.04], [-0.135, -0.2, 0.1], [-0.2, -0.42, 0.03], [-0.05, -0.44, 0.03], [0.0, -0.18, 0.08]], 0.052, c('#dc9a56'), { bevel: 0.018 })
        for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { m.rod([s * 0.053, -0.05 - i * 0.075, -0.125 - i * 0.012], [s * 0.053, -0.12 - i * 0.07, -0.015 - i * 0.016], 0.006, p.dark, 5); m.rod([s * 0.053, -0.12 - i * 0.07, -0.135 - i * 0.014], [s * 0.053, -0.05 - i * 0.07, -0.01 - i * 0.012], 0.006, p.dark, 5) }
        m.cut([[0.05, 0.0], [0.02, 0.0], [0.03, -0.07, 0.03], [0.055, -0.115, 0.01], [0.052, -0.06, 0.03]], 0.018, p.tip, { bevel: 0.006 })
        // icing that ran down and stayed
        m.cut(swung([[-0.2, 0.0], [-0.31, 0.08], [-0.3, 0.24], [-0.17, 0.33], [0.05, 0.345], [0.26, 0.33], [0.36, 0.27], [0.2, 0.285], [0.0, 0.295], [-0.12, 0.25], [-0.14, 0.14], [-0.1, 0.05]]), 0.075, p.main, { bevel: 0.032 })
        m.cut(swung([[-0.2, 0.0], [0.0, -0.03], [0.3, -0.02], [0.4, 0.06], [0.24, 0.06], [0.1, 0.028], [-0.12, 0.05]]), 0.08, p.main, { bevel: 0.032 })
        for (const s of [-1, 1]) m.cut([[-0.27, 0.345, 0.03], [0.24, 0.352, 0.03], [0.25, 0.3, 0.02], [0.2, 0.265, 0.03], [0.16, 0.31, 0.02], [0.1, 0.24, 0.03], [0.05, 0.31, 0.02], [-0.03, 0.275, 0.03], [-0.08, 0.31, 0.02], [-0.15, 0.2, 0.03], [-0.2, 0.28, 0.02], [-0.25, 0.23, 0.03]], 0.012, p.trim, { x: s * 0.072, bevel: 0.006 })
        m.cut([[-0.23, 0.335], [-0.12, 0.365, 0.05], [0.2, 0.363, 0.05], [0.26, 0.33]], 0.074, p.trim, { bevel: 0.026 })
        for (let i = 0; i < 14; i++) m.box([0.012, 0.012, 0.036], [Math.sin(i * 2.4) * 0.045, 0.367, -0.11 + i * 0.022], drops[i % 5], [0, i * 1.7, 0])
        // a ring somebody baked, for a neck
        m.turn([[0.05, -0.13], [0.1, -0.125], [0.114, -0.08], [0.095, -0.07]], p.metal, [0, 0.17])
        m.turn([[0.09, 0.225], [0.112, 0.235], [0.1, 0.28], [0.06, 0.3], [0.06, 0.4]], p.metal, [0, 0.17])
        m.hoop(0.086, 0.045, c('#dc9a56'), [0, 0.17, 0.35], { sides: 12 }); m.hoop(0.086, 0.043, p.tip, [0, 0.17, 0.362], { sides: 12 })
        for (let i = 0; i < 12; i++) { const a = i * 0.55; m.drop(0.009, [Math.cos(a) * (0.08 + (i % 3) * 0.012), 0.17 + Math.sin(a) * (0.08 + (i % 3) * 0.012), 0.402], drops[i % 4], [1, 1, 1], 6) }
        m.turn([[0, 0.39], [0.062, 0.39]], c('#3a1626'), [0, 0.17])
        for (const [i, f] of [0.02, 0.14, 0.26].entries()) m.drop(0.03, [0, -0.035, f], drops[i], [1, 0.9, 1], 12)
      },
      bite(m) {
        // canes, in stripes
        const way: [number, number][] = [[-0.04, 0], [0.06, 0.075], [0.18, 0.085], [0.3, 0.02], [0.36, -0.05], [0.4, -0.09]]
        const path = new T.CatmullRomCurve3(way.map(([f, u]) => new T.Vector3(0, u, -f)))
        for (let i = 0; i < 13; i++) {
          const piece = new T.CatmullRomCurve3([0, 0.5, 1].map((k) => path.getPointAt((i + k) / 13)))
          m.add(new T.TubeGeometry(piece, 3, 0.031 - i * 0.0008, 12), i % 2 ? p.tip : p.jaw)
        }
        m.drop(0.027, [0, -0.09, 0.4], p.tip); m.drop(0.045, [0, 0.0, 0], p.metal, [1.1, 1, 1])
      },
    }
  },

  // ---------- from Downstairs: gilded, horned, and signed for ----------
  clause() {
    const p: Paint = { main: c('#4a1626'), trim: c('#e0a63a'), metal: c('#e0a63a'), dark: c('#1d0d16'), jaw: c('#2b1a24'), tip: c('#f3e2bd') }
    const curl = (m: Metal, x: number, f: number, u: number, size: number, way: 1 | -1, to: 1 | -1 = 1) => m.hose(Array.from({ length: 14 }, (_, i): At => { const a = i * 0.62; const r = size * (1 - i / 15); return [x, u + way * (Math.sin(a) * r), f + to * (Math.cos(a) * r - size)] }), size * 0.13, p.trim, { sides: 6, steps: 40 })
    return {
      paint: p, axis: 0.17, tank: { f: 0.08, long: 0.24, r: 0.084 }, neck: { f: 0.44, r: 0.075 }, jaw: { f: 0.42, off: 0.1, long: 0.5 }, slit: { f: 0.74, high: 0.15 },
      dial: { at: [-0.07, 0.16, -0.2], r: 0.076 }, screen: { at: [0, 0.345, -0.24], tilt: -0.68, wide: 0.19 }, eye: [0.0, 0.4, 0.08],
      frame(m) {
        grip(m, p.dark, p.trim)
        m.cut(swung([[-0.2, 0.0], [-0.3, 0.06], [-0.31, 0.22], [-0.2, 0.31], [0.05, 0.325], [0.3, 0.315], [0.42, 0.25], [0.28, 0.272], [0.05, 0.28], [-0.1, 0.26], [-0.13, 0.15], [-0.1, 0.04]]), 0.055, p.main, { bevel: 0.02 })
        m.cut(swung([[-0.2, 0.0], [0.05, -0.035], [0.28, -0.03], [0.46, 0.06], [0.3, 0.06], [0.1, 0.03], [-0.12, 0.05]]), 0.06, p.main, { bevel: 0.02 })
        // more curls than were asked for
        for (const s of [-1, 1]) { curl(m, s * 0.062, 0.22, 0.31, 0.055, 1); curl(m, s * 0.062, 0.02, 0.305, 0.05, 1, -1); curl(m, s * 0.066, 0.2, 0.0, 0.05, -1); curl(m, s * 0.066, 0.02, -0.005, 0.04, -1, -1); curl(m, s * 0.064, -0.27, 0.12, 0.05, 1, -1) }
        // a crest like a row of flames
        for (const [i, f] of [-0.13, -0.05, 0.03, 0.11, 0.19].entries()) m.cut([[f - 0.045, 0.315], [f - 0.03, 0.35, 0.02], [f - 0.05, 0.385 + (i % 2 ? 0 : 0.03), 0.004], [f + 0.005, 0.36, 0.02], [f + 0.035, 0.315]], 0.012, p.trim, { bevel: 0.004 })
        // the number it was filed under, and a seal
        m.cut([[0.02, -0.03], [0.02, 0.045], [0.17, 0.05], [0.17, -0.025]], 0.006, p.tip, { x: 0.064, bevel: 0.002 })
        const n = (a: At, b: At) => m.rod(a, b, 0.0045, p.dark, 5)
        for (const [f, u] of [[0.06, 0.02], [0.06, -0.005]]) m.hoop(0.012, 0.0045, p.dark, [0.071, u, f], { turn: Math.PI / 2, n: 12, sides: 5 })
        n([0.071, 0.032, 0.115], [0.071, 0.005, 0.1]); n([0.071, 0.005, 0.1], [0.071, 0.005, 0.13]); n([0.071, 0.032, 0.122], [0.071, -0.018, 0.122])
        m.wheel([[0, -0.004], [0.034, -0.002], [0.036, 0.006], [0.026, 0.01], [0, 0.01]], c('#e2342f'), [-0.068, 0.012, 0.1], 11)
        m.turn([[0.02, -0.14], [0.09, -0.13], [0.096, -0.09], [0.08, -0.08]], p.metal, [0, 0.17])
        m.turn([[0.08, 0.232], [0.096, 0.24], [0.09, 0.275], [0.062, 0.3], [0.075, 0.33], [0.058, 0.36], [0.08, 0.4], [0.086, 0.43], [0.064, 0.44], [0.055, 0.4]], p.metal, [0, 0.17])
        m.turn([[0, 0.402], [0.058, 0.402]], c('#ff5a2a'), [0, 0.17])
        // it stands on a claw
        for (const x of [-0.035, 0, 0.035]) m.hose([[x * 0.5, -0.42, -0.12], [x, -0.47, -0.09], [x * 1.5, -0.5, -0.045], [x * 1.6, -0.535, -0.055]], 0.015, p.trim, { sides: 7 })
        m.drop(0.045, [0, -0.515, -0.095], p.tip)
      },
      bite(m) {
        // a horn, with rings around it where it is oldest
        const way: At[] = [[0, -0.01, -0.05], [0, 0.075, 0.03], [0, 0.125, 0.15], [0, 0.09, 0.28], [0, 0.0, 0.39], [0, -0.095, 0.47]]
        const path = new T.CatmullRomCurve3(way.map(([x, u, f]) => new T.Vector3(x, u, -f)))
        const n = 9
        for (let i = 0; i < n; i++) { const piece = new T.CatmullRomCurve3([0, 0.5, 1].map((k) => path.getPointAt((i + k) / n))); m.add(new T.TubeGeometry(piece, 3, 0.044 * (1 - (i / n) * 0.72), 11), i > 6 ? p.tip : i % 2 ? p.jaw : deep(p.jaw, 1.7)) }
        m.drop(0.0125, [0, -0.093, 0.468], p.tip, [1, 1, 1.6]); m.drop(0.052, [0, 0, 0], p.trim, [1.1, 1, 1])
      },
    }
  },

  // ---------- from Exo: measured twice, and then once more ----------
  exact() {
    const p: Paint = { main: c('#3a4356'), trim: c('#c9f53a'), metal: c('#ccd5dd'), dark: c('#1d222e'), jaw: c('#ccd5dd'), tip: c('#c9f53a') }
    return {
      paint: p, axis: 0.16, tank: { f: 0.09, long: 0.3, r: 0.06, flat: true }, neck: { f: 0.44, r: 0.06 }, jaw: { f: 0.42, off: 0.11, long: 0.44 }, slit: { f: 0.74, high: 0.16 },
      dial: { at: [-0.055, 0.16, -0.19], r: 0.07 }, screen: { at: [0, 0.32, -0.23], tilt: -0.7, wide: 0.2 }, eye: [0, 0.345, 0.06],
      frame(m) {
        grip(m, p.dark, p.trim)
        m.cut([[-0.06, 0.0], [-0.24, 0.0, 0.01], [-0.29, 0.05, 0.01], [-0.29, 0.24, 0.01], [-0.24, 0.29, 0.01], [-0.12, 0.29, 0.01], [-0.12, 0.05], [-0.06, 0.03]], 0.045, p.main, { bevel: 0.01 })
        m.cut([[-0.14, 0.296], [-0.14, 0.27], [0.45, 0.27], [0.45, 0.296]], 0.024, p.main, { bevel: 0.006 })
        m.cut([[-0.08, 0.025], [-0.08, -0.002], [0.45, -0.002], [0.45, 0.025]], 0.024, p.main, { bevel: 0.006 })
        ticks(m, 26, -0.09, 0.02, 0.284, -0.0255, p.trim); ticks(m, 26, -0.09, 0.02, 0.284, 0.0255, p.trim)
        for (const [x, u] of [[0.075, 0.16], [-0.075, 0.16]]) m.rod([x, u, -0.12], [x, u, 0.36], 0.007, p.metal, 6)
        // rings that keep it level, whatever one does
        for (const [i, f] of [-0.05, 0.09, 0.23].entries()) { m.hoop(0.092, 0.008, i === 1 ? p.trim : p.metal, [0, 0.16, f], { n: 36, sides: 5 }); m.rod([0, 0.27, f], [0, 0.252, f], 0.009, p.metal, 6); m.rod([0, 0.068, f], [0, 0.02, f], 0.009, p.metal, 6) }
        m.turn([[0, -0.08], [0.066, -0.08], [0.066, -0.055], [0.05, -0.055]], p.dark, [0, 0.16], 32)
        m.turn([[0.05, 0.235], [0.066, 0.235], [0.066, 0.26], [0.04, 0.265], [0.04, 0.4], [0.066, 0.4], [0.066, 0.44], [0.045, 0.44], [0.04, 0.41]], p.metal, [0, 0.16], 32)
        m.turn([[0, 0.41], [0.045, 0.41]], c('#141026'), [0, 0.16])
        m.cut([[0.4, -0.01], [0.4, 0.3], [0.435, 0.3], [0.435, -0.01]], 0.03, p.dark, { bevel: 0.006 })
      },
      bite(m) {
        m.cut([[-0.03, -0.018], [-0.03, 0.03], [0.14, 0.055], [0.27, 0.055], [0.45, -0.1, 0.004], [0.25, 0.018], [0.13, 0.02]], 0.015, p.jaw, { bevel: 0.004 })
        m.cut([[0.3, 0.036], [0.33, 0.012], [0.45, -0.1, 0.004], [0.4, -0.072], [0.27, 0.01]], 0.019, p.tip, { bevel: 0.004 })
        for (const f of [0.03, 0.08]) m.wheel([[0, -0.022], [0.014, -0.022], [0.014, 0.022], [0, 0.022]], p.dark, [0, 0.018 + f * 0.15, f], 10)
        m.wheel([[0, -0.03], [0.024, -0.03], [0.024, 0.03], [0, 0.03]], p.main, [0, 0.0, 0], 20)
      },
    }
  },
}
