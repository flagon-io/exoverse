/** What a species is made with: lumps of clay that move, eyes that look and blink, mouths that talk, and what everybody buys in the same few shops. */
import * as T from 'three'
import { type Feeling, restingFace, type Shown, temper } from '@/rules/people/faces'
import { around, ball, block, Clay, deep, few, type Egg, egg, hem, loft, pale, plate, type Ring, slab, stroke, worm } from '@/engine/paint/clay'
import { buildFace, type Moving, type Parts, towards } from '@/scene/people/face'
import { still } from '@/scene/earth/land'
import { gait, type Gait, type Steps, type Walker, walker } from './gait'
import { type Corner, pen } from '@/engine/paint/solid'

const [WHITE, INK] = [new T.Color('#fffdf4'), new T.Color('#1d1526')]
// everybody shares these, so that a crowd is one kind of paint
const FLESH = still(new T.MeshLambertMaterial({ vertexColors: true }))
const DRAWN = still(new T.MeshBasicMaterial({ vertexColors: true }))
const LINES = still(pen(0.75))
/** Jelly and glass, in any color. */
export const clearly = (color: T.ColorRepresentation, opacity = 0.3) => still(new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }))
export const paint = (c: T.ColorRepresentation) => new T.Color(c)

type EyeLook = { /** How much of it a lid hides, from 0 to 1. */ lid?: number; soft?: number; /** How large the pupil is to the eye, across and up. */ pupil?: [number, number]; tilt?: number; skin?: T.Color; white?: T.Color; /** Whether it looks up, down or aside, as part of the eye. */ aside?: [number, number]; /** How thick it is: thinner where it is seen from the side. */ thick?: number; /** The head it is on: it goes around with that, and doesn't stand off at the temple. */ on?: Egg; /** The same for whoever is turned, or has no egg for a head: how much further back it is there than in its middle. */ wrap?: (x: number, y: number) => number; /** Round to the front like those of people, and by how much. */ ball?: number }
/** Clay with a face on it. Everything faces to the front, which is -z. */
export class Lump extends Clay {
  /** Eyes of another kind: what looks around, and what is there while they are shut. */
  readonly pupils = new Clay()
  readonly lids = new Clay()
  /** Everything about it that can make a face. */
  readonly face: Parts = { eyes: [], brows: [], mouths: [], ink: INK }
  /** What stays level on the ground when it is on a leg, and where the ankle is. */
  foot: { c: Lump; at: T.Vector3 } | null = null
  constructor(readonly skin: T.Color, private readonly walks = false) { super() }
  /** Everything that turns around an ankle: on a leg it is a part of its own, so that a foot can stand flat while the leg goes on. */
  sole([x, y, z]: Corner, draw: (c: Lump) => void) {
    if (!this.walks) { draw(this); return this }
    const at = this.at ?? new T.Matrix4()
    this.foot ??= { c: new Lump(this.skin), at: new T.Vector3(x, y, z).applyMatrix4(at) }
    const f = this.foot
    f.c.at = new T.Matrix4().makeTranslation(-f.at.x, -f.at.y, -f.at.z).multiply(at)
    draw(f.c)
    f.c.at = null
    return this
  }
  /** An eye by its middle and its size. It is flat, on purpose. */
  eye([x, y, z]: Corner, w: number, h: number, { lid = 0, soft = 2.5, pupil = [0.46, 0.56], tilt = 0, skin = this.skin, white = WHITE, aside = [0, 0], thick = 0.12, on, wrap, ball }: EyeLook = {}) {
    const back = wrap ?? (on && ((px: number, py: number) => Math.min(0.34, Math.max(-0.06, (on.front(px, py) - on.front(x, y)) * 0.95))))
    const bent = (g: T.BufferGeometry[]) => { if (back) for (const o of g) { const p = o.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + back(p.getX(i), p.getY(i))) } return g }
    if (ball) {
      const r = (more: number, d: number) => bent([new T.SphereGeometry(1, few(16), few(10)).scale(w / 2 + more, h / 2 + more, d).translate(x, y, z)])
      this.add(r(Math.min(0.045, w * 0.05), ball * 0.18), INK).add(r(0, ball), white)
      this.face.eyes.push({ on: this.at?.clone(), at: [x, y, z], w, h, ball, wrap: back, lid, tilt, skin, rim: 0.03, pupil: [w * pupil[0], h * pupil[1]], aside })
      return this
    }
    const [rim, large] = [w > 1.6 ? w * 0.045 : Math.min(0.07, w * 0.09), Math.max(1, w)]
    this.add(bent(plate(w + rim * 2, h + rim * 2, [x, y, z + 0.02 * large], { soft, deep: thick * large })), INK).add(bent(plate(w, h, [x, y, z], { soft, deep: thick * 0.5 * large })), white)
    this.face.eyes.push({ on: this.at?.clone(), at: [x, y, z], w, h, soft, lid, tilt, skin, rim, wrap: back, pupil: [w * pupil[0], h * pupil[1]], aside, shine: WHITE })
    return this
  }
  /** A mouth as a stroke, which opens while it talks. bend: up at its ends, or down below 0, before it feels anything. */
  mouth(at: Corner, w: number, bend = 0.12, { thick = 0.07, tongue = '#e0604f', open = 0.42, crooked = 0, on, teeth }: { thick?: number; tongue?: T.ColorRepresentation; open?: number; crooked?: number; /** The head it is on, whose curve it follows. */ on?: Egg; teeth?: T.Color } = {}) {
    this.face.mouths.push({ on: this.at?.clone(), at, w, bend, thick, open, crooked, tongue: paint(tongue), teeth, on3: on && ((x, y) => on.front(x, y) - 0.012) })
    return this
  }
  brow(at: Corner, w: number, tilt = 0, color = INK, thick = 0.1, on?: Egg) { this.face.brows.push({ on: this.at?.clone(), at, w, tilt, color, thick, eye: this.face.eyes.at(-1)?.h ?? w, on3: on && ((x, y) => on.front(x, y) - 0.03) }); return this }
  /** A shoe with a sole, by where its ankle is and how high that is. */
  shoe([x, y, z]: Corner, long: number, color: T.Color, sole = deep(color, 0.55)) {
    const k = long
    return this.sole([x, y, z], (c) => c.add(loft([[y - 0.36 * k, 0.25 * k, 0.48 * k, z - 0.2 * k, x], [y - 0.26 * k, 0.26 * k, 0.49 * k, z - 0.2 * k, x]], { soft: 2.6, sides: 14 }), sole).add(loft([[y - 0.26 * k, 0.24 * k, 0.46 * k, z - 0.2 * k, x], [y - 0.1 * k, 0.24 * k, 0.42 * k, z - 0.16 * k, x], [y + 0.04 * k, 0.2 * k, 0.24 * k, z - 0.02 * k, x]], { soft: 2.5, sides: 14 }), color))
  }
  /** A hand with a few fat fingers, that hangs from a wrist. */
  hand([x, y, z]: Corner, size: number, color: T.Color, side = 1, fingers = 3) {
    const s = size
    this.add(egg({ w: 0.2 * s, h: 0.26 * s, d: 0.29 * s, y: y - 0.18 * s, z, soft: 2.8, up: 2.6 }).solid(12, 8).map((g) => g.translate(x, 0, 0)), color)
    for (let i = 0; i < fingers; i++) { const f = (i - (fingers - 1) / 2) * (0.5 / fingers) * s; this.add(worm([[x, y - 0.26 * s, z + f], [x - side * 0.03 * s, y - 0.48 * s, z + f * 1.1], [x - side * 0.1 * s, y - 0.62 * s, z + f]], [0.1 * s, 0.11 * s, 0.07 * s], { sides: 7, steps: 4 }), color) }
    return this.add(worm([[x, y - 0.08 * s, z - 0.18 * s], [x - side * 0.05 * s, y - 0.2 * s, z - 0.4 * s], [x - side * 0.1 * s, y - 0.34 * s, z - 0.42 * s]], [0.1 * s, 0.1 * s, 0.07 * s], { sides: 7, steps: 4 }), color)
  }
  /** An arm along a way, down to its wrist, with a cuff and a hand. */
  arm(way: Corner[], thick: number, sleeve: T.Color, { hand = this.skin, size = thick * 3.4, side = 1, fingers = 3, cuff = deep(sleeve, 0.8) } = {}) {
    const [x, y, z] = way.at(-1)!
    this.add(worm(way, [thick * 0.8, thick, thick * 0.95, thick], { sides: 10 }), sleeve)
    if (cuff !== hand) this.add(loft([[y - thick * 0.35, thick * 1.12, thick * 1.12, z, x], [y - thick * 0.3, thick * 1.24, thick * 1.24, z, x], [y + thick * 0.4, thick * 1.24, thick * 1.24, z, x], [y + thick * 0.45, thick, thick, z, x]], { soft: 2.4, sides: 12 }), cuff)
    return this.hand([x, y - thick * 0.2, z], size, hand, side, fingers)
  }
  /** Spots, wherever on: gives the place and which way it faces. */
  spots(many: number, on: (i: number) => { at: Corner; turn: [number, number, number] } | null, size: number, color: T.Color) {
    for (let i = 0; i < many; i++) { const s = on(i); if (s) this.put({ x: s.at[0], y: s.at[1], z: s.at[2], turn: s.turn }, () => this.add(plate(size * (1 - (i % 3) * 0.22), size * (0.9 - (i % 2) * 0.2), [0, 0, -0.03], { soft: 2.1, sides: 10, deep: 0.1 }), color)) }
    return this
  }
}

