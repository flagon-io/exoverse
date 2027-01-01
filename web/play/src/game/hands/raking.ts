/** The rake: two hands around it, and a stroke that pulls whatever lies in front of one towards one's own feet. */
import * as T from 'three'
import type { V3 } from '@/rules/space/planets'
import { ease, mixed, posed } from '@/scene/things/club'
import { handsOf } from './golf'
import { c, Metal } from '@/scene/things/guns/kit'
import { still } from '@/scene/earth/land'
import { me } from '@/state/me'
import type { Person } from '@/scene/people/person'
import { rimInk, rimmed } from '@/engine/render/rim'
import { pen } from '@/engine/paint/solid'
import { take, tools } from './tools'

/** From where the right hand is, near the end of it, to where the head begins, and how long and wide that is. */
const [LONG, HEAD, WIDE] = [3.25, 1.2, 0.92]
/** The left hand holds it a good foot further down: as one sees it, and as far as an arm goes for the others. */
const [FAR, REACH]: V3[] = [[0, 1.15, 0], [0, 0.95, 0]]
/** Where one's own arms come from: beside oneself, and below the picture. */
const ELBOWS: [V3, V3] = [[0.85, -0.42, -0.45], [-0.5, -0.7, -0.45]]
/** Around the origin as a club is: the hands around it, the teeth up along y, and bent to -z, which is down once both hands have come over it from above. bend: how far the head hangs, on top of that. */
export function teeth(m: Metal, bend = 0.12) {
  const [wood, dark, sun, shade] = ['#c98f52', '#3f4250', '#ffc53a', '#e09a1c'].map(c)
  m.add(new T.CylinderGeometry(0.045, 0.05, LONG + 0.45, 12).translate(0, (LONG - 0.45) / 2, 0), wood)
  m.add(new T.CylinderGeometry(0.068, 0.068, 0.56, 14).translate(0, -0.18, 0), dark)
  const head = (g: T.BufferGeometry, color: T.Color) => m.add(g.rotateX(-bend).translate(0, LONG, 0), color)
  // a sleeve, a plate in the shape of a roof, and long teeth that bend at their ends
  head(new T.CylinderGeometry(0.05, 0.072, 0.42, 12).translate(0, 0.02, 0), shade)
  const plate = new T.Shape([[-0.07, 0], [0.07, 0], [WIDE * 0.52, 0.46], [WIDE * 0.52, 0.56], [-WIDE * 0.52, 0.56], [-WIDE * 0.52, 0.46]].map(([x, y]) => new T.Vector2(x, y)))
  head(new T.ExtrudeGeometry(plate, { depth: 0.045, bevelEnabled: false }).translate(0, 0, -0.022), sun)
  for (let k = -7; k <= 7; k++) {
    const [x, from, to] = [k / 7, 0.54, HEAD - 0.07 * (k / 7) ** 2]
    const [near, far] = [x * WIDE * 0.5, x * WIDE]
    const long = Math.hypot(far - near, to - from)
    head(new T.BoxGeometry(0.038, long, 0.022).rotateZ(-Math.atan2(far - near, to - from)).translate((near + far) / 2, (from + to) / 2, 0), sun)
    head(new T.BoxGeometry(0.038, 0.024, 0.15).translate(far, to, -0.065), sun)
  }
  head(new T.BoxGeometry(WIDE * 1.52, 0.05, 0.036).translate(0, 0.87, 0), shade)
}
const buildRake = (faces: T.Material, lines: T.Material, border: T.Material, bend?: number) => { const m = new Metal(); teeth(m, bend); return rimmed(m.into(new T.Group(), faces, lines), border) }
const all = (o: Record<'carry' | 'reach' | 'pull', { at: V3; to: V3; from: V3 }>) => ({ carry: posed(o.carry), reach: posed(o.reach), pull: posed(o.pull) })
/** As one sees it, at half its size: the hands low, and the handle down from there to the grass. */
const MINE = all({
  carry: { at: [0.29, -0.07, -0.92], to: [-0.31, -0.48, -0.82], from: [0, 1, 0] },
  reach: { at: [0.25, -0.09, -1.12], to: [-0.28, -0.44, -0.85], from: [0, 1, 0] },
  pull: { at: [0.32, -0.05, -0.8], to: [-0.34, -0.56, -0.75], from: [0, 1, 0] },
})
/** And as the others do: the arms hang down to it, one hand at the belt and one below, and the teeth never leave the ground for long. */
const THEIRS = all({
  carry: { at: [0.5, -0.62, -0.72], to: [-0.2, -0.82, -0.54], from: [0, 0.6, -0.8] },
  reach: { at: [0.44, -0.7, -0.9], to: [-0.18, -0.76, -0.63], from: [0, 0.6, -0.8] },
  pull: { at: [0.56, -0.54, -0.6], to: [-0.24, -0.86, -0.45], from: [0, 0.6, -0.8] },
})
/** Seconds to reach out, to pull, and to come back up. */
const [OUT, PULL, BACK] = [0.18, 0.34, 0.3]
function poseOf(by: typeof MINE, since: number | null) {
  if (since === null) return mixed(by.carry, by.carry, 0)
  if (since < OUT) return mixed(by.carry, by.reach, ease(since / OUT))
  if (since < OUT + PULL) return mixed(by.reach, by.pull, ease((since - OUT) / PULL))
  return mixed(by.pull, by.carry, ease(Math.min(1, (since - OUT - PULL) / BACK)))
}

