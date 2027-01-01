/**
 * What somebody behind a counter does with food, and with what one takes home: out of a pan onto a plate, into paper, scoop by scoop, into a
 * bag or a box. Each only says where things and hands are at a moment; when it starts, who does it and what comes after is in serving.ts.
 */
import * as T from 'three'
import type { ArticleId } from '@/rules/things/stock'
import type { Dish } from '@/scene/things/articles'
import { block, loft, worm } from '@/engine/paint/clay'
import type { Sound } from '@/engine/sound/sound'
import { still } from '@/scene/earth/land'
import { c, lump } from '@/scene/things/wares'

/** pan: tossed over a flame, onto a plate. wrap: put on paper by hand. scoop: what it says. pack: into a bag or a box, or handed over as it is. */
export type Craft = 'pan' | 'wrap' | 'scoop' | 'pack'
export type Goods = { /** How many of them. */ many: number; into: 'bag' | 'box' | 'none'; thing: () => Dish }
type Q = T.Quaternion
/** Where all of it happens: v3 are in the feet of the room, and those of whoever does it have their right at +x and look to -z. */
export type Stage = {
  t: number; high: number; /** How high the counter is for them. */ top: number; turn: number
  dish: Dish; /** What is packed. */ thing?: Dish; /** What the right hand works with. */ tool?: T.Object3D; goods?: Goods; id?: ArticleId
  /** Where it is made, and where it is now, which is up to the act. */
  made: T.Vector3; at: T.Vector3
  /** How far out its edge is, and how high: where it is held. */
  edge: number; rim: number
  hob?: T.Vector3
  over: (v: T.Vector3) => T.Vector3
  /** A hand at a spot, or let go. */
  hand: (i: 0 | 1, at: T.Vector3 | null, turn?: Q, much?: number) => void
  lay: () => void
  once: (what: Parameters<Sound['serve']>[0], when: number, key?: string) => void
  steam: (at: T.Vector3, from: number, to: number) => void
}
const clamp = (v: number) => Math.max(0, Math.min(1, v))
/** How far one is between two moments, slow at both ends. */
export const part = (t: number, a: number, b: number) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k) }
const [X, Y, Z] = [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)]
const [a, b, d, e] = Array.from({ length: 4 }, () => new T.Vector3())
const [q, w] = [new T.Quaternion(), new T.Quaternion()]
/** What a cone is made of, scoop by scoop. */
const SCOOPS: Partial<Record<ArticleId, string[]>> = { scoop: ['#ff9fbc'], scoops: ['#8fd6b0', '#fff0c0', '#7a4a34'], popcorn: ['#fff0c0', '#fff0c0'] }
const PER = { scoop: 0.75, scoops: 0.6, popcorn: 0.65 } as const
const DIP = (id?: ArticleId) => PER[id as 'scoop'] ?? 0.7

/** When it is ready to be handed over, and when it is there. */
export function lasts(how: Craft, id?: ArticleId, goods?: Goods): [goes: number, ends: number] {
  if (how === 'pan') return [2.25, 2.85]
  if (how === 'wrap') return [1.6, 2.2]
  if (how === 'scoop') { const t = 0.4 + (SCOOPS[id!]?.length ?? 1) * DIP(id); return [t, t + 0.6] }
  if (!goods || goods.into === 'none') return [0.95, 1.5]
  const t = 0.45 + goods.many * EACH + (goods.into === 'box' ? 0.4 : 0.05)
  return [t, t + 0.55]
}
const EACH = 0.62

