/**
 * The inside of a car, for whoever drives it: all around, since one can turn and look. The wheel turns with the car, and the
 * driver's hands go along with it. Everything is measured from the middle of the car with the eyes at 4.15 feet, and goes up or
 * down as a whole for a car where one sits higher or lower.
 */
import * as T from 'three'
import { hoodOf, specOf } from '@/rules/things/cars'
import type { Car } from '@/rules/play/drive'
import { rect } from '@/rules/home/house'
import { type Corner, mix, pen, Solid } from '@/engine/paint/solid'

export const SEAT = 1.25 // feet to the left of the middle

type Kind = 'car' | 'sport' | 'van' | 'monster'

export function buildCab(paper: string) {
  const night = new T.Color(paper).getHSL({ h: 0, s: 0, l: 0 }).l < 0.4
  const wash = (c: string) => (night ? mix(new T.Color(paper), new T.Color(c), 0.3) : new T.Color(c))
  const [dash, soft, cloth, seam, metal, lining, rug, rubber, wood, glow] = ['#8b939b', '#a9b0b5', '#cdbb9e', '#b9a484', '#d5dade', '#ece7dc', '#8f8a82', '#59616a', '#c49a6c', '#a9d3dc'].map(wash)
  const [skin, sleeve] = ['#f3d3b8', '#c9542f'].map(wash)
  const faces = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const lines = pen(0.6)
  const mirror = new T.MeshBasicMaterial({ color: night ? '#28323b' : '#dcebf2', side: T.DoubleSide })
  const root = new T.Group()

  const quad = (s: Solid, q: Corner[], color: T.Color, edges = true) => {
    s.triangles([q[0], q[1], q[2], q[0], q[2], q[3]], color)
    if (edges) s.line(...q, q[0])
  }
  const box = (s: Solid, x: number, z: number, w: number, d: number, low: number, high: number, color: T.Color) => s.prism(rect(x, z, w, d), low, high, color)
  /** Something with the same outline all the way across, given from the side as z and height. */
  const across = (s: Solid, x0: number, x1: number, side: [z: number, y: number][], color: T.Color) => {
    const g = new T.ExtrudeGeometry(new T.Shape(side.map(([z, y]) => new T.Vector2(-z, y))), { depth: x1 - x0, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x0, 0, 0)
    s.add(g, color, 24)
  }
  /** A round pad, for a headrest or a hand. */
  const pad = (s: Solid, at: Corner, size: Corner, color: T.Color, creases = 60) => s.add(new T.SphereGeometry(0.5, 14, 10).scale(...size).translate(...at), color, creases)

  function chair(s: Solid, x: number, z: number, half = 0.82) {
    // cushion, back, bolsters, headrest and the seams across them
    across(s, x - half, x + half, [[z - 1.05, 1.62], [z - 0.95, 1.86], [z + 0.55, 1.72], [z + 0.6, 1.2], [z - 1, 1.2]], cloth)
    across(s, x - half, x + half, [[z + 0.42, 1.6], [z + 0.82, 3.7], [z + 1, 3.82], [z + 1.2, 3.72], [z + 1.02, 1.5]], cloth)
    for (const k of [-1, 1]) across(s, x + k * (half - 0.09) - 0.09, x + k * (half - 0.09) + 0.09, [[z + 0.24, 1.75], [z + 0.62, 3.35], [z + 0.9, 3.5], [z + 0.6, 1.75]], seam)
    for (const y of [2.15, 2.6, 3.05]) s.line([x - half + 0.2, y, z + 0.42 + (y - 1.6) * 0.19 - 0.012], [x + half - 0.2, y, z + 0.42 + (y - 1.6) * 0.19 - 0.012])
    for (const dz of [-0.6, -0.2, 0.2]) s.line([x - half + 0.15, 1.85 - (dz + 0.95) * 0.093 + 0.02, z + dz], [x + half - 0.15, 1.85 - (dz + 0.95) * 0.093 + 0.02, z + dz])
    for (const k of [-0.2, 0.2]) s.add(new T.CylinderGeometry(0.03, 0.03, 0.4, 6).translate(x + k, 3.92, z + 1.05), metal, 50)
    across(s, x - 0.42, x + 0.42, [[z + 0.9, 4.02], [z + 0.94, 4.5], [z + 1.06, 4.58], [z + 1.2, 4.5], [z + 1.18, 4.02]], cloth)
  }

  function body(kind: Kind, paint: T.Color, car: Pick<Car, 'kind' | 'w' | 'd' | 'h'>) {
    const s = new Solid()
    const back = kind === 'car' ? 4.35 : kind === 'sport' ? 2.2 : 1.85 // where the cabin ends
    const doors = kind === 'car' ? [[-2.3, 1.05], [1.2, 3.5]] : [[-2.3, Math.min(1.5, back - 0.35)]]
    const top = kind === 'sport' ? 5.08 : 5.3
    // ---------- in front ----------
    // the hood outside the glass, with its two creases
    const hood = hoodOf(car.kind, [car.w, car.d, car.h])
    if (hood) {
      // as far and as high as it is from this seat, but never through the dashboard
      const spec = specOf(car)
      const [y0, y1, z1, w] = [Math.min(3.02, hood.high + 4.15 - spec.eye), hood.low + 4.15 - spec.eye, Math.min(-3.4, spec.ahead + hood.far - hood.long / 2), hood.wide * 0.92]
      quad(s, [[-w, y0, -2.75], [w, y0, -2.75], [w * 0.88, Math.min(y1, y0 - 0.1), z1], [-w * 0.88, Math.min(y1, y0 - 0.1), z1]], paint)
      for (const k of [-1, 1]) s.line([k * w * 0.62, y0 + 0.02, -2.75], [k * w * 0.53, Math.min(y1, y0 - 0.1) + 0.03, z1 + 0.05])
    }
    for (const x of [-1.3, 0.75]) s.line([x, 3.06, -2.7], [x + 1.15, 3.42, -2.36]) // wipers
    // the dashboard: a soft top over the instruments, a face that leans away, and the glove box
    across(s, -2.72, 2.72, [[-2.8, 3.02], [-2.05, 3.12], [-1.86, 3.02], [-1.8, 2.74], [-1.98, 2.3], [-1.9, 1.95], [-2.8, 1.75]], dash)
    across(s, -SEAT - 0.78, -SEAT + 0.78, [[-2.35, 3.08], [-1.98, 3.34], [-1.68, 3.3], [-1.74, 3.2], [-1.9, 3.02]], soft)
    // two dials, with their marks and a needle each
    for (const k of [-1, 1]) {
      const [x, y, z] = [-SEAT + k * 0.36, 3.04, -1.8]
      const ring = (r: number) => Array.from({ length: 25 }, (_, i): Corner => [x + Math.cos((i / 24) * Math.PI * 2) * r, y + Math.sin((i / 24) * Math.PI * 2) * r * 0.9, z])
      s.add(new T.CircleGeometry(0.21, 22).scale(1, 0.9, 1).translate(x, y, z - 0.004), lining, 180)
      s.line(...ring(0.21))
      for (let a = -0.7; a < 3.9; a += 0.46) s.line([x + Math.cos(a) * 0.17, y + Math.sin(a) * 0.155, z + 0.003], [x + Math.cos(a) * 0.2, y + Math.sin(a) * 0.18, z + 0.003])
      s.line([x, y, z + 0.004], [x + Math.cos(2.3 - k * 0.5) * 0.15, y + Math.sin(2.3 - k * 0.5) * 0.13, z + 0.004])
    }
    // the screen in the middle, with a map on it, and vents on either side
    box(s, -0.52, -1.86, 1.04, 0.09, 2.5, 3.2, rubber)
    quad(s, [[-0.46, 2.56, -1.765], [0.46, 2.56, -1.765], [0.46, 3.14, -1.765], [-0.46, 3.14, -1.765]], glow)
    s.line([-0.46, 2.72, -1.76], [-0.1, 2.84, -1.76], [0.06, 3.14, -1.76])
    s.line([-0.1, 2.84, -1.76], [0.2, 2.7, -1.76], [0.46, 2.88, -1.76])
    for (const x of [-2.45, 0.7, 2.05]) {
      box(s, x, -1.84, 0.46, 0.06, 2.72, 2.94, rubber)
      for (const y of [2.78, 2.83, 2.88]) s.line([x + 0.03, y, -1.775], [x + 0.43, y, -1.775])
    }
    s.line([0.75, 2.64, -1.83], [2.5, 2.64, -1.83], [2.5, 2.12, -1.9], [0.75, 2.12, -1.9], [0.75, 2.64, -1.83])
    s.line([1.5, 2.54, -1.84], [1.75, 2.54, -1.84])
    // the posts beside the windshield, its top edge, sun visors and a mirror
    for (const k of [-1, 1]) {
      across(s, k > 0 ? 2.5 : -2.72, k > 0 ? 2.72 : -2.5, [[-2.72, 3.05], [-2.45, 3.05], [-0.78, top - 0.02], [-1.08, top - 0.02]], lining)
      quad(s, [[k * 0.35, top - 0.04, -0.82], [k * 2.1, top - 0.04, -0.82], [k * 2.05, top - 0.2, -0.36], [k * 0.4, top - 0.2, -0.36]], cloth)
    }
    box(s, -2.72, -1.1, 5.44, 0.34, top - 0.06, top + 0.04, lining)
    s.line([0, top - 0.05, -1], [0, top - 0.35, -1.2])
    box(s, -0.42, -1.26, 0.84, 0.08, top - 0.56, top - 0.3, rubber)

    // ---------- below ----------
    box(s, -2.72, -2.8, 5.44, back + 2.8, 0.82, 0.92, rug)
    for (const x of [-1.95, 0.55]) {
      s.line([x, 0.94, -1.7], [x + 1.4, 0.94, -1.7], [x + 1.4, 0.94, -0.5], [x, 0.94, -0.5], [x, 0.94, -1.7]) // mats
      for (let z = -1.5; z < -0.55; z += 0.2) s.line([x + 0.15, 0.94, z], [x + 1.25, 0.94, z])
    }
    for (const [x, w, y] of [[-1.62, 0.36, 1.3], [-1.06, 0.2, 1.22]]) box(s, x, -2.25, w, 0.08, y, y + 0.42, rubber) // pedals
    // the console: cup holders, a lever, an armrest
    across(s, -0.4, 0.4, [[-1.95, 0.92], [-1.95, 2.2], [-1.5, 1.98], [-0.2, 1.86], [-0.1, 2.16], [1.1, 2.2], [1.15, 0.92]], soft)
    for (const z of [-0.95, -0.52]) s.add(new T.CylinderGeometry(0.15, 0.15, 0.03, 16).translate(0.17, 1.94, z), rubber, 40)
    s.add(new T.CylinderGeometry(0.035, 0.05, 0.5, 8).rotateX(0.18).translate(-0.16, 2.14, -1.02), metal, 50)
    pad(s, [-0.16, 2.42, -0.97], [0.2, 0.22, 0.2], wood)

    // ---------- the sides ----------
    for (const k of [-1, 1]) {
      const [x, out] = [k * 2.6, k * 2.76]
      for (const [a, b] of doors) {
        // the door's inside: a sill to lean on, an armrest with a handle, a pocket and a speaker
        box(s, Math.min(x, out), a, 0.16, b - a, 0.95, 3.08, soft)
        box(s, Math.min(x - k * 0.05, out), a, 0.21, b - a, 3.02, 3.14, dash)
        box(s, Math.min(x - k * 0.32, x), a + (b - a) * 0.38, 0.32, (b - a) * 0.5, 2.16, 2.32, cloth)
        const face = x - k * 0.012
        s.line([face, 2.62, a + (b - a) * 0.2], [face, 2.62, a + (b - a) * 0.36], [face, 2.76, a + (b - a) * 0.36], [face, 2.76, a + (b - a) * 0.2], [face, 2.62, a + (b - a) * 0.2])
        s.line([face, 1.3, a + 0.35], [face, 1.62, a + 0.3], [face, 1.62, b - 0.35], [face, 1.3, b - 0.4], [face, 1.3, a + 0.35])
        s.line(...Array.from({ length: 19 }, (_, i): Corner => [face, 1.95 + Math.sin((i / 9) * Math.PI) * 0.22, a + 0.5 + Math.cos((i / 9) * Math.PI) * 0.22]))
        // the pillar behind it
        box(s, Math.min(x, out), b, 0.16, 0.3, 0.92, top, lining)
      }
      box(s, Math.min(x, out), -2.8, 0.16, 0.5, 0.92, 3.08, soft)
      const last = doors[doors.length - 1][1] + 0.3
      if (back > last) box(s, Math.min(x, out), last, 0.16, back - last, 0.92, kind === 'car' ? 3.4 : top, lining)
      // the rail under the roof, with a handle
      box(s, Math.min(k * 2.4, out), -1, 0.36, back + 0.9, top - 0.14, top, lining)
      if (k > 0) s.line([2.38, top - 0.16, -0.3], [2.3, top - 0.3, -0.2], [2.3, top - 0.3, 0.45], [2.38, top - 0.16, 0.55])
      // a mirror outside
      const m = new T.Shape([[-0.42, -0.2], [0.42, -0.24], [0.46, 0.12], [0.3, 0.24], [-0.36, 0.2]].map(([u, v]) => new T.Vector2(k * u, v)))
      s.add(new T.ExtrudeGeometry(m, { depth: 0.24, bevelEnabled: false }).translate(k * 3.36, 3.42, -2.12), paint, 24)
      quad(s, [[k * 2.76, 3.16, -1.98], [k * 3.0, 3.28, -1.95], [k * 3.0, 3.2, -1.85], [k * 2.76, 3.08, -1.85]], rubber)
    }
    // ---------- overhead and behind ----------
    box(s, -2.72, -1, 5.44, back + 0.6, top, top + 0.09, lining)
    s.line([-2.3, top - 0.005, 0.9], [2.3, top - 0.005, 0.9])
    box(s, -0.3, -0.3, 0.6, 0.34, top - 0.05, top, glow)
    chair(s, -SEAT, 0)
    chair(s, SEAT, 0)
    if (kind === 'car') {
      // a bench for three, and the shelf under a sloping window
      across(s, -2.45, 2.45, [[2.15, 1.55], [2.25, 1.82], [3.65, 1.7], [3.7, 1.1], [2.2, 1.1]], cloth)
      across(s, -2.45, 2.45, [[3.5, 1.6], [3.88, 3.35], [4.05, 3.42], [4.25, 3.3], [4.05, 1.5]], cloth)
      for (const x of [-0.82, 0.82]) {
        s.line([x, 1.8, 2.3], [x, 1.7, 3.5])
        s.line([x, 1.75, 3.52], [x, 3.33, 3.86])
      }
      for (const x of [-1.6, 0, 1.6]) across(s, x - 0.38, x + 0.38, [[3.92, 3.42], [3.98, 3.86], [4.12, 3.92], [4.24, 3.84], [4.2, 3.42]], cloth)
      quad(s, [[-2.6, 3.38, 4.2], [2.6, 3.38, 4.2], [2.5, 3.44, 5.5], [-2.5, 3.44, 5.5]], dash)
      for (const k of [-1, 1]) across(s, k > 0 ? 2.42 : -2.7, k > 0 ? 2.7 : -2.42, [[3.5, 3.38], [5.5, 3.4], [4, top], [3.55, top]], lining)
      // the lid of the trunk, through the window
      quad(s, [[-2.5, 3.36, 5.52], [2.5, 3.36, 5.52], [2.4, 3.2, 7.2], [-2.4, 3.2, 7.2]], paint)
    } else {
      // a wall right behind the seats; with a window, but for a van
      const [low, high] = kind === 'sport' ? [3.5, 4.75] : [3.35, 4.95]
      box(s, -2.72, back, 5.44, 0.14, 0.92, kind === 'van' ? top : low, kind === 'van' ? soft : lining)
      if (kind === 'van') for (let x = -2.2; x < 2.4; x += 0.55) s.line([x, 1, back - 0.012], [x, top, back - 0.012])
      else {
        box(s, -2.72, back, 5.44, 0.14, high, top, lining)
        for (const k of [-1, 1]) box(s, k > 0 ? 2.1 : -2.72, back, 0.62, 0.14, low, high, lining)
        quad(s, kind === 'sport' ? [[-2.6, 3.42, back + 0.2], [2.6, 3.42, back + 0.2], [2.5, 3.2, 6.8], [-2.5, 3.2, 6.8]] : [[-2.9, 2.2, back + 0.3], [2.9, 2.2, back + 0.3], [2.9, 2.2, 8], [-2.9, 2.2, 8]], metal)
        if (kind === 'monster') for (const k of [-1, 1]) box(s, k > 0 ? 2.9 : -3.1, back + 0.3, 0.2, 5.8, 2.2, 3.2, metal)
      }
    }
    // the driver's own lap
    for (const k of [-1, 1]) {
      s.add(new T.CapsuleGeometry(0.29, 1.15, 4, 12).rotateX(Math.PI / 2 - 0.1).translate(-SEAT + k * 0.36, 2.08, -0.42), wash('#4d5a55'), 60)
      s.add(new T.CapsuleGeometry(0.22, 1.05, 4, 10).rotateX(-0.55).translate(-SEAT + k * 0.36, 1.55, -1.5), wash('#4d5a55'), 60)
    }
    const g = new T.Group().add(...s.build(faces, lines))
    const glass = new T.Mesh(new T.PlaneGeometry(0.76, 0.2).rotateX(0.05).translate(0, top - 0.43, -1.172), mirror)
    g.add(glass)
    for (const k of [-1, 1]) g.add(new T.Mesh(new T.PlaneGeometry(0.7, 0.32).translate(k * 3.38, 3.42, -1.868), mirror))
    return g
  }

  // ---------- the wheel, and hands that hold it ----------
  const wheel = new Solid()
  wheel.add(new T.TorusGeometry(0.62, 0.05, 10, 44), rubber, 80)
  for (const a of [0, Math.PI, -Math.PI / 2]) wheel.add(new T.BoxGeometry(0.5, 0.13, 0.05).translate(0.34, 0, -0.02).rotateZ(a), soft, 30)
  wheel.add(new T.CylinderGeometry(0.2, 0.2, 0.1, 18).rotateX(Math.PI / 2), soft, 30)
  const turning = new T.Group().add(...wheel.build(faces, lines))
  const column = new T.Group().add(turning)
  const at = new T.Vector3(-SEAT, 2.86, -1.32)
  const tilt = -0.42
  column.position.copy(at)
  column.rotation.x = tilt
  const stalk = new Solid()
  stalk.add(new T.CylinderGeometry(0.1, 0.14, 0.7, 10).rotateX(Math.PI / 2 + tilt).translate(at.x, at.y - 0.14, at.z - 0.36), rubber, 40)
  const hand = new Solid()
  pad(hand, [0, 0, 0], [0.24, 0.27, 0.27], skin, 180)
  for (const y of [-0.075, 0, 0.075]) hand.line([-0.07, y, 0.122], [0.05, y * 1.05, 0.13])
  const arm = new Solid()
  // one foot long, to be stretched from the elbow to the hand
  arm.add(new T.CylinderGeometry(0.09, 0.13, 0.5, 10).rotateX(Math.PI / 2).translate(0, 0, 0.75), skin, 60)
  arm.add(new T.CylinderGeometry(0.15, 0.18, 0.52, 12).rotateX(Math.PI / 2).translate(0, 0, 0.26), sleeve, 40)
  const [handParts, armParts] = [hand, arm].map((s) => (s.build(faces, lines) as T.Mesh[]).map((m) => m.geometry))
  const part = ([solid, edges]: T.BufferGeometry[]) => new T.Group().add(new T.Mesh(solid, faces), new T.LineSegments(edges, lines))
  const arms = [-1, 1].map((k) => ({ k, hand: part(handParts), arm: part(armParts), elbow: new T.Vector3(-SEAT + k * 0.86, 2.32, 0.02) }))
  const inner = new T.Group().add(column, ...stalk.build(faces, lines), ...arms.flatMap((a) => [a.hand, a.arm]))
  root.add(inner)

  const bodies = new Map<string, T.Group>()
  let shown: T.Group | null = null
  root.visible = false
  const grip = new T.Vector3()
  const up = new T.Euler(tilt, 0, 0)
  function steer(angle: number) {
    const a = -angle * 3.2
    turning.rotation.z = a
    for (const { k, hand, arm, elbow } of arms) {
      // in a tight bend they shuffle back instead of crossing over
      const h = (k < 0 ? Math.PI - 0.35 : 0.35) + Math.sin(a * 0.9) * 0.75
      grip.set(Math.cos(h) * 0.62, Math.sin(h) * 0.62, 0.03).applyEuler(up).add(at)
      hand.position.copy(grip)
      hand.rotation.set(tilt, 0, h - (k < 0 ? Math.PI : 0))
      arm.position.copy(elbow)
      arm.up.set(0, 1, 0)
      const to = grip.clone().sub(elbow)
      arm.rotation.set(-Math.atan2(to.y, Math.hypot(to.x, to.z)), Math.atan2(to.x, to.z), 0, 'YXZ')
      arm.scale.z = to.length() * 0.96
    }
  }
  steer(0)
  return {
    root,
    steer,
    /** Which car it is. */
    of(car: Pick<Car, 'kind' | 'w' | 'd' | 'h'>, paint: T.Color) {
      const ride = car.kind
      const kind: Kind = ride === 'sport' || ride === 'van' || ride === 'monster' ? ride : 'car'
      const name = `${[ride, car.w, car.d, car.h].join()} ${paint.getHexString()}`
      if (!bodies.has(name)) {
        const b = body(kind, paint, car)
        b.traverse((o) => (o.castShadow = o.receiveShadow = false))
        bodies.set(name, b)
        root.add(b)
      }
      const next = bodies.get(name)!
      if (shown === next) return
      if (shown) shown.visible = false
      next.visible = true
      shown = next
    },
    dispose() {
      root.removeFromParent()
      root.traverse((o) => (o instanceof T.Mesh || o instanceof T.LineSegments) && o.geometry.dispose())
      for (const m of [faces, lines, mirror]) m.dispose()
    },
  }
}
