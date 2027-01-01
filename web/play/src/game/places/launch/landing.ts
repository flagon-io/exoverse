/**
 * The last mile of the ride, over the real ground of the moon: the same cabin with the same people in it comes down on the pad of the crew's own site. Then
 * somebody climbs out backwards, as everybody has to. How it comes down is in rules/space/launch.ts.
 */
import * as T from 'three'
import { descent, dusty, type Flight, fly, LANDING, lasts, moonFar, outside, push, shakes, stays, TENTS } from '@/rules/space/launch'
import { still } from '@/scene/earth/land'
import { Kit } from '@/scene/earth/landmarks'
import { meshOf, pen } from '@/engine/paint/solid'
import { type Land, scrap } from '@/scene/space/surface'
import { crate, type buildCabin } from './cabin'
import type { buildSeat, Hears, Look, Riding } from './ride'
import { landerOutside } from './site'

const { sin, cos, PI, min, max, atan2 } = Math
const ease = (k: number) => { const v = max(0, min(1, k)); return v * v * (3 - 2 * v) }
/** What comes along from the ride: nobody gets up in between. */
export type Seated = { cabin: ReturnType<typeof buildCabin>; seat: ReturnType<typeof buildSeat>; flight: Flight; look: Look }
/** At which angle the hatch is, from the right around over the front. */
export const HATCHED = PI - 0.3
/** How long it takes to get to the hatch, down the ladder, and around. */
const [REACHES, CLIMBS, TURNS] = [1.5, 3.2, 1.1]
const PUFFS = 90

