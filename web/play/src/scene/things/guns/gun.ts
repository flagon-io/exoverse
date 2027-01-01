/**
 * A portal gun, put together from a body and the parts one has made. It holds a door open by a hair, between two jaws, and through the nozzle the same door
 * comes out, and stays. Whatever cuts is another tool: guns/cutter.ts. The bodies are in guns/bodies.ts, the parts in guns/parts.ts, and which one somebody carries is worked out in rules/things/guns.ts.
 */
import * as T from 'three'
import { BLUE, FLUIDS, TANK } from '@/rules/things/fluids'
import { type Body, bodyOf, ON_GUN, type OnGun } from '@/rules/things/guns'
import type { Part } from '@/rules/story/story'
import { type Dial, dial, type Pour, pourOf, WAY_HOME } from '@/game/dial'
import { FRAMES, spout } from './bodies'
import { juices, screen } from './juice'
import { Metal, metal } from './kit'
import { front, still_, wheel } from './parts'
import { story } from '@/state/story'
import { shade } from '@/state/palette'
import { SHADES } from '@/rules/things/palette'

/** What a gun is right now. Whoever draws somebody else's says so themselves. */
export type Shown = { body: Body; kit: readonly Part[]; dial: Pick<Dial, 'name'>; pour: Pour | null }
export const mine = (): Shown => {
  const [s, id] = [story(), shade()]
  const is = { body: bodyOf(s), kit: s.kit }
  return id ? { ...is, dial: SHADES[id], pour: { fluid: null, color: SHADES[id].color, left: TANK, puddle: true } } : { ...is, dial: dial(), pour: pourOf(s, dial()) }
}
/** For guns that lie somewhere, or that others hold. */
export const shown = (body: Body, kit: readonly Part[], color = kit.includes('door') ? FLUIDS.green.color : BLUE.color, left = 16, name = 'Anywhere'): (() => Shown) => { const s: Shown = { body, kit, dial: { name }, pour: { fluid: kit.includes('door') ? 'green' : 'blue', color, left } }; return () => s }
const UP = new T.Vector3(0, 1, 0)

