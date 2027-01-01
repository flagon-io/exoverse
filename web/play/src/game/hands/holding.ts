/**
 * A drink or a meal in one's own hands: it is picked up from where it was set down, E is a gulp or a bite, and it gets less. A glass and a
 * plate stay where they belong, and whatever is out of paper may come along. Whoever is seen from behind holds the same. A bag from a shop
 * is only taken off the counter. What makes them: see serving.ts, and how each is eaten: eating.ts.
 */
import * as T from 'three'
import type { Looks } from '@/rules/people/looks'
import type { Dish } from '@/scene/things/articles'
import { ball, type Clay, deep, loft, worm } from '@/engine/paint/clay'
import type { Tool } from './eating'
import { note } from '@/state/game'
import { CUFF, LONG, SLEEVE } from '@/game/hands/guns/hold'
import { me } from '@/state/me'
import type { Person } from '@/scene/people/person'
import { beside, type Served } from '@/game/work/serving'
import type { Sound } from '@/engine/sound/sound'
import { c, lump, scrapped } from '@/scene/things/wares'

type P = [number, number, number]
type Skin = Pick<Looks, 'skin' | 'top' | 'topColor' | 'bottomColor'>
const Y = new T.Vector3(0, 1, 0)
const PLAIN = { skin: '#f0c49a', top: 'shirt', topColor: '#d9482b', bottomColor: '#3f5f8a' } as const
/** A right hand around something round, r thick, that stands upright in it: the middle of the hand is at the origin. */
export function cupping(looks: Skin, r: number): T.Group {
  const skin = c(looks.skin)
  const R = Math.max(r, 0.045)
  const on = (deg: number, y: number, off = 0.034): P => { const a = (deg * Math.PI) / 180; return [Math.cos(a) * (R + off), y, -Math.sin(a) * (R + off)] }
  // the back of it, three fingers around the front, and the thumb around the near side
  const root = lump((k) => {
    k.add(loft([[-0.13, 0.05, 0.08], [-0.08, 0.062, 0.112], [0.06, 0.064, 0.112], [0.13, 0.048, 0.08]], { sides: 16 }).map((g) => g.translate(R + 0.075, -0.01, 0.045)), skin)
    for (const [i, y] of [0.09, 0.008, -0.074].entries()) k.add(worm([on(-8, y, 0.06), on(28, y, 0.052), on(62, y, 0.038), on(98, y), on(128 - i * 8, y, 0.03)], [0.04, 0.043, 0.041, 0.038, 0.027], { sides: 10 }), skin)
    k.add(worm([on(-24, 0.02, 0.075), on(-50, 0.07, 0.05), on(-80, 0.1, 0.036), on(-108, 0.115, 0.03)], [0.05, 0.046, 0.04, 0.027], { sides: 10 }), skin)
    k.add(worm([[R + 0.08, -0.03, 0.05], [R + 0.112, -0.131, 0.174]], [0.07, 0.066], { sides: 12 }), skin)
    forearm(k, looks, [R + 0.1, -0.1, 0.12], [R + 0.34, -0.72, 1.2])
  }, false)
  return root
}
/** From a wrist to the elbow, in what they wear. */
function forearm(k: Clay, looks: Skin, from: P, to: P) {
  const [skin, cloth] = [c(looks.skin), c(SLEEVE[looks.top] ?? looks.topColor)]
  const cuff = CUFF[looks.top] ? c(looks.bottomColor) : deep(cloth, 0.86)
  const [a, b] = [new T.Vector3(...from), new T.Vector3(...to)]
  const limb = (start: number, end: number, thick: number[], color: T.Color) => k.add(worm(thick.map((_, i) => a.clone().lerp(b, start + ((end - start) * i) / (thick.length - 1)).toArray() as P), thick, { sides: 14 }), color)
  limb(0, 1, [0.066, 0.076, 0.092, 0.102], skin)
  if (LONG.includes(looks.top)) limb(0.13, 1, [0.1, 0.12, 0.135, 0.15], cloth), limb(0.09, 0.19, [0.118, 0.128, 0.126], cuff)
  else limb(0.86, 1.1, [0.13, 0.14, 0.15], cloth)
}
/** A left hand under the edge of a plate, with its thumb on it: the edge is at the origin, and the plate goes to +x. */
export const platter = (looks: Skin): T.Group => lump((k) => {
  const skin = c(looks.skin)
  k.add(loft([[-0.13, 0.05, 0.085], [-0.08, 0.075, 0.115], [-0.045, 0.07, 0.11], [-0.02, 0.05, 0.08]], { sides: 16 }).map((g) => g.translate(-0.05, 0, 0.03)), skin)
  for (const z of [-0.055, 0.015, 0.085]) k.add(worm([[-0.04, -0.085, z], [0.1, -0.085, z - 0.02], [0.22, -0.07, z - 0.04]], [0.044, 0.042, 0.03], { sides: 10 }), skin)
  k.add(worm([[-0.09, -0.05, 0.1], [-0.05, 0.035, 0.1], [0.05, 0.05, 0.06], [0.12, 0.035, 0.04]], [0.05, 0.047, 0.042, 0.03], { sides: 10 }), skin)
  k.add(worm([[-0.08, -0.08, 0.06], [-0.12, -0.13, 0.18]], [0.07, 0.066], { sides: 12 }), skin)
  forearm(k, looks, [-0.1, -0.11, 0.12], [-0.34, -0.74, 1.2])
}, false)
/** How far the end of it is from the fist. */
const REACHES: Record<Tool, number> = { fork: 0.6, spoon: 0.58, sticks: 0.66, pinch: 0.13 }
/** Something to eat with, held at the origin, with its end up. On the end of it is a bit of what is eaten. */
function toolFor(tool: Tool, [color, w, h, d]: readonly [string, number, number, number]) {
  const steel = c('#cdd6da')
  const root = lump((k) => {
    if (tool === 'sticks') for (const e of [-1, 1]) k.add(worm([[e * 0.03, -0.24, 0], [e * 0.022, 0.66, 0]], [0.018, 0.012], { sides: 6 }), c('#7a4a30'))
    else if (tool !== 'pinch') {
      k.add(worm([[0, -0.2, 0], [0, 0.1, 0], [0, 0.42, 0]], [0.03, 0.022, 0.018], { sides: 8 }), steel)
      if (tool === 'spoon') k.add(loft([[0.4, 0.02, 0.012], [0.46, 0.055, 0.025], [0.54, 0.07, 0.03], [0.62, 0.02, 0.012]], { soft: 2, sides: 12 }), steel)
      else { k.add(new T.BoxGeometry(0.11, 0.04, 0.018).translate(0, 0.44, 0), steel); for (const x of [-0.042, 0, 0.042]) k.add(new T.CylinderGeometry(0.007, 0.01, 0.18, 6).translate(x, 0.53, 0), steel) }
    }
  }, false)
  const bit = lump((k) => k.add(ball(w, h, d, [0, 0, 0], 10), c(color)), false)
  bit.position.y = REACHES[tool]
  root.add(bit)
  return { root, bit }
}

