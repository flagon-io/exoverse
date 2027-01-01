/** A golf club, for whoever owns one: two hands around it, a swing that is as hard as one holds it long, and balls that go as far as the place lets them. */
import * as T from 'three'
import { airOn, bounce, fly, off, powerOf, yards } from '@/rules/play/golf'
import { PLAIN } from '@/rules/people/looks'
import type { V3 } from '@/rules/space/planets'
import { deep, worm } from '@/engine/paint/clay'
import { buildClub, DOWN, ease, MINE, OTHER, poseOf, REST, STAY, THEIRS, THROUGH } from '@/scene/things/club'
import { note, setHud } from '@/state/game'
import { clench, holds, WRIST, wrap } from '@/scene/things/guns/clench'
import { c, Metal } from '@/scene/things/guns/kit'
import { heard } from '@/engine/sound/golfsound'
import { still } from '@/scene/earth/land'
import { me } from '@/state/me'
import type { Person } from '@/scene/people/person'
import { purse, setPurse } from '@/state/purse'
import { pen } from '@/engine/paint/solid'
import type { Sound } from '@/engine/sound/sound'
import { borrow, tools } from './tools'

/** One's own two hands on it, and each arm down to where nobody sees where it ends. */
const UP = new T.Vector3(0, 1, 0)
/** other: where the left hand is. elbows: where the arms come from, right and left, for a long handle: then each hand goes on where its arm ends, and doesn't clench it, as on a club. */
export function handsOf(faces: T.Material, lines: T.Material, other: V3 = OTHER, elbows?: [V3, V3]) {
  const looks = me()?.looks ?? PLAIN
  const skin = c(looks.skin)
  const long = ['hoodie', 'coat', 'jacket'].includes(looks.top)
  const cloth = c(({ coat: '#f4f1e8', jacket: '#f6f1e6' } as Record<string, string>)[looks.top] ?? looks.topColor)
  const grips = new Metal()
  if (!elbows) clench((g) => grips.add(g, skin), 1), clench((g) => grips.add(g, skin), -1, other)
  const fists = elbows?.map((_, i) => { const m = new Metal(); wrap((g) => m.add(g, skin), i ? -1 : 1); return m.into(new T.Group(), faces, lines) }) ?? []
  /** Along z, one foot long, and as long as it has to be from there. */
  const limb = () => {
    const m = new Metal()
    const on = (from: number, to: number, thick: number[], color: T.Color) => m.add(worm(thick.map((_, i): V3 => [0, 0, from + ((to - from) * i) / (thick.length - 1)]), thick, { sides: 14 }), color)
    on(0, 1, [0.064, 0.074, 0.09, 0.1], skin)
    if (long) on(0.18, 1, [0.105, 0.12, 0.135, 0.15], cloth), on(0.13, 0.24, [0.118, 0.128, 0.126], deep(cloth, 0.86))
    else on(0.8, 1.05, [0.13, 0.14, 0.15], cloth)
    return m.into(new T.Group(), faces, lines)
  }
  const [both, arms] = [grips.into(new T.Group(), faces, lines), [limb(), limb()]]
  return {
    of: JSON.stringify([looks.skin, looks.top, looks.topColor]), root: new T.Group().add(both, ...fists, ...arms),
    /** q: how the club is turned. The arms come from the same two spots below the picture, whatever it does. */
    tick(at: T.Vector3, q: T.Quaternion) {
      const back = q.clone().invert()
      arms.forEach((o, i) => {
        const k = i ? -1 : 1
        const wrist = new T.Vector3(k * WRIST[0], WRIST[1], WRIST[2])
        if (i) wrist.y += other[1]
        const from = (elbows ? new T.Vector3(...elbows[i]) : new T.Vector3(i ? -0.42 : 0.5, -0.92, 0.42)).sub(at).multiplyScalar(2).applyQuaternion(back)
        if (elbows) {
          const mid = i ? new T.Vector3(...other) : new T.Vector3()
          const it = holds(k, UP, from.clone().sub(mid))
          fists[i].position.copy(mid)
          fists[i].quaternion.copy(it.turn)
          wrist.copy(mid).add(it.wrist)
        }
        o.position.copy(wrist)
        const way = from.sub(wrist)
        o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), way.clone().normalize())
        o.scale.set(1, 1, way.length())
      })
    },
  }
}
const drop = (o: T.Object3D) => { o.removeFromParent(); o.traverse((k) => { if (k instanceof T.Mesh || k instanceof T.LineSegments || k instanceof T.Line) k.geometry.dispose() }) }

