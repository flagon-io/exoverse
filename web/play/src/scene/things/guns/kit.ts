/** What guns are made of: plates cut out from the side, and things turned on a lathe. In feet, the front is -z, and `f` is how far to the front something is. */
import * as T from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Clay } from '@/engine/paint/clay'

export const c = (s: string) => new T.Color(s)
/** A corner seen from the side: how far to the front, how high, and how round it is. */
export type Cut = [f: number, u: number, r?: number]
/** Something in space: to the right, up, and to the front. */
export type At = [x: number, u: number, f: number]
const v3 = ([x, u, f]: At) => new T.Vector3(x, u, -f)

/** The outline of a plate, with its corners taken off. */
export function outline(points: Cut[]) {
  const s = new T.Shape()
  const n = points.length
  points.forEach(([f, u, r = 0.012], i) => {
    // a corner of an outline that is round already
    if (r <= 0.002) return void (i ? s.lineTo(f, u) : s.moveTo(f, u))
    const [a, b] = [points[(i + n - 1) % n], points[(i + 1) % n]]
    const to = ([g, w]: Cut) => { const l = Math.hypot(g - f, w - u); const k = Math.min(r, l * 0.48) / l; return [f + (g - f) * k, u + (w - u) * k] as const }
    const [p, q] = [to(a), to(b)]
    if (i) s.lineTo(...p)
    else s.moveTo(...p)
    s.quadraticCurveTo(f, u, ...q)
  })
  s.closePath()
  return s
}
/** A swinging outline through some corners, for whatever has no corners. */
export const swung = (points: [number, number][], many = 5): Cut[] => {
  const way = new T.CatmullRomCurve3(points.map(([f, u]) => new T.Vector3(f, u, 0)), true, 'centripetal')
  return way.getPoints(points.length * many).slice(0, -1).map((p) => [p.x, p.y, 0.001])
}
/** A band along a way that gets thicker and thinner: ribs, horns, jaws. */
export function band(points: [number, number][], wide: number[], many = 5): Cut[] {
  const way = new T.CatmullRomCurve3(points.map(([f, u]) => new T.Vector3(f, u, 0)), false, 'centripetal')
  const n = (points.length - 1) * many
  const [up, down]: [Cut[], Cut[]] = [[], []]
  for (let i = 0; i <= n; i++) {
    const [p, d] = [way.getPoint(i / n), way.getTangent(i / n)]
    const k = (i / n) * (wide.length - 1)
    const j = Math.min(wide.length - 2, Math.floor(k))
    const r = (wide[j] + (wide[j + 1] - wide[j]) * (k - j)) / 2
    up.push([p.x - d.y * r, p.y + d.x * r, 0.001])
    down.unshift([p.x + d.y * r, p.y - d.x * r, 0.001])
  }
  return [...up, ...down]
}

export class Metal extends Clay {
  /** Anything with real edges: they are inked where it bends by more than creases. */
  hard(g: T.BufferGeometry, color: T.Color, creases: number | null = 52) {
    if (creases === null) return this.add(toCreasedNormals(g, 0.6), color)
    const e = new T.EdgesGeometry(g, creases).getAttribute('position')
    const p = new T.Vector3()
    for (let i = 0; i < e.count; i++) { p.fromBufferAttribute(e, i); if (this.at) p.applyMatrix4(this.at); this.edges.push(p.x, p.y, p.z) }
    this.add(toCreasedNormals(g, 0.6), color)
    return this
  }
  /** A plate in the middle, or x to the side: half as thick as half, with a bevel around it. The pen finds its outline by itself: where a bevel gets thin, its edges would be nothing but scratches. */
  cut(points: Cut[], half: number, color: T.Color, { x = 0, bevel = Math.min(0.014, half * 0.4), creases = null as number | null } = {}) {
    const g = new T.ExtrudeGeometry(outline(points), { depth: Math.max(0.001, (half - bevel) * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 5 })
    return this.hard(g.translate(0, 0, -(half - bevel)).rotateY(Math.PI / 2).translate(x, 0, 0), color, creases)
  }
  /** Turned around a line that goes to the front. line: how thick it is, and where. */
  turn(line: [r: number, f: number][], color: T.Color, [x, u]: [number, number] = [0, 0], n = 24, creases = 40) {
    return this.hard(new T.LatheGeometry(line.map(([r, f]) => new T.Vector2(r, f)), n).rotateX(-Math.PI / 2).translate(x, u, 0), color, creases)
  }
  /** The same across, for wheels and bolts. from: where on x it begins. */
  wheel(line: [r: number, x: number][], color: T.Color, [x, u, f]: At, n = 18, creases = 40) {
    return this.hard(new T.LatheGeometry(line.map(([r, a]) => new T.Vector2(r, a)), n).rotateZ(-Math.PI / 2).translate(x, u, -f), color, creases)
  }
  hoop(r: number, thick: number, color: T.Color, [x, u, f]: At, { n = 26, turn = 0, sides = 7 }: { n?: number; turn?: number; sides?: number } = {}) {
    return this.add(new T.TorusGeometry(r, thick, sides, n).rotateY(turn).translate(x, u, -f), color)
  }
  rod(a: At, b: At, r: number, color: T.Color, n = 10) {
    const [p, q] = [v3(a), v3(b)]
    const way = q.clone().sub(p)
    const g = new T.CylinderGeometry(r, r, way.length(), n).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.clone().normalize()))
    return this.hard(g.translate(...p.add(q).multiplyScalar(0.5).toArray()), color)
  }
  hose(points: At[], r: number, color: T.Color, { sides = 8, steps = points.length * 5, shut = false } = {}) {
    return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v3), shut), steps, r, sides, shut), color)
  }
  box([w, h, l]: [number, number, number], [x, u, f]: At, color: T.Color, turn: [number, number, number] = [0, 0, 0]) {
    return this.hard(new T.BoxGeometry(w, h, l).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn)).setPosition(x, u, -f)), color)
  }
  drop(r: number, [x, u, f]: At, color: T.Color, [a, b, d]: [number, number, number] = [1, 1, 1], n = 12) {
    return this.add(new T.SphereGeometry(r, n, Math.round(n * 0.7)).scale(a, b, d).translate(x, u, -f), color)
  }
  /** A stone with facets. */
  gem(r: number, [x, u, f]: At, color: T.Color, scale: [number, number, number] = [1, 1, 1], turn = 0) {
    return this.hard(new T.OctahedronGeometry(r).scale(...scale).rotateZ(turn).translate(x, u, -f), color, 20)
  }
  bolts(at: At[], r: number, color: T.Color, out = 0.012) {
    for (const [x, u, f] of at) this.wheel([[0, -out], [r, -out], [r, out * 0.4], [r * 0.6, out], [0, out]], color, [x, u, f], 6, 80)
    return this
  }
}
/** Nothing in here casts a shadow onto the grass: it is held in front of one's eyes, half as large as it is. */
export const metal = (draw: (m: Metal) => void, faces: T.Material, lines: T.Material) => { const m = new Metal(); draw(m); return m.into(new T.Group(), faces, lines) }