type Stand = { yaw: number; eyes: T.Camera; /** Oneself, as seen from outside, and nothing for whoever isn't. */ who: Person | null; moving: number }
/** pulled: the teeth have gone through whatever is there. */
export function startRake(pulled: () => void) {
  const [faces, lines] = [still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.9))]
  const border = still(rimInk())
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  /** The one that others see, and one's own, whose head hangs lower: from right behind it, one would see nothing but its edge. */
  const both: (T.Object3D | null)[] = [null, null]
  let it: T.Object3D | null = null
  let hands: ReturnType<typeof handsOf> | null = null
  let by: Person | null = null
  let [since, hit, down, up, stride, time]: [number | null, boolean, boolean, number, number, number] = [null, false, false, 0, 0, 0]
  const drop = (o: T.Object3D) => { o.removeFromParent(); o.traverse((k) => { if (k instanceof T.Mesh || k instanceof T.LineSegments) k.geometry.dispose() }) }
  const letGo = () => { by?.carry(null); by = null; it?.removeFromParent(); hands?.root.removeFromParent() }
  return {
    /** The button, down or up: it goes on for as long as it is held. Says whether it was for the rake. */
    press(on: boolean): boolean {
      if (tools().hand !== 'rake') return false
      down = on
      if (on && since === null) [since, hit] = [0, false]
      return true
    },
    full: () => !!it?.parent,
    /** shown: whether one's hands are free for it. mine: whether one still has it. */
    tick(seconds: number, shown: boolean, mine: boolean, scene: T.Object3D, a: Stand) {
      if (tools().hand === 'rake' && !mine) take('hands')
      if (!shown || tools().hand !== 'rake') {
        if (it?.parent) letGo()
        ;[since, down, up] = [null, false, 0]
        return
      }
      time += seconds
      if (since !== null) {
        since += seconds
        if (!hit && since >= OUT + PULL * 0.55) { hit = true; pulled() }
        // the next stroke starts from where this one ends
        if (since > OUT + PULL && down) [since, hit] = [0, false]
        else if (since > OUT + PULL + BACK) since = null
      }
      const own = a.who ? 0 : 1
      if (it && it !== both[own]) it.removeFromParent()
      it = both[own] ??= buildRake(faces, lines, border, own ? 0.75 : undefined)
      up = calm.matches ? 1 : Math.min(1, up + seconds / 0.3)
      if (a.who) {
        hands?.root.removeFromParent()
        by = a.who
        it.scale.setScalar(1)
        a.who.carry(it, 'two')
        const p = poseOf(THEIRS, since)
        return a.who.wield(p.at, p.q, REACH, true)
      }
      if (by) by.carry(null), (by = null)
      const look = me()?.looks
      if (!hands || (look && hands.of !== JSON.stringify([look.skin, look.top, look.topColor]))) { if (hands) drop(hands.root); hands = handsOf(faces, lines, FAR, ELBOWS) }
      stride += Math.min(a.moving, 15) * 0.62 * seconds
      const walks = calm.matches ? 0 : Math.min(1, a.moving / 9)
      const near = Math.max(0.3, Math.min(1, innerWidth / innerHeight / 1.4))
      const p = poseOf(MINE, since)
      p.at.x = p.at.x * near ** 0.6 + Math.sin(stride) * 0.014 * walks
      p.at.y += (calm.matches ? 0 : Math.sin(time * 1.6) * 0.004) - Math.abs(Math.cos(stride)) * 0.022 * walks - (1 - ease(up)) * 0.5 - (1 - near) * 0.2
      p.at.z -= (1 - near) * 0.45
      hands.tick(p.at, p.q)
      const q = a.eyes.quaternion
      for (const o of [it, hands.root]) {
        if (o.parent !== scene) scene.add(o)
        o.position.copy(p.at).applyQuaternion(q).add(a.eyes.position)
        o.quaternion.copy(q).multiply(p.q)
        o.scale.setScalar(0.5)
      }
    },
    dispose() { letGo(); for (const o of both) if (o) drop(o); if (hands) drop(hands.root); for (const m of [faces, lines, border]) m.dispose() },
  }
}
