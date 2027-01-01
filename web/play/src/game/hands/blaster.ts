/** The blaster in somebody's hand: its bolts on the way, what is seen where they end, and what the crosshair has to know. The rules are in rules/play/blaster.ts. */
import * as T from 'three'
import { cold, cool, GUN, pull, spread } from '@/rules/play/blaster'
import type { V3 } from '@/rules/space/planets'
import { still } from '@/scene/earth/land'
import type { startSound } from '@/engine/sound/sound'
import { scrap, thing } from '@/scene/space/surface'

/** What a bolt meets: how far off it is, and what comes of it if it is somebody. */
export type Met = { far: number; hit?: () => 'body' | 'weak' }
/** For the crosshair, which looks here for every picture. */
export const sight = { armed: false, wide: 0, heat: 0, shut: false, /** Whether it is on something that can be hit. */ on: false, aimed: 0, /** When it last hit something, and whether that was where it hurts. */ struck: -1e9, weak: false }

const glow = (c: string) => still(new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }))
/** A star with uneven points, as one would draw where it says POW. */
const star = (n: number, inner: number) => new T.ShapeGeometry(new T.Shape(Array.from({ length: n * 2 }, (_, i) => { const [a, r] = [(i / n) * Math.PI, i % 2 ? inner : 1 - (i % 3) * 0.12]; return new T.Vector2(Math.cos(a) * r, Math.sin(a) * r) })))

type Shot = { o: T.Object3D; at: T.Vector3; way: T.Vector3; /** From where it is to where the muzzle was: it leaves the hand, and goes where the eye looks. */ aside: T.Vector3; gone: number }
type Spark = { o: T.Object3D; age: number; long: number; size: number; v?: T.Vector3; mine?: boolean }

export function startBlaster(sound: ReturnType<typeof startSound>) {
  const gun = cold()
  const [core, skin, hot, smoke] = [glow('#ffffff'), glow('#4fe3ff'), glow('#ffd23f'), glow('#cfd6dc')]
  const [long, pow, small, bit, puff] = [new T.CapsuleGeometry(0.07, 0.9, 3, 8).rotateX(Math.PI / 2), star(9, 0.5), star(7, 0.45), new T.TetrahedronGeometry(0.12), new T.IcosahedronGeometry(0.2, 0)]
  let shots: Shot[] = []
  let sparks: Spark[] = []
  let told = 0
  /** What flies about where a bolt ended. */
  function burst(scene: T.Object3D, at: T.Vector3, back: T.Vector3, what: 'wall' | 'body' | 'weak', far: number) {
    // close by it would fill the whole picture
    const big = (what === 'weak' ? 2.4 : what === 'body' ? 1.3 : 0.8) * Math.min(1, 0.12 + far / 14)
    for (const [g, m, k, off] of [[pow, what === 'wall' ? skin : hot, 1, 0.04], [small, core, 0.55, 0.08]] as const) {
      const o = new T.Mesh(g, m)
      o.position.copy(at).addScaledVector(back, off + 0.1)
      o.rotation.z = Math.random() * 6
      scene.add(o)
      sparks.push({ o, age: 0, long: 0.16 + big * 0.04, size: big * k })
    }
    for (let i = 0; i < (what === 'weak' ? 12 : 6); i++) {
      const o = new T.Mesh(bit, what === 'wall' ? skin : i % 2 ? hot : core)
      o.position.copy(at).addScaledVector(back, 0.1)
      scene.add(o)
      sparks.push({ o, age: 0, long: 0.35 + Math.random() * 0.3, size: 1, v: back.clone().multiplyScalar(5).add(new T.Vector3(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).multiplyScalar(13)) })
    }
  }
  return {
    /** How much somebody looks along it, from 0 to 1. */
    aimed: () => sight.aimed,
    /** One moment. from: where the crosshair looks from. meets: what is that way, up to so far. kin: whether somebody friendly stands there. Gives back how much it kicks. */
    tick(seconds: number, now: { held: boolean; trigger: boolean; aims: boolean; from: T.Vector3; yaw: number; pitch: number; tip: T.Vector3; moving: number; eyes: T.Camera; scene: T.Object3D; meets: (p: V3, d: V3, most: number) => Met | null; kin: () => boolean }): number {
      cool(gun, seconds)
      let kick = 0
      const { from, yaw, pitch, scene } = now
      sight.armed = now.held
      sight.aimed += ((now.held && now.aims ? 1 : 0) - sight.aimed) * (1 - Math.exp(-14 * seconds))
      const turn = new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ'))
      const ahead = new T.Vector3(0, 0, -1).applyQuaternion(turn)
      if (now.held) sight.on = !!now.meets(from.toArray(), ahead.toArray(), GUN.reach)?.hit
      if (now.held && now.trigger) {
        if (now.kin()) {
          if (performance.now() - told > 1500) (told = performance.now()), sound.blast('safe')
        } else {
          const said = pull(gun)
          if (said) {
            const [a, r] = [Math.random() * 6.283, Math.sqrt(Math.random()) * spread(gun, now.moving, sight.aimed)]
            const way = new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, -1).normalize().applyQuaternion(turn)
            const o = new T.Group().add(new T.Mesh(long, skin), new T.Mesh(long, core))
            o.children[1].scale.setScalar(0.5)
            o.children[1].scale.z = 1.06
            o.quaternion.copy(turn)
            o.position.copy(now.tip)
            scene.add(o)
            shots.push({ o, at: from.clone(), way, aside: now.tip.clone().sub(from), gone: 0 })
            const flash = new T.Mesh(small, skin)
            flash.position.copy(now.tip)
            flash.rotation.z = a
            scene.add(flash)
            sparks.push({ o: flash, age: 0, long: 0.06, size: 0.09 })
            sound.blast('shot')
            if (said === 'last') sound.blast('hot')
            kick = 1
          }
        }
      }
      // it steams until it works again
      if (gun.shut && now.held && Math.random() < seconds * 14) {
        const o = new T.Mesh(puff, smoke)
        o.position.copy(now.tip)
        scene.add(o)
        sparks.push({ o, age: 0, long: 0.7, size: 0.5, v: new T.Vector3((Math.random() - 0.5) * 0.6, 7.5, (Math.random() - 0.5) * 0.6) })
      }
      shots = shots.filter((s) => {
        const step = Math.min(GUN.pace * seconds, GUN.reach - s.gone)
        const met = now.meets(s.at.toArray(), s.way.toArray(), step)
        s.at.addScaledVector(s.way, met ? met.far : step)
        s.gone += step
        if (met) {
          const how = met.hit?.() ?? 'wall'
          burst(scene, s.at, s.way.clone().negate(), how, s.at.distanceTo(from))
          sound.blast(how)
          if (how !== 'wall') Object.assign(sight, { struck: performance.now(), weak: how === 'weak' })
        }
        if (met || s.gone >= GUN.reach) return s.o.removeFromParent(), false
        s.o.position.copy(s.at).addScaledVector(s.aside, Math.exp(-s.gone / 14))
        return true
      })
      sparks = sparks.filter((p) => {
        p.age += seconds
        if (p.age >= p.long) return p.o.removeFromParent(), false
        const k = p.age / p.long
        if (p.v) {
          p.v.y -= 16 * seconds * (p.long > 0.65 ? 0.3 : 1)
          p.o.position.addScaledVector(p.v, seconds)
          p.o.rotation.x += seconds * 9
          p.o.scale.setScalar(p.size * (1 - k))
        } else {
          const roll = p.o.rotation.z
          p.o.quaternion.copy(now.eyes.quaternion)
          p.o.rotateZ(roll)
          p.o.scale.setScalar(p.size * (0.5 + 0.5 * Math.min(1, k * 3)))
          p.o.rotation.z = roll
        }
        return true
      })
      Object.assign(sight, { wide: spread(gun, now.moving, sight.aimed), heat: gun.heat, shut: gun.shut > 0 })
      return kick
    },
    /** Whoever leaves a place leaves its bolts there. */
    clear() {
      for (const o of [...shots, ...sparks]) o.o.removeFromParent()
      ;[shots, sparks] = [[], []]
      Object.assign(sight, { armed: false, aimed: 0, on: false })
    },
    dispose() {
      this.clear()
      for (const o of [core, skin, hot, smoke, long, pow, small, bit, puff]) o.dispose()
    },
  }
}

