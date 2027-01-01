/** Things that fly when something hits them, and the ball. */
import * as T from 'three'
import { type Car, degreesOf } from '@/rules/play/drive'
import type { Prop, PropKind } from '@/rules/earth/fun'
import { rect, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { push, support } from '@/rules/play/walk'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import type { Solid } from '@/engine/paint/solid'
import { startStakes } from '@/scene/earth/stakes'

const NEAR = 480 // feet, for drawing them
const BACK = 60 // seconds until something stands again, if nobody looks
const SIZE: Record<PropKind, { r: number; high: number; bounce: number; slip: number }> = {
  mailbox: { r: 0.5, high: 3.6, bounce: 0.35, slip: 5 },
  bin: { r: 1.1, high: 3.4, bounce: 0.4, slip: 4 },
  cone: { r: 0.6, high: 2.2, bounce: 0.45, slip: 6 },
  hydrant: { r: 0.6, high: 2.4, bounce: 0.3, slip: 7 },
  ball: { r: 0.62, high: 1.24, bounce: 0.72, slip: 0.9 },
}
export const FRONT = (s: Solid, tone: (k: number) => T.Color) => s.prism(rect(-0.34, 0.77, 0.68, 0.06), 2.76, 3.54, tone(0.12))
export const DRAW: Record<PropKind, (s: Solid, tone: (k: number) => T.Color) => void> = {
  mailbox(s, tone) {
    s.prism(rect(-0.15, -0.15, 0.3, 0.3), 0, 2.7, tone(0.25))
    // a box one can look into: the front is a thing of its own
    for (const [u, w, from, to] of [[-0.4, 0.8, 2.7, 2.76], [-0.4, 0.8, 3.54, 3.6], [-0.4, 0.06, 2.76, 3.54], [0.34, 0.06, 2.76, 3.54]]) s.prism(rect(u, -0.85, w, 1.7), from, to, tone(0.08))
    s.prism(rect(-0.34, -0.85, 0.68, 0.06), 2.76, 3.54, tone(0.35))
    s.line([0.42, 3.5, -0.3], [0.42, 4, -0.3], [0.42, 4, 0.1], [0.42, 3.8, 0.1], [0.42, 3.8, -0.3])
  },
  bin(s, tone) {
    s.add(new T.CylinderGeometry(1.25, 0.95, 3, 4).rotateY(Math.PI / 4).translate(0, 1.6, 0), tone(0.22), 30)
    s.prism(rect(-1, -1.05, 2, 2.1), 3.1, 3.4, tone(0.4))
  },
  cone(s, tone) {
    s.prism(rect(-0.65, -0.65, 1.3, 1.3), 0, 0.14, tone(0.3))
    s.add(new T.CylinderGeometry(0.1, 0.48, 2.1, 12).translate(0, 1.15, 0), tone(0.02), 40)
    s.add(new T.CylinderGeometry(0.26, 0.36, 0.5, 12, 1, true).translate(0, 1.25, 0), tone(0.4), 40)
  },
  hydrant(s, tone) {
    s.add(new T.CylinderGeometry(0.36, 0.42, 1.8, 10).translate(0, 0.9, 0), tone(0.28), 40)
    s.add(new T.SphereGeometry(0.38, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.8, 0), tone(0.36), 60)
    s.add(new T.CylinderGeometry(0.17, 0.17, 1.25, 8).rotateZ(Math.PI / 2).translate(0, 1.25, 0), tone(0.4), 40)
  },
  ball(s, tone) {
    s.add(new T.IcosahedronGeometry(0.62, 2).translate(0, 0.62, 0), tone(0.03), 180)
    for (const a of [0, 1, 2]) {
      const ring = Array.from({ length: 25 }, (_, i): [number, number, number] => {
        const v = new T.Vector3(Math.cos((i / 12) * Math.PI) * 0.63, Math.sin((i / 12) * Math.PI) * 0.63, 0).applyEuler(new T.Euler(a === 1 ? Math.PI / 2 : 0, a === 2 ? Math.PI / 2 : 0, 0))
        return [v.x, v.y + 0.62, v.z]
      })
      s.line(...ring)
    }
  },
}
type Body = { kind: PropKind; x: number; y: number; z: number; vx: number; vy: number; vz: number; spin: T.Vector3; turn: T.Quaternion; rest: number; time: number }
type Shown = { o: T.Group; kind: PropKind }
export type Knock = { kind: PropKind; force: number }
export type Who = { x: number; y: number; z: number; vx: number; vz: number; car: Car | null }

export function startToys(root: T.Object3D, hood: Neighborhood, metric: () => boolean, own: () => { x: number; z: number } | null) {
  const stakes = startStakes(root, hood, metric)
  const free: Shown[] = []
  const standing = new Map<string, { p: Prop; x: number; z: number; name: string; s: Shown }>()
  const down = new Map<string, Body & { s: Shown; name: string }>()
  const geysers: { x: number; z: number; time: number }[] = []
  let look = 0
  let time = 0
  const ball: Body & { o: T.Group; /** Whether it is worth running after. */ thrown: boolean } = { kind: 'ball', x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, spin: new T.Vector3(), turn: new T.Quaternion(), rest: 0, time: 0, thrown: false, o: hood.thing('ball', DRAW.ball) }
  root.add(ball.o)
  // water, as short strokes that rise and fall
  const drops = 160
  const water = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(drops * 6), 3)), new T.LineBasicMaterial({ color: '#7fa8c4' }))
  water.frustumCulled = false
  water.visible = false
  root.add(water)

  const get = (kind: PropKind): Shown => {
    const i = free.findIndex((s) => s.kind === kind)
    const s = i >= 0 ? free.splice(i, 1)[0] : { o: hood.thing(kind, DRAW[kind]), kind }
    if (i < 0 && kind === 'mailbox') s.o.add(hood.thing('mailbox front', FRONT))
    s.o.quaternion.identity()
    root.add(s.o)
    return s
  }
  const put = (s: Shown) => {
    s.o.removeFromParent()
    free.push(s)
  }
  function survey(me: Who) {
    const near = new Set<string>()
    const boxes: { name: string; x: number; z: number; turn: number; side: 1 | -1 }[] = []
    for (const c of hood.charts()) {
      if (Math.hypot(c.at[0] - me.x, c.at[1] - me.z) > 3200) continue
      c.fun.props.forEach((p, i) => {
        const [x, z] = [p.x + c.at[0], p.z + c.at[1]]
        if (Math.abs(x - me.x) > NEAR || Math.abs(z - me.z) > NEAR) return
        const name = `${c.name} ${i}`
        near.add(name)
        if (p.kind === 'mailbox') boxes.push({ name, x, z, turn: p.turn, side: p.side ?? 1 })
        if (standing.has(name) || down.has(name)) return
        const s = get(p.kind)
        s.o.position.set(x, 0, z)
        s.o.rotation.set(0, (-p.turn * Math.PI) / 180, 0)
        standing.set(name, { p, x, z, name, s })
      })
    }
    stakes.around(me, boxes)
    // one's own has a door that opens
    const mine = own()
    for (const { p, x, z, s } of standing.values()) if (p.kind === 'mailbox') s.o.children[s.o.children.length - 1].visible = !mine || Math.hypot(mine.x - x, mine.z - z) > 1
    for (const [name, s] of standing) if (!near.has(name)) (standing.delete(name), put(s.s))
    for (const [name, b] of down) if (!near.has(name) || b.time > BACK) (down.delete(name), put(b.s))
  }
  /** Lets something go: it flies off the way it was hit. */
  function launch(b: Body, vx: number, vz: number, up: number) {
    Object.assign(b, { vx, vz, vy: up, rest: 0 })
    b.spin.set(vz, (Math.random() - 0.5) * 6, -vx).multiplyScalar(0.35)
  }
  const step = new T.Quaternion()
  const axis = new T.Vector3()
  function move(b: Body, t: number) {
    b.time += t
    if (b.rest > 0.6) return
    const { r, bounce, slip } = SIZE[b.kind]
    b.vy -= 32 * t
    b.x += b.vx * t
    b.y += b.vy * t
    b.z += b.vz * t
    const p = { x: b.x, y: b.y, z: b.z }
    push(p, () => true, r, r * 2, 0.4)
    const [dx, dz] = [p.x - b.x, p.z - b.z]
    const far = Math.hypot(dx, dz)
    if (far > 1e-4) {
      const into = (b.vx * dx + b.vz * dz) / far
      if (into < 0) {
        b.vx -= (dx / far) * into * (1 + bounce)
        b.vz -= (dz / far) * into * (1 + bounce)
      }
      ;[b.x, b.z] = [p.x, p.z]
    }
    const floor = support(b.x, b.z, b.y + 0.3, 1.2)
    if (Number.isFinite(floor) && b.y < floor) {
      b.y = floor
      if (b.vy < -2.5) {
        b.vy *= -bounce
        b.spin.multiplyScalar(0.7)
      } else b.vy = 0
      const k = Math.exp(-slip * t)
      b.vx *= k
      b.vz *= k
      if (b.kind === 'ball') b.spin.set(b.vz, 0, -b.vx).multiplyScalar(1 / r)
      else b.spin.multiplyScalar(k)
    }
    const w = b.spin.length()
    if (w > 0.01) b.turn.premultiply(step.setFromAxisAngle(axis.copy(b.spin).divideScalar(w), w * t))
    b.rest = Math.hypot(b.vx, b.vy, b.vz) < 0.5 && w < 0.5 ? b.rest + t : 0
  }
  /** Whether someone runs into a round thing, and how hard. */
  function touch(me: Who, x: number, y: number, z: number, r: number, high: number): number {
    if (y > me.y + (me.car?.h ?? 5.5) || y + high < me.y) return 0
    const speed = Math.hypot(me.vx, me.vz)
    if (!me.car) return Math.hypot(x - me.x, z - me.z) < r + 0.75 ? Math.max(speed, 0.1) : 0
    const [u, v] = turned(0, 0, -degreesOf(me.car.yaw), [x - me.x, z - me.z])
    return Math.abs(u) < me.car.w / 2 + r && Math.abs(v) < me.car.d / 2 + r ? Math.max(speed, 0.1) : 0
  }
  const show = (o: T.Group, b: Body) => {
    // it turns about its middle, but is drawn from its foot
    const half = SIZE[b.kind].high / 2
    axis.set(0, -half, 0).applyQuaternion(b.turn)
    o.position.set(b.x + axis.x, b.y + axis.y + (b.kind === 'ball' ? half : Math.min(half, half * Math.abs(axis.y / half) + SIZE[b.kind].r * (1 - Math.abs(axis.y / half)))), b.z + axis.z)
    o.quaternion.copy(b.turn)
  }
  return {
    ball,
    /** Lays the ball down, or takes it away. */
    lay(at: Point | null) {
      Object.assign(ball, { x: at?.[0] ?? 0, y: at ? 0 : -999, z: at?.[1] ?? 0, vx: 0, vy: 0, vz: 0, rest: 0, time: 0, thrown: false })
      ball.o.position.y = ball.y
    },
    /** Throws the ball from someone's hands. */
    throw(x: number, y: number, z: number, vx: number, vy: number, vz: number) {
      Object.assign(ball, { x, y, z })
      launch(ball, vx, vz, vy)
      ball.thrown = true
    },
    knock(me: Who): boolean {
      return !!touch(me, ball.x, ball.y, ball.z, 0.62, 1.24)
    },
    tick(me: Who, seconds: number): { knocks: Knock[] } {
      const t = Math.min(seconds, 0.05)
      time += t
      if ((look -= t) < 0) {
        look = 0.5
        survey(me)
      }
      const knocks: Knock[] = []
      for (const [name, s] of standing) {
        if (Math.abs(s.x - me.x) > 16 || Math.abs(s.z - me.z) > 16) continue
        const { r, high } = SIZE[s.p.kind]
        const force = touch(me, s.x, 0, s.z, r, high)
        if (force < (me.car ? 5 : s.p.kind === 'cone' || s.p.kind === 'bin' ? 9 : 99)) continue
        standing.delete(name)
        const b = { kind: s.p.kind, x: s.x, y: 0.1, z: s.z, vx: 0, vy: 0, vz: 0, spin: new T.Vector3(), turn: s.s.o.quaternion.clone(), rest: 0, time: 0, s: s.s, name }
        const k = me.car ? 1.05 + Math.random() * 0.35 : 0.8
        launch(b, me.vx * k + (Math.random() - 0.5) * force * 0.3, me.vz * k + (Math.random() - 0.5) * force * 0.3, 5 + force * 0.22)
        down.set(name, b)
        knocks.push({ kind: s.p.kind, force })
        if (s.p.kind === 'hydrant') geysers.push({ x: s.x, z: s.z, time: 20 })
      }
      for (const b of down.values()) {
        move(b, t)
        show(b.s.o, b)
      }
      const force = touch(me, ball.x, ball.y, ball.z, 0.62, 1.24)
      if (force && ball.time > 0.4) {
        const [dx, dz] = [ball.x - me.x, ball.z - me.z]
        const l = Math.hypot(dx, dz) || 1
        const v = me.car ? force * 1.25 : force * 1.9 + 2
        launch(ball, me.car ? me.vx * 1.25 + (dx / l) * 4 : (dx / l) * v, me.car ? me.vz * 1.25 + (dz / l) * 4 : (dz / l) * v, force > 5 ? 4 + force * 0.35 : 0.5)
        ball.time = 0
        ball.thrown = true
        if (force > 5) knocks.push({ kind: 'ball', force })
      }
      if (ball.y > -900) {
        move(ball, t)
        show(ball.o, ball)
      }
      water.visible = geysers.length > 0
      if (geysers.length) {
        const p = water.geometry.getAttribute('position') as T.BufferAttribute
        for (let i = 0; i < drops; i++) {
          const g = geysers[i % geysers.length]
          const age = (time * 0.9 + i * 0.618) % 1
          const a = i * 2.399
          const at = (k: number): Point => [age * 1.5 - k * 0.04, a]
          for (const k of [0, 1]) {
            const [q] = at(k)
            const out = q * (1.2 + (i % 5) * 0.35)
            p.setXYZ(i * 2 + k, g.x + Math.cos(a) * out, Math.max(0, 25 * q - 17 * q * q), g.z + Math.sin(a) * out)
          }
        }
        p.needsUpdate = true
        for (let i = geysers.length - 1; i >= 0; i--) if ((geysers[i].time -= t) < 0) geysers.splice(i, 1)
      }
      return { knocks }
    },
    shift([x, z]: Point) {
      stakes.shift([x, z])
      for (const s of standing.values()) (s.x -= x), (s.z -= z), s.s.o.position.set(s.x, 0, s.z)
      for (const b of [...down.values(), ball, ...geysers]) (b.x -= x), (b.z -= z)
    },
    dispose() {
      stakes.dispose()
      for (const s of [...[...standing.values()].map((o) => o.s), ...[...down.values()].map((o) => o.s)]) s.o.removeFromParent()
      ball.o.removeFromParent()
      water.removeFromParent()
      for (const o of [water.geometry, water.material as T.Material]) o.dispose()
    },
  }
}
export type Toys = ReturnType<typeof startToys>