const ease = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k) }
/** Seconds: until the hand is there, until it is back with it, one gulp, one bite, one with a fork, and to put it down. */
const [REACH, BRING, GULP, BITE, FORK, DOWN] = [0.2, 0.26, 0.95, 0.8, 1.15, 0.3]
/** Where it is in front of one's eyes: in one hand, in both, and on a plate. And where one's mouth is. */
const [REST, BOTH, PLATE, MOUTH] = [new T.Vector3(0.33, -0.37, -1), new T.Vector3(0.06, -0.41, -0.96), new T.Vector3(-0.04, -0.37, -1.04), new T.Vector3(0.05, -0.25, -0.43)]
/** The same for whoever is seen from outside, in their own feet. */
const [CHEST, LIPS, TRAY] = [new T.Vector3(0.42, 3.55, -1.02), new T.Vector3(0.12, 4.97, -0.98), new T.Vector3(-0.08, 3.25, -1.12)]
/** Where the end of a fork goes: over the plate, into it, and to one's mouth. And which way it points there. */
const [OVER, INTO, TASTE] = [new T.Vector3(0.12, 0.2, 0.04), new T.Vector3(0.03, 0.03, 0.02), new T.Vector3(0.02, -0.17, -0.42)]
const WAYS = [new T.Vector3(-0.72, -0.42, -0.55), new T.Vector3(-0.55, -0.72, -0.42), new T.Vector3(-0.9, 0.3, 0.3)].map((v) => v.normalize())
export type Look = { x: number; y: number; z: number; yaw: number; pitch: number }
type Own = {
  is: Served; dish: Dish; /** What is held, with its middle where the fist is. */ cup: T.Group; hand: T.Group; /** The left one, if it takes both. */ other?: T.Group; fork?: ReturnType<typeof toolFor>
  from: T.Vector3; turn: number; age: number; left: number; gulp: number; heard: boolean; down: number; /** How far it goes up from the fist. */ top: number
}
/** Puts something into a group so that a fist around the origin of that has it. Also for whoever else is seen with it: see guns/armed.ts. */
export function gripped(dish: Dish, is: Pick<Served, 'grip' | 'eaten'>): T.Group {
  const { turn, at, way, rack } = is.eaten ?? {}
  // what sticks out of it points to where no fingers are, and whatever is written on it to whoever drinks
  dish.root.rotation.set(...(turn ?? [0, Math.PI, 0]))
  dish.root.position.set(...(at ?? [0, -is.grip, 0]))
  if (way === 'tray') dish.bare?.()
  // its plate stays, and so does the paper it lay on
  if (way === 'hand' && dish.rest && !rack) dish.rest.visible = false
  return new T.Group().add(dish.root)
}

