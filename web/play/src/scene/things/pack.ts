/**
 * The jetpack, as it hangs on somebody's back: two tanks on a frame, a burner under each, hoses over the top, and straps around whoever wears it.
 * Longer flames and fins are screwed onto the same thing. In feet, with its middle between the shoulders, and its back to +z.
 */
import * as T from 'three'
import type { Pack } from '@/rules/things/pack'
import { still } from '@/scene/earth/land'
import { pen, Solid } from '@/engine/paint/solid'

type V = [number, number, number]
const plain = (c: string) => new T.Color(c)
const [CREAM, STEEL, RED, DARK, BRASS, COPPER, STRAP, GLASS, YELLOW] = ['#f2eee0', '#aab4ba', '#e8544a', '#3f4250', '#e0a63c', '#c9713f', '#6b4a36', '#8fe0e8', '#ffd23f'].map(plain)
/** The fire, by how long it is: from the outside in. Yellow, then orange, then blue. */
const FIRE = [['#ff9b2e', '#ffd23f', '#fffbe0'], ['#e8542f', '#ff9a3c', '#fff0b0'], ['#2a5fe0', '#7fd8ff', '#ffffff']]
const INK = '#2a2733'
/** How long that is, in feet. */
const LONG = [1.6, 2.5, 3.7]
/** How far out each tank hangs, how far behind the back, and how thick it is. */
const [OUT, BEHIND, R] = [0.36, 0.36, 0.265]
/** Where the group between the shoulders is scaled and moved to, for straps that have to go by the body. */
const [SIZE, OFF] = [0.86, 0.28]

