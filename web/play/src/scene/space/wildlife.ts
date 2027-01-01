/** What grows and walks on worlds nobody has been to. Kinds come from species.ts; where each one stands comes from the ground, so it is there again next time. */
import * as T from 'three'
import type { Body } from '@/rules/space/planets'
import { rect } from '@/rules/home/house'
import { dice } from '@/rules/base/rough'
import { type Beast, lifeOf, type Plant } from '@/rules/space/species'
import { still } from '@/scene/earth/land'
import { pen, Solid } from '@/engine/paint/solid'
import { bar, type Land } from './surface'

const paint = (c: string) => new T.Color(c)
const Y = new T.Vector3(0, 1, 0)
/** One of a kind, as tall as 1. */
function plantOf({ form, stem, leaf, spot, tall }: Plant, roll: () => number): Solid {
  const s = new Solid()
  const [a, b, c] = [stem, leaf, spot].map(paint)
  const wood = (r0: number, r1: number, y0: number, y1: number, x = 0, z = 0) => s.add(new T.CylinderGeometry(r1, r0, y1 - y0, 7).translate(x, (y0 + y1) / 2, z), a, 60)
  const big = tall > 8
  if (form === 'cap') {
    wood(0.075, 0.05, -0.15, 0.74)
    for (const [y, r] of big ? [[0.7, 0.4], [0.48, 0.24]] : [[0.66, 0.46]]) {
      s.add(new T.SphereGeometry(r, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0, y, 0), b, 60)
      s.add(new T.CircleGeometry(r, 12).rotateX(Math.PI / 2).translate(0, y, 0), c, 40)
      for (let i = 0; i < 6; i++) { const [g, e] = [i * 1.05 + roll(), 0.5 + roll() * 0.5]; const n = new T.Vector3(Math.cos(g) * Math.sin(e), Math.cos(e), Math.sin(g) * Math.sin(e)); s.add(new T.CylinderGeometry(r * 0.15, r * 0.17, 0.02, 7).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, n)).translate(n.x * r, y + n.y * r * 0.7, n.z * r), c, 80) }
    }
  } else if (form === 'frond') {
    if (big) wood(0.05, 0.035, -0.1, 0.72)
    const y0 = big ? 0.7 : 0
    for (let i = 0; i < 8; i++) {
      const [g, l, up] = [(i / 8) * Math.PI * 2 + roll() * 0.4, (big ? 0.4 : 0.5) * (0.8 + roll() * 0.4), big ? 0.22 : 0.75]
      const at = (k: number, off: number): [number, number, number] => [Math.cos(g) * l * k - Math.sin(g) * off, y0 + up * Math.sin(k * 2.3) * (big ? 1 : 0.95) - k * k * 0.12, Math.sin(g) * l * k + Math.cos(g) * off]
      for (let j = 0; j < 4; j++) {
        const [k0, k1] = [j / 4, (j + 1) / 4]
        const w = (k: number) => 0.075 * Math.sin(Math.min(1, k * 0.93 + 0.07) * Math.PI)
        const [p, q, r, t] = [at(k0, -w(k0)), at(k0, w(k0)), at(k1, w(k1)), at(k1, -w(k1))]
        s.triangles([p, q, r, p, r, t], i % 2 ? b : c)
        s.line(p, t)
        s.line(q, r)
      }
    }
  } else if (form === 'bulb') {
    for (let i = 0; i < (big ? 5 : 3); i++) {
      const [g, h, r] = [i * 2.2 + roll(), i ? 0.4 + roll() * 0.35 : 0.82, i ? 0.1 + roll() * 0.05 : 0.17]
      const [x, z] = i ? [Math.cos(g) * 0.25, Math.sin(g) * 0.25] : [0, 0]
      bar(s, [0, -0.08, 0], [x, h - r, z], 0.05, a)
      s.add(new T.SphereGeometry(r, 10, 7).scale(1, 1.15, 1).translate(x, h, z), i % 2 ? c : b, 70)
      s.add(new T.ConeGeometry(r * 0.5, r * 0.8, 6).translate(x, h + r * 1.3, z), a, 40)
    }
  } else if (form === 'spike') {
    for (let i = 0; i < 6; i++) {
      const [g, h, w] = [i * 1.1 + roll(), i ? 0.35 + roll() * 0.4 : 1, i ? 0.07 + roll() * 0.05 : 0.13]
      const lean = i ? 0.35 + roll() * 0.45 : 0.06
      s.add(new T.CylinderGeometry(w * 0.7, w, h * 0.7, 5).translate(0, h * 0.35, 0).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(lean, g, 0, 'YXZ'))), i % 2 ? c : b, 20)
      s.add(new T.ConeGeometry(w * 0.7, h * 0.3, 5).translate(0, h * 0.85, 0).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(lean, g, 0, 'YXZ'))), c, 20)
    }
  } else if (form === 'fan') {
    wood(0.05, 0.04, -0.1, 0.4)
    for (let i = 0; i < 3; i++) {
      const g = i * 1.05 + roll() * 0.3
      const at = (k: number, r: number): [number, number, number] => { const e = -1.15 + (k / 7) * 2.3; const u = Math.sin(e) * r; return [Math.cos(g) * u, 0.36 + Math.cos(e) * r, Math.sin(g) * u] }
      for (let k = 0; k < 7; k++) { s.triangles([at(k, 0.05), at(k, 0.62), at(k + 1, 0.62), at(k, 0.05), at(k + 1, 0.62), at(k + 1, 0.05)], k % 2 ? b : c); s.line(at(k, 0.62), at(k + 1, 0.62)) }
      s.line(at(0, 0.05), at(0, 0.62)); s.line(at(7, 0.05), at(7, 0.62))
    }
  } else {
    // a stem that winds up into a curl
    let old: [number, number, number] = [0, -0.08, 0]
    for (let i = 1; i <= 20; i++) {
      const k = i / 20
      const [g, r] = [k * 9, k < 0.55 ? 0.05 : 0.05 + (1 - k) * 0.42]
      const next: [number, number, number] = k < 0.55 ? [Math.sin(k * 4) * 0.08, k * 1.35, 0] : [0.05 + Math.cos(g) * r, 0.78 + Math.sin(g) * r, (k - 0.55) * 0.1]
      bar(s, old, next, 0.09 * (1.1 - k * 0.6), k < 0.55 ? a : b)
      old = next
    }
    for (let i = 0; i < 4; i++) { const g = i * 1.6 + roll(); s.triangles([[0, 0.02, 0], [Math.cos(g) * 0.32, 0.2, Math.sin(g) * 0.32], [Math.cos(g + 0.5) * 0.2, 0.05, Math.sin(g + 0.5) * 0.2]], c); s.line([0, 0.02, 0], [Math.cos(g) * 0.32, 0.2, Math.sin(g) * 0.32], [Math.cos(g + 0.5) * 0.2, 0.05, Math.sin(g + 0.5) * 0.2]) }
  }
  return s
}
/** The two parts of an animal: what stays, and one leg. As tall as 1 at the back, looking to -z. */
function beastOf({ skin, belly, spot, neck, horns, ears }: Beast, roll: () => number): [body: Solid, leg: Solid] {
  const [a, b, c, dark, white] = [skin, belly, spot, '#1d1a26', '#ffffff'].map(paint)
  const s = new Solid()
  const ball = (r: number, x: number, y: number, z: number, color: T.Color, sx = 1, sy = 1, sz = 1) => s.add(new T.SphereGeometry(r, 12, 8).scale(sx, sy, sz).translate(x, y, z), color, 70)
  ball(0.36, 0, 0.78, 0, a, 0.85, 0.8, 1.35)
  ball(0.3, 0, 0.68, 0, b, 0.85, 0.8, 1.35)
  for (let i = 0; i < 5; i++) { const [g, z] = [roll() * 1.6 - 0.8, -0.3 + i * 0.15]; ball(0.07, Math.sin(g) * 0.29, 0.78 + Math.cos(g) * 0.27, z, c, 1, 0.5, 1) }
  const [hy, hz] = [0.9 + neck * 0.55, -0.5 - neck * 0.22]
  bar(s, [0, 0.85, -0.3], [0, hy, hz], 0.22, a)
  ball(0.21, 0, hy + 0.05, hz - 0.06, a, 0.95, 0.95, 1.15)
  ball(0.13, 0, hy - 0.02, hz - 0.26, b, 1.1, 0.8, 1)
  for (const k of [-1, 1]) {
    ball(0.075, k * 0.12, hy + 0.14, hz - 0.2, white)
    ball(0.036, k * 0.125, hy + 0.145, hz - 0.265, dark)
    if (ears) s.add(new T.ConeGeometry(0.07, 0.3, 6).rotateZ(-k * 0.6).translate(k * 0.18, hy + 0.32, hz), c, 30)
    if (horns === 2) s.add(new T.ConeGeometry(0.045, 0.34, 5).rotateX(-0.3).translate(k * 0.09, hy + 0.38, hz - 0.08), b, 30)
  }
  if (horns === 1) s.add(new T.ConeGeometry(0.06, 0.4, 6).rotateX(-0.5).translate(0, hy + 0.38, hz - 0.16), b, 30)
  bar(s, [0, 0.86, 0.44], [0, 1.05, 0.72], 0.08, a)
  ball(0.09, 0, 1.08, 0.76, c)
  const leg = new Solid()
  bar(leg, [0, 0, 0], [0, -0.62, 0.02], 0.13, a)
  leg.prism(rect(-0.08, -0.13, 0.16, 0.2), -0.68, -0.6, c)
  return [s, leg]
}