export function startHolding(scene: () => T.Object3D, sound: Sound) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let own: Own | null = null
  /** What is on its way from a counter into a bag, or onto a head. */
  let sack: { dish: Dish; cup: T.Group; hand: T.Group; from: T.Vector3; turn: number; age: number; worn: boolean } | null = null
  let by: Person | null = null
  let stride = 0
  const [p, q, e, v, s, w] = [new T.Vector3(), new T.Quaternion(), new T.Euler(0, 0, 0, 'YXZ'), new T.Vector3(), new T.Quaternion(), new T.Vector3()]
  const [tip, way, eyes, x_, z_] = [new T.Vector3(), new T.Vector3(), new T.Quaternion(), new T.Vector3(), new T.Vector3()]
  const basis = new T.Matrix4()
  const looks = () => me()?.looks ?? PLAIN
  const mirrored = (r: number) => { const o = new T.Group().add(cupping(looks(), r)); o.children[0].scale.x = -1; return o }
  const drop = () => {
    if (!own) return
    own.dish.dispose()
    own.cup.removeFromParent()
    for (const o of [own.hand, own.other, own.fork?.root]) if (o) scrapped(o)
    for (const i of [0, 1] as const) by?.hand(i, null)
    own = by = null
  }
  const stow = () => { if (sack) sack.dish.dispose(), sack.cup.removeFromParent(), scrapped(sack.hand); sack = null }
  const gulps = () => own!.is.gulps ?? 3
  /** How something is turned that points that way, with the arm that holds it down and to the right. Where it points is in the feet of whoever has it. */
  function pointing(to: T.Vector3) {
    z_.set(0.35, -0.6, 0.8).addScaledVector(to, -z_.dot(to)).normalize()
    return s.setFromRotationMatrix(basis.makeBasis(x_.crossVectors(to, z_), to, z_))
  }
  return {
    /** from: where it stands, in the scene. */
    take(is: Served, from: T.Vector3, turn: number) {
      drop()
      const dish = is.make()
      const cup = gripped(dish, is)
      const top = new T.Box3().setFromObject(cup).max.y
      const tray = is.eaten?.way === 'tray'
      const hand = tray ? platter(looks()) : cupping(looks(), is.r)
      const other = is.eaten?.both ? mirrored(is.r) : tray ? cupping(looks(), 0.045) : undefined
      const fork = tray ? toolFor(is.eaten!.tool!, is.eaten!.morsel!) : undefined
      scene().add(cup, hand, ...(other ? [other] : []), ...(fork ? [fork.root] : []))
      own = { is, dish, cup, hand, other, fork, from: from.clone().setY(from.y + (is.eaten?.turn ? 0.15 : is.grip)), turn: turn + Math.PI, age: calm.matches ? 9 : 0, left: 1, gulp: 0, heard: false, down: 0, top }
    },
    /** Takes what was packed off the counter. It is in one's bag already. */
    stow({ is, from, turn }: { is: Served; from: T.Vector3; turn: number }) {
      stow()
      if (calm.matches) return
      const dish = is.make()
      const worn = is.goods?.into === 'none'
      // a bag is held around its middle, and what is thin by its edge
      const box = new T.Box3().setFromObject(dish.root)
      v.set(worn ? box.max.x - 0.06 : 0, worn ? (box.min.y + box.max.y) / 2 : is.grip, 0)
      dish.root.position.sub(v)
      const [cup, hand] = [new T.Group().add(dish.root), mirrored(worn ? 0.05 : is.r)]
      scene().add(cup, hand)
      sack = { dish, cup, hand, from: v.clone().applyAxisAngle(Y, turn).add(from), turn, age: 0, worn }
    },
    full: () => !!own,
    /** What the others are told: how it looks, and nothing else. */
    word: () => (!own ? undefined : own.is.eat ? `food ${own.is.eat}` : `cup ${own.is.look} ${own.is.color}`),
    /** orders: whether one stands where the hands have to be empty for the next one. */
    hint: (orders = false) => (own && !own.down && own.left > 0 ? { say: own.is.name, hint: `E to ${own.is.eat && own.is.eat !== 'soup' ? 'eat' : 'drink'}, Q to put it down${orders ? ' and order' : ''}` } : null),
    key(code: string): boolean {
      if (!own || (code !== 'KeyE' && code !== 'KeyQ')) return false
      if (code === 'KeyQ') own.down ||= 0.001
      else if (!own.gulp && !own.down && own.left > 0 && own.age > REACH) Object.assign(own, { gulp: 0.001, heard: false })
      return true
    },
    /** at: the eyes. who: whoever holds it, where one is seen from outside, and up: how much higher the land is there. here: whether one is still where it was poured. */
    tick(seconds: number, at: Look, visible: boolean, who: Person | null, up: number, moving: number, here: boolean) {
      eyes.setFromEuler(e.set(at.pitch, at.yaw, 0))
      if (sack) {
        const o = sack
        o.age += seconds
        const [there, off] = [ease(o.age / 0.22), ease((o.age - 0.22) / 0.42)]
        if (off >= 1 || !visible) stow()
        else {
          w.set(-0.3, o.worn ? 0.6 : -0.95, o.worn ? -0.35 : -0.8).applyQuaternion(eyes).add(at as unknown as T.Vector3)
          o.cup.position.copy(o.from).lerp(w, off)
          o.cup.quaternion.setFromEuler(e.set(0, o.turn, 0))
          o.cup.scale.setScalar(1 - 0.5 * off)
          o.hand.visible = !who
          v.set(-0.35, -0.95, -0.7).applyQuaternion(eyes).add(at as unknown as T.Vector3)
          o.hand.position.copy(v).lerp(o.cup.position, there)
          o.hand.quaternion.setFromEuler(e.set(0, at.yaw - 0.3, 0))
          o.hand.scale.setScalar(0.5 + 0.5 * there * (1 - off))
        }
      }
      if (!own) return
      const o = own
      const { eaten } = o.is
      const tray = eaten?.way === 'tray'
      if (!here && !o.is.paper) { note(tray ? 'The plate stays here' : 'The glass stays here', 'bag'); return drop() }
      o.age += seconds
      const long = tray ? FORK : eaten?.way === 'hand' ? BITE : GULP
      if (o.gulp && (o.gulp += seconds) > long * (tray ? 0.6 : 0.4) && !o.heard) o.heard = true, sound.serve(o.is.eat && o.is.eat !== 'soup' ? 'bite' : 'gulp')
      const g = o.gulp / long
      // a drink runs while it is tilted, and not before; a bite is gone at once
      const runs = !o.gulp ? 0 : eaten && eaten.way !== 'tub' ? +(g > (tray ? 0.3 : 0.42)) : Math.max(0, Math.min(1, (g - 0.34) / 0.36))
      const still = Math.max(0, o.left - runs / gulps())
      o.dish.left(still)
      if (g >= 1) {
        o.gulp = 0
        o.left = still < 0.01 ? 0 : still
        if (!o.left) { o.is.then?.(); note(o.is.after, 'bag') }
      }
      // whatever is empty goes back by itself
      if (!o.left && !o.down && !o.gulp) o.down = 0.001
      if (o.down && (o.down += seconds) > DOWN) { if (!eaten || eaten.way !== 'hand') sound.serve('set'); return drop() }
      const [mouth, low] = [tray ? 0 : ease(g / 0.32) - ease((g - 0.72) / 0.28), ease(o.down / DOWN)]
      const tilt = mouth * (eaten?.way === 'hand' ? 0.3 : 0.25 + 0.95 * (1 - Math.max(0.1, still)) + 0.35 * ease((g - 0.25) / 0.3))
      // how far the fork is on its way down, and up
      const [digs, eats] = tray && o.gulp ? [ease(g / 0.24) - ease((g - 0.32) / 0.2), ease((g - 0.32) / 0.24) - ease((g - 0.72) / 0.28)] : [0, 0]
      o.cup.visible = visible
      o.hand.visible = visible && !who
      if (o.other) o.other.visible = visible && !who
      if (o.fork) o.fork.root.visible = visible, (o.fork.bit.visible = !!o.gulp && g > 0.28 && g < 0.62)
      if (by && by !== who) for (const i of [0, 1] as const) by.hand(i, null)
      if (by !== who) by = null
      if (!visible) return
      way.copy(WAYS[0]).lerp(WAYS[1], digs).lerp(WAYS[2], eats).normalize()
      if (who) {
        by = who
        who.root.updateWorldMatrix(true, false)
        const size = who.root.scale.x
        if (tray) {
          p.copy(TRAY)
          p.y -= low * 0.8
          const plate = v.copy(p)
          w.set(p.x - o.is.r * 0.96, p.y - 0.03, p.z + 0.1)
          who.hand(0, w, q.identity())
          plate.copy(w).add(x_.set(o.is.r * 0.96, 0.03, -0.1))
          o.cup.position.copy(who.root.localToWorld(plate)).y += up
          o.cup.quaternion.copy(who.root.quaternion)
          const reach = REACHES[eaten!.tool!]
          tip.copy(p).add(x_.copy(OVER).lerp(INTO, digs).multiplyScalar(1.6)).lerp(x_.set(0.02, 4.75, -0.86), eats)
          tip.addScaledVector(way, -reach)
          const turned = pointing(way)
          who.hand(1, tip, turned)
          o.fork!.root.quaternion.copy(who.root.quaternion).multiply(turned)
          o.fork!.root.position.copy(who.root.localToWorld(tip)).y += up
          o.fork!.root.scale.setScalar(size)
        } else {
          p.copy(CHEST)
          if (o.other) p.x = 0.06
          p.lerp(x_.copy(LIPS).setY(LIPS.y - o.top - (eaten?.way === 'hand' ? 0.12 : 0)), mouth)
          p.y -= low * 0.9
          q.setFromEuler(e.set(tilt, 0, 0))
          const [ox, oz] = beside(o.is.r, 1)
          if (o.other) who.hand(0, w.set(p.x - ox, p.y, p.z + oz), q)
          p.x += ox
          p.z += oz
          who.hand(1, p, q)
          p.x -= ox
          p.z -= oz
          o.cup.position.copy(who.root.localToWorld(p)).y += up
          o.cup.quaternion.copy(who.root.quaternion).multiply(q)
        }
        o.cup.scale.setScalar(size)
        return
      }
      const near = Math.max(0.3, Math.min(1, innerWidth / innerHeight / 1.4))
      const walks = calm.matches ? 0 : Math.min(1, moving / 9)
      stride += Math.min(moving, 15) * 0.62 * seconds
      p.copy(tray ? PLATE : o.other ? BOTH : REST)
      p.x *= near
      p.y -= (1 - near) * 0.24 + Math.max(0, o.top - 0.45) * 0.2
      p.z -= (1 - near) * 0.5
      p.lerp(x_.set(o.other ? 0 : MOUTH.x, MOUTH.y + (eaten?.way === 'hand' ? 0.13 - o.top * 0.3 : 0), MOUTH.z - (eaten?.way === 'hand' ? 0.09 : 0)), mouth)
      const goes = calm.matches ? 1 : ease(o.age / REACH)
      p.x += Math.sin(stride) * 0.014 * walks
      p.y -= Math.abs(Math.cos(stride)) * 0.022 * walks + low * 0.5 + (1 - goes) * 0.45
      if (o.fork) {
        const reach = REACHES[eaten!.tool!] * 0.5
        tip.copy(p).add(x_.copy(OVER).lerp(INTO, digs)).lerp(x_.set(TASTE.x, TASTE.y - low * 0.5, TASTE.z), eats)
        // it comes from below, once the plate is there
        tip.y -= (1 - ease((o.age - REACH) / BRING)) * 0.5 * +!calm.matches + digs * 0.02
        tip.addScaledVector(way, -reach)
        const turned = pointing(way)
        for (const h of [o.fork.root, o.other!]) {
          h.position.copy(tip).applyQuaternion(eyes).add(at as unknown as T.Vector3)
          h.quaternion.copy(eyes).multiply(turned)
          h.scale.setScalar(0.5)
        }
      }
      w.copy(p).applyQuaternion(eyes).add(at as unknown as T.Vector3)
      // a plate is held level enough for what is on it, and tipped to where one can see it
      q.copy(eyes).multiply(s.setFromEuler(e.set(tray ? 0.28 : tilt + 0.12 * (1 - mouth), 0, tray ? 0 : -0.05)))
      // out to where it stands, and back with it
      const back = calm.matches ? 1 : ease((o.age - REACH) / BRING)
      const scale = 1 - 0.5 * back
      s.setFromEuler(e.set(0, o.turn, 0))
      o.cup.position.copy(o.from).lerp(w, back)
      o.cup.quaternion.copy(s).slerp(q, back)
      o.cup.scale.setScalar(scale)
      const out = o.age < REACH ? goes : 1
      // a hand comes from where its arm is, whichever way the glass stands
      for (const h of [o.hand, eaten?.both && o.other]) {
        if (!h) continue
        h.quaternion.copy(q).slerp(s.setFromEuler(e.set(tilt * back, at.yaw + 0.25 * (1 - back), 0)), o.age < REACH ? out : 1 - back)
        h.position.copy(w).lerp(v.copy(o.cup.position), out)
        h.scale.setScalar(0.5 + (scale - 0.5) * out)
        // by its edge
        if (tray) h.position.add(v.set(-o.is.r, 0, 0.06).multiplyScalar(h.scale.x).applyQuaternion(h.quaternion))
      }
    },
    shift(x: number, z: number) { for (const o of [own, sack]) if (o) o.from.x -= x, o.from.z -= z },
    dispose() { drop(); stow() },
  }
}