/** How it moves right now. */
export type Motion = { time: number; seconds: number; /** Grows with every step. */ phase: number; /** From 0 where it stands to 1 where it walks. */ going: number; speed: number; /** From 0 to 1 while it talks. */ say: number; /** What its face does, for feelers, crests and whatever else shows it. */ face: Shown
  /** How fast it goes in its own feet, before it was made larger or smaller, and how fast it turns. */ pace: number; turn: number
  gait: Gait
  /** From 0 with both feet apart to 1 over the one that stands. Then which side the weight is on: -1 is the left. Both only while it walks. */ rise: number; lean: number
  /** After step(): how much lower than in standing the hips are, and how far to the side. */ ride: number; shift: number }
export type Spot = { on: T.Object3D; at: Corner; /** How wide it is there. */ wide: number }
/** One of its kind while it is being made. */
export type Build = {
  roll: () => number; one: <V>(from: readonly V[]) => V; /** Somewhere between two numbers. */ some: (low: number, high: number) => number
  skin: T.Color; dark: T.Color; light: T.Color; wear: T.Color; /** Goes with what it wears. */ trim: T.Color
  /** Which of its people it is, by the ids in rules/people/peoples.ts. */
  kind: string; young: boolean; old: boolean
  /** What bobs and leans, and what stays on the ground. */
  body: T.Group; ground: T.Group
  /** Another lump, that hangs from here, in the body or in another lump. */
  part: (at: Corner, draw: (c: Lump) => void, on?: T.Object3D, /** It ends in a foot, like everything on `ground`. */ foot?: boolean) => T.Group
  /** Where things may be put on it, for whoever dresses it. */
  spots: { hat?: Spot; neck?: Spot; hand?: Spot; /** Where the same goes for those who don't put on just anything: only for what somebody was given by name, in named.ts. */ given?: { hat?: Spot; hand?: Spot } }
}
export type Species = {
  /** What everybody calls it. */ name: string
  /** In feet, for one of the usual size. */ high: number; wide: number
  /** Colors it comes in, and what it wears. */ skins: string[]
  /** What they wear and carry where they are from, for those who are a people: they don't put on just any hat. The things are in wardrobe.ts. */ cloths?: string[]; things?: string[]
  /** All of them have the very same colors, as in a hive or a strict office. */ alike?: boolean
  /** Makes one, and says how it moves. */ make: (b: Build) => (m: Motion) => void
}
/** Legs that take turns. */
export const step = (legs: T.Object3D[], m: Motion, how: Steps = {}) => {
  let w = legs[0].userData.walker as Walker | undefined
  if (!w) { const { walkers, high } = legs[0].userData.of as { walkers: Walker[]; high: number }; walkers.push((w = legs[0].userData.walker = walker(legs, how, high))) }
  w.move(m, how)
}
/** For whoever hops, or pulls itself along: twice in a cycle it is on the ground for a while, and stays where it is. f: how far that is in front of its middle, high: from 0 to 1 at the top, give: from 0 to 1 when it has all its weight on it. */
export function hop({ phase, pace, gait: { period }, going }: Motion, down = 0.4) {
  const u = (phase / Math.PI) % 1
  const far = (pace * down * period) / 4
  const s = Math.max(0, (u - down) / (1 - down))
  return { f: u < down ? far * (1 - (2 * u) / down) : far * (2 * s * s * (3 - 2 * s) - 1), high: 4 * s * (1 - s) * going, give: u < down ? Math.sin((Math.PI * u) / down) * going : 0 }
}
export type Alien = { root: T.Group; /** Feet a foot goes back over the ground while it stands, at that speed. */ tread: (speed: number) => number; /** Feet up to the top, and from the middle to the side. */ high: number; wide: number; tick: (seconds: number, speed: number, talking: boolean) => void; /** Makes a face for a while, or from now on. */ feel: (what: Feeling, seconds?: number) => void; /** Keeps its eyes on something in the world, or on nothing in particular. */ look: (at: T.Vector3 | null) => void; dispose: () => void }