/** Drawn as everything in the hand is: in feet, held at the origin, with its front to -z. faces, lines: what the solid parts of it are painted with. */
export function buildGun(faces: T.Material, lines: T.Material, now: () => Shown = mine) {
  const j = juices()
  const show = screen()
  const root = new T.Group()
  const tip = new T.Vector3(0, 0.15, -0.8)
  const { uniforms } = j
  let made: { all: T.Group; jaws: T.Group[]; wheel: T.Group; door: T.Mesh; hair: T.Mesh; seen: OnGun[]; high: number; body: Body } | null = null
  let [is, told, level, spin, turned, slot, open, grown, time] = ['', '', 0, 0, 0, 0, 0, 1, 0]
  const [lean, pull] = [new T.Vector2(), new T.Vector2()]
  const [q, was] = [new T.Quaternion(), new T.Quaternion()]
  const [ahead, before, up] = [new T.Vector3(), new T.Vector3(0, 0, -1), new T.Vector3()]

  const scrap = () => { made?.all.removeFromParent(); made?.all.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) o.geometry.dispose() }) }
  function build(body: Body, seen: OnGun[]) {
    const f = FRAMES[body]()
    const all = new T.Group()
    const has = (p: OnGun) => seen.includes(p)
    const [lamps, lit, glass, solid] = [new Metal(), new Metal(), new Metal(), new Metal()]
    f.frame(solid)
    for (const p of seen) still_[p]?.(solid, lamps, f)
    solid.into(all, faces, lines)
    lamps.into(all, j.lamp, undefined, false)
    const mesh = (g: T.BufferGeometry, m: T.Material, into: T.Object3D, order = 0) => { const o = new T.Mesh(g, m); o.renderOrder = order; into.add(o); return o }

    // ---------- the tank, and light on the glass as somebody with a pen would do it ----------
    const { r, long } = f.tank
    const tank = new T.Group()
    tank.position.set(0, f.axis, -f.tank.f)
    const pill = (thick: number) => (f.tank.flat ? new T.CylinderGeometry(thick, thick, long, 28, 1) : new T.CapsuleGeometry(thick, long, 6, 28)).rotateX(Math.PI / 2)
    mesh(pill(r * 0.9), j.juice, tank)
    mesh(pill(r), j.glass, tank, 4)
    for (const [a, wide, from, to] of [[-0.95, 0.2, -0.46, 0.2], [-0.95, 0.2, 0.27, 0.36], [-0.62, 0.08, -0.3, 0.4]]) for (const s of [1, -1]) mesh(new T.CylinderGeometry(r * 1.012, r * 1.012, long * (to - from), 4, 1, true, Math.PI + s * a - wide / 2, wide).translate(0, (long * (from + to)) / 2, 0).rotateX(Math.PI / 2), j.shine, tank, 5)
    uniforms.size.value.set(r * 0.9, long / 2)
    all.add(tank)
    if (body === 'old') { const crack = new Metal(); for (const [a, b] of [[[0, 0], [0.03, 0.02]], [[0.03, 0.02], [0.045, -0.006]], [[0.045, -0.006], [0.08, 0.012]], [[0.03, 0.02], [0.036, 0.045]]]) crack.rod([-r * 0.985, b[1] - 0.01, b[0] - 0.02], [-r * 0.985, a[1] - 0.01, a[0] - 0.02], 0.0026, new T.Color('#f4fbff'), 4); crack.into(tank, faces, undefined, false) }

    // ---------- the front ----------
    const head = new T.Group()
    const nose = new Metal()
    // the plain nose that it came with, until one knows how to mix green
    if (!has('door')) (f.nozzle ?? spout)(nose, lit, f)
    for (const p of seen) front[p]?.(nose, lit, glass, f)
    if (nose.size) nose.into(head, faces, lines)
    lit.into(head, j.lit, undefined, false)
    if (glass.size) glass.into(head, j.lens, undefined, false).children.at(-1)!.renderOrder = 6
    const jaws = [1, -1].map((s) => {
      const g = metal((m) => m.put({ size: [1, s, 1] }, () => f.bite(m, s < 0)), faces, lines)
      g.position.set(0, f.axis + s * f.jaw.off, -f.jaw.f)
      head.add(g)
      return g
    })
    const door = mesh(new T.PlaneGeometry(2, 2), j.door, head)
    const hair = mesh(new T.SphereGeometry(1, 8, 12), j.hot, head)
    mesh(hair.geometry, j.rim, hair).scale.set(2.6, 1.04, 1.9)
    for (const o of [door, hair]) o.position.set(0, f.axis, -f.slit.f)
    all.add(head)

    // ---------- the dial and the screen ----------
    const dial_ = new T.Group()
    dial_.position.set(f.dial.at[0], f.dial.at[1], -f.dial.at[2])
    const [rim, mark] = [new Metal(), new Metal()]
    wheel(rim, mark, f.dial.r, f.paint)
    rim.into(dial_, faces, lines)
    mark.into(dial_, j.lit, undefined, false)
    const pane = metal((m) => { const w = f.screen.wide; m.box([w * 1.14, w * 0.7, 0.024], [0, 0, 0.0], f.paint.dark); m.box([w * 0.3, 0.05, 0.02], [0, -w * 0.36, 0.012], f.paint.metal) }, faces, lines)
    pane.position.set(f.screen.at[0], f.screen.at[1], -f.screen.at[2])
    pane.rotation.x = f.screen.tilt
    mesh(new T.PlaneGeometry(f.screen.wide, f.screen.wide * 0.583).translate(0, 0, 0.0135), show.material, pane)
    all.add(dial_, pane)
    // it is held up before one's eyes, and nothing on it needs a shadow from the sun over the street
    all.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = false })
    root.add(all)
    tip.set(0, f.axis, -f.slit.f - 0.05)
    return { all, jaws, wheel: dial_, door, hair, seen, high: f.slit.high, body }
  }
  return {
    root, tip,
    /** What color it is lit in right now. */
    color: () => uniforms.tint.value,
    loaded: () => !!now().pour,
    /** Whether it takes both hands. */
    two: () => now().body === 'haul',
    /** From 0 to 1, just before it shoots. */
    charge(k: number) { uniforms.charge.value = k },
    /** It has shot. */
    fire() { spin = 1; uniforms.charge.value = 0; open = 1.5; uniforms.slosh.value = 1; pull.y += 2.4 },
    /** calm: for whoever would rather have nothing move by itself. */
    tick(seconds: number, moving: number, { calm = false } = {}) {
      time += seconds
      const s = now()
      const seen = ON_GUN.filter((p) => s.kit.includes(p))
      const sign = `${s.body} ${seen}`
      if (sign !== is) {
        // whatever is new on it pops up, but not the first time
        if (is) grown = calm ? 1 : 0
        is = sign
        scrap()
        made = build(s.body, seen)
      }
      const m = made!
      const k = uniforms.charge.value
      const color = s.pour?.color ?? WAY_HOME
      const word = `${s.dial.name} ${s.pour?.fluid} ${s.pour?.left}`
      if (word !== told) {
        // what is poured in anew comes up from the bottom
        if (told && s.pour && `#${uniforms.tint.value.getHexString()}` !== color) level = 0
        if (told && told.split(' ')[0] !== word.split(' ')[0]) slot += 1
        uniforms.tint.value.set(color)
        j.lit.color.set(color)
        j.rim.color.set(color)
        told = word
        show.draw(s.dial, s.pour)
      }
      const full = !s.pour ? 0 : s.pour.fluid || s.pour.puddle ? 0.16 + 0.76 * Math.min(1, s.pour.left / TANK) : 0.3
      level += (full - level) * (1 - Math.exp(-4 * seconds))
      uniforms.full.value = full || level > 0.03 ? level : 0
      uniforms.time.value = time

      // ---------- it leans against every turn, and swings back ----------
      root.getWorldQuaternion(q)
      ahead.set(0, 0, -1).applyQuaternion(q)
      const quick = seconds ? 1 - Math.min(1, q.angleTo(was)) : 1
      const side = Math.max(-0.6, Math.min(0.6, before.x * ahead.z - before.z * ahead.x)) * quick
      pull.x += side * 26 - lean.x * 90 * seconds - pull.x * 5 * seconds
      pull.y += (ahead.y - before.y) * quick * 14 + Math.sin(time * 7) * Math.min(1, moving / 12) * seconds * 4 - lean.y * 90 * seconds - pull.y * 5 * seconds
      lean.x = Math.max(-0.5, Math.min(0.5, lean.x + pull.x * seconds))
      lean.y = Math.max(-0.5, Math.min(0.5, lean.y + pull.y * seconds))
      was.copy(q)
      before.copy(ahead)
      up.copy(UP).applyQuaternion(q.invert())
      if (!calm) { up.x += lean.x; up.z += lean.y }
      uniforms.up.value.copy(up.normalize())
      const { slosh } = uniforms
      slosh.value = calm ? 0 : Math.max(Math.min(1, moving / 14) * 0.5, slosh.value * Math.exp(-2.2 * seconds))

      // ---------- jaws, door and dial ----------
      open += (k - open) * (1 - Math.exp(-(k ? 18 : 9) * seconds))
      uniforms.open.value = Math.min(1, open)
      const hum = calm ? 0 : Math.sin(time * 83) * 0.012 * (0.25 + k)
      m.jaws.forEach((g, i) => (g.rotation.x = (i ? -1 : 1) * (open * 0.2 + hum)))
      const high = m.high * (0.82 + open * 0.25)
      m.door.scale.set(0.0075 + open * m.high * 0.7 + Math.abs(hum) * 0.12, high, 1)
      m.hair.scale.set(0.0045, high * 0.97, 0.011)
      m.hair.visible = open < 0.3
      spin *= Math.exp(-3 * seconds)
      turned += (slot * ((Math.PI * 2) / 14) * 3 - turned) * (1 - Math.exp(-7 * seconds))
      m.wheel.rotation.x = -turned - (calm ? 0 : spin * 0.5)
      if (grown < 1) { grown = Math.min(1, grown + seconds * 2.6); m.all.scale.setScalar(1 + Math.sin(grown * Math.PI) * 0.14 * (1 - grown * 0.4)) }
    },
    dispose() { scrap(); show.dispose(); j.dispose() },
  }
}
export type Gun = ReturnType<typeof buildGun>
