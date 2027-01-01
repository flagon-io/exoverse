/**
 * Somebody from behind, made of what everybody in the game is made of: a body with hips, knees, elbows and wrists, which can walk, sit and hold
 * on to things. What is held goes first: the hand is placed by the thing in it, and the arm follows to its wrist.
 */
import * as T from 'three'
import { buildPerson, type Person } from '@/scene/people/person'
import type { Role } from '@/scene/people/cast'
import { v } from './scarf'
import type { V } from './studio'

/** What the joints of a person are called in here: from the shoulder to the elbow and on to the wrist, in the measure of the body. */
const [UPPER, LOWER, SHIN] = [0.86, 0.66, 1.18]
export type Stand = { /** 0 stands, up to 0.6 walks, and more is running. */ run?: number; /** Sits, with the hips so high over where it is. */ sit?: number; /** Where a leg goes that is stretched out, and which: -1 is the left one. The other foot is on the ground, that far down from the hips. */ leg?: { to: V; side: -1 | 1; down: number } }
/** Draws a hand, and says where its wrist has come to be in userData. from: the elbow. */
export type Holds = (from: V) => T.Object3D

export function somebody(scene: T.Object3D, role: Role, at: V, turn: number, size: number, { run = 0, sit, leg }: Stand = {}) {
  const g = new T.Group()
  g.position.set(...at)
  g.rotation.y = turn
  scene.add(g)
  const p: Person = buildPerson('#fffdf5', role)
  p.root.scale.multiplyScalar(size)
  g.add(p.root)
  const [speed, steps] = run > 0.6 ? [15, 12] : run ? [4.6, 13] : [0, 6]
  for (let i = 0; i < steps; i++) p.stride(run ? 0.05 : 0.1, speed, true)
  const fores: T.Object3D[] = []
  const shins: T.Object3D[] = []
  p.root.traverse((o) => { if (o.name === 'forearm') fores.push(o); if (o.userData.foot) shins.push(o) })
  const legs = shins.map((s) => s.parent!)
  const head = p.head.parent!
  head.position.y -= 0.16
  const hipsAt = () => { g.updateWorldMatrix(true, true); return g.worldToLocal(legs[0].getWorldPosition(new T.Vector3()).add(legs[1].getWorldPosition(new T.Vector3())).multiplyScalar(0.5)) }
  if (sit !== undefined) {
    p.sit()
    p.root.position.y += sit - hipsAt().y
  }
  if (leg) {
    // the whole of them turns to where the leg goes, but not all of the way
    const yaw = Math.atan2(-leg.to[0], -leg.to[2])
    p.root.rotation.y = yaw * 0.72
    g.updateWorldMatrix(true, true)
    shins.forEach((shin, i) => {
      const thigh = legs[i]
      const [hip, up] = [thigh.getWorldPosition(new T.Vector3()), thigh.parent!]
      const own = new T.Matrix4().copy(up.matrixWorld).invert()
      const k = new T.Vector3().setFromMatrixScale(up.matrixWorld).x
      if ((i ? 1 : -1) === leg.side) {
        const way = g.localToWorld(v(leg.to)).sub(hip).transformDirection(own)
        thigh.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), way)
        shin.rotation.set(-0.03, 0, 0)
        ;(shin.userData.foot as T.Object3D).rotation.set(0.12, 0, 0)
      } else {
        // the knee is up, and the foot is flat on the ground
        const foot = Math.min(SHIN * 2 - 0.05, Math.hypot(1.25, leg.down / k))
        const bend = Math.acos(foot / 2 / SHIN)
        const down = Math.atan2(1.25, leg.down / k)
        thigh.rotation.set(down + bend, 0, leg.side * -0.16)
        shin.rotation.set(-2 * bend, 0, 0)
        ;(shin.userData.foot as T.Object3D).rotation.set(bend - down, 0, 0)
      }
    })
  }
  // nobody has ever drawn their faces: a head seen from the side looks a bit farther away
  const seen = turn + p.root.rotation.y
  const side = Math.atan2(Math.sin(seen), Math.cos(seen))
  if (Math.abs(side) > 0.4) head.rotation.y -= Math.sign(side) * Math.min(0.85, Math.abs(side) - 0.3)
  // the hands are drawn by themselves, so what the arms end with is theirs
  for (const f of fores) f.traverse((o) => {
    if (!(o instanceof T.Mesh || o instanceof T.LineSegments)) return
    const [geo, y] = [o.geometry as T.BufferGeometry, (o.geometry as T.BufferGeometry).getAttribute('position')]
    const [n, all] = [o instanceof T.Mesh ? 3 : 2, geo.index ? [...geo.index.array] : Array.from({ length: y.count }, (_, i) => i)]
    const kept: number[] = []
    for (let i = 0; i < all.length; i += n) { const t = all.slice(i, i + n); if (t.every((j) => y.getY(j) > -0.69)) kept.push(...t) }
    geo.setIndex(kept)
  })
  g.updateWorldMatrix(true, true)
  const trunk = fores[0].parent!.parent!
  /** Puts an arm so that its wrist is there, or as near as it gets. Says where that is, and where the elbow is. */
  const reach = (k: -1 | 1, to: V) => {
    const fore = fores[k > 0 ? 1 : 0]
    const arm = fore.parent!
    const target = trunk.worldToLocal(g.localToWorld(v(to)))
    const way = target.clone().sub(arm.position)
    // whoever reaches for something gets a little longer, as in any cartoon
    const long = Math.max(1, Math.min(1.22, way.length() / (UPPER + LOWER) + 0.03))
    const [a, b] = [UPPER * long, LOWER * long]
    const far = Math.max(Math.abs(a - b) + 0.12, Math.min(a + b - 0.012, way.length()))
    way.normalize()
    const cos = (a * a + far * far - b * b) / (2 * a * far)
    const aside = new T.Vector3(k * 0.62, -1, 0.42)
    aside.addScaledVector(way, -aside.dot(way)).normalize()
    const upper = way.clone().multiplyScalar(cos).addScaledVector(aside, Math.sqrt(Math.max(0, 1 - cos * cos)))
    const lower = way.clone().multiplyScalar(far).addScaledVector(upper, -a).normalize()
    const x = upper.clone().cross(lower).normalize()
    const y = upper.clone().negate()
    arm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y)))
    fore.rotation.set(Math.acos(Math.max(-1, Math.min(1, upper.dot(lower)))), 0, 0)
    arm.scale.y = long
    arm.updateWorldMatrix(true, true)
    const spot = (q: T.Vector3) => g.worldToLocal(trunk.localToWorld(q)).toArray() as V
    return { wrist: spot(arm.position.clone().addScaledVector(way, far)), elbow: spot(arm.position.clone().addScaledVector(upper, a)) }
  }
  /** An arm that holds something at that spot. Answers how far whatever is held has to come along, because no arm is that long. */
  const hold = (k: -1 | 1, near: V, make: Holds): T.Vector3 => {
    const o = make(reach(k, near).elbow)
    const wrist = v(o.userData.wrist as V)
    const by = v(reach(k, wrist.toArray() as V).wrist).sub(wrist)
    if (by.length() < 0.03) by.set(0, 0, 0)
    o.position.add(by)
    return by
  }
  return { g, p, reach, hold, hips: hipsAt, shins, legs }
}
