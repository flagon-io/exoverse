/**
 * Colors, shot at the world out of the portal gun, which spits out what it can’t make a door of: a drop that flies where one aims, and a puddle where it comes down. What each does to whoever steps in is in
 * rules/things/puddle.ts, and out of what isn’t a true color comes a door that isn’t ready, does its thing, and pops (rules/things/loose.ts). The same on earth and off it. Only one's own feet are in it, and nobody else's: friends don't see them yet.
 */
import * as T from 'three'
import type { V3 } from '@/rules/space/planets'
import { markOf, type ShadeId, SHADES } from '@/rules/things/palette'
import { drift, HALF, many } from '@/rules/things/loose'
import { AGAIN, FEELS, type Feet, MOST, otherEnd, type Puddle, ROUND, startWading, staysOf } from '@/rules/things/puddle'
import type { startSound } from '@/engine/sound/sound'
import { still } from '@/scene/earth/land'
import { note } from '@/state/game'
import { did } from '@/state/story'
import { caught } from '@/state/palette'
import { counting } from './perks'

export type Ground = {
  /** How high the ground is there, for whoever is that high up. */ floor: (x: number, z: number, y: number) => number
  /** Whether there is nothing in the way at a spot. */ free: (x: number, y: number, z: number) => boolean
}
type Lying = Puddle & { o: T.Group; skins: T.Material[]; age: number; /** Which way whoever has thrown it looked. */ way: number; doors: T.Group[] }
type Bit = { o: T.Mesh; v: T.Vector3; age: number; low: number }
const [FAST, FALLS, RINGS, SIDES] = [44, 38, 5, 44]
const INK = '#1d1a2e'
/** How far out the edge is, all around: no two throws land alike. */
const edge = (a: number, n: number) => 1 + 0.1 * Math.sin(a * 3 + n) + 0.07 * Math.sin(a * 5 + n * 2.3) + 0.04 * Math.sin(a * 9 + n * 5)