/** Something that has come apart: its pieces fly, bounce, lie about for a moment and are gone. */
export function apart(root: T.Object3D, at: V3, away: V3, pieces: ReturnType<typeof thing>[]) {
  const all = pieces.map((o, i) => {
    const a = (i / pieces.length) * Math.PI * 2
    o.position.set(at[0] + Math.cos(a) * 0.4, at[1] + 1 + (i % 3) * 1.1, at[2] + Math.sin(a) * 0.4)
    root.add(o)
    return { o, v: new T.Vector3(away[0] * 9 + Math.cos(a) * 7, 8 + (i % 3) * 5, away[2] * 9 + Math.sin(a) * 7), turn: new T.Vector3(Math.sin(i * 3) * 9, Math.cos(i * 5) * 7, Math.sin(i * 7) * 9) }
  })
  let age = 0
  /** Says whether there is still something of it. push: keeps it out of the walls. */
  return (seconds: number, push: (x: number, z: number) => [number, number]) => {
    age += seconds
    for (const p of all) {
      p.v.y -= 30 * seconds
      p.o.position.addScaledVector(p.v, seconds)
      const [x, z] = push(p.o.position.x, p.o.position.z)
      if (x !== p.o.position.x) p.v.x *= -0.5
      if (z !== p.o.position.z) p.v.z *= -0.5
      Object.assign(p.o.position, { x, z })
      if (p.o.position.y < 0.4) {
        p.o.position.y = 0.4
        p.v.set(p.v.x * 0.6, Math.abs(p.v.y) > 3 ? -p.v.y * 0.45 : 0, p.v.z * 0.6)
        p.turn.multiplyScalar(0.6)
      }
      p.o.rotation.x += p.turn.x * seconds
      p.o.rotation.y += p.turn.y * seconds
      p.o.rotation.z += p.turn.z * seconds
      p.o.scale.setScalar(Math.max(0.001, Math.min(1, (4 - age) / 0.4)))
    }
    if (age < 4) return true
    for (const p of all) scrap(p.o)
    return false
  }
}