/** Where somebody plays. floor: what is under a spot. wall: whether something is in the way there. up: how much higher than it is something is drawn. */
export type Links = { scene: T.Object3D; /** What it goes by, for one's best. */ id: string; name: string; pull: number; sky: boolean; floor: (x: number, z: number, y: number) => number; wall?: (x: number, y: number, z: number) => boolean; up?: (x: number, z: number) => number; /** Why nobody swings anything here. */ no?: string | null; /** What came of it, in feet. */ far?: (feet: number) => void }
type Stand = { x: number; y: number; z: number; yaw: number; pitch: number; /** The camera, for whoever looks out of their own eyes. */ eyes: T.Camera; /** Oneself, as seen from outside, and nothing for whoever isn't. */ who: Person | null; moving: number }
type Ball = { o: T.Mesh; trail: T.Line; p: V3; v: V3; from: V3; time: number; mark: number; /** Seconds in a corner that lets nothing out. */ stuck: number; /** What it has been heard to do. */ ears: { last: number; many: number } }
const TAIL = 48

export function startGolf(sound: Pick<Sound, 'golf'>) {
  const [faces, lines] = [still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.9))]
  const white = still(new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#8a8a8a' }))
  const chalk = still(new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }))
  const round = new T.IcosahedronGeometry(0.17, 2)
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let club: { o: T.Object3D; old: boolean } | null = null
  let hands: ReturnType<typeof handsOf> | null = null
  let by: Person | null = null
  let [held, power, since, hit, up, stride, time]: [number | null, number, number | null, boolean, number, number, number] = [null, 0, null, false, 0, 0, 0]
  let balls: Ball[] = []
  /** The one that lies there to be hit. */
  const tee = new T.Mesh(round, white)
  tee.castShadow = true
  const letGo = () => { by?.carry(null); by = null; club?.o.removeFromParent(); hands?.root.removeFromParent(); tee.removeFromParent() }
  const ready = () => since === null || since > DOWN + THROUGH + STAY * 0.5
  const away = (b: Ball) => { b.o.removeFromParent(); b.trail.removeFromParent(); b.trail.geometry.dispose() }
  /** Where a ball lies for whoever is about to hit it. */
  const spot = (a: { x: number; z: number; yaw: number }): [number, number] => [a.x - Math.sin(a.yaw) * 2.7, a.z - Math.cos(a.yaw) * 2.7]
  function strike(on: Links, a: Stand) {
    const [x, z] = spot(a)
    const p: V3 = [x, on.floor(x, z, a.y + 1) + 0.17, z]
    const trail = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(TAIL * 3), 3)), chalk)
    trail.frustumCulled = false
    const b: Ball = { o: new T.Mesh(round, white), trail, p, v: off(a.yaw, a.pitch, power), from: [...p], time: 0, mark: 0, stuck: 0, ears: { last: -1, many: 0 } }
    for (let i = 0; i < TAIL; i++) (trail.geometry.getAttribute('position') as T.BufferAttribute).setXYZ(i, p[0], p[1] + (on.up?.(x, z) ?? 0), p[2])
    b.o.castShadow = true
    on.scene.add(b.o, trail)
    balls.push(b)
    if (balls.length > 10) away(balls.shift()!)
    sound.golf('club', power)
  }
  /** Lies still, or is gone. */
  function told(b: Ball, on: Links) {
    b.time = NaN
    b.trail.removeFromParent()
    const feet = Math.hypot(b.p[0] - b.from[0], b.p[2] - b.from[2])
    on.far?.(feet)
    const [key, best] = [`golf ${on.id}`, purse().best]
    const more = feet > (best[key] ?? 0)
    note(`${yards(feet)}${more && best[key] ? `. Your best on ${on.name}` : ''}`, 'golf')
    if (more) setPurse({ best: { ...best, [key]: Math.round(feet) } })
  }
  return {
    /** The button, down or up. Says whether it was for the club. */
    press(on: boolean, no?: string | null): boolean {
      if (tools().hand !== 'club') return false
      if (on) { if (!ready()) return true; if (no) return note(no, 'golf'), true; [held, since] = [0, null] }
      else if (held !== null) { [power, held, since, hit] = [powerOf(held), null, 0, false] }
      return true
    },
    /** Never mind. */
    cancel() { held = null },
    /** Whether it is in somebody's hands. */
    full: () => !!club?.o.parent,
    /** Whether a ball lies in front of one, or is on its way. */
    busy: () => held !== null || since !== null,
    /** shown: whether it is in one's hands, and one's hands are free. */
    tick(seconds: number, shown: boolean, on: Links, a: Stand) {
      time += seconds
      for (const b of balls) {
        if (Number.isNaN(b.time)) continue
        b.time += seconds
        const many = Math.max(1, Math.ceil(seconds / 0.02))
        for (let i = 0; i < many; i++) {
          const t = seconds / many
          b.v = fly(b.v, on.pull, airOn(on.id, on.sky), t)
          const next = b.p.map((n, j) => n + b.v[j] * t) as V3
          // a roof is something to land on, and not a wall
          const floor = on.floor(next[0], next[2], b.p[1]) + 0.17
          const lands = next[1] <= floor && floor <= b.p[1] + 0.6
          if (!lands && on.wall?.(next[0], next[1], next[2])) { const hard = Math.hypot(...b.v); if (heard(b.ears, b.time, hard)) sound.golf('wall', hard / 90); b.v = [b.v[0] * -0.35, b.v[1] * 0.5, b.v[2] * -0.35]; if (Math.hypot(b.v[0], b.v[2]) < 2 && (b.stuck += t) > 1) { told(b, on); break } continue }
          b.p = next
          if (b.p[1] > floor && b.time < 90) continue
          if (b.p[1] < floor) b.p[1] = floor
          if (heard(b.ears, b.time, -b.v[1])) sound.golf('land', -b.v[1] / 60)
          const v = b.time < 90 ? bounce(b.v) : null
          if (!v) { told(b, on); break }
          b.v = v
        }
        const lifted = on.up?.(b.p[0], b.p[2]) ?? 0
        b.o.position.set(b.p[0], b.p[1] + lifted, b.p[2])
        // far away it is still something to see
        b.o.scale.setScalar(Math.max(1, Math.min(9, b.o.position.distanceTo(a.eyes.position) / 70)))
        if ((b.mark += seconds) > 0.05) {
          b.mark = 0
          const at = b.trail.geometry.getAttribute('position') as T.BufferAttribute
          ;(at.array as Float32Array).copyWithin(3, 0, (TAIL - 1) * 3)
          at.setXYZ(0, b.o.position.x, b.o.position.y, b.o.position.z)
          at.needsUpdate = true
        }
      }
      if (!shown || tools().hand !== 'club') {
        if (club?.o.parent || tee.parent) letGo()
        ;[held, since, up] = [null, null, 0]
        return
      }
      if (held !== null) held += seconds
      if (since !== null) {
        since += seconds
        if (!hit && since >= DOWN) { hit = true; strike(on, a) }
        if (since > DOWN + THROUGH + STAY + REST) since = null
      }
      setHud({ cut: held === null ? null : powerOf(held) })
      const lent = tools().lent
      if (club?.old !== lent) { if (club) letGo(), drop(club.o); club = { o: buildClub(faces, lines, lent), old: lent } }
      up = calm.matches ? 1 : Math.min(1, up + seconds / 0.3)
      const back = held !== null ? Math.min(1, held / 0.3) * (0.35 + 0.65 * powerOf(held)) : power
      const [x, z] = spot(a)
      if (held !== null || (since !== null && !hit)) {
        if (tee.parent !== on.scene) on.scene.add(tee)
        tee.position.set(x, on.floor(x, z, a.y + 1) + 0.17 + (on.up?.(x, z) ?? 0), z)
      } else tee.removeFromParent()
      if (a.who) {
        hands?.root.removeFromParent()
        by = a.who
        a.who.carry(club.o, 'two')
        const p = poseOf(THEIRS, held === null && since === null ? 0 : back, since)
        a.who.wield(p.at, p.q, OTHER)
        return
      }
      if (by) by.carry(null), (by = null)
      const look = me()?.looks ?? PLAIN
      if (hands?.of !== JSON.stringify([look.skin, look.top, look.topColor])) { if (hands) drop(hands.root); hands = handsOf(faces, lines) }
      stride += Math.min(a.moving, 15) * 0.62 * seconds
      const walks = calm.matches ? 0 : Math.min(1, a.moving / 9)
      const p = poseOf(MINE, held === null && since === null ? 0 : back, since)
      const near = Math.max(0.3, Math.min(1, innerWidth / innerHeight / 1.4))
      p.at.x = p.at.x * near ** 0.6 + Math.sin(stride) * 0.014 * walks
      p.at.y += (calm.matches ? 0 : Math.sin(time * 1.6) * 0.004) - Math.abs(Math.cos(stride)) * 0.022 * walks - (1 - ease(up)) * 0.5 - (1 - near) * 0.2
      p.at.z -= (1 - near) * 0.45
      hands!.tick(p.at, p.q)
      const q = a.eyes.quaternion
      for (const o of [club.o, hands!.root]) {
        if (o.parent !== on.scene) on.scene.add(o)
        o.position.copy(p.at).applyQuaternion(q).add(a.eyes.position)
        o.quaternion.copy(q).multiply(p.q)
        o.scale.setScalar(0.5)
      }
    },
    /** The land has moved under everything. */
    shift(x: number, z: number) { for (const b of balls) for (const q of [b.p, b.from]) (q[0] -= x), (q[2] -= z) },
    /** Somewhere else: what lies here stays here. */
    clear() { letGo(); for (const b of balls) away(b); balls = []; [held, since, up] = [null, null, 0] },
    dispose() { this.clear(); if (club) drop(club.o); if (hands) drop(hands.root); for (const m of [faces, lines, white, chalk, round]) m.dispose() },
  }
}
export type Golf = ReturnType<typeof startGolf>