/** rest: the face it has if nobody wants anything. */
export function build(species: Species, { skin, wear, roll, rest = restingFace(skin + wear), size = 1, slow = 1, light = false, dress, kind = 'adult', broad = 1 }: { kind?: string; /** How wide it is for its height. */ broad?: number; skin: string; wear: string; roll: () => number; rest?: Feeling; size?: number; /** How many times as long as others it takes to blink. */ slow?: number; light?: boolean; dress?: (b: Build) => ((m: Motion) => void) | void }): Alien {
  const root = new T.Group()
  const inner = new T.Group()
  inner.scale.set(size * broad, size, size * broad)
  root.add(inner)
  const s = paint(skin)
  const gazes: { pupils: T.Object3D; lids: T.Object3D | null }[] = []
  const moving: Moving[] = []
  const body = new T.Group()
  inner.add(body)
  const w = paint(wear)
  const of = { walkers: [] as Walker[], high: species.high }
  const b: Build = {
    kind, young: kind === 'child', old: kind === 'elder',
    roll, one: (from) => from[Math.floor(roll() * from.length)], some: (low, high) => low + (high - low) * roll(),
    skin: s, dark: deep(s, 0.7), light: pale(s, 0.42), wear: w, trim: w.getHSL({ h: 0, s: 0, l: 0 }).l > 0.45 ? deep(w, 0.5) : pale(w, 0.5), body, ground: inner, spots: {},
    part(at, draw, on = body, foot = on === inner) {
      const c = new Lump(s, foot)
      draw(c)
      const g = c.into(new T.Group(), FLESH, light ? undefined : LINES)
      g.position.set(...at)
      g.userData.of = of
      if (c.foot) { const f = c.foot.c.into(new T.Group(), FLESH, light ? undefined : LINES); f.position.copy(c.foot.at); g.add(f); g.userData.foot = f }
      const also = (what: Clay, shown: boolean) => { if (!what.size) return null; const o = what.into(new T.Group(), DRAWN, undefined, false); o.visible = shown; g.add(o); return o }
      const pupils = also(c.pupils, true)
      if (pupils) gazes.push({ pupils, lids: also(c.lids, false) })
      if (c.face.eyes.length || c.face.mouths.length || c.face.brows.length) { const f = buildFace(c.face, FLESH); moving.push(f); g.add(f.mesh) }
      on.add(g)
      return g
    },
  }
  const move = species.make(b)
  const also = dress?.(b)
  let [phase, time] = [roll() * 6, roll() * 40]
  const face = temper(rest, time, undefined, slow)
  for (const f of moving) f.set(face.now)
  let eyed: T.Vector3 | null = null
  let shown = true
  const m: Motion = { time, seconds: 0, phase, going: 0, speed: 0, say: 0, face: face.now, pace: 0, turn: 0, gait: gait(1, 1), rise: 1, lean: 0, ride: 0, shift: 0 }
  let faced: number | null = null
  move(m)
  also?.(m)
  if (light) {
    // seen from far off: one lump that bobs, and no lids or mouths
    root.updateMatrixWorld(true)
    const all = new Clay()
    root.traverseVisible((o) => {
      if (!(o instanceof T.Mesh)) return
      // jelly is solid from over there, and glass isn't there
      if (!o.geometry.getAttribute('color')) {
        const m = o.material as T.MeshBasicMaterial
        if (m.opacity < 0.4) return
        o.geometry.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: o.geometry.getAttribute('position').count }, () => m.color.toArray()).flat(), 3))
      }
      const flat = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry
      const [p, n, c] = ['position', 'normal', 'color'].map((k) => flat.getAttribute(k))
      all.weld(p, n, c, o.matrixWorld)
    })
    inner.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) o.geometry.dispose() })
    inner.clear()
    inner.scale.setScalar(1)
    all.into(inner, FLESH)
    shown = false
  }
  return {
    root, high: species.high * size, wide: species.wide * size * broad,
    tick(seconds, speed, talking) {
      time += seconds
      const long = (of.walkers[0]?.long ?? species.high * 0.45) * size
      // around a corner, or on the spot: small steps as well
      const yaw = root.rotation.y
      const turned = seconds > 0 && faced !== null ? Math.atan2(Math.sin(yaw - faced), Math.cos(yaw - faced)) / seconds : 0
      faced = yaw
      m.turn += (Math.max(-5, Math.min(5, Math.abs(turned) > 12 ? 0 : turned)) - m.turn) * Math.min(1, seconds * 14)
      if (Math.abs(m.turn) < 0.04) m.turn = 0
      const quick = Math.max(speed, Math.abs(m.turn) * long * 0.5)
      m.gait = quick > 0.05 ? gait(quick, long) : { duty: 0.62, period: 1.1 * Math.sqrt(long / 3), cycle: 0, tread: 0 }
      if (quick > 0.05 || of.walkers.some((w) => w.restless)) phase += (seconds / m.gait.period) * Math.PI * 2
      const going = Math.min(1, speed / 3)
      if (!shown) return void (inner.position.y = (0.5 + 0.5 * Math.cos(phase * 2)) * long * 0.05 * going + Math.sin(time * 2) * 0.03)
      m.say += ((talking ? 1 : 0) - m.say) * Math.min(1, seconds * 8)
      m.going += (going - m.going) * Math.min(1, seconds * 9)
      Object.assign(m, { time, seconds, phase, speed, pace: speed / (size * broad), rise: (0.5 + 0.5 * Math.cos(phase * 2)) * m.going, lean: Math.cos(phase) * m.going })
      move(m)
      also?.(m)
      face.look(towards(root, eyed, species.high * size * 0.75))
      if (face.tick(seconds, talking)) {
        for (const f of moving) f.set(face.now)
        const shut = face.now.shut > 0.5
        for (const g of gazes) { g.pupils.position.set(face.now.look[0] * 0.09, face.now.look[1] * 0.05, 0); g.pupils.visible = !shut; if (g.lids) g.lids.visible = shut }
      }
      // the head goes along, as far as it is one
      inner.rotation.z = slow > 1 ? 0 : face.now.tilt * 0.35 * (1 - m.going)
    },
    tread: (speed) => gait(speed, (of.walkers[0]?.long ?? species.high * 0.45) * size).tread,
    feel: face.feel,
    look(at) { eyed = at },
    dispose() {
      root.removeFromParent()
      root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) o.geometry.dispose() })
    },
  }
}
export { around, ball, block, deep, egg, hem, INK, loft, pale, plate, slab, stroke, WHITE, worm }
export type { Corner, Egg, Ring }