/** What of it one sees from outside, and the dust: made before it is needed. */
export function landerParts() {
  const k = new Kit()
  landerOutside(k, LANDING.legs)
  const paints = [still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.8))] as const
  const hull = new T.Group().add(...meshOf(k.s.arrays(), paints[0], paints[1]))
  hull.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true })
  hull.visible = false
  const box = crate()
  box.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true })
  box.visible = false
  const dust = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), still(new T.MeshLambertMaterial({ color: '#d8d3ce' })), PUFFS)
  dust.frustumCulled = false
  dust.visible = false
  const root = new T.Group().add(hull, box, dust)
  return { root, hull, box, dust, dispose() { root.removeFromParent(); for (const o of [hull, box]) { o.removeFromParent(); scrap(o) } dust.removeFromParent(); dust.geometry.dispose(); dust.material.dispose(); dust.dispose(); for (const p of paints) p.dispose() } }
}
export function startLanding({ scene, land, from, parts, sound, sun, down }: { scene: T.Scene; land: Pick<Land, 'height'>; from: Seated; parts: ReturnType<typeof landerParts>; sound: Hears; /** Where the light comes from. */ sun: T.Vector3; /** It stands. */ down: () => void }) {
  const { cabin, seat, flight: f } = from
  const root = new T.Group()
  root.rotation.order = 'YXZ'
  scene.add(root.add(cabin.root))
  const { hull, box, dust } = parts
  parts.root.removeFromParent()
  root.add(hull)
  box.removeFromParent()
  box.visible = true
  const base = land.height(LANDING.x, LANDING.z)
  /** Away from the tents, along the ground: that is where it comes from. */
  const back = (() => { const w = cabin.out.clone().applyAxisAngle(new T.Vector3(0, 1, 0), LANDING.yaw); return new T.Vector3(-w.x, 0, -w.z).normalize() })()
  /** What it leans over: the window looks up at first, and sees the ground come up from below. */
  const axis = new T.Vector3(-cabin.out.z, 0, cabin.out.x).normalize()
  scene.add(dust)
  const [m4, eyes, local, upright, tilt, light] = [new T.Matrix4(), new T.Vector3(), new T.Vector3(), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), LANDING.yaw), new T.Quaternion(), new T.Vector3()]
  let [time, told, presses, thud, called, stood] = [0, 0, 0, 0, '', false]
  /** Seconds since somebody has got up, or nothing while they sit. */
  let out: number | null = null
  let steps = 0
  let left = false
  /** Which way one looked, and how wide, for as long as one sees it from outside. */
  let seen: { yaw: number; pitch: number; fov: number } | null = null
  const turnTo = new T.Quaternion()
  const free = new T.Quaternion()
  const start = new T.Vector3()
  /** Something in the frame of the cabin, at the angle of the hatch, so far from the middle. */
  const atHatch = (r: number, y: number) => local.set(cos(HATCHED) * r, y, sin(HATCHED) * r)
  /** Looking at the hatch from inside, and at it from the ladder. */
  const [inward, outward] = [atan2(-cos(HATCHED), -sin(HATCHED)), atan2(cos(HATCHED), sin(HATCHED))]
  const foot = () => { const v = atHatch(14, -LANDING.legs).clone().applyQuaternion(upright); return { x: LANDING.x + v.x, z: LANDING.z + v.z } }
  /** From the foot of the ladder to the tents. */
  const facing = (() => { const p = foot(); return atan2(p.x - TENTS.x, p.z - TENTS.z) })()
  let eyes_: T.PerspectiveCamera | null = null
  return {
    root,
    /** Whether one is still in it. */
    holds: () => !left,
    press() { presses++ },
    /** Where one stands once one is out, and which way one looks. */
    foot: () => ({ ...foot(), yaw: facing }),
    where: () => root.position,
    tick(camera: T.PerspectiveCamera, seconds: number, i: Omit<Riding, 'presses'>, tall: number) {
      eyes_ = camera
      const real = i.halt ? 0 : seconds
      time += real
      const now = real > 0 ? fly(f, real) : null
      if (now === 'dust') { thud = 1; sound.thump(16); sound.clang(12) }
      if (now === 'landed' && !stood) { stood = true; down() }
      thud = max(0, thud - real * 1.4)
      const k_ = f.phase === 'down' ? f.t / lasts(f)! : 1
      const d = descent(k_)
      root.position.set(LANDING.x + back.x * d.side, 0, LANDING.z + back.z * d.side)
      root.position.y = base + d.high + (thud ? -0.35 * sin(thud * PI) : 0)
      root.quaternion.copy(upright).multiply(tilt.setFromAxisAngle(axis, d.lean))
      root.updateMatrixWorld()

      // ---------- dust, which flies straight as there is no air to hold it up ----------
      const much = dusty(f)
      dust.visible = much > 0.01
      if (dust.visible) {
        for (let n = 0; n < PUFFS; n++) {
          const go = (time * (0.5 + 0.35 * ((n * 7) % 5) / 5) + n * 0.618) % 1
          const a = n * 2.399
          const r = 7 + 130 * go
          const [x, z] = [LANDING.x + cos(a) * r, LANDING.z + sin(a) * r]
          const s = (0.7 + 3.4 * go) * much * (1 - go ** 4)
          dust.setMatrixAt(n, m4.makeRotationY(-a).scale(light.set(s * 2.4, s * 0.8, s)).setPosition(x, land.height(x, z) + 0.4 + 5 * go * (1 - go) * (n % 3), z))
        }
        dust.instanceMatrix.needsUpdate = true
      }

      // ---------- getting out ----------
      const cut = outside(f)
      if (seen) i.look.yaw = seen.yaw, i.look.pitch = seen.pitch
      if (out === null && real > 0) seat.lead(f, i.look, real)
      if (cut && !seen) { seen = { ...i.look, fov: camera.fov }; camera.fov = 50; camera.updateProjectionMatrix() }
      if (!cut && seen) { camera.fov = seen.fov; seen = null; camera.updateProjectionMatrix() }
      if (seen) seen.yaw = i.look.yaw, seen.pitch = i.look.pitch
      if (out === null) cabin.root.visible = !seen, hull.visible = !!seen
      if (out === null && f.phase === 'landed' && !i.halt && (presses || f.t > stays(f))) { out = 0; start.copy(seat.eyes); sound.click(); sound.tock(0.7) }
      presses = 0
      const shake = shakes(f) + thud
      if (out === null) {
        light.copy(sun).applyQuaternion(tilt.copy(root.quaternion).invert())
        seat.tick(f, max(real, 0.0001), { look: i.look, move: [0, 0, 0], shake, calm: i.calm, flash: push(f) * 0.12, sun: light, moon: f.phase === 'down' ? d.high - LANDING.legs : moonFar(f) * 0 })
        camera.position.copy(root.localToWorld(eyes.copy(seat.eyes)))
        seat.turn(camera, i.look, i.calm ? 0 : shake, f)
        camera.quaternion.premultiply(root.quaternion)
        if (cut) {
          // from the side that nobody has seen anything of yet: what lies down there is behind the eye
          const k = i.calm ? 0.5 : cut.t / cut.takes
          eyes.copy(back).multiplyScalar(-40 + 6 * k).addScaledVector(light.set(-back.z, 0, back.x), (sun.x * -back.z + sun.z * back.x < 0 ? -1 : 1) * (46 - 8 * k))
          camera.position.copy(root.position).add(eyes); camera.position.y += 17 - 9 * k
          camera.lookAt(root.position.x, root.position.y - 1, root.position.z)
        }
      } else {
        const was = out
        out += real
        if (was < 0.95 && out >= 0.95) sound.clang(10)
        const inside = out < REACHES
        cabin.root.visible = inside
        if (hull.visible === inside) {
          hull.visible = !inside
          // the crate is out first, as always
          if (!inside && !box.parent) { atHatch(16.5, 0); const v = local.clone().add(new T.Vector3(-3.4, 0, 6)).applyQuaternion(upright); const [x, z] = [LANDING.x + v.x, LANDING.z + v.z]; box.position.set(x, land.height(x, z), z); box.rotation.y = 0.7; scene.add(box) }
        }
        if (inside) {
          cabin.tick(f, max(real, 0.0001), { me: seat.eyes })
          const go = ease(out / (REACHES - 0.15))
          eyes.copy(start).lerp(atHatch(5.2, 4.3), go)
          turnTo.setFromEuler(new T.Euler(-0.12, inward + PI, 0, 'YXZ'))
          free.setFromEuler(new T.Euler(i.look.pitch, i.look.yaw, 0, 'YXZ'))
          camera.quaternion.copy(free).slerp(turnTo, ease(out / 0.8)).premultiply(root.quaternion)
          camera.position.copy(root.localToWorld(eyes))
        } else {
          const t = out - REACHES
          const go = min(1, t / CLIMBS)
          // one rung after the other
          const rung = (go * 8 + 0.35 * sin(go * 8 * PI * 2) / PI) / 8
          const n = Math.floor(go * 8)
          if (n !== steps) { steps = n; sound.tock(0.5); if (n === 8) sound.thump(5) }
          eyes.copy(atHatch(11.3 + 2.7 * go, 4.6 + (tall - LANDING.legs - 4.6) * rung))
          camera.position.copy(root.localToWorld(eyes))
          if (go === 1) { const p = foot(); camera.position.y = land.height(p.x, p.z) + tall }
          const spin = ease((t - CLIMBS) / TURNS)
          turnTo.setFromEuler(new T.Euler(-0.22, outward + PI + LANDING.yaw, 0, 'YXZ'))
          free.setFromEuler(new T.Euler(0, facing, 0, 'YXZ'))
          camera.quaternion.copy(turnTo).slerp(free, spin)
          if (t > CLIMBS + TURNS) { left = true; dust.visible = false; sound.rocket(null) }
        }
      }
      camera.updateMatrixWorld()

      // ---------- what one hears, and reads ----------
      if (left) return
      sound.rocket(i.halt || out !== null || seen ? null : { push: push(f) * 0.4, inside: true, air: 0, hum: 0.35 })
      if ((told -= seconds) < 0) {
        told = 0.1
        if (seat.says(f, f.phase === 'landed' && out === null ? 'E: climb out' : '') && out === null) { const who = `${f.phase} ${Math.floor(f.t)}`; if (who !== called) called = who, sound.mumble(false) }
      }
    },
    dispose() {
      sound.rocket(null)
      if (seen && eyes_) { eyes_.fov = seen.fov; eyes_.updateProjectionMatrix() }
      cabin.dispose()
      parts.dispose()
      root.removeFromParent(); scrap(root)
    },
  }
}
export type Lander = ReturnType<typeof startLanding>
