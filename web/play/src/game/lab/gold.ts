/**
 * Gold, which nobody has cooked since the bridge: a look inside the Still, six tubes that all have to stand level, two nights in a chair next to it, and one door's
 * worth of it out of a tap. The words, and how each color runs, are in rules/story/encore.ts. What is here is asked for by labring.ts and tubes.ts.
 */
import * as T from 'three'
import { BOILS, flow, GOLD, level, LEVEL, LONELY, POURS, PUSHES } from '@/rules/story/encore'
import type { Point } from '@/rules/home/plan'
import { type Drop, DROPS, SHADES } from '@/rules/things/palette'
import { QUESTS, stepOf, wants } from '@/rules/story/story'
import { chair } from '@/scene/kit/coats'
import { Pile, say } from '@/scene/kit/kit'
import { thing } from '@/scene/space/surface'
import { ask, did, speak, story } from '@/state/story'
import { type Around, lit, type Stage } from '../places/towns'
import { ease, noise, paint } from './labkit'

export const pouring = () => wants(story(), 'gold:pour')

// ---------- the six tubes ----------
type Run = { high: number; open: boolean; /** What is still to come after its tap was shut. */ after: number; /** It makes some more, as too much was taken. */ fills: boolean; /** Whether its tap has ever been open. */ used: boolean }
/** What stands in each of them while it cooks. Nothing of it is kept: it is done in one go, and whoever leaves starts again. */
export function startPour(sound: Around['sound']) {
  const all = Object.fromEntries(DROPS.map((d): [Drop, Run] => [d, { high: LEVEL.full, open: false, after: 0, fills: false, used: false }])) as Record<Drop, Run>
  let [even, over] = [0, false]
  const name = (d: Drop) => SHADES[d].name.toLowerCase()
  const still = (r: Run) => !r.open && !r.fills && Math.abs(r.after) < 0.0005
  const good = (d: Drop) => still(all[d]) && level(all[d].high)
  return {
    good, of: (d: Drop) => all[d],
    hint(d: Drop) {
      const r = all[d]
      if (r.fills) return `The ${name(d)} makes some more. Wait for it`
      return r.open ? `E: shut the ${name(d)}. ${POURS[d].say}` : good(d) ? `The ${name(d)} stands level with the ring. Leave it` : `E: let the machine drink from the ${name(d)}. ${POURS[d].say}`
    },
    press(d: Drop) {
      const r = all[d]
      if (r.fills) return sound.tock(0.3)
      sound.click()
      r.open = !r.open
      if (r.open) return (r.used = true), (r.after = 0), sound.pour()
      r.after = POURS[d].after
    },
    tick(dt: number, time: number, seen: Drop | null) {
      for (const d of DROPS) {
        const r = all[d]
        if (r.fills) { r.high = Math.min(LEVEL.full, r.high + dt * 0.4); if (r.high >= LEVEL.full) r.fills = false; continue }
        if (r.open) r.high -= flow(d, time, seen === d) * dt
        else if (r.after) { const by = r.after * (1 - Math.exp(-3 * dt)); r.high += by; r.after -= by; if (Math.abs(r.after) < 0.0005) r.after = 0 }
        if (d === 'purple' && r.used) r.high -= BOILS * dt
        if (r.high < 0.02 || (still(r) && r.high < LEVEL.at - LEVEL.off)) { r.open = false; r.after = 0; r.fills = true; sound.goo('pop'); say(`Too much of the ${name(d)}. It sighs, and makes some more`) }
      }
      even = DROPS.every(good) ? even + dt : 0
      if (even > 0.8 && !over) { over = true; sound.chime(false); did('gold:pour') }
    },
  }
}

