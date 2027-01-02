/**
 * A lift that one feels: a button that goes in and stays lit, doors that shut first, light that slides past two small windows, and a cabin that drops, rattles and lands.
 * One never sees another floor from in there, so halfway along one is put into the other cabin, which looks the same.
 */
import * as T from 'three'
import { thing } from '@/scene/space/surface'
import { lit } from '@/game/places/towns'

const { sin, exp, PI, min, max, floor } = Math
const paint = (c: string) => new T.Color(c)
/** In seconds after the button: when it sets off, when one is in the other cabin, when it lands, and when its doors open. */
export const [SETS_OFF, SWAPS, LANDS, OPENS] = [0.9, 2.9, 4.9, 5.5]
const [EASES, FAST, APART] = [0.7, 9, 3.2]
/** How far it has come by then, in feet. It picks up speed, and slows down again. */
export function come(t: number) {
  const u = min(max(t - SETS_OFF, 0), LANDS - SETS_OFF), long = LANDS - SETS_OFF
  const ramp = (v: number) => (v * v) / (2 * EASES)
  return FAST * (u < EASES ? ramp(u) : u < long - EASES ? u - EASES / 2 : long - EASES - ramp(long - u))
}
/** How many of the lamps in the shaft have gone by. */
export const passed = (t: number) => floor(come(t) / APART)
/** What it does to the eyes of whoever stands in it: feet, radians, and how hard it knocks, from 0 to 1. down: it goes down. */
export function sways(t: number, down: boolean): { y: number; roll: number; pitch: number; knock: number } {
  const after = (at: number, fades: number) => (t < at ? 0 : exp(-(t - at) * fades))
  const [off, land] = [after(SETS_OFF, 4.5), after(LANDS, 5)]
  const runs = t > SETS_OFF && t < LANDS ? min(1, (t - SETS_OFF) / EASES, (LANDS - t) / 0.25) : 0
  const way = down ? 1 : -1
  // a joint in the rails with every lamp
  const joint = runs * exp(-((come(t) / APART) % 1) * 5)
  return {
    y: way * (off * sin((t - SETS_OFF) * 9) * 0.16 - land * sin((t - LANDS) * 13) * 0.24) + runs * (sin(t * 47) * 0.012 + sin(t * 31) * 0.014) - joint * 0.045,
    roll: runs * (sin(t * 5.3) * 0.005 + sin(t * 23) * 0.0022) + land * sin((t - LANDS) * 17) * 0.008 + joint * 0.004,
    pitch: -way * off * sin((t - SETS_OFF) * 7) * 0.014 + land * sin((t - LANDS) * 12) * 0.012,
    knock: max(land > 0.6 ? 0.8 : 0, off > 0.6 ? 0.45 : 0, joint * 0.16),
  }
}

/** Two small windows for a door of it, and the lamps of the shaft going by behind them. It hangs in the door, from its foot. */
export function windows() {
  const [foot, high, wide, tall] = [4, 2.8, 0.9, 0.8]
  const root = thing((s) => {
    for (const x of [-2.1, 2.1]) {
      s.add(new T.BoxGeometry(wide + 0.3, high + 0.3, 0.74).translate(x, foot + high / 2, 0), paint('#5d666c'), 30)
      s.add(new T.BoxGeometry(wide, high, 0.8).translate(x, foot + high / 2, 0), paint('#22262b'), 30)
    }
  })
  const bars = [0, 1].map(() => lit((s) => { for (const x of [-2.1, 2.1]) s.add(new T.BoxGeometry(wide, 1, 0.86).translate(x, 0.5, 0), paint('#fff0b8'), 30) }))
  root.add(...bars)
  return {
    root,
    /** far: how far it has come, in feet, upward or downward. */
    show(far: number) {
      bars.forEach((b, i) => {
        // one goes by, and then the next: whatever is outside of the window is cut off
        const at = (((far + i * APART) % (2 * APART)) + 2 * APART) % (2 * APART) - tall
        const [low, top] = [max(0, at), min(high, at + tall)]
        b.visible = far !== 0 && top - low > 0.02
        b.position.y = foot + low
        b.scale.y = max(0.01, top - low)
      })
    },
  }
}

/** The plate with its two buttons, on the wall to the right: the upper one goes up. It looks along -x. */
export function buttons() {
  const root = thing((s) => { s.add(new T.BoxGeometry(0.3, 1.9, 1.1).translate(0, 4.4, 0), paint('#c4ccd2'), 30); for (const v of [4, 4.8]) s.add(new T.CylinderGeometry(0.31, 0.31, 0.1, 18).rotateZ(PI / 2).translate(-0.18, v, 0), paint('#5d666c'), 40) })
  const knob = (c: string) => (s: Parameters<Parameters<typeof thing>[0]>[0]) => s.add(new T.CylinderGeometry(0.23, 0.23, 0.26, 18).rotateZ(PI / 2).translate(-0.28, 0, 0), paint(c), 40)
  const both = [4, 4.8].map((v) => { const o = new T.Group(), [dull, on] = [thing(knob('#d9a441')), lit(knob('#fff3a0'))]; o.add(dull, on); o.position.y = v; root.add(o); return { o, dull, on } })
  return {
    root,
    /** t: since somebody pressed one of them, or null. */
    show(t: number | null, up: boolean) {
      both.forEach(({ o, dull, on }, i) => {
        const mine = t !== null && !!i === up
        on.visible = mine && t! > 0.06 && t! < OPENS
        dull.visible = !on.visible
        o.position.x = !mine ? 0 : t! < 0.35 ? 0.2 * min(1, t! / 0.07) : 0.11 * (t! < OPENS ? 1 : 0)
      })
    },
  }
}