const [CELL, REACH] = [19, 13]
const HERD = 170
type Wild = { kind: number; root: T.Group; legs: T.Object3D[]; x: number; z: number; yaw: number; step: number; busy: number; go: boolean; home: [number, number]; key: string }
export type Seen = { id: string; name: string; at: T.Vector3 }
export type Wildlife = ReturnType<typeof startWildlife>
export function startWildlife(scene: T.Scene, body: Body, land: Land, seed: number, swept: (x: number, z: number) => boolean, /** What was cut down. */ gone: Set<string>) {
  const { plants, beasts } = lifeOf(body)
  const roll = dice(seed + 77)
  const root = new T.Group()
  scene.add(root)
  const faces = still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  const lines = still(pen(0.7))
  const made: { dispose: () => void }[] = [faces, lines]
  const MOST = 240
  /** All of one kind at once. The ink is drawn as many times as its faces are, which three only does for meshes unless one says so. */
  const stand = plants.map((p) => {
    const [mesh, ink] = plantOf(p, roll).build(faces, lines) as [T.Mesh, T.LineSegments]
    const many = new T.InstancedMesh(mesh.geometry, faces, MOST)
    const drawn = Object.assign(new T.LineSegments(ink.geometry, lines), { isInstancedMesh: true, instanceMatrix: many.instanceMatrix, count: 0, instanceColor: null, morphTexture: null })
    many.castShadow = many.receiveShadow = true
    many.frustumCulled = drawn.frustumCulled = false
    many.count = 0
    root.add(many, drawn)
    made.push(mesh.geometry, ink.geometry, many)
    return { p, many, drawn, spots: [] as T.Vector3[], grown: [] as { id: string; x: number; y: number; z: number; tall: number }[] }
  })
  const shapes = beasts.map((b) => beastOf(b, roll).map((s) => { const [m, i] = s.build(faces, lines) as [T.Mesh, T.LineSegments]; made.push(m.geometry, i.geometry); return [m, i] as const }))
  let strewn = ''
  function strew(x: number, z: number) {
    const [i0, j0] = [Math.round(x / CELL), Math.round(z / CELL)]
    if (strewn === `${i0} ${j0}`) return
    strewn = `${i0} ${j0}`
    const m = new T.Matrix4()
    const q = new T.Quaternion()
    for (const [n, s] of stand.entries()) {
      s.spots.length = s.grown.length = 0
      let k = 0
      for (let i = i0 - REACH; i <= i0 + REACH; i++) for (let j = j0 - REACH; j <= j0 + REACH; j++) {
        if (k >= MOST || Math.hypot(i - i0, j - j0) > REACH) continue
        const one = dice(i * 7919 + j * 104_729 + n * 613 + seed)
        // they keep together, as most things that grow do
        const grove = Math.sin(i * 0.31 + n * 2 + seed) * Math.cos(j * 0.27 - n * 1.3 + seed * 0.7) * 0.5 + 0.5
        if (one() > s.p.many * grove * 0.95) continue
        const [u, v] = [(i + one()) * CELL, (j + one()) * CELL]
        const id = `p${n} ${i} ${j}`
        if (Math.hypot(u, v) < 24 || swept(u, v) || gone.has(id)) continue
        const at = new T.Vector3(u, land.height(u, v), v)
        const tall = s.p.tall * (0.65 + one() * 0.7)
        q.setFromAxisAngle(Y, one() * 6.28)
        s.many.setMatrixAt(k++, m.compose(at, q, new T.Vector3(tall, tall, tall)))
        s.spots.push(at.clone().setY(at.y + tall))
        s.grown.push({ id, x: u, y: at.y, z: v, tall })
      }
      s.many.count = s.drawn.count = k
      s.many.instanceMatrix.needsUpdate = true
    }
  }
  const wild: Wild[] = []
  let herds = ''
  function gather(x: number, z: number) {
    const [i0, j0] = [Math.floor(x / HERD), Math.floor(z / HERD)]
    if (herds === `${i0} ${j0}` || !beasts.length) return
    herds = `${i0} ${j0}`
    for (let n = wild.length; n--; ) if (Math.hypot(wild[n].x - x, wild[n].z - z) > HERD * 2.3) wild.splice(n, 1)[0].root.removeFromParent()
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
      const key = `${i} ${j}`
      if (wild.some((w) => w.key === key)) continue
      const one = dice(i * 911 + j * 7877 + seed + 3)
      if (one() > 0.62) continue
      const kind = Math.floor(one() * beasts.length)
      const b = beasts[kind]
      const [cx, cz] = [(i + one()) * HERD, (j + one()) * HERD]
      for (let n = b.tall > 5 ? 1 : 2 + Math.floor(one() * 2); n--; ) {
        if (wild.length >= 14) break
        const [u, v, size] = [cx + (one() - 0.5) * 40, cz + (one() - 0.5) * 40, b.tall * (0.7 + one() * 0.45)]
        const o = new T.Group()
        const put = ([m, k]: readonly [T.Mesh, T.LineSegments]) => { const mesh = new T.Mesh(m.geometry, faces); mesh.castShadow = true; return new T.Group().add(mesh, new T.LineSegments(k.geometry, lines)) }
        o.add(put(shapes[kind][0]))
        const legs = Array.from({ length: b.legs }, (_, l) => {
          const leg = put(shapes[kind][1])
          const rows = b.legs / 2
          leg.position.set((l % 2 ? 1 : -1) * 0.2, 0.68, rows === 1 ? 0 : -0.3 + (0.6 * Math.floor(l / 2)) / (rows - 1))
          o.add(leg)
          return leg
        })
        o.scale.setScalar(size)
        root.add(o)
        wild.push({ kind, root: o, legs, x: u, z: v, yaw: one() * 6.28, step: one() * 6, busy: one() * 4, go: false, home: [cx, cz], key })
      }
    }
  }
  return {
    /** x and z: whoever walks here. scary: something loud, that nobody walks up to. */
    tick(x: number, z: number, seconds: number, scary: boolean) {
      strew(x, z)
      gather(x, z)
      for (const w of wild) {
        const b = beasts[w.kind]
        const [dx, dz] = [w.x - x, w.z - z]
        const far = Math.hypot(dx, dz)
        w.busy -= seconds
        let [pace, to] = [w.go ? b.pace * 0.35 : 0, w.yaw]
        if (far < (scary ? 90 : 32) && (b.shy || scary)) [pace, to] = [b.pace * 1.7, Math.atan2(-dx, -dz)]
        else if (far < 45 && !b.shy) [pace, to] = [far > 9 + b.tall ? b.pace * 0.6 : 0, Math.atan2(dx, dz)]
        else if (w.busy < 0) {
          w.busy = 2 + Math.random() * 5
          w.go = !w.go
          const [hx, hz] = [w.home[0] - w.x, w.home[1] - w.z]
          w.yaw = Math.hypot(hx, hz) > 60 ? Math.atan2(-hx, -hz) : Math.random() * 6.28
          to = w.yaw
        }
        w.yaw = to
        const r = w.root.rotation
        r.y += Math.atan2(Math.sin(to - r.y), Math.cos(to - r.y)) * (1 - Math.exp(-4 * seconds))
        w.x -= Math.sin(r.y) * pace * seconds
        w.z -= Math.cos(r.y) * pace * seconds
        w.step += (pace * seconds * 3.4) / b.tall
        w.root.position.set(w.x, land.height(w.x, w.z) + Math.abs(Math.sin(w.step)) * 0.05 * b.tall * Math.min(1, pace), w.z)
        w.legs.forEach((l, i) => void (l.rotation.x = pace ? Math.sin(w.step + ((i + (i >> 1)) % 2) * Math.PI) * 0.6 : l.rotation.x * 0.9))
      }
    },
    /** Everything that grows close by, to be cut. */
    grown: () => stand.flatMap(({ p, grown }) => grown.map((g) => ({ ...g, plant: p }))),
    sweep: () => void (strewn = ''),
    /** Whatever is within so many feet: the closest one of each kind. */
    seen(x: number, z: number, reach: number): Seen[] {
      const near = <V extends { x: number; z: number }>(all: V[]) => all.map((v) => ({ v, far: Math.hypot(v.x - x, v.z - z) })).filter((o) => o.far < reach).sort((p, q) => p.far - q.far)[0]?.v
      return [
        ...stand.flatMap(({ p, spots }) => { const at = near(spots); return at ? [{ id: p.id, name: p.name, at: at.clone() }] : [] }),
        ...beasts.flatMap((b, i) => { const w = near(wild.filter((o) => o.kind === i)); return w ? [{ id: b.id, name: b.name, at: w.root.position }] : [] }),
      ]
    },
    /** How far over what is seen its name goes, so that it is over a head and not in it. */
    over: (id: string) => { const b = beasts.find((o) => o.id === id); return b ? b.tall * (1.5 + b.neck * 0.6) : 0.5 },
    dispose() {
      root.removeFromParent()
      for (const m of made) m.dispose()
    },
  }
}