/** The old one, where it was left, for whoever wants to know how that felt. It stays there. */
export function startOldClub(root: T.Object3D, height: (x: number, z: number) => number, [x, z]: [number, number], sound: Pick<Sound, 'click'>) {
  const [faces, lines] = [still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.9))]
  const it = buildClub(faces, lines, true)
  // its grip on a stone, its head in the dust
  const stone = new T.Mesh(new T.IcosahedronGeometry(0.62, 1).scale(1.2, 0.8, 1).toNonIndexed(), faces)
  stone.geometry.computeVertexNormals()
  stone.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(stone.geometry.getAttribute('position').count * 3).fill(0.52), 3))
  stone.position.set(x, height(x, z) + 0.15, z)
  const dir = new T.Vector3(0.93, -0.2, 0.3).normalize()
  it.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir)
  it.position.set(x, height(x, z) + 0.72, z)
  root.add(stone, it)
  let near = false
  return {
    tick(mx: number, mz: number, afoot: boolean) { near = afoot && Math.hypot(mx - x, mz - z) < 7; it.visible = !tools().lent },
    hint: () => (!near ? null : tools().lent ? 'E: put the club back' : 'E: borrow the old club. He left it here in 1971'),
    use() {
      if (!near) return false
      const lent = !tools().lent
      borrow(lent)
      sound.click()
      if (lent) note('A handle for scooping dust, with a six iron on the end. Hold the button to swing back, and let go', 'golf')
      return true
    },
    dispose() { borrow(false); for (const o of [stone, it]) drop(o); faces.dispose(); lines.dispose() },
  }
}