/** hills: whether it is the earth, where the graphics card lifts what lies on the ground. */
export function startPuddles(sound: ReturnType<typeof startSound>, hills: boolean) {
  const skin = (color: string, over: number) => { const m = new T.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -over, polygonOffsetUnits: -over * 4 }); return hills ? m : still(m) }
  const [ball, small] = [new T.SphereGeometry(0.3, 14, 10), new T.IcosahedronGeometry(0.13, 1)]
  // a door that isn't ready, seen from the front: ink, the color, a paler ring in it, and a dark middle with a swirl
  const disc = (wide: number, n: number) => new T.ShapeGeometry(new T.Shape(Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; const l = wide * edge(a, n); return new T.Vector2(Math.cos(a) * l * 0.84, Math.sin(a) * l) })))
  const DISCS = [disc(HALF * 1.06, 1), disc(HALF, 1), disc(HALF * 0.74, 4), disc(HALF * 0.6, 7)]
  /** Whether somebody has been told already that one can't get in. */
  let tried = false
  function opens(of: ShadeId, scene: T.Object3D): { door: T.Group; skins: T.Material[] } {
    const c = new T.Color(SHADES[of].color)
    const skins = [INK, c, c.clone().lerp(new T.Color('#ffffff'), 0.55), c.clone().multiplyScalar(0.3)].map((color) => { const m = new T.MeshBasicMaterial({ color, side: T.DoubleSide }); return hills ? m : still(m) })
    const door = new T.Group().add(...DISCS.map((g, i) => { const o = new T.Mesh(g, skins[i]); o.position.z = i * 0.05; return o }), ...DISCS.map((g, i) => { const o = new T.Mesh(g, skins[i]); o.position.z = -i * 0.05; o.visible = i > 0; return o }))
    door.visible = false
    scene.add(door)
    return { door, skins }
  }
  /** Where each of them is by now. */
  function moves(p: Lying) {
    const [s, c] = [Math.sin(p.way), Math.cos(p.way)]
    p.doors.forEach((o, n) => {
      const at = drift(p.of, n, p.age)
      o.visible = !!at && at.size > 0.02
      if (!at) return
      o.position.set(p.x + c * at.u - s * at.v, p.y + at.y, p.z - s * at.u - c * at.v)
      o.rotation.set(0, p.way, at.roll)
      o.scale.set(at.size * at.thin, at.size / Math.sqrt(at.thin), at.size)
      o.children.forEach((l, i) => { if (i % 4 > 1) l.rotation.z = p.age * (i % 4 === 2 ? 1.1 : -1.9) })
    })
  }
  /** What is left of one: drops all around. */
  function pops(p: Lying) {
    for (const o of p.doors) if (o.visible) for (let i = 0; i < 12; i++) {
      const b = new T.Mesh(small, skin(SHADES[p.of].color, 0))
      const a = (i / 12) * Math.PI * 2
      b.position.copy(o.position)
      o.parent!.add(b)
      const [u, up] = [Math.cos(a) * 11, Math.sin(a) * 11 + 4]
      bits.push({ o: b, v: new T.Vector3(Math.cos(p.way) * u, up, -Math.sin(p.way) * u), age: 0, low: p.y })
    }
    if (p.doors.length) sound.goo('pop')
  }
  const wading = startWading()
  let lying: Lying[] = []
  let bits: Bit[] = []
  let flying: { o: T.Mesh; v: T.Vector3; of: ShadeId; age: number; way: number; scene: T.Object3D } | null = null
  let [rests, count] = [0, 0]
  const said = new Set<ShadeId>()
  /** A flat blot that lies on whatever is there, over a kerb as well. */
  function blot(x: number, y: number, z: number, wide: number, up: number, n: number, { floor }: Ground) {
    const at: number[] = []
    const index: number[] = []
    const put = (u: number, v: number) => { const h = floor(x + u, z + v, y + 0.6); at.push(u, (Number.isFinite(h) && Math.abs(h - y) < 1.4 ? h - y : 0) + up, v) }
    put(0, 0)
    for (let r = 1; r <= RINGS; r++) for (let i = 0; i < SIDES; i++) { const a = (i / SIDES) * Math.PI * 2; const l = (r / RINGS) * wide * edge(a, n); put(Math.cos(a) * l, Math.sin(a) * l) }
    const nth = (r: number, i: number) => 1 + (r - 1) * SIDES + (i % SIDES)
    for (let i = 0; i < SIDES; i++) {
      index.push(0, nth(1, i + 1), nth(1, i))
      for (let r = 1; r < RINGS; r++) index.push(nth(r, i), nth(r, i + 1), nth(r + 1, i), nth(r, i + 1), nth(r + 1, i + 1), nth(r + 1, i))
    }
    return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)).setIndex(index)
  }
  const drop = (o: T.Mesh) => { o.removeFromParent(); (o.material as T.Material).dispose() }
  const dry = (p: Lying) => { for (const o of p.doors) o.removeFromParent(); p.o.removeFromParent(); for (const c of p.o.children) (c as T.Mesh).geometry.dispose(); for (const m of p.skins) m.dispose() }
  function lands({ of, scene, o, way }: NonNullable<typeof flying>, ground: Ground, /** The top of something it has come down on. */ top?: number) {
    const { x, z } = o.position
    if (caught(of, x, z)) return
    const h = top ?? ground.floor(x, z, o.position.y + 1)
    if (!Number.isFinite(h)) return
    const n = ++count
    const [wet, rim] = [skin(SHADES[of].color, 2), skin(INK, 1)]
    const root = new T.Group()
    // the edge of it first, and what is in it on top of that
    root.add(new T.Mesh(blot(x, h, z, ROUND * 1.05, 0.05, n, ground), rim), new T.Mesh(blot(x, h, z, ROUND, 0.09, n, ground), wet))
    root.position.set(x, h, z)
    scene.add(root)
    const doors = Array.from({ length: many(of) }, () => opens(of, scene))
    lying.push({ of, x, y: h, z, o: root, skins: [wet, rim, ...doors.flatMap((d) => d.skins)], age: 0, way, doors: doors.map((d) => d.door) })
    // the oldest one dries up when there are too many
    if (lying.length > MOST) { const old = lying[lying.length - MOST - 1]; old.age = Math.max(old.age, staysOf(old.of) - 0.5) }
    for (let i = 0; i < 14; i++) {
      const b = new T.Mesh(small, skin(SHADES[of].color, 0))
      const a = i * 2.4
      b.position.set(x, h + 0.2, z)
      scene.add(b)
      bits.push({ o: b, v: new T.Vector3(Math.cos(a) * (3 + (i % 4) * 1.6), 6 + (i % 5) * 1.8, Math.sin(a) * (3 + (i % 4) * 1.6)), age: 0, low: h })
    }
    sound.goo('splat')
    if (of === 'mud') sound.mumble(true)
    did(markOf(of))
  }
  return {
    /** Shoots a color. Says whether anything has left the gun. */
    shoot(of: ShadeId, scene: T.Object3D, from: T.Vector3 | V3, yaw: number, pitch: number): boolean {
      if (counting()) return note('Not while somebody is counting', 'puddle'), false
      if (flying || rests > 0) return false
      const p = from instanceof T.Vector3 ? from : new T.Vector3(...from)
      const o = new T.Mesh(ball, skin(SHADES[of].color, 0))
      o.position.copy(p)
      scene.add(o)
      flying = { o, of, scene, way: yaw, age: 0, v: new T.Vector3(-Math.sin(yaw) * Math.cos(pitch) * FAST, Math.sin(pitch) * FAST + 7, -Math.cos(yaw) * Math.cos(pitch) * FAST) }
      rests = AGAIN
      sound.goo('shot')
      return true
    },
    /** After a step of whoever walks here. pull: how hard it pulls. Nobody: they sit, fly or drive. */
    wade(w: Feet, seconds: number, yaw: number, pull: number, swims = false) {
      if (swims || counting()) return wading.stop()
      if (!lying.length && !wading.of()) return
      // whoever does get into one finds out why nobody uses these
      const door = lying.find((p) => p.age > 0.8 && p.age < staysOf(p.of) - 0.3 && p.doors.some((o) => o.visible && Math.hypot(w.x - o.position.x, w.z - o.position.z) < 1.9 && Math.abs(w.y + 2.8 - o.position.y) < 1 + HALF * o.scale.y))
      if (door) {
        door.age = staysOf(door.of) - 0.12
        w.vy = Math.sqrt(2 * Math.max(1, pull) * 5)
        w.grounded = false
        if (!tried) { tried = true; note('It popped. For a moment you were nearly somewhere', 'puddle') }
      }
      const into = wading.step(w, lying.filter((p) => p.age < staysOf(p.of) - 0.4), { yaw, pull }, seconds)
      if (!into) return
      const end = into.of === 'true-green' ? otherEnd(into, lying) : null
      if (end) {
        Object.assign(w, { x: end.x, y: end.y + 0.02, z: end.z, vy: 0 })
        wading.outOf(end)
        return sound.warp('drop')
      }
      if (into.of === 'mud') sound.mumble(true)
      else if (into.of === 'amber') sound.warp('charge')
      else sound.goo('splat')
      if (!said.has(into.of)) { said.add(into.of); note(FEELS[into.of], 'puddle') }
    },
    /** How much more one sees at once, in degrees. */
    lens: () => wading.lens(),
    leave: () => wading.stop(),
    tick(seconds: number, ground: Ground) {
      rests -= seconds
      if (flying) {
        const f = flying
        f.age += seconds
        // in short steps, or it would go through a fence
        for (let left = Math.min(seconds, 0.1); left > 0 && flying; left -= 0.008) {
          const dt = Math.min(left, 0.008)
          const was = f.o.position.clone()
          f.v.y -= FALLS * dt
          f.o.position.addScaledVector(f.v, dt)
          const { x, y, z } = f.o.position
          const low = ground.floor(x, z, was.y)
          if (y <= low + 0.1) { f.o.position.y = low; lands(f, ground); drop(f.o); flying = null }
          // it comes down on top of something
          else if (!ground.free(x, y, z) && !ground.free(was.x, y, was.z)) { f.o.position.copy(was); lands(f, ground, was.y); drop(f.o); flying = null }
          // off a wall it falls to the foot of it
          else if (!ground.free(x, y, z)) { f.o.position.copy(was); f.v.set(-f.v.x * 0.05, Math.min(0, f.v.y), -f.v.z * 0.05) }
        }
        if (flying && f.age > 5) { drop(f.o); flying = null }
        else if (flying) { const k = Math.sin(f.age * 24) * 0.16; f.o.scale.set(1 + k, 1 - k, 1 + k).multiplyScalar(Math.min(1, 0.25 + f.age * 5)) }
      }
      bits = bits.filter((b) => {
        b.age += seconds
        b.v.y -= FALLS * seconds
        b.o.position.addScaledVector(b.v, seconds)
        if (b.o.position.y < b.low + 0.05) { b.o.position.y = b.low + 0.05; b.v.set(0, 0, 0); b.o.scale.y = 0.3 }
        return b.age < 1.1 || (drop(b.o), false)
      })
      lying = lying.filter((p) => {
        p.age += seconds
        const comes = Math.min(1, p.age / 0.22)
        const k = Math.max(0.001, (1 - (1 - comes) ** 3 * Math.cos(comes * 5)) * Math.min(1, (staysOf(p.of) - p.age) / 0.4))
        p.o.scale.set(k, 1, k)
        if (p.age < staysOf(p.of)) return moves(p), true
        return pops(p), dry(p), false
      })
    },
    /** The middle of the world has moved. */
    shift([x, z]: readonly [number, number]) {
      for (const p of lying) { p.x -= x; p.z -= z; for (const o of [p.o, ...p.doors]) { o.position.x -= x; o.position.z -= z } }
      for (const o of [...bits.map((b) => b.o), ...(flying ? [flying.o] : [])]) { o.position.x -= x; o.position.z -= z }
      wading.shift([x, z])
    },
    /** Whoever leaves a place leaves it clean. */
    clear() {
      for (const b of bits) drop(b.o)
      for (const p of lying) dry(p)
      if (flying) drop(flying.o)
      ;[bits, lying, flying] = [[], [], null]
      wading.stop()
    },
    dispose() { this.clear(); ball.dispose(); small.dispose(); for (const g of DISCS) g.dispose() },
    /** For whoever looks after it while this is being built. */
    state: () => ({ lying: lying.map((p) => ({ of: p.of, x: p.x, y: p.y, z: p.z, age: p.age })), flying: !!flying, in: wading.of() }),
  }
}