// ---------- the things it takes ----------
/** A flame under a grid, on the counter. */
export const hob = () => lump((k) => {
  k.add(block(0.95, 0.2, 0.9, [0, 0.1, 0], { soft: 9, bevel: 0.03 }), c('#3a4152')).add(new T.TorusGeometry(0.2, 0.035, 6, 18).rotateX(Math.PI / 2).translate(0, 0.21, 0), c('#ff8a3d'))
  for (const r of [0, Math.PI / 2]) k.put({ y: 0.24, turn: [0, r, 0] }, () => k.add(new T.BoxGeometry(0.8, 0.03, 0.05), c('#8f98a3')))
  for (const x of [-0.25, 0.25]) k.add(new T.CylinderGeometry(0.06, 0.06, 0.06, 10).rotateX(Math.PI / 2).translate(x, 0.1, 0.46), c('#fff6e2'))
})
/** As high as what stands on it. */
export const HOB = 0.26
/** Its middle is the origin, and its handle goes to whoever holds it. */
export const pan = () => lump((k) => {
  k.add(loft([[0, 0.33, 0.33], [0.02, 0.36, 0.36], [0.13, 0.43, 0.43]], { soft: 2, sides: 20, open: true }), c('#4a5264')).add(new T.CylinderGeometry(0.34, 0.34, 0.012, 20).translate(0, 0.02, 0), c('#2c3140'))
  k.add(worm([[0, 0.1, 0.4], [0, 0.15, 0.6], [0, 0.16, 1.02]], [0.035, 0.045, 0.05], { sides: 8 }), c('#7a4a30'))
})
const HANDLE = new T.Vector3(0, 0.155, 0.8)
/** Held upright by its middle, with the bowl of it down. */
export const scooper = () => {
  const root = lump((k) => k.add(new T.CylinderGeometry(0.045, 0.045, 0.36, 10), c('#7a4bd0')).add(new T.CylinderGeometry(0.022, 0.022, 0.2, 8).translate(0, -0.26, 0), c('#cdd6da')).add(new T.SphereGeometry(0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, -0.46, 0), c('#cdd6da')))
  const ball = new T.Mesh(new T.SphereGeometry(0.155, 14, 10).translate(0, -0.47, 0), still(new T.MeshLambertMaterial({ color: '#ffffff' })))
  ball.name = 'ball'
  return root.add(ball)
}
/** Whatever has a point stands in one. */
export const rack = () => lump((k) => {
  k.add(block(0.46, 0.06, 0.46, [0, 0.03, 0], { soft: 9, bevel: 0.015 }), c('#b07a48'))
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(new T.CylinderGeometry(0.022, 0.022, 0.24, 6).translate(x * 0.17, 0.17, z * 0.17), c('#8a5a38'))
  k.add(new T.TorusGeometry(0.2, 0.035, 6, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4).translate(0, 0.28, 0), c('#b07a48')).add(new T.TorusGeometry(0.125, 0.03, 6, 14).rotateX(Math.PI / 2).translate(0, 0.28, 0), c('#c98f52'))
})
/** A bag out of paper, or a box out of cardboard with lids that shut. */
export function vessel(into: 'bag' | 'box'): Dish {
  const root = new T.Group()
  const flaps: T.Group[] = []
  if (into === 'bag') root.add(lump((k) => {
    k.add(loft([[0, 0.3, 0.2], [0.04, 0.31, 0.21], [0.7, 0.33, 0.23]], { soft: 9, open: true }), c('#d9ac6a')).add(new T.BoxGeometry(0.6, 0.02, 0.4).translate(0, 0.012, 0), c('#b98a4c'))
    k.add(block(0.3, 0.22, 0.02, [0, 0.36, -0.225], { soft: 4 }), c('#fff6e2')).add(block(0.16, 0.05, 0.022, [0, 0.38, -0.228], { soft: 4 }), c('#e4573d'))
  }))
  else {
    root.add(lump((k) => {
      for (const s of [-1, 1]) k.add(new T.BoxGeometry(0.03, 0.56, 0.6).translate(s * 0.38, 0.28, 0), c('#c99a5e')).add(new T.BoxGeometry(0.79, 0.56, 0.03).translate(0, 0.28, s * 0.3), c('#d2a468'))
      k.add(new T.BoxGeometry(0.76, 0.03, 0.6).translate(0, 0.015, 0), c('#a87c45')).add(new T.BoxGeometry(0.26, 0.17, 0.02).translate(-0.18, 0.3, -0.32), c('#fff6e2')).add(new T.BoxGeometry(0.17, 0.03, 0.022).translate(-0.18, 0.32, -0.322), c('#3a4152'))
    }))
    for (const s of [-1, 1]) {
      const f = lump((k) => { k.add(new T.BoxGeometry(0.385, 0.02, 0.62).translate(-s * 0.19, 0, 0), c('#d2a468')); if (s > 0) k.add(new T.BoxGeometry(0.13, 0.022, 0.64).translate(-0.385, 0.004, 0), c('#e4573d')) })
      f.position.set(s * 0.385, 0.565, 0)
      root.add(f)
      flaps.push(f)
    }
  }
  const left = (k: number) => flaps.forEach((f, i) => { f.rotation.z = (i ? -1 : 1) * 2.3 * (1 - k) })
  left(1)
  return { root, left, tick: () => {}, dispose: () => { root.removeFromParent(); root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) o.geometry.dispose() }) } }
}

