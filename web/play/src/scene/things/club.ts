/** A golf club, and how one stands with it: before one's own eyes and as the others see it. */
import * as T from 'three'
import type { V3 } from '@/rules/space/planets'
import { deep } from '@/engine/paint/clay'
import { c, Metal } from '@/scene/things/guns/kit'
import type { Person } from '@/scene/people/person'

/** The left hand is closer to the end of it. */
export const OTHER: V3 = [0, -0.27, 0]
/** From where the right hand is to the head. */
const LONG = 2.5
/** Around the origin as a gun is, with the hands below it, and its head up along y. old: the one on the moon, which was made out of what there was. */
export function buildClub(faces: T.Material, lines: T.Material, old = false) {
  const m = new Metal()
  const [grip, shaft, head, dark] = (old ? ['#c9cdd6', '#aab2bf', '#dfe4ec', '#5b6472'] : ['#2a2d38', '#c4ccd8', '#dfe5ee', '#6a7386']).map(c)
  const rod = (a: number, b: number, r: number, s: number, color: T.Color) => m.add(new T.CylinderGeometry(s, r, b - a, 12).translate(0, (a + b) / 2, 0), color)
  rod(-0.74, 0.12, 0.052, 0.044, grip)
  if (old) for (const y of [0.12, 0.75, 1.38]) rod(y, y + 0.07, 0.045, 0.045, dark) // it came in pieces, and folds
  else for (let i = 0; i < 6; i++) rod(-0.68 + i * 0.13, -0.665 + i * 0.13, 0.055, 0.055, deep(grip, 1.6))
  rod(0.12, LONG - 0.12, old ? 0.032 : 0.026, old ? 0.028 : 0.018, shaft)
  rod(LONG - 0.24, LONG - 0.04, 0.03, 0.034, dark)
  // the blade: thick below, thin on top, and leaning back
  const blade = new T.Shape([[-0.06, 0], [0.05, 0.13], [0.36, 0.2], [0.42, 0.13], [0.42, -0.02], [0.33, -0.1], [0.02, -0.11]].map(([x, y]) => new T.Vector2(x, y)))
  const g = new T.ExtrudeGeometry(blade, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 })
  m.hard(g.translate(0, 0, -0.03).rotateX(Math.PI + 0.42).translate(-0.02, LONG + 0.02, 0), head)
  return m.into(new T.Group(), faces, lines)
}

export type Key = { at: V3; to: V3; /** Where the arms come from, as seen from the club. */ from: V3 }
export type Way = { key: Key; q: T.Quaternion }
export const posed = (key: Key): Way => {
  const y = new T.Vector3(...key.to).normalize()
  const z = new T.Vector3(...key.from)
  z.addScaledVector(y, -z.dot(y)).normalize()
  return { key, q: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z), y, z)) }
}
const all = (o: Record<'carry' | 'back' | 'hit' | 'end', Key>) => ({ carry: posed(o.carry), back: posed(o.back), hit: posed(o.hit), end: posed(o.end) })
/** As one sees it: right, up and back from the eyes, at half its size. */
export const MINE = all({
  carry: { at: [0.3, -0.3, -0.74], to: [0.12, 0.55, -0.8], from: [0.1, -1, 0.5] },
  back: { at: [0.26, -0.17, -0.62], to: [0.85, 0.52, 0.12], from: [-0.35, -0.65, 0.8] },
  hit: { at: [0.02, -0.34, -0.66], to: [-0.02, -0.5, -0.86], from: [0.05, -0.7, 0.9] },
  end: { at: [-0.24, -0.12, -0.62], to: [-0.85, 0.55, 0.1], from: [0.35, -0.65, 0.8] },
})
/** And as the others do, from between the shoulders, at its whole size. */
export const THEIRS = all({
  carry: { at: [0.34, -1.0, -0.92], to: [0.12, 0.72, -0.66], from: [0.1, -0.8, 0.7] },
  back: { at: [0.62, -0.3, -0.72], to: [0.6, 0.62, 0.42], from: [-0.4, -0.5, 0.8] },
  hit: { at: [0.05, -1.42, -0.95], to: [0, -0.88, -0.48], from: [0, 0.4, 0.9] },
  end: { at: [-0.5, -0.32, -0.74], to: [-0.6, 0.62, 0.42], from: [0.4, -0.5, 0.8] },
})
/** Seconds from the top of the swing to the ball, from there to the end of it, and how long one looks after the ball. */
export const [DOWN, THROUGH, STAY, REST] = [0.15, 0.24, 0.45, 0.4]
export const ease = (k: number) => k * k * (3 - 2 * k)
export const mixed = (a: Way, b: Way, k: number) => ({ at: new T.Vector3(...a.key.at).lerp(new T.Vector3(...b.key.at), k), q: a.q.clone().slerp(b.q, k) })
/** Where it is: charging as far back as it is strong, or some seconds into a swing. */
export function poseOf(by: typeof MINE, back: number, since: number | null) {
  if (since === null) return mixed(by.carry, by.back, ease(Math.min(1, back)))
  const top = mixed(by.carry, by.back, ease(Math.min(1, 0.35 + back * 0.65)))
  if (since < DOWN) { const k = (since / DOWN) ** 1.6; return { at: top.at.lerp(new T.Vector3(...by.hit.key.at), k), q: top.q.slerp(by.hit.q, k) } }
  if (since < DOWN + THROUGH) return mixed(by.hit, by.end, 1 - (1 - (since - DOWN) / THROUGH) ** 2.2)
  return mixed(by.end, by.carry, ease(Math.max(0, Math.min(1, (since - DOWN - THROUGH - STAY) / REST))))
}
/** Somebody else with theirs, who only carries it. Call it after their stride. */
export function shoulder(who: Person, club: T.Object3D) {
  who.carry(club, 'two')
  who.wield(new T.Vector3(...THEIRS.carry.key.at), THEIRS.carry.q, OTHER)
}