export type Worn = { root: T.Group; /** What comes out of it, while it pushes. */ burn: (on: boolean, time: number) => void; dispose: () => void }
/** Where the front and the back of a trunk are at a spot of it, in feet from between the shoulders. */
export type Trunk = (x: number, y: number) => [front: number, back: number]
/** trunk: of whoever wears it. Without one it hangs by itself, and its straps hang down. */
export function buildPack({ flames, fins }: Pick<Pack, 'flames' | 'fins'>, trunk?: Trunk): Worn {
  const s = new Solid()
  const turned = (r: [number, number][], x: number, y: number, z: number, c: T.Color, sides = 18, creases = 35) => s.add(new T.LatheGeometry(r.map(([a, b]) => new T.Vector2(a, b)), sides).translate(x, y, z), c, creases)
  const hose = (at: V[], r: number, c: T.Color, sides = 8) => s.add(new T.TubeGeometry(new T.CatmullRomCurve3(at.map((p) => new T.Vector3(...p)), false, 'centripetal'), at.length * 5, r, sides), c, 60)
  const flat = (p: V[], c: T.Color, ink = true) => { for (let i = 1; i + 1 < p.length; i++) s.triangles([p[0], p[i], p[i + 1]], c); if (ink) s.line(...p, p[0]) }

  // a padded plate against the back, and the frame that holds the rest
  s.prism([[-0.4, -0.3], [0.4, -0.3], [0.46, -0.2], [0.4, -0.12], [-0.4, -0.12], [-0.46, -0.2]], -0.72, 0.62, STRAP)
  s.prism([[-0.3, -0.12], [0.3, -0.12], [0.22, 0.06], [-0.22, 0.06]], -0.62, 0.66, STEEL)
  for (const y of [-0.42, 0.34]) s.prism([[-0.62, 0.02], [0.62, 0.02], [0.62, 0.12], [-0.62, 0.12]], y, y + 0.09, DARK)

  for (const k of [-1, 1]) {
    const x = k * OUT
    // the tank: a cream one, with a round red cap that has a knob on it
    turned([[R * 0.72, -0.62], [R, -0.5], [R, 0.5]], x, 0, BEHIND, CREAM)
    turned([[R, 0.5], [R * 0.97, 0.6], [R * 0.82, 0.73], [R * 0.52, 0.83], [0.07, 0.87], [0.07, 0.91], [0, 0.91]], x, 0, BEHIND, RED, 18, 50)
    turned([[0, 0.98], [0.06, 0.96], [0.075, 0.91], [0.06, 0.88]], x, 0, BEHIND, BRASS, 10, 70)
    for (const y of [-0.4, 0.42]) turned([[R, y], [R + 0.035, y + 0.01], [R + 0.035, y + 0.09], [R, y + 0.1]], x, 0, BEHIND, STEEL)
    // a stripe around its middle, so that one sees how round it is
    turned([[R + 0.006, 0.02], [R + 0.006, 0.12]], x, 0, BEHIND, RED)
    // a gauge on one of them, and a filler cap on the other
    const [gx, gz] = [x + k * 0.02, BEHIND + R]
    s.add(new T.CylinderGeometry(0.085, 0.1, 0.06, 14).rotateX(Math.PI / 2).translate(gx, 0.26, gz + 0.01), k < 0 ? BRASS : DARK, 40)
    if (k < 0) { s.add(new T.CylinderGeometry(0.062, 0.062, 0.012, 14).rotateX(Math.PI / 2).translate(gx, 0.26, gz + 0.045), CREAM, 40); s.line([gx, 0.26, gz + 0.056], [gx + 0.035, 0.295, gz + 0.056]) }
    else s.add(new T.BoxGeometry(0.12, 0.028, 0.03).translate(gx, 0.26, gz + 0.05), STEEL, 30)

    // the burner: a collar, a bell that gets wider with every step, and what is wound around it to keep it cool
    const [mouth, deep] = [0.19 + flames * 0.055, 0.3 + flames * 0.09]
    turned([[R * 0.72, -0.62], [0.12, -0.7], [0.12, -0.74]], x, 0, BEHIND, STEEL)
    turned([[0.15, -0.66], [0.165, -0.68], [0.165, -0.76], [0.13, -0.78]], x, 0, BEHIND, DARK, 12)
    const bell = Array.from({ length: 6 }, (_, i): [number, number] => { const t = i / 5; return [0.11 + (mouth - 0.11) * t ** 0.62, -0.76 - deep * t] })
    turned(bell, x, 0, BEHIND, flames > 1 ? BRASS : flames ? COPPER : STEEL, 18, 60)
    turned([...bell].reverse().map(([r, y]): [number, number] => [r - 0.022, y]), x, 0, BEHIND, DARK, 18, 80)
    turned([[mouth - 0.022, -0.76 - deep], [mouth + 0.02, -0.765 - deep], [mouth + 0.02, -0.73 - deep], [mouth - 0.02, -0.72 - deep]], x, 0, BEHIND, flames > 1 ? RED : DARK, 18)
    for (let i = 0; i < flames * 2; i++) { const t = 0.28 + i * 0.17; s.add(new T.TorusGeometry(0.115 + (mouth - 0.11) * t ** 0.62, 0.022, 6, 18).rotateX(Math.PI / 2).translate(x, -0.76 - deep * t, BEHIND), flames > 1 ? COPPER : BRASS, 80) }

    // from the pump over the top into the tank, and down to the burner
    hose([[k * 0.07, 0.5, 0.42], [k * 0.1, 0.72, 0.43], [k * 0.2, 0.8, 0.47], [x - k * 0.05, 0.62, BEHIND + 0.13]], 0.04, DARK)
    hose([[k * 0.07, -0.28, 0.42], [k * 0.09, -0.52, 0.46], [k * 0.17, -0.66, 0.45], [x - k * 0.12, -0.71, BEHIND + 0.06]], 0.034, COPPER)
  }

  // between them: the pump, with a small window one sees the fuel in, and a wheel to shut it off
  turned([[0, -0.34], [0.1, -0.32], [0.13, -0.26], [0.13, 0.44], [0.1, 0.5], [0, 0.52]], 0, 0, 0.36, STEEL, 14, 45)
  s.prism([[-0.055, 0.47], [0.055, 0.47], [0.055, 0.505], [-0.055, 0.505]], 0.02, 0.34, DARK)
  s.prism([[-0.034, 0.505], [0.034, 0.505], [0.034, 0.515], [-0.034, 0.515]], 0.05, 0.31, GLASS)
  s.add(new T.TorusGeometry(0.095, 0.02, 6, 16).translate(0, -0.14, 0.56), RED, 80)
  for (let i = 0; i < 3; i++) s.add(new T.BoxGeometry(0.18, 0.02, 0.016).rotateZ((i * Math.PI) / 3).translate(0, -0.14, 0.56), RED, 80)
  s.add(new T.CylinderGeometry(0.024, 0.024, 0.12, 8).rotateX(Math.PI / 2).translate(0, -0.14, 0.51), DARK, 40)

  // a bath toy's fins, and then a pair of wings that was made for it
  if (fins) for (const k of [-1, 1]) {
    const from = OUT + R - 0.03
    const shape: [number, number][] = fins > 1
      ? [[from, 0.4], [from + 0.5, 0.34], [from + 1.12, 0.02], [from + 1.2, -0.3], [from + 1.02, -0.26], [from + 0.42, -0.2], [from, -0.36]]
      : [[from, 0.22], [from + 0.2, 0.2], [from + 0.44, 0], [from + 0.6, -0.32], [from + 0.44, -0.44], [from + 0.2, -0.36], [from, -0.42]]
    // thickest at the root, and swept back a little
    const face = (side: number) => shape.map(([x, y]): V => { const t = (x - from) / 1.2; return [k * x, y, BEHIND + t * (fins > 1 ? 0.26 : 0.1) + side * 0.055 * (1 - t * 0.75)] })
    const [a, b] = [face(-1), face(1)]
    const color = fins > 1 ? RED : YELLOW
    for (const side of [a, b]) {
      const mid = side.reduce((m, p) => [m[0] + p[0] / side.length, m[1] + p[1] / side.length, m[2] + p[2] / side.length] as V, [0, 0, 0] as V)
      side.forEach((p, i) => s.triangles([mid, p, side[(i + 1) % side.length]], color))
      s.line(...side, side[0])
    }
    a.forEach((p, i) => { const j = (i + 1) % a.length; flat([p, a[j], b[j], b[i]], fins > 1 ? CREAM : BRASS) })
    const z = (x: number) => BEHIND + ((x - from) / 1.2) * (fins > 1 ? 0.26 : 0.1) + 0.056
    if (fins > 1) flat([[k * (from + 0.62), 0.27, z(from + 0.62)], [k * (from + 0.78), 0.19, z(from + 0.78)], [k * (from + 0.78), -0.22, z(from + 0.78)], [k * (from + 0.62), -0.21, z(from + 0.62)]], CREAM)
    // ribs, as they have in the bath
    else for (const e of [0.18, 0.33]) s.line([k * (from + 0.03), 0.1 - e, z(from)], [k * (from + e + 0.2), -0.12 - e * 0.6, z(from + e + 0.2)])
    s.prism([[k * (from - 0.02), BEHIND - 0.09], [k * (from + 0.1), BEHIND - 0.09], [k * (from + 0.1), BEHIND + 0.09], [k * (from - 0.02), BEHIND + 0.09]].slice(0) as [number, number][], -0.3, 0.16, DARK)
  }

  // the straps, over the shoulders and back under the arms
  for (const k of [-1, 1]) {
    const path: V[] = []
    if (trunk) {
      const put = (x: number, y: number, z: number) => path.push([(k * x) / SIZE, y / SIZE, (z - OFF) / SIZE])
      const x = 0.31
      put(x, 0.42, trunk(x, 0.42)[1] + 0.02)
      put(x, 0.7, trunk(x, 0.7)[1] + 0.03)
      const [f, b] = trunk(x, 0.72)
      put(x, 0.88, (f + b) / 2)
      for (const y of [0.7, 0.4, 0.1]) put(x, y, trunk(x, y)[0] - 0.05)
      put(x + 0.04, -0.2, trunk(x + 0.04, -0.2)[0] - 0.05)
    } else for (const p of [[0.3, 0.5, -0.24], [0.31, 0.7, -0.4], [0.32, 0.62, -0.66], [0.34, 0.2, -0.78], [0.36, -0.25, -0.66], [0.34, -0.55, -0.3]] as V[]) path.push([k * p[0], p[1], p[2]])
    const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)), false, 'centripetal')
    const at = curve.getPoints(22)
    const half = 0.075
    const edge = (e: number) => at.map((p): V => [p.x + e * half, p.y, p.z])
    const [l, r] = [edge(-1), edge(1)]
    for (let i = 0; i + 1 < l.length; i++) s.triangles([l[i], r[i], r[i + 1], l[i], r[i + 1], l[i + 1]], STRAP)
    s.line(...l); s.line(...r)
    const buckle = at[Math.round(at.length * 0.72)]
    s.add(new T.BoxGeometry(0.2, 0.13, 0.04).translate(buckle.x, buckle.y, buckle.z - 0.01), BRASS, 30)
  }

  const root = new T.Group().add(...s.build(still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.9))))
  root.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = true })
  root.position.set(0, 0, OFF)
  root.scale.setScalar(SIZE)

  // each flame in layers, one inside the other, with ink around the outermost: of a round thing only the back is drawn, so it is a rim
  const paint = [INK, ...FIRE[flames]].map((color, i) => still(new T.MeshBasicMaterial({ color, side: i === 3 ? T.FrontSide : T.BackSide })))
  const wide = 0.2 + flames * 0.05
  const tongue = (r: number, long: number) => new T.LatheGeometry(Array.from({ length: 12 }, (_, i) => { const t = i / 11; return new T.Vector2(r * (0.7 + 0.42 * Math.sin(Math.min(1, t / 0.3) * Math.PI * 0.5)) * (1 - t ** 1.7), -long * t) }), 14)
  const shapes = [tongue(wide + 0.045, LONG[flames] + 0.12), tongue(wide, LONG[flames]), tongue(wide * 0.7, LONG[flames] * 0.72), tongue(wide * 0.4, LONG[flames] * 0.46)]
  const jets = [-1, 1].map((k) => {
    const o = new T.Group().add(...shapes.map((g, i) => new T.Mesh(g, paint[i])))
    o.position.set(k * OUT, -0.98 - flames * 0.09, BEHIND)
    o.visible = false
    root.add(o)
    return o
  })
  return {
    root,
    burn(on, time) {
      jets.forEach((o, i) => {
        o.visible = on
        if (!on) return
        // the inner ones lick faster than the outer ones, and all of it sways a little
        o.children.forEach((c, n) => { const beat = Math.max(0, n - 1); c.scale.set(1, 1 + (0.1 + beat * 0.05) * Math.sin(time * (31 + beat * 11) + i * 2.1 + beat) + 0.06 * Math.sin(time * 13 + i), 1) })
        o.rotation.set(0.05 * Math.sin(time * 9 + i), 0, 0.05 * Math.sin(time * 11.3 + i * 1.7))
      })
    },
    dispose() {
      root.removeFromParent()
      root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) { o.geometry.dispose(); for (const m of [o.material].flat() as T.Material[]) m.dispose() } })
    },
  }
}
/** Puts it on somebody, with straps that fit them. */
export function strapOn(who: { back: T.Group }, pack: Pick<Pack, 'flames' | 'fins'>): Worn {
  const worn = buildPack(pack, who.back.userData.trunk as Trunk | undefined)
  who.back.add(worn.root)
  return worn
}