// ---------- the acts ----------
/** Brings what it goes on from under the counter, with the left hand, and holds on to it. */
function brings(s: Stage, from: number, to: number, until: number) {
  const k = part(s.t, from, to)
  s.at.lerpVectors(s.over(a.set(-0.35, s.top - 0.85, -0.6)), s.made, k)
  s.at.y += Math.sin(k * Math.PI) * 0.4
  s.lay()
  const much = Math.min(part(s.t, from - 0.15, from + 0.1), 1 - part(s.t, until, until + 0.2))
  s.hand(0, much > 0.02 ? edge(s, a) : null, w.identity(), much)
}
/** Where a left hand has it. */
const edge = (s: Pick<Stage, 'edge' | 'rim' | 'at' | 'turn'>, v: T.Vector3) => v.set(-s.edge * 0.94, s.rim, s.edge * 0.34).applyAxisAngle(Y, s.turn).add(s.at)
/** Puts what is eaten somewhere in the room, while it isn't on its plate yet. */
function flies(s: Stage, at: T.Vector3, size: number, turn = 0) {
  const f = s.dish.food!
  // the plate is turned as they are
  f.position.copy(at).sub(s.at).applyAxisAngle(Y, -s.dish.root.rotation.y)
  f.scale.setScalar(Math.max(0.01, size))
  f.rotation.x = turn
}
function fries(s: Stage) {
  const { t, dish, hob: fire } = s
  dish.root.visible = true
  if (dish.rest) dish.rest.visible = t > 0.5
  const [small, moves] = [0.6, part(t, 1.42, 1.78) - part(t, 1.98, 2.3)]
  // the food goes in with the left hand, and then that one gets a plate
  const throws = part(t, 0, 0.36)
  if (t < 0.5) {
    s.at.copy(s.made)
    s.lay()
    s.hand(0, s.over(b.set(-0.2, s.top - 0.5, -0.6)).lerp(d.copy(fire!).setY(fire!.y + 0.35), throws), w.identity(), Math.min(1, t / 0.12) * (1 - part(t, 0.36, 0.5)))
  } else brings(s, 0.62, 1.05, 9)
  // the pan shakes, goes over to the plate, and back onto the flame
  const pan_ = d.copy(fire!)
  pan_.lerp(e.set(s.made.x, s.high + 0.62, s.made.z), moves * 0.62)
  pan_.y += moves * 0.35
  const shakes = t > 0.4 && t < 1.42 ? Math.sin(t * 21) * 0.045 : 0
  const tip = part(t, 1.6, 1.86) - part(t, 2, 2.2)
  pan_.add(e.set(0, Math.abs(shakes) * 0.5, shakes).applyAxisAngle(Y, s.turn))
  s.tool!.position.copy(pan_)
  s.tool!.quaternion.setFromAxisAngle(Y, s.turn).multiply(q.setFromAxisAngle(Z, tip * 0.95))
  const much = Math.min(part(t, 0.05, 0.3), 1 - part(t, 2.3, 2.5))
  s.hand(1, much > 0.02 ? e.copy(HANDLE).applyQuaternion(s.tool!.quaternion).add(pan_) : null, q.setFromAxisAngle(X, Math.PI / 2 - 0.15), much)
  // up once and around, and then over
  if (t < 1.72) {
    const up = clamp((t - 0.88) / 0.44)
    const at = t < 0.36 ? s.over(b.set(-0.2, s.top - 0.62, -0.6)).lerp(e.copy(fire!), throws) : b.copy(pan_)
    at.y += t < 0.36 ? Math.sin(throws * Math.PI) * 0.35 : 0.03 + Math.sin(up * Math.PI) * 0.62 + Math.abs(shakes) * 0.5
    flies(s, at, small, up * Math.PI * 2)
  } else {
    const k = clamp((t - 1.72) / 0.32)
    b.copy(pan_).lerp(s.at, k)
    b.y += Math.sin(k * Math.PI) * 0.4
    flies(s, b, small + (1 - small) * k)
    if (k === 1) dish.food!.scale.y = 1 - Math.sin(clamp((t - 2.04) / 0.16) * Math.PI) * 0.16
  }
  s.once('sizzle', 0.38)
  s.once('plop', 2.02)
  s.steam(fire!, 0.4, 2)
}
function wraps(s: Stage) {
  const { t, dish } = s
  dish.root.visible = t > 0.08
  brings(s, 0.05, 0.42, 0.72)
  const k = part(t, 0.32, 0.8)
  const from = s.over(b.set(0.42, s.top - 0.7, -0.6))
  from.lerp(s.at, k)
  from.y += Math.sin(k * Math.PI) * 0.6
  flies(s, from, 1)
  if (dish.food) dish.food.visible = t > 0.34
  if (t < 0.86) s.hand(1, d.copy(from).add(e.set(0.16, 0.2, 0.05).applyAxisAngle(Y, s.turn)), w.identity(), part(t, 0.15, 0.35))
  else {
    // a pat from both sides, three times
    const pats = Math.abs(Math.sin(clamp((t - 0.9) / 0.62) * Math.PI * 3))
    const wide = Math.max(0.24, s.edge * 0.75)
    if (dish.food && t < 1.55) dish.food.scale.set(1 - pats * 0.06, 1 + pats * 0.07, 1), (dish.food.rotation.y = Math.sin((t - 0.9) * 10) * 0.09 * (1 - part(t, 1.4, 1.55)))
    for (const i of [0, 1] as const) {
      const much = i ? 1 - part(t, 1.55, 1.75) : Math.max(part(t, 0.86, 0.95), 0.01)
      const side = d.set((i ? 1 : -1) * (wide + 0.16 - pats * 0.1), 0.2, 0.06).applyAxisAngle(Y, s.turn).add(s.at)
      // the left one stays, and pushes it over
      if (!i) side.lerp(edge(s, e), part(t, 1.5, 1.62))
      s.hand(i, much > 0.02 ? side : null, w.identity(), much)
    }
  }
  s.once('rustle', 0.88)
}
function scoops(s: Stage) {
  const { t, dish, id } = s
  const all = SCOOPS[id!] ?? ['#ff9fbc']
  const [each, base, high] = [DIP(id), id === 'popcorn' ? 0.42 : 0.4, id === 'popcorn' ? 0.6 : 0.56]
  dish.root.visible = t > 0.08
  brings(s, 0.05, 0.4, 9)
  const now = Math.min(all.length - 1, Math.max(0, Math.floor((t - 0.4) / each)))
  const k = clamp((t - 0.4 - now * each) / each)
  const done = 0.4 + all.length * each
  // down into the tub, up again, and off
  const [low, on] = [s.over(b.set(0.6, s.top - 0.25, -0.62)), d.copy(s.at)]
  const grown = (now + part(k, 0.72, 0.98)) / all.length
  on.y += high + 0.46 + (id === 'scoops' ? now * 0.19 : 0)
  const way = part(k, 0.32, 0.72)
  const back = now ? 1 - part(k, 0, 0.25) : 0
  low.y -= Math.sin(clamp(k / 0.4) * Math.PI) * 0.32
  low.lerp(on, Math.max(way, back))
  low.y += Math.sin(Math.max(way, back) * Math.PI) * 0.3
  const much = Math.min(part(t, 0.15, 0.4), 1 - part(t, done, done + 0.2))
  const turn = q.setFromAxisAngle(Z, (1 - way) * 0.35 + Math.sin(part(k, 0.72, 0.95) * Math.PI) * 0.4)
  s.hand(1, much > 0.02 ? low : null, turn, much)
  if (s.tool) {
    s.tool.visible = t < done + 0.1
    s.tool.position.copy(low)
    s.tool.quaternion.setFromAxisAngle(Y, s.turn).multiply(turn)
    // it takes the color of what it is in
    const ball = s.tool.getObjectByName('ball') as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>
    ball.visible = k > 0.22 && k < 0.8
    ball.material.color.set(all[now])
  }
  if (dish.food) {
    dish.food.visible = grown > 0.01
    dish.food.scale.set(0.5 + grown * 0.5, Math.max(0.01, grown), 0.5 + grown * 0.5)
    dish.food.position.y = base * (1 - grown)
  }
  for (let i = 0; i < all.length; i++) s.once('scoop', 0.4 + i * each + each * 0.18, `scoop${i}`)
}
function packs(s: Stage) {
  const { t, goods, thing, dish } = s
  dish.root.visible = t > 0.08
  if (!goods || goods.into === 'none' || !thing) {
    brings(s, 0.08, 0.5, 9)
    const right = Math.min(part(t, 0, 0.25), 1 - part(t, 0.9, 1.1))
    s.hand(1, right > 0.02 ? d.set(s.edge * 0.94, s.rim, s.edge * 0.34).applyAxisAngle(Y, s.turn).add(s.at) : null, w.identity(), right)
    return s.once('beep', 0.72)
  }
  const done = 0.45 + goods.many * EACH
  brings(s, 0.05, 0.4, 9)
  dish.left(goods.into === 'box' ? part(t, done, done + 0.3) : 1)
  const now = Math.min(goods.many - 1, Math.max(0, Math.floor((t - 0.45) / EACH)))
  const k = clamp((t - 0.45 - now * EACH) / EACH)
  // up from below, past the light that beeps, and into it
  const [low, seen, on] = [s.over(b.set(0.55, s.top - 0.75, -0.6)), s.over(d.set(0.42, s.top + 0.45, -0.85)), e.copy(s.at)]
  on.y += 0.72
  const [up, into] = [part(k, 0, 0.42), part(k, 0.5, 0.78)]
  low.lerp(seen, up).lerp(on, into)
  low.y += Math.sin(into * Math.PI) * 0.12
  thing.root.position.copy(low)
  thing.root.position.y -= part(k, 0.78, 0.97) * 0.66
  thing.root.rotation.y = s.turn + (1 - into) * 0.5
  thing.root.visible = t > 0.45 && k > 0.03 && k < 0.97
  const much = Math.min(part(t, 0.3, 0.5), 1 - part(t, done - 0.1, done + 0.1))
  // it lets go over it, and goes down for the next one
  const drops = part(k, 0.82, 1)
  low.add(a.set(0.2, 0.2, 0.05).applyAxisAngle(Y, s.turn))
  if (now < goods.many - 1) low.lerp(s.over(a.set(0.55, s.top - 0.4, -0.6)), drops)
  s.hand(1, much > 0.02 ? low : null, w.identity(), much)
  for (let i = 0; i < goods.many; i++) s.once('beep', 0.45 + (i + 0.45) * EACH, `beep${i}`), s.once('rustle', 0.45 + (i + 0.85) * EACH, `rustle${i}`)
  if (goods.into === 'box') s.once('tape', done + 0.12)
}
export const ACTS: Record<Craft, (s: Stage) => void> = { pan: fries, wrap: wraps, scoop: scoops, pack: packs }