// ---------- the Still ----------
const at = () => (['gold:look', 'gold:pour', 'gold:night', 'gold:fill'] as const).find((on) => wants(story(), on)) ?? null
const night = () => { const q = QUESTS.find((o) => o.id === 'gold')!; return stepOf(story(), q).now }
type Hooks = { /** The pot, in its own frame, where the round window is at [0, 6.4, 6]. */ still: T.Group; /** From the plan of the machine into the hall. */ put: (p: Point) => Point; /** Where one stands at it, and where it stands. */ spot: Point; pot: Point; floor: number; sound: Around['sound'] }
export function startGold(s: Stage, { still, put, spot, pot, floor, sound }: Hooks) {
  // what is baked onto the inside of it, red and green, and one sees it where the window was
  const crust = new T.Group().add(thing((q) => {
    q.add(new T.CylinderGeometry(1.5, 1.5, 0.1, 24).rotateX(Math.PI / 2 - 0.12).translate(0, 6.4, 6.2), paint('#3a1f2a'), 60)
    for (let i = 0; i < 46; i++) { const [a, r] = [i * 2.4, Math.sqrt(i / 46) * 1.34]; const [x, y] = [Math.cos(a) * r, Math.sin(a) * r]; q.add(new T.SphereGeometry(0.17 + noise(i) * 0.14, 8, 6).scale(1, 1, 0.5).translate(x, 6.4 + y, 6.28 - y * 0.12), paint(['#b8392f', '#4f8f45', '#8a3a34', '#3f7440'][i % 4]), 70) }
  }))
  const glow = lit((q) => q.add(new T.CylinderGeometry(1.5, 1.5, 0.3, 24).rotateX(Math.PI / 2 - 0.12).translate(0, 6.4, 6.04), paint('#ffffff'), 60))
  const stuff: T.MeshBasicMaterial[] = []
  glow.traverse((o) => { if (o instanceof T.Mesh) stuff.push(o.material as T.MeshBasicMaterial) })
  const light = new T.PointLight('#ffffff', 0, 46, 0.5)
  light.position.set(0, 7, 12)
  still.add(crust, glow, light)
  crust.visible = glow.visible = false
  // the chair, which isn't there before one needs it
  const [cx, cz] = put([spot[0] + 1.1, spot[1] + 2.6])
  const seat = new T.Group()
  new Pile().put(chair(4)).build(seat)
  const way = put([spot[0], spot[1] + 3.4])
  const [px, pz] = put(pot)
  const sits = Math.atan2(cx - px, cz - pz)
  s.put(seat, cx, cz, sits, 0, floor)
  // what comes out of the tap in the end
  const drops = Array.from({ length: 7 }, () => { const o = lit((q) => q.add(new T.SphereGeometry(0.24, 10, 8), paint(GOLD), 90)); o.visible = false; still.add(o); return o })
  const tint = new T.Color('#9dff6a')
  /** What is going on: the lid is open, one of the nights, or the gun is being filled; for how long; and how far into the night it is. */
  let [does, time, dark, asked] = [null as 'look' | 'night' | 'fill' | null, 0, 0, false]
  const begin = (what: typeof does) => { [does, time, asked] = [what, 0, false] }
  const sit = () => { s.own.sat = { x: cx, y: floor + 1.9, z: cz, yaw: sits, lie: false, out: way } }
  const pushes = () => ask('The machine', PUSHES.lines, DROPS.map((d) => SHADES[d].name), (n) => {
    if (DROPS[n] !== PUSHES.of) return sound.thump(4), speak('The machine', [PUSHES.no], pushes)
    sound.goo('pop'); sound.purr()
    speak('The machine', [PUSHES.yes], dawn)
  })
  const lonely = () => ask('The machine', [...LONELY.lines], [...LONELY.options], (n) => { if (n === 1) [293.7, 196, 392].forEach((hz, i) => s.later(i * 0.6, () => sound.sing(hz, 0.8, 0.5))); speak('The machine', [LONELY.replies[n]], dawn) })
  const dawn = () => { begin(null); s.later(1.8, () => { sound.chime(false); did('gold:night'); s.later(3.2, () => { if (at() === 'gold:night' && s.own.sat) begin('night') }) }) }
  return {
    /** What there is to do at it for this, or nothing. */
    hint(): string | null {
      const on = at()
      if (!on || on === 'gold:pour') return on ? 'It is waiting for its six' : null
      if (does) return ''
      return on === 'gold:look' ? 'E: open it, for the first time' : on === 'gold:night' ? (night() ? 'E: sit up with it for another night' : 'E: pull up the chair, and sit up with it') : 'E: hold your portal gun under the tap'
    },
    /** Whether that was for it. */
    press(): boolean {
      const on = at()
      if (!on) return false
      if (on === 'gold:pour' || does) return sound.tock(0.3), true
      if (on === 'gold:look') { begin('look'); sound.clang(5); sound.scratch(); s.later(3.4, () => { did('gold:look'); s.later(3.5, () => { begin(null); sound.clang(4) }) }) }
      else if (on === 'gold:night') { sit(); sound.tock(0.5); begin('night') }
      else { begin('fill'); sound.pour(); s.later(1.1, () => sound.pour()); s.later(3.2, () => { begin(null); sound.chime(true); sound.sing(587.4, 3, 0.5); did('gold:fill') }) }
      return true
    },
    /** How much of the light in the hall is left, as one only hears it at night. */
    dim: () => 1 - dark * 0.86,
    tick(dt: number, t: number) {
      time += dt
      const on = at()
      seat.visible = on === 'gold:night' || on === 'gold:fill'
      crust.visible = does === 'look'
      if (does === 'night' && !s.own.sat && !asked) begin(null)
      dark = ease(dark, does === 'night' ? 1 : 0, does === 'night' ? 1.1 : 0.6, dt)
      if (does === 'night' && !asked && time > 3.4) { asked = true; if (night() === 0) { sound.thump(5); pushes() } else lonely() }
      // while it cooks all six go around in there, until nobody can tell them apart
      const late = on === 'gold:fill' ? 1 : night() * 0.5
      glow.visible = !crust.visible && (on === 'gold:night' || on === 'gold:fill')
      if (glow.visible) {
        const k = (t * 0.35) % 6
        const want = does === 'night' && night() === 0 && time > 2 ? paint(SHADES[PUSHES.of].color) : paint(SHADES[DROPS[Math.floor(k)]].color).lerp(paint(SHADES[DROPS[(Math.floor(k) + 1) % 6]].color), k % 1)
        tint.lerp(want.lerp(paint(GOLD), late), Math.min(1, dt * 2.5))
        for (const m of stuff) m.color.copy(tint)
        light.color.copy(tint)
      }
      light.intensity = glow.visible ? Math.PI * (0.5 + dark * 0.9 + late * 0.5) * (1 + Math.sin(t * 2.1) * 0.06) : 0
      drops.forEach((o, i) => { const k = (time * 1.5 + i / 7) % 1; o.visible = does === 'fill' && time > 0.3; o.position.set(-3.1, 4 - k * 3.4, 7 + k * 0.2); o.scale.set(1, 1.5, 1) })
    },
  }
}
