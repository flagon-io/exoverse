/**
 * What the stores on Exo sell, drawn: what one wears, what follows one about, and what lies in the window. All of it is our own. What it
 * does out in the world is in perks.ts, what it does to the ship in shipwares.ts, and what stands at home in decor.ts.
 */
import * as T from 'three'
import { type Bought, BOUTIQUE, boutiqueOf, isHomely } from '@/rules/things/boutiques'
import { ball, block, Clay, deep, egg, loft, plate, skinOf, slab, stroke, worm } from '@/engine/paint/clay'
import { buildClub } from './club'
import { buildDoor } from './door'
import { homely } from './homely'
import { isGun, ON_GUN } from '@/rules/things/guns'
import { buildGun, shown } from '@/scene/things/guns/gun'
import { still } from '@/scene/earth/land'
import { buildShip, hullOf } from '@/scene/vehicles/ship'
import { me } from '@/state/me'
import { buildPerson } from '@/scene/people/person'
import { type Corner, PALETTE, pen } from '@/engine/paint/solid'

/** How whoever has it is moving: feet a second, whether they stand on something, and how fast they turn. */
export type Now = { speed: number; grounded: boolean; vy: number; turn: number }
export const IDLE: Now = { speed: 0, grounded: true, vy: 0, turn: 0 }
export type Thing = { root: T.Group; tick: (seconds: number, now: Now) => void; dispose: () => void }
export const c = (s: string) => new T.Color(s)
const kept = <M extends T.Material>(m: M) => { m.userData.kept = true; return m }
let ink: { faces: T.Material; lines: T.Material } | null = null
/** What nearly all of it is made of. */
export const stuff = () => (ink ??= { faces: kept(still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))), lines: kept(still(pen(0.8))) })
/** A lump of clay in one piece. */
export const lump = (draw: (k: Clay) => void, shade = true) => { const k = new Clay(); draw(k); return k.into(new T.Group(), stuff().faces, stuff().lines, shade) }
/** Something in one color that needs no light. */
export const glow = (color: string, opacity = 1) => still(new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: opacity < 1, opacity, depthWrite: opacity === 1 }))
export const scrapped = (o: T.Object3D) => {
  o.removeFromParent()
  o.traverse((m) => {
    if (!(m instanceof T.Mesh || m instanceof T.LineSegments)) return
    m.geometry.dispose()
    for (const one of [m.material].flat() as T.Material[]) if (!one.userData.kept) one.dispose()
  })
}
export const thing = (root: T.Group, tick: Thing['tick'] = () => {}): Thing => ({ root, tick, dispose: () => scrapped(root) })
const near = (a: number, b: number, fast: number, seconds: number) => a + (b - a) * (1 - Math.exp(-fast * seconds))
/** Two eyes in the look of everybody else's, that face to the front. */
export function eyesOf(size: number, apart: number) {
  const white = lump((k) => { for (const s of [-1, 1]) k.add(plate(size * 1.18, size * 1.42, [s * apart, 0, 0.02], { soft: 2.5 }), c('#1d1526')).add(plate(size, size * 1.22, [s * apart, 0, 0], { soft: 2.5 }), c('#ffffff')) }, false)
  const pupils = lump((k) => { for (const s of [-1, 1]) k.add(plate(size * 0.42, size * 0.62, [s * apart, 0, -0.02], { soft: 2.4, deep: 0.02 }), c('#1d1526')) }, false)
  const root = new T.Group().add(white, pupils)
  let time = Math.random() * 9
  return { root, tick(seconds: number, x = 0, y = 0) {
    time += seconds
    pupils.position.set(x * size * 0.24, y * size * 0.26, 0)
    const t = time % 4.3
    root.scale.y = t < 0.16 ? 0.12 + 0.88 * (Math.abs(t - 0.08) / 0.08) : 1
  } }
}

// ---------- on one's head and back: the head's anchor is just above the middle of it, the back's between the shoulders; the front is -z ----------
const WORN: Partial<Record<Bought, () => Thing>> = {
  halo() {
    const gold = glow('#ffd45c')
    const o = new T.Mesh(new T.TorusGeometry(0.92, 0.1, 8, 40).rotateX(Math.PI / 2), gold)
    // where it was sat on
    const p = o.geometry.getAttribute('position')
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) - 0.24 * Math.exp(-(((a - 0.7) / 0.3) ** 2))) }
    const rim = new T.Mesh(new T.TorusGeometry(0.92, 0.145, 8, 40).rotateX(Math.PI / 2), still(new T.MeshBasicMaterial({ color: '#8a5a1a', side: T.BackSide })))
    rim.geometry.setAttribute('position', p.clone())
    rim.scale.set(1.06, 1.35, 1.06)
    const root = new T.Group().add(new T.Group().add(o, rim))
    let time = 0
    return thing(root, (s) => { time += s; root.children[0].position.y = 1.85 + Math.sin(time * 1.7) * 0.07; root.children[0].rotation.set(0.12 + Math.sin(time * 1.1) * 0.05, time * 0.35, 0.09) })
  },
  teapot() {
    const [china, blue] = [c('#f6f0df'), c('#3f6fc4')]
    const pot = lump((k) => {
      k.add(loft([[0, 0.42, 0.42], [0.14, 0.72, 0.7], [0.42, 0.84, 0.82], [0.72, 0.68, 0.66], [0.9, 0.42, 0.4]], { soft: 2, sides: 22 }), china)
      k.add(loft([[0.32, 0.855, 0.835], [0.42, 0.865, 0.845], [0.52, 0.84, 0.82]], { soft: 2, sides: 22, open: true }), blue)
      k.add(worm([[0.7, 0.3, 0], [1.08, 0.42, 0], [1.2, 0.78, 0], [1.42, 0.98, 0]], [0.2, 0.13, 0.1]), china)
      k.add(worm([[-0.66, 0.68, 0], [-1.16, 0.74, 0], [-1.18, 0.28, 0], [-0.7, 0.22, 0]], [0.09, 0.09]), blue)
    })
    const lid = lump((k) => k.add(loft([[0, 0.46, 0.44], [0.14, 0.36, 0.34], [0.2, 0.12, 0.12]], { soft: 2, sides: 18 }), china).add(ball(0.2, 0.2, 0.2, [0, 0.3, 0]), blue))
    lid.position.y = 0.9
    const steam = [0, 1, 2, 3].map(() => new T.Mesh(new T.SphereGeometry(0.17, 8, 6), glow('#ffffff')))
    const root = new T.Group().add(new T.Group().add(pot, lid, ...steam))
    root.children[0].position.y = 0.72
    let [time, heat] = [0, 0]
    return thing(root, (s, { speed }) => {
      time += s
      heat = near(heat, speed > 9 ? 1 : speed > 1 ? 0.35 : 0.12, 1.4, s)
      lid.position.y = 0.9 + heat * Math.abs(Math.sin(time * 19)) * 0.1
      lid.rotation.z = heat * Math.sin(time * 23) * 0.12
      steam.forEach((o, i) => { const k = (time * (0.5 + heat) + i / 4) % 1; o.position.set(1.45 + k * 0.3, 1.05 + k * 1.3, Math.sin(k * 6 + i) * 0.12); o.scale.setScalar(Math.max(0.001, Math.sin(k * Math.PI) * (0.25 + heat * 1.1))) })
    })
  },
  fishbowl() {
    const R = 0.86
    const bowl = new T.Mesh(new T.SphereGeometry(R, 24, 14, 0, Math.PI * 2, 0.62), glow('#d8f6ff', 0.24))
    const rim = lump((k) => k.add(new T.TorusGeometry(R * Math.sin(0.62), 0.055, 6, 28).rotateX(Math.PI / 2).translate(0, R * Math.cos(0.62), 0), c('#eafcff')).add(loft([[-R * 0.98, 0.42, 0.42], [-R * 0.84, 0.5, 0.5]], { soft: 2 }), c('#c9a26a')))
    const water = new T.Mesh(new T.SphereGeometry(R * 0.965, 24, 10, 0, Math.PI * 2, 1.12), glow('#4fb8e0', 0.42))
    const top = new T.Mesh(new T.CircleGeometry(R * 0.965 * Math.sin(1.12), 24).rotateX(-Math.PI / 2).translate(0, R * 0.965 * Math.cos(1.12), 0), glow('#a7e6fa', 0.6))
    bowl.renderOrder = 3
    const body = lump((k) => {
      k.add(ball(0.3, 0.36, 0.62, [0, 0, 0]), c('#ff8a3d'))
      k.add(ball(0.31, 0.37, 0.12, [0, 0, 0.02]), c('#fff3d6'))
      for (const s of [-1, 1]) k.add(ball(0.05, 0.15, 0.15, [s * 0.135, 0.05, -0.18]), c('#ffffff')).add(ball(0.05, 0.08, 0.08, [s * 0.155, 0.05, -0.2]), c('#1d1526'))
      // the tie he has to wear next door
      k.put({ y: -0.16, z: -0.16, turn: [0.5, 0, 0] }, () => k.add(slab([[-0.05, 0.04], [0.05, 0.04], [0.07, -0.16], [0, -0.22], [-0.07, -0.16]], -0.03, 0.04), c('#3f4fa8')))
    }, false)
    const fin = lump((k) => k.put({ turn: [0, Math.PI / 2, 0] }, () => k.add(slab([[0, 0.05], [-0.3, 0.24], [-0.22, 0], [-0.3, -0.24], [0, -0.05]], -0.02, 0.04), c('#ff6a2a'))), false)
    fin.position.z = 0.26
    const kevin = new T.Group().add(body, fin)
    const root = new T.Group().add(new T.Group().add(rim, bowl, water, top, kevin))
    root.children[0].position.y = 1.68
    let [time, a, pace] = [0, 0, 1]
    return thing(root, (s, { turn, speed }) => {
      time += s
      pace = near(pace, Math.abs(turn) > 0.4 ? Math.sign(turn) * 2.6 : pace < 0 ? -0.8 : 0.8, 3, s)
      a += pace * s
      kevin.position.set(Math.cos(a) * 0.4, -0.16 + Math.sin(time * 1.3) * 0.1, Math.sin(a) * 0.4)
      kevin.rotation.y = -a + (pace > 0 ? Math.PI : 0)
      fin.rotation.y = Math.sin(time * (7 + Math.abs(pace) * 5)) * 0.5
      top.rotation.z = Math.sin(time * 5) * Math.min(0.12, speed * 0.008)
    })
  },
  crown() {
    const [tin, dark] = [c('#c3ccd3'), c('#8b969f')]
    const root = new T.Group().add(lump((k) => {
      const N = 6
      const up = (u: number) => { const f = (u * N) % 1; return 0.36 + 0.44 * (1 - Math.abs(f * 2 - 1)) }
      for (const [r, color] of [[0.86, tin], [0.8, dark]] as const) k.add(skinOf(N * 6, 1, (u, v) => { const a = u * Math.PI * 2; return [Math.sin(a) * r, v * up(u), -Math.cos(a) * r] }), color)
      k.ink(Array.from({ length: N * 6 + 1 }, (_, i): Corner => { const u = i / (N * 6); const a = u * Math.PI * 2; return [Math.sin(a) * 0.865, up(u), -Math.cos(a) * 0.865] }))
      k.add(new T.TorusGeometry(0.85, 0.055, 6, 32).rotateX(Math.PI / 2), dark)
      for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * Math.PI * 2; k.add(ball(0.16, 0.16, 0.16, [Math.sin(a) * 0.86, 0.84, -Math.cos(a) * 0.86], 8), tin); k.put({ x: Math.sin(a) * 0.88, y: 0.24, z: -Math.cos(a) * 0.88, turn: [0, -a, 0] }, () => k.add(ball(0.2, 0.2, 0.08, [0, 0, 0], 8), c(['#e0503f', '#3f8fd0', '#f0b92e'][i % 3]))) }
      // it says what it held, on the inside: a scrap of the label still sticks out
      k.put({ x: 0.5, y: 0.2, z: 0.73, turn: [0, Math.PI - 0.6, -0.1] }, () => k.add(slab([[-0.24, 0.12], [0.24, 0.12], [0.18, -0.12], [-0.24, -0.1]], -0.03, 0.02), c('#e0503f')))
    }))
    root.children[0].position.y = 0.82
    root.children[0].rotation.set(0.06, 0, -0.16)
    return thing(root)
  },
  wings() {
    const [paper, line] = [c('#fbf8ec'), c('#8fb4e0')]
    const shape: [number, number][] = [[0, 0.25], [0.9, 1.35], [2.3, 1.75], [2.05, 1], [2.25, 0.35], [1.7, 0], [1.75, -0.75], [1.1, -0.6], [0.8, -1.2], [0, -0.45]]
    const one = (side: number) => {
      const o = lump((k) => k.put({ size: [side, 1, 1] }, () => {
        k.add(slab(shape, 0, 0.05), paper)
        for (const t of [0.24, 0.52, 0.8]) k.add(stroke([[0.12, t - 0.45], [1 + t * 0.6, t * 0.9 - 0.1], [1.7 + t * 0.4, t * 1.15]], 0.035, -0.006, 0.062), line)
        k.add(stroke([[0.05, 0.1], [0.9, 0.75], [2.15, 1.65]], 0.05, -0.01, 0.07), c('#e58a8a'))
        k.ink([...shape, shape[0]].map(([x, y]): Corner => [x, y, 0.055]), [[0, -0.1, 0.055], [1.7, 0, 0.055]], [[0, 0, 0.055], [2.25, 0.35, 0.055]])
      }))
      const arm = new T.Group().add(o)
      arm.position.set(side * 0.14, 0.1, 0.12)
      return arm
    }
    const [l, r] = [one(-1), one(1)]
    const root = new T.Group().add(l, r, lump((k) => k.add(block(0.4, 0.9, 0.16, [0, 0.05, 0.06]), c('#e8b23a'))))
    let [time, open] = [0, 0.7]
    return thing(root, (s, { grounded, speed }) => {
      time += s
      open = near(open, grounded ? 0.75 : 0.1, 8, s)
      const flap = grounded ? Math.sin(time * 1.7) * 0.07 + Math.sin(time * 9) * Math.min(0.12, speed * 0.008) : Math.sin(time * 17) * 0.75
      ;[l, r].forEach((o, i) => { const k = i ? 1 : -1; o.rotation.set(0.1, -k * (open + flap), 0) })
    })
  },
  cape() {
    const [N, M] = [8, 11]
    const geo = (off: number) => { const g = new T.PlaneGeometry(1, 1, N, M); g.userData.off = off; return g }
    const sides = [[0, '#c23b3b'], [0.05, '#f0b92e']] as const
    const cloth = sides.map(([off, color]) => { const m = new T.Mesh(geo(off), still(new T.MeshLambertMaterial({ color, side: off ? T.BackSide : T.FrontSide }))); m.castShadow = !off; m.frustumCulled = false; return m })
    const root = new T.Group().add(...cloth, lump((k) => k.add(worm([[-0.72, 0.72, -0.1], [0, 0.8, 0.16], [0.72, 0.72, -0.1]], [0.13, 0.17, 0.13]), c('#a42f2f')).add(ball(0.24, 0.24, 0.14, [-0.7, 0.7, -0.22]), c('#f0b92e')).add(ball(0.24, 0.24, 0.14, [0.7, 0.7, -0.22]), c('#f0b92e'))))
    let [time, blow] = [0, 0.4]
    return thing(root, (s, { speed, grounded }) => {
      time += s * (1 + speed * 0.03)
      blow = near(blow, grounded ? 0.42 + Math.min(0.5, speed * 0.03) : 1.05, 3, s)
      for (const m of cloth) {
        const p = m.geometry.getAttribute('position')
        for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
          const [u, v] = [i / N - 0.5, j / M]
          // the wind comes from in front, and goes down it in waves
          const wave = Math.sin(v * 7 - time * 6 + u * 2.4) * 0.16 * v + Math.sin(v * 3 - time * 3.1 - u * 4) * 0.12 * v
          const out = blow * (v * 1.2 + v * v * 0.9)
          p.setXYZ(j * (N + 1) + i, u * (1.35 + v * 1.25) + Math.sin(time * 2.2 + v * 4) * 0.08 * v, 0.76 - v * 3 * Math.cos(Math.min(1.2, blow * 0.8)) + wave * 0.5, 0.2 + out + wave + (0.25 - u * u) * 0.4 - (m.geometry.userData.off as number))
        }
        p.needsUpdate = true
        m.geometry.computeVertexNormals()
      }
    })
  },
  windup() {
    const brass = c('#d9a441')
    const key = lump((k) => {
      k.add(new T.CylinderGeometry(0.11, 0.11, 0.7, 12).rotateX(Math.PI / 2).translate(0, 0, 0.35), deep(brass))
      for (const s of [-1, 1]) k.add(new T.TorusGeometry(0.36, 0.13, 8, 20).translate(s * 0.46, 0, 0.82), brass)
      k.add(block(0.36, 0.26, 0.24, [0, 0, 0.78]), brass)
    })
    const root = new T.Group().add(key, lump((k) => k.add(new T.CylinderGeometry(0.28, 0.32, 0.14, 16).rotateX(Math.PI / 2).translate(0, 0, 0.02), c('#8a5a2a'))))
    let [fast, a] = [0.8, 0]
    return thing(root, (s, { speed }) => { fast = near(fast, speed > 0.5 ? 2 + speed * 0.35 : 0, speed > 0.5 ? 5 : 0.7, s); a += fast * s; key.rotation.z = -a - (fast < 0.25 ? 0 : Math.sin(a * 9) * 0.03) })
  },
  tail() {
    const [fur, tip] = [c('#d9793a'), c('#fbe9cf')]
    const N = 8
    const joints: T.Group[] = []
    const root = new T.Group()
    let into: T.Group = root
    for (let i = 0; i < N; i++) {
      const g = lump((k) => { const r = [0.15, 0.2, 0.27, 0.33, 0.36, 0.33, 0.25, 0.14][i]; k.add(ball(r * 2, r * 2, 0.62, [0, 0, 0.24], 12), i > 5 ? tip : i % 2 ? fur : fur.clone().multiplyScalar(0.86)) })
      g.position.set(0, i ? 0 : -1.2, i ? 0.37 : -0.05)
      into.add(g)
      joints.push(g)
      into = g
    }
    let [time, up, wag, low] = [0, 0.3, 0.1, 0.35]
    return thing(root, (s, { speed, grounded, turn }) => {
      time += s
      up = near(up, !grounded ? 0.5 : speed > 9 ? 0.03 : speed > 0.5 ? 0.16 : 0.28, 4, s)
      low = near(low, speed > 9 ? -0.12 : 0.35, 4, s)
      wag = near(wag, !grounded ? 0.05 : speed > 0.5 ? 0.17 : 0.1, 4, s)
      joints.forEach((g, i) => g.rotation.set(i ? -up * (i < 5 ? 0.9 : 0.4) : low - up, Math.sin(time * (speed > 0.5 ? 7 : 2.4) - i * 0.55) * wag - Math.max(-3, Math.min(3, turn)) * 0.03, 0))
    })
  },
  // ---------- what a season leaves behind ----------
  twentyseven: () => thing(new T.Group().add(lump((k) => {
    // one looks through the zero, and makes do with the other two
    const [gold, dark] = [c('#ffc52e'), c('#2c2a44')]
    const say: [string, number][] = [['2', -0.93], ['0', -0.4], ['2', 0.4], ['7', 0.93]]
    const [w, h, t] = [0.2, 0.36, 0.1]
    const bar = (x: number, y: number, a: number, b: number) => k.add(new T.BoxGeometry(a, b, 0.13).translate(x, y, -1.12), gold)
    for (const [n, x] of say) {
      const wide = Math.abs(x) < 0.5 ? w * 1.55 : w
      for (const [of, dx, dy, a, b] of [['0 2 7', 0, h, wide * 2 + t, t], ['2', 0, 0, wide * 2 + t, t], ['0 2', 0, -h, wide * 2 + t, t], ['0 2 7', wide, h / 2, t, h + t], ['0 7', wide, -h / 2, t, h + t], ['0', -wide, h / 2, t, h + t], ['0 2', -wide, -h / 2, t, h + t]] as const)
        if (of.includes(n)) bar(x + dx, 0.04 + dy, a, b)
    }
    for (const e of [-1, 1]) k.add(worm([[e * 1.1, 0.12, -1.06], [e * 1.12, 0.1, -0.7], [e * 1.08, 0.04, 0.12]], [0.05, 0.05], { sides: 6 }), dark)
  }))),
  mirrorball() {
    const spins = new T.Group().add(lump((k) => {
      const [a, b, line] = [c('#dfe8f4'), c('#9fb2d6'), c('#ff9fd0')]
      const [N, M, r] = [14, 9, 0.62]
      // each of its mirrors is flat, and no two next to each other are the same
      for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
        const at = (u: number, v: number): Corner => { const [p, q] = [(u / N) * Math.PI * 2, (v / M) * Math.PI]; return [Math.sin(p) * Math.sin(q) * r, Math.cos(q) * r, Math.cos(p) * Math.sin(q) * r] }
        k.add(skinOf(1, 1, (u, v) => at(i + u, j + v), false), (i * 5 + j * 3) % 7 === 0 ? line : (i + j) % 2 ? a : b)
      }
      for (let j = 2; j < M - 1; j += 2) k.ink(Array.from({ length: 29 }, (_, i): Corner => { const [p, q] = [(i / 28) * Math.PI * 2, (j / M) * Math.PI]; return [Math.sin(p) * Math.sin(q) * r * 1.01, Math.cos(q) * r * 1.01, Math.cos(p) * Math.sin(q) * r * 1.01] }))
    }))
    const pole = lump((k) => { k.add(worm([[0.62, 0.55, 0.25], [0.7, 1.7, 0.25], [0.5, 3.3, 0.1], [0, 3.45, 0]], [0.06, 0.05], { sides: 6 }), c('#2c2a44')); k.add(loft([[0.5, 1.09, 1.12], [0.68, 1.09, 1.12]], { soft: 2.3, sides: 24, open: true }), c('#ff6fa0')) })
    const string = lump((k) => k.add(new T.CylinderGeometry(0.02, 0.02, 1, 5).translate(0, -0.5, 0), c('#2c2a44')), false)
    string.position.y = 3.45
    let time = 0
    return thing(new T.Group().add(spins, pole, string), (s) => {
      time += s
      // once a minute it is midnight somewhere
      const t = time % 60
      const down = t > 50 ? Math.min(1, (t - 50) / 8) : Math.max(0, 1 - t / 1.5)
      spins.position.y = 2.75 - down * 1.05
      spins.rotation.y = time * 1.4
      string.scale.y = 3.45 - spins.position.y - 0.55
    })
  },
  googly() {
    const [r, x] = [0.42, 0.44]
    const root = new T.Group().add(lump((k) => { for (const e of [-1, 1]) { k.add(new T.CylinderGeometry(r, r, 0.12, 26).rotateX(Math.PI / 2).translate(e * x, 0.05, -1.08), c('#fdfbf3')); k.ink(Array.from({ length: 27 }, (_, i): Corner => [e * x + Math.sin(i * 0.24166) * r, 0.05 + Math.cos(i * 0.24166) * r, -1.145])); k.add(worm([[e * 0.84, 0.1, -1.02], [e * 1.08, 0.1, -0.66], [e * 1.08, 0.06, 0.1]], [0.04, 0.04], { sides: 6 }), c('#2c2a44')) } }))
    // each hangs on nothing, and rolls about in there by itself
    const loose = [-1, 1].map((e) => { const o = lump((k) => k.add(new T.CylinderGeometry(0.2, 0.2, 0.05, 18).rotateX(Math.PI / 2), c('#1d1526')), false); root.add(o); return { o, e, px: 0, py: -0.2, vx: 0, vy: 0 } })
    let [vy, fast] = [0, 0]
    return thing(root, (s, now) => {
      const t = Math.min(0.033, s)
      const [dy, df] = [now.vy - vy, now.speed - fast]
      ;[vy, fast] = [now.vy, now.speed]
      for (const p of loose) {
        p.vy += -7 * t - Math.max(-9, Math.min(9, dy)) * 0.22 + (now.grounded && now.speed > 1 ? Math.sin(performance.now() / 70 + p.e) * now.speed * 0.012 : 0)
        p.vx += (Math.max(-6, Math.min(6, now.turn)) * 0.5 + p.e * df * 0.06) * t * 6 + (now.speed > 1 ? Math.cos(performance.now() / 110 + p.e * 2) * now.speed * 0.008 : 0)
        p.vx *= 1 - 1.6 * t; p.vy *= 1 - 0.7 * t
        p.px += p.vx * t; p.py += p.vy * t
        const far = Math.hypot(p.px, p.py)
        if (far > 0.21) { const [nx, ny] = [p.px / far, p.py / far]; const hit = p.vx * nx + p.vy * ny; p.px = nx * 0.21; p.py = ny * 0.21; if (hit > 0) { p.vx -= 1.55 * hit * nx; p.vy -= 1.55 * hit * ny } }
        p.o.position.set(p.e * x + p.px, 0.05 + p.py, -1.165)
      }
    })
  },
  mustache: () => thing(new T.Group().add(lump((k) => {
    for (const e of [-1, 1]) k.add(worm([[0, -0.47, -1.14], [e * 0.24, -0.45, -1.14], [e * 0.5, -0.56, -1.04], [e * 0.74, -0.42, -0.9], [e * 0.76, -0.27, -0.88]], [0.09, 0.15, 0.13, 0.07, 0.02], { sides: 9, steps: 16 }), c('#4a2d1c'))
  }))),
  antlers() {
    const root = new T.Group().add(lump((k) => {
      k.add(loft([[0.58, 1.07, 1.09], [0.76, 1.03, 1.05]], { soft: 2.4, sides: 24, open: true }), c('#d5453f'))
      for (const e of [-1, 1]) {
        const horn = c('#a9713f')
        k.add(worm([[e * 0.5, 0.95, 0], [e * 0.72, 1.45, 0.03], [e * 1.06, 1.85, 0.06], [e * 1.12, 2.4, 0.02]], [0.13, 0.12, 0.1, 0.05], { sides: 8 }), horn)
        k.add(worm([[e * 0.7, 1.4, 0.03], [e * 0.52, 1.75, -0.06], [e * 0.54, 2.06, -0.08]], [0.1, 0.08, 0.04], { sides: 7 }), horn)
        k.add(worm([[e * 0.98, 1.78, 0.05], [e * 1.36, 1.98, 0.02], [e * 1.52, 2.3, 0]], [0.09, 0.08, 0.04], { sides: 7 }), horn)
        k.add(ball(0.26, 0.26, 0.26, [e * 1.06, 1.62, -0.06], 10), c('#ffc52e'))
      }
    }))
    let time = 0
    return thing(root, (s, now) => { time += s; root.rotation.z = now.grounded && now.speed > 1 ? Math.sin(time * 11) * 0.035 : 0 })
  },
  snowcap: () => thing(new T.Group().add(lump((k) => {
    const [snow, shade, stick] = [c('#fbfdff'), c('#dbe8f6'), c('#6b4a35')]
    k.add(loft([[0.52, 1.02, 1.04], [0.6, 1.16, 1.18], [0.84, 1.14, 1.16], [1.2, 0.92, 0.94], [1.5, 0.52, 0.54], [1.62, 0.16, 0.16]], { soft: 2.3, sides: 26 }), snow)
    for (const [a, r, h] of [[0.4, 0.34, 0.5], [2.1, 0.3, 0.54], [3.7, 0.36, 0.48], [5.2, 0.28, 0.52]] as const) k.add(ball(r * 1.6, r, r * 1.6, [Math.sin(a) * 1.02, h + 0.06, Math.cos(a) * 1.04], 9), shade)
    // somebody small has already been there
    k.add(ball(0.42, 0.42, 0.42, [0.1, 1.76, 0], 10), snow).add(ball(0.28, 0.28, 0.28, [0.1, 2.05, 0], 10), snow)
    for (const e of [-1, 1]) k.add(worm([[0.1 + e * 0.18, 1.8, 0], [0.1 + e * 0.44, 1.98, 0]], [0.022, 0.018], { sides: 5 }), stick)
    k.add(new T.ConeGeometry(0.04, 0.16, 6).rotateX(-Math.PI / 2).translate(0.1, 2.05, -0.2), c('#ff8a3c'))
  }))),
  // ---------- from the shops of the earth ----------
  beanie: () => thing(new T.Group().add(lump((k) => {
    const [wool, band] = [c('#d5563f'), c('#fff0d6')]
    k.add(loft([[0.42, 1.05, 1.05], [0.62, 1.07, 1.07], [0.62, 1, 1], [0.92, 0.92, 0.94], [1.2, 0.64, 0.68], [1.36, 0.24, 0.26]], { soft: 2.5, sides: 24 }), wool)
    k.add(loft([[0.36, 1.08, 1.08], [0.44, 1.12, 1.12], [0.64, 1.1, 1.1], [0.7, 1.04, 1.04]], { soft: 2.5, sides: 24, open: true }), band)
    k.add(ball(0.5, 0.46, 0.5, [0, 1.5, 0], 12), band)
  }))),
  strawhat: () => thing(new T.Group().add(lump((k) => {
    const [straw, band] = [c('#e9c46a'), c('#c9402f')]
    k.add(loft([[0.62, 1.75, 1.7], [0.68, 1.78, 1.73], [0.72, 1.1, 1.08]], { soft: 2, sides: 28 }), straw).add(loft([[0.7, 1, 1], [1.2, 0.92, 0.92], [1.32, 0.78, 0.78]], { soft: 2.4, sides: 24 }), straw)
    k.add(loft([[0.71, 1.03, 1.03], [0.92, 1, 1]], { soft: 2.4, sides: 24, open: true }), band)
    for (const r of [1.3, 1.52]) k.ink(Array.from({ length: 33 }, (_, i): Corner => [Math.sin(i * 0.19635) * r, 0.725, Math.cos(i * 0.19635) * r]))
  }))),
  shades: () => thing(new T.Group().add(lump((k) => {
    const [dark, shine] = [c('#1d1b2c'), c('#5a6a9a')]
    for (const e of [-1, 1]) {
      k.add(plate(0.74, 0.5, [e * 0.42, 0, -1.06], { soft: 3.2, deep: 0.08 }), dark)
      k.put({ x: e * 0.5, y: 0.08, z: -1.075, turn: [0, 0, -0.5] }, () => k.add(new T.BoxGeometry(0.07, 0.26, 0.012), shine))
      k.add(worm([[e * 0.78, 0.1, -1.02], [e * 1.06, 0.1, -0.7], [e * 1.08, 0.06, 0.1]], [0.05, 0.05], { sides: 6 }), dark)
    }
    k.add(new T.BoxGeometry(0.2, 0.08, 0.07).translate(0, 0.08, -1.04), dark)
  }))),
  partyhat() {
    const root = new T.Group().add(lump((k) => {
      k.add(loft([[0, 0.5, 0.5], [1.15, 0.03, 0.03]], { soft: 2, sides: 20 }), c('#4fb8e0'))
      for (const [y, color] of [[0.16, '#ffd23e'], [0.5, '#ff6fa0'], [0.82, '#ffd23e']] as const) { const r = 0.5 - y * 0.409; k.add(loft([[y, r + 0.012, r + 0.012], [y + 0.13, r - 0.041, r - 0.041]], { soft: 2, sides: 20, open: true, thick: 0.01 }), c(color)) }
      for (let i = 0; i < 6; i++) k.put({ y: 1.16, turn: [i * 1.1, i * 0.9, i * 1.7] }, () => k.add(new T.BoxGeometry(0.05, 0.5, 0.05), c(i % 2 ? '#ff6fa0' : '#ffd23e')))
    }))
    root.children[0].position.set(0.12, 0.86, 0)
    root.children[0].rotation.z = -0.14
    return thing(root)
  },
  helmet: () => thing(new T.Group().add(lump((k) => {
    const [shell, dark] = [c('#ffb02e'), c('#2c2a44')]
    k.add(loft([[0.34, 1.12, 1.2], [0.6, 1.16, 1.24], [0.95, 1.02, 1.1], [1.2, 0.72, 0.8], [1.32, 0.34, 0.4]], { soft: 2.3, sides: 26 }), shell)
    k.add(loft([[0.3, 1.13, 1.21], [0.4, 1.17, 1.25]], { soft: 2.3, sides: 26, open: true }), dark)
    for (const x of [-0.5, 0, 0.5]) k.add(worm([[x, 0.72, -1.13 + Math.abs(x) * 0.2], [x * 0.9, 1.1, -0.84 + Math.abs(x) * 0.16], [x * 0.7, 1.3 - Math.abs(x) * 0.1, -0.34]], [0.08, 0.1, 0.06], { sides: 7 }), dark)
    for (const e of [-1, 1]) k.add(worm([[e * 1.08, 0.36, -0.1], [e * 1, -0.4, -0.3], [e * 0.4, -0.95, -0.62]], [0.035, 0.035], { sides: 5 }), dark)
  }))),
  headphones: () => thing(new T.Group().add(lump((k) => {
    const [dark, color] = [c('#33344a'), c('#ff6f5a')]
    k.add(worm(Array.from({ length: 9 }, (_, i): Corner => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 1.12, 0.05 + Math.sin(a) * 1.12, 0.05] }), [0.08, 0.13, 0.08], { sides: 8, steps: 20 }), dark)
    for (const e of [-1, 1]) k.put({ x: e * 1.06, y: -0.05, z: 0.05, turn: [0, 0, Math.PI / 2] }, () => k.add(loft([[-0.14, 0.34, 0.34], [-0.1, 0.4, 0.4], [0.1, 0.4, 0.4], [0.14, 0.34, 0.34]], { soft: 2, sides: 18 }), dark).add(loft([[-0.19, 0.22, 0.22], [0.19, 0.22, 0.22]], { soft: 2, sides: 16 }), color))
  }))),
  backpack: () => thing(new T.Group().add(lump((k) => {
    const [cloth, dark, strap] = [c('#3f8f8a'), c('#2c6a68'), c('#c98f52')]
    k.add(block(1.5, 1.9, 0.72, [0, -0.45, 0.46], { soft: 4.5, bevel: 0.2 }), cloth).add(block(1.12, 0.72, 0.3, [0, -0.86, 0.9], { soft: 5, bevel: 0.1 }), dark).add(block(1.4, 0.5, 0.8, [0, 0.36, 0.47], { soft: 4.5, bevel: 0.18 }), dark)
    for (const e of [-1, 1]) k.add(block(0.14, 0.62, 0.05, [e * 0.36, 0.12, 0.9], { soft: 9, bevel: 0.01 }), strap).add(block(0.24, 0.8, 0.36, [e * 0.84, -0.72, 0.46], { soft: 4 }), dark)
    k.add(worm([[-0.2, 0.6, 0.4], [-0.16, 0.82, 0.4], [0.16, 0.82, 0.4], [0.2, 0.6, 0.4]], [0.05, 0.05], { sides: 6 }), strap)
    k.add(ball(0.12, 0.2, 0.08, [0, -0.72, 1.08], 8), strap)
  }))),
  scarf: () => { const [a, b] = SCARF.map(c); return thing(new T.Group().add(lump((k) => k.put({ y: 0.95, z: -0.55 }, () => k.add(new T.TorusGeometry(0.62, 0.2, 8, 24).rotateX(Math.PI / 2), a).put({ y: 0.2, turn: [0.12, 0, 0.1] }, () => k.add(new T.TorusGeometry(0.58, 0.16, 8, 24).rotateX(Math.PI / 2), b)))))) },
}
export const SCARF = ['#c9542f', '#f1dfb8', '#2f8f8c', '#e8b23a']
export const wornOf = (id: Bought): Thing | null => WORN[id]?.() ?? null

// ---------- what follows one: each stands on the origin and looks to -z ----------
/** How it goes: how fast, and how long it has stood. */
export type Going = Now & { still: number; /** Where whoever it belongs to is, from where it looks. */ to: T.Vector3 }
export type Creature = { root: T.Group; tick: (seconds: number, now: Going) => void; dispose: () => void }
const creature = (root: T.Group, tick: Creature['tick']): Creature => ({ root, tick, dispose: () => scrapped(root) })
const CREATURES: Partial<Record<Bought, () => Creature>> = {
  corner() {
    const [wall, stripe, wood, board] = [c('#e9c7a0'), c('#dba987'), c('#a8683f'), c('#fbf3df')]
    const T_ = 0.22
    const room = lump((k) => {
      k.add(block(3.2, 0.2, 3.2, [0, 0.5, 0], { soft: 12, bevel: 0.02 }), wood)
      for (const x of [-0.95, -0.32, 0.32, 0.95]) k.ink([[x, 0.61, -1.6], [x, 0.61, 1.6]])
      // two walls that meet at the back, on the left
      for (const turn of [0, 1]) k.put({ turn: [0, turn ? Math.PI / 2 : 0, 0] }, () => {
        k.add(new T.BoxGeometry(3.2, 3.8, T_).translate(0, 2.4, 1.6 - T_ / 2), wall)
        for (let i = 0; i < 5; i++) k.add(new T.BoxGeometry(0.26, 3.3, 0.02).translate(-1.3 + i * 0.6, 2.55, 1.6 - T_ - 0.012), stripe)
        k.add(new T.BoxGeometry(3.2, 0.36, 0.07).translate(0, 0.78, 1.6 - T_ - 0.03), board)
        k.ink([[-1.6, 4.3, 1.6 - T_], [1.6, 4.3, 1.6 - T_]], [[-1.6, 0.6, 1.6], [-1.6, 4.3, 1.6], [1.6, 4.3, 1.6], [1.6, 0.6, 1.6]], [[-1.6, 0.97, 1.6 - T_ - 0.07], [1.6, 0.97, 1.6 - T_ - 0.07]])
      })
      // a picture of the room it was in
      k.put({ x: -0.15, y: 2.9, z: 1.34, turn: [0, 0, 0.09] }, () => k.add(new T.BoxGeometry(1.1, 0.85, 0.08), c('#5a3a2c')).add(new T.BoxGeometry(0.9, 0.65, 0.09), c('#9fd3e0')).add(slab([[-0.3, -0.25], [0.3, -0.25], [0.3, 0.05], [0, 0.26], [-0.3, 0.05]], -0.06, 0.02), c('#f0b92e')))
    })
    const feet = [-0.7, 0.7].map((x) => { const f = lump((k) => k.add(new T.CylinderGeometry(0.13, 0.13, 0.42, 8).translate(0, 0.32, 0), c('#33304a')).add(ball(0.5, 0.26, 0.78, [0, 0.12, -0.12]), c('#33304a'))); f.position.set(x, 0, -0.2); return f })
    // turned so that the open side is what one sees of it
    room.rotation.y = -Math.PI / 4
    const top = new T.Group().add(room)
    const root = new T.Group().add(top, ...feet)
    let [walk, lean] = [0, 0]
    return creature(root, (s, { speed, still, turn }) => {
      walk += s * (speed < 0.4 ? 0 : 5 + speed * 0.7)
      const going = Math.min(1, speed / 3)
      feet.forEach((f, i) => { const a = walk + i * Math.PI; f.position.y = Math.max(0, Math.sin(a)) * 0.34 * going; f.position.z = -0.2 + Math.cos(a) * 0.45 * going })
      lean = near(lean, going * 0.09, 5, s)
      top.rotation.set(-lean, 0, Math.sin(walk) * 0.07 * going + turn * 0.02)
      // once it stands behind somebody it breathes out
      top.scale.y = 1 + (still > 1 ? Math.sin(still * 1.8) * 0.012 : 0)
      top.position.y = Math.abs(Math.sin(walk)) * 0.12 * going
    })
  },
  weather() {
    const [day, wet] = [c('#fbfaff'), c('#9aa3bd')]
    const paint = still(new T.MeshLambertMaterial({ color: '#fbfaff' }))
    const cloud = new T.Group()
    for (const [x, y, z, r] of [[0, 0.1, 0, 0.82], [-0.85, -0.12, 0.05, 0.58], [0.88, -0.1, -0.05, 0.6], [-0.35, 0.5, 0.1, 0.55], [0.45, 0.42, 0, 0.5], [1.4, -0.28, 0, 0.34], [-1.36, -0.3, 0, 0.36]] as const) { const o = new T.Mesh(new T.SphereGeometry(r, 14, 10), paint); o.position.set(x, y, z); o.scale.y = 0.86; o.castShadow = true; cloud.add(o) }
    const eyes = eyesOf(0.26, 0.24)
    eyes.root.position.set(0, 0.08, -0.84)
    const sun = new T.Group().add(new T.Mesh(new T.SphereGeometry(0.42, 16, 12), glow('#ffd45c')), ...Array.from({ length: 8 }, (_, i) => { const o = new T.Mesh(new T.ConeGeometry(0.09, 0.26, 4).translate(0, 0.62, 0), glow('#ffb53a')); o.rotation.z = (i / 8) * Math.PI * 2; return o }))
    const drops = Array.from({ length: 12 }, () => new T.Mesh(new T.CapsuleGeometry(0.035, 0.24, 2, 5), glow('#5aa9e6')))
    const root = new T.Group().add(new T.Group().add(cloud, eyes.root, sun), ...drops)
    let [time, gray] = [0, 0]
    return creature(root, (s, { still: stood, to, speed }) => {
      time += s
      gray = near(gray, stood > 4 ? 1 : 0, 1.6, s)
      paint.color.copy(day).lerp(wet, gray)
      const high = 5.4 + Math.sin(time * 1.2) * 0.16
      root.children[0].position.y = high
      root.children[0].rotation.z = Math.sin(time * 0.8) * 0.04
      cloud.scale.set(1 + Math.sin(time * 2) * 0.015 + speed * 0.004, 1 - speed * 0.004, 1)
      sun.position.set(0.95, 0.35 + (1 - gray) * 0.42, 0.35)
      sun.scale.setScalar(Math.max(0.001, 1 - gray))
      sun.children.forEach((o, i) => i && (o.rotation.z = ((i - 1) / 8) * Math.PI * 2 + time * 0.5))
      eyes.tick(s, Math.max(-1, Math.min(1, to.x * 0.3)), -0.7)
      drops.forEach((o, i) => { const k = (time * 1.5 + i * 0.37) % 1; o.visible = gray > 0.55; o.position.set(((i * 0.618) % 1) * 2.3 - 1.15, (high - 0.6) * (1 - k), ((i * 0.381) % 1) * 0.9 - 0.45) })
    })
  },
  pebble() {
    const g = new T.IcosahedronGeometry(0.62, 1)
    const p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const k = 1 + 0.16 * Math.sin(x * 5.1 + y * 3.3) * Math.cos(z * 4.7 + 1); p.setXYZ(i, x * k * 1.25, Math.max(-0.36, y * k * 0.82), z * k) }
    g.computeVertexNormals()
    const root = new T.Group().add(lump((k) => { k.at = new T.Matrix4().makeTranslation(0, 0.36, 0); k.add(g, c('#8f8b9c')); k.add(ball(0.32, 0.1, 0.24, [0.24, 0.46, -0.12], 8), c('#7ba35a')) }))
    // nothing moves. That is the point
    return creature(root, () => {})
  },
  queue() {
    const who = (i: number) => {
      const [skin, coat, hat] = ([['#9ad0a0', '#6a5a8a', '#33304a'], ['#e2a0b8', '#c98d3a', '#7a4a30'], ['#8fb8e8', '#4a7a6a', '#c9542f']] as const)[i].map(c)
      const tall = [2.2, 3, 2.5][i]
      const body = lump((k) => {
        k.add(loft([[0.3, 0.52, 0.42], [0.5, 0.58, 0.46], [tall * 0.62, 0.4, 0.34], [tall * 0.68, 0.24, 0.22]], { soft: 2.4, sides: 16 }), coat)
        const head = egg({ w: 0.42, h: 0.42, d: 0.4, y: tall * 0.68 + 0.34 })
        k.add(head.solid(18, 10), skin)
        k.ink([[0, 0.4, -0.47], [0, tall * 0.6, -0.36]])
        if (i === 0) k.add(loft([[tall * 0.68 + 0.68, 0.56, 0.54], [tall * 0.68 + 0.74, 0.56, 0.54], [tall * 0.68 + 0.74, 0.34, 0.33], [tall * 0.68 + 1.08, 0.32, 0.31]], { soft: 2 }), hat)
        if (i === 1) k.add(block(0.72, 0.5, 0.26, [0.62, 0.72, -0.05]), hat).add(new T.TorusGeometry(0.12, 0.035, 5, 10).translate(0.62, 1.02, -0.05), hat)
        if (i === 2) k.add(loft([[tall * 0.68 + 0.62, 0.45, 0.44], [tall * 0.68 + 0.9, 0.24, 0.24], [tall * 0.68 + 0.98, 0.08, 0.08]], { soft: 2 }), hat).add(ball(0.2, 0.2, 0.2, [0, tall * 0.68 + 1.04, 0], 8), c('#fbf3df'))
        // a ticket, held up in front
        k.put({ x: -0.44, y: tall * 0.46, z: -0.42, turn: [-0.3, 0.2, 0.1] }, () => k.add(new T.BoxGeometry(0.3, 0.42, 0.03), c('#fffbe8')).add(new T.BoxGeometry(0.18, 0.05, 0.04).translate(0, 0.06, 0), c('#c9542f')))
      })
      const eyes = eyesOf(0.17, 0.14)
      eyes.root.position.set(0, tall * 0.68 + 0.38, -0.42)
      const feet = [-0.22, 0.22].map((x) => { const f = lump((k) => k.add(ball(0.32, 0.24, 0.5, [0, 0.12, -0.06]), c('#33304a'))); f.position.x = x; return f })
      const top = new T.Group().add(body, eyes.root)
      return { root: new T.Group().add(top, ...feet), top, eyes, feet }
    }
    const all = [0, 1, 2].map(who)
    const root = new T.Group().add(...all.map((o) => o.root))
    all.forEach((o, i) => (o.root.position.z = i * 1.9))
    root.userData.each = all.map((o) => o.root)
    let time = 0
    const was = all.map(() => new T.Vector3())
    const pace = all.map(() => 0)
    return creature(root, (s, { still: stood }) => {
      time += s
      all.forEach((o, i) => {
        pace[i] = near(pace[i], s > 0 ? Math.min(20, was[i].distanceTo(o.root.position) / s) : 0, 8, s)
        was[i].copy(o.root.position)
        const go = Math.min(1, pace[i] / 3)
        const a = time * (9 + pace[i] * 0.5) + i * 1.3
        o.feet.forEach((f, n) => { f.position.y = Math.max(0, Math.sin(a + n * Math.PI)) * 0.26 * go; f.position.z = Math.cos(a + n * Math.PI) * 0.26 * go })
        o.top.position.y = Math.abs(Math.sin(a)) * 0.12 * go
        // whoever has waited for a while leans out to see what is taking so long
        const out = stood > 3 ? Math.max(0, Math.sin(time * 0.7 + i * 2.1)) ** 3 : 0
        o.top.rotation.set(0, out * (i % 2 ? -0.4 : 0.4), out * (i % 2 ? 0.3 : -0.3) + Math.sin(a) * 0.06 * go)
        o.eyes.tick(s, out * (i % 2 ? 1 : -1), stood > 3 && Math.sin(time * 0.9 + i) > 0.7 ? -1 : 0)
      })
    })
  },
  hole() {
    const flat = (r: number, y: number, color: string) => { const o = new T.Mesh(new T.CircleGeometry(r, 36).rotateX(-Math.PI / 2).translate(0, y, 0), glow(color)); return o }
    const rim = lump((k) => { for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2; const r = 1.42 + Math.sin(i * 2.7) * 0.07; k.add(ball(0.62, 0.2 + (i % 3) * 0.05, 0.46, [Math.cos(a) * r, 0.05, Math.sin(a) * r], 8), c(i % 2 ? '#8a6a52' : '#a4805f')) } })
    // darker the deeper it gets, in three steps, and it goes on after that
    const down = [flat(1.4, 0.035, '#4a3a5e'), flat(1.14, 0.05, '#2c2342'), flat(0.86, 0.065, '#150f24')]
    const eyes = eyesOf(0.4, 0.32)
    eyes.root.rotation.x = -Math.PI / 2 + 0.25
    eyes.root.position.set(0, 0.2, 0)
    const root = new T.Group().add(new T.Group().add(rim, ...down, eyes.root))
    let time = 0
    return creature(root, (s, { speed, to, still: stood }) => {
      time += s
      const k = Math.min(0.24, speed * 0.018)
      root.children[0].scale.set(1 - k * 0.7 + Math.sin(time * 2) * 0.015, 1, 1 + k + Math.cos(time * 2) * 0.015)
      down.forEach((o, i) => { o.position.x = Math.sin(time * 0.9 + i) * 0.03 * i; o.position.z = Math.min(0.2, speed * 0.012) * i })
      eyes.root.position.y = 0.2 + (stood > 1 ? Math.max(0, Math.sin(time * 0.8)) * 0.12 : 0)
      eyes.tick(s, Math.max(-1, Math.min(1, to.x * 0.4)), Math.max(-1, Math.min(1, -to.z * 0.4)))
    })
  },
  star() {
    const core = new T.Mesh(new T.SphereGeometry(0.24, 16, 12), glow('#fff3b8'))
    const skin = new T.Mesh(new T.SphereGeometry(0.31, 16, 12), still(new T.MeshBasicMaterial({ color: '#ffb53a', side: T.BackSide })))
    const licks = Array.from({ length: 9 }, (_, i) => { const o = new T.Mesh(new T.ConeGeometry(0.1, 0.24, 5).translate(0, 0.38, 0), glow(i % 2 ? '#ff8a3d' : '#ffd45c')); const v = new T.Vector3().setFromSphericalCoords(1, Math.acos(1 - (2 * (i + 0.5)) / 9), i * 2.4); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v); return o })
    const planet = lump((k) => k.add(ball(0.11, 0.11, 0.11, [0, 0, 0], 8), c('#5aa9e6')))
    const root = new T.Group().add(new T.Group().add(core, skin, ...licks, planet))
    let time = 0
    return creature(root, (s) => {
      time += s
      root.children[0].rotation.set(time * 0.4, time * 0.7, 0)
      licks.forEach((o, i) => o.scale.set(1, 0.7 + 0.5 * Math.abs(Math.sin(time * 3 + i * 1.9)), 1))
      // it has a planet of its own, and does not say who lives there
      planet.position.set(Math.cos(time * 2.6) * 0.62, Math.sin(time * 2.6) * 0.16, Math.sin(time * 2.6) * 0.62)
    })
  },
  blob() {
    const goo = c('#8a5bd0')
    const body = lump((k) => k.add(loft([[0, 0.72, 0.72], [0.12, 0.86, 0.84], [0.5, 0.78, 0.76], [0.9, 0.52, 0.5], [1.1, 0.2, 0.2], [1.14, 0.02, 0.02]], { soft: 2.1, sides: 22 }), goo).add(ball(0.3, 0.18, 0.1, [-0.34, 0.86, -0.42], 8), c('#d9c2ff')).add(ball(0.12, 0.09, 0.08, [-0.52, 0.66, -0.52], 8), c('#d9c2ff')).add(stroke([[-0.12, 0.3], [0, 0.25], [0.12, 0.3]], [0.03, 0.06, 0.03], -0.83, 0.1), c('#1d1526')))
    const eyes = eyesOf(0.27, 0.22)
    eyes.root.position.set(0, 0.58, -0.79)
    const top = new T.Group().add(body, eyes.root)
    const root = new T.Group().add(top)
    let [hop, time, flat, proud] = [0, 0, 0, 0]
    return creature(root, (s, { speed, still: stood, to }) => {
      time += s
      const was = hop
      if (speed > 0.6 || hop % 1 > 0.02) hop += s * 2.1
      if (Math.floor(was) !== Math.floor(hop)) { flat = 1; proud = 1; if (speed <= 0.6) hop = Math.floor(hop) }
      const k = hop % 1
      flat *= Math.exp(-7 * s)
      proud = stood > 0.2 ? proud * Math.exp(-0.8 * s) : 1
      const up = Math.sin(k * Math.PI)
      const tall = 1 + up * 0.24 - flat * 0.38 * Math.cos((1 - flat) * 9) + (stood > 0.3 ? Math.sin(time * 3) * 0.03 : 0)
      top.position.y = up * 1.3
      top.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall))
      eyes.tick(s, Math.max(-1, Math.min(1, to.x * 0.3)), 0.2 + proud * 0.6)
    })
  },
}
export const creatureOf = (id: Bought): Creature | null => CREATURES[id]?.() ?? null

// ---------- the gadgets ----------
export function umbrella(): Thing & { spread: (k: number) => void } {
  const N = 8
  const skin = new T.Group()
  const colors = ['#e0503f', '#fbf3df']
  // open, its rim curls up: it was made to be fallen with
  const at = (a: number, v: number): Corner => { const r = 2.6 * Math.sin(v * 1.25); return [Math.cos(a) * r, 1.15 * Math.cos(v * 1.45) + Math.max(0, v - 0.8) * 1.1, Math.sin(a) * r] }
  skin.add(lump((k) => {
    for (let i = 0; i < N; i++) {
      const [a0, a1] = [(i / N) * Math.PI * 2, ((i + 1) / N) * Math.PI * 2]
      k.add(skinOf(4, 7, (u, v) => { const [x, y, z] = at(a0 + (a1 - a0) * u, 1 - v); const sag = Math.sin(u * Math.PI) * 0.14 * (1 - v); return [x * (1 - sag * 0.5), y + sag, z * (1 - sag * 0.5)] }, false), c(colors[i % 2]))
      k.ink(Array.from({ length: 8 }, (_, j) => at(a0, j / 7)))
    }
  }))
  const pole = lump((k) => k.add(new T.CylinderGeometry(0.06, 0.06, 3.5, 8).translate(0, -0.45, 0), c('#33304a')).add(worm([[0, -2.1, 0], [0, -2.45, 0], [0.18, -2.65, 0], [0.4, -2.55, 0], [0.42, -2.35, 0]], [0.09, 0.09]), c('#a8683f')).add(ball(0.18, 0.3, 0.18, [0, 1.35, 0], 8), c('#33304a')))
  const root = new T.Group().add(skin, pole)
  return { ...thing(root), spread: (k) => { skin.scale.set(0.16 + k * 0.84, 1.5 - k * 0.5, 0.16 + k * 0.84); skin.position.y = -0.5 * (1 - k) } }
}
/** What goes around somebody who has a little gravity. */
export const pebbles = () => [
  ...[['#9a94a8', 0.24], ['#b98a6a', 0.18], ['#6f7f9a', 0.29]].map(([color, r], i) => lump((k) => { const g = new T.IcosahedronGeometry(r as number, 0).scale(1.2, 0.85, 1 + i * 0.1); k.add(g, c(color as string)) })),
  lump((k) => { k.add(new T.CylinderGeometry(0.2, 0.2, 0.07, 18), c('#e0503f')).add(new T.TorusGeometry(0.18, 0.03, 6, 18).rotateX(Math.PI / 2).translate(0, 0.04, 0), c('#b83a2e')); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.add(new T.CylinderGeometry(0.028, 0.028, 0.09, 6).translate(x * 0.055, 0, z * 0.055), c('#1d1526')) }),
]
/** The print of a shoe, flat on the ground and pointing to -z: its sole, and its heel. */
const sole = (k: Clay, color: T.Color) => {
  const oval = (w: number, l: number, z: number) => new T.CircleGeometry(1, 16).rotateX(-Math.PI / 2).scale(w, 1, l).translate(0, 0, z)
  k.add(oval(0.2, 0.34, -0.16), color).add(oval(0.16, 0.17, 0.33), color)
}
export type Step = 'bloom' | 'backward' | 'frost'
/** One footprint. grow: from 0, where nothing is there yet, to 1. n: which one it is, so that no two are quite the same. */
export function stepOf(kind: Step, n: number): { root: T.Group; grow: (k: number) => void } {
  if (kind === 'backward') { const root = lump((k) => k.put({ turn: [0, Math.PI, 0] }, () => sole(k, c('#3f3a55'))), false); return { root, grow: (k) => root.scale.setScalar(Math.max(0.001, Math.min(1, k * 6))) } }
  if (kind === 'frost') {
    const flat = lump((k) => { sole(k, c('#bfeaf7')); for (let i = 0; i < 6; i++) k.put({ y: 0.012, turn: [0, (i / 6) * Math.PI * 2 + n, 0] }, () => k.add(new T.BoxGeometry(0.035, 0.01, 0.62).translate(0, 0, -0.31), c('#ffffff')).add(new T.BoxGeometry(0.035, 0.01, 0.2).rotateY(0.8).translate(0.06, 0, -0.44), c('#ffffff')).add(new T.BoxGeometry(0.035, 0.01, 0.2).rotateY(-0.8).translate(-0.06, 0, -0.44), c('#ffffff'))) }, false)
    const spikes = lump((k) => { for (let i = 0; i < 4; i++) { const a = i * 1.7 + n; const h = 0.2 + ((i * 7 + n * 3) % 5) * 0.07; k.put({ x: Math.cos(a) * 0.22, z: Math.sin(a) * 0.32, turn: [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35] }, () => k.add(new T.ConeGeometry(0.07, h, 5).translate(0, h / 2, 0), c(i % 2 ? '#e8fbff' : '#8fd4ea'))) } })
    return { root: new T.Group().add(flat, spikes), grow: (k) => { flat.scale.setScalar(Math.max(0.001, Math.min(1, k * 4))); spikes.scale.setScalar(Math.max(0.001, Math.min(1, k * 1.6))) } }
  }
  const color = c(['#ff7fa8', '#ffd45c', '#8fb8ff', '#ffffff', '#ff9a5a'][n % 5])
  const leaves = lump((k) => { for (let i = 0; i < 5; i++) { const a = i * 1.35 + n; k.put({ turn: [0, a, 0] }, () => k.add(ball(0.12, 0.04, 0.42, [0, 0.07, -0.24], 7), c(i % 2 ? '#5aa84f' : '#79c25a'))) } })
  const high = 0.5 + ((n * 37) % 10) * 0.045
  const flower = lump((k) => {
    k.add(new T.CylinderGeometry(0.025, 0.035, high, 5).translate(0, high / 2, 0), c('#4f9a48'))
    k.put({ y: high, turn: [0.35, n, 0] }, () => { for (let i = 0; i < 6; i++) k.put({ turn: [0, (i / 6) * Math.PI * 2, 0] }, () => k.add(ball(0.15, 0.05, 0.24, [0, 0.02, -0.17], 7), color)); k.add(ball(0.16, 0.12, 0.16, [0, 0.04, 0], 8), c(n % 5 === 1 ? '#c9742f' : '#f0b92e')) })
  })
  return { root: new T.Group().add(leaves, flower), grow: (k) => { const pop = (v: number) => { const t = Math.max(0, Math.min(1, v)); return Math.max(0.001, t < 1 ? 1 - (1 - t) ** 2 * Math.cos(t * 7) : 1) }; leaves.scale.setScalar(pop(k * 2.4)); flower.scale.set(pop(k * 1.7 - 0.25), pop(k * 1.5 - 0.15), pop(k * 1.7 - 0.25)) } }
}
/** A shadow, as a flat figure in joints that lies on the ground: its feet at the origin, its head towards -z. All of it in one layer, so that no part shows twice. */
export function shade() {
  const m = still(new T.MeshBasicMaterial({ color: '#1d1526', transparent: true, opacity: 0.42, side: T.DoubleSide }))
  Object.assign(m, { stencilWrite: true, depthWrite: false, stencilRef: 7, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp })
  const limb = (w: number, l: number) => { const g = new T.ShapeGeometry(new T.Shape().absarc(0, 0, w, Math.PI, 0, false).lineTo(w * 0.85, -l).absarc(0, -l, w * 0.85, 0, -Math.PI, true).closePath(), 8).rotateX(-Math.PI / 2); return new T.Mesh(g, m) }
  const joint = (o: T.Object3D, x: number, z: number) => { const g = new T.Group().add(o); g.position.set(x, 0, z); return g }
  const legs = [-0.32, 0.32].map((x) => joint(limb(0.24, 1.35), x, -1.6))
  const arms = [-0.72, 0.72].map((x) => joint(limb(0.17, 0.75), x, -3.15))
  const fore = arms.map((a) => { const f = joint(limb(0.15, 0.75), 0, 0.75); a.add(f); return f })
  const body = new T.Mesh(new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2).scale(0.78, 1, 1.02).translate(0, 0, -2.4), m)
  const head = joint(new T.Mesh(new T.CircleGeometry(0.92, 28).rotateX(-Math.PI / 2).translate(0, 0, -0.8), m), 0, -3.4)
  const hat = new T.Group()
  const top = new T.Group().add(body, head, ...arms, hat)
  const root = new T.Group().add(top, ...legs)
  root.traverse((o) => { o.renderOrder = 2 })
  let time = 0
  /** what: 0 goes along with whoever it belongs to, 1 dances, 2 waves, 3 sits down with its arms crossed. k: how much it means it. */
  return { ...thing(root), pose(seconds: number, what: number, stride: number, k: number) {
    time += seconds
    const [a, b] = [Math.sin(time * 6.2), Math.sin(time * 3.1)]
    const go = Math.sin(stride) * 0.6
    const P: [top: number, head: number, al: number, ar: number, fl: number, fr: number, ll: number, lr: number, x: number][] = [
      [0, 0, 0.12 + go * 0.4, -0.12 + go * 0.4, 0, 0, go * 0.5 - 0.05, -go * 0.5 + 0.05, 0],
      [a * 0.16, -a * 0.2, 2.2 + a * 0.5, -2.2 + a * 0.5, b * 1.1, b * 1.1, -0.2 + a * 0.3, 0.2 + a * 0.3, b * 0.4],
      [0.06, 0.12, 0.2, -2.6 + a * 0.1, 0, a * 0.7, -0.08, 0.08, 0],
      [0, b * 0.12, 0.5, -0.5, -2, 2, -1.25, 1.25, 0],
    ]
    const p = P[what]
    const set = (o: T.Object3D, v: number) => (o.rotation.y = near(o.rotation.y, v * k, 9, seconds))
    set(top, -p[0]); set(head, -p[1]); set(arms[0], -p[2]); set(arms[1], -p[3]); set(fore[0], -p[4]); set(fore[1], -p[5]); set(legs[0], -p[6]); set(legs[1], -p[7])
    top.position.x = near(top.position.x, p[8], 8, seconds)
  } }
}
/** What falls out of a door. */
export const dropOf = (what: 'socks' | 'fish', i: number) => what === 'socks'
  ? lump((k) => { const [a, b] = ([['#e0503f', '#fbf3df'], ['#3f8fd0', '#ffd45c'], ['#6a5a8a', '#9ad0a0'], ['#fbf3df', '#e0503f'], ['#33304a', '#ff9a5a']] as const)[i % 5].map(c); k.add(worm([[0, 0.75, 0], [0, 0.3, 0], [0, 0.02, -0.08], [0, -0.08, -0.45]], [0.17, 0.17, 0.19, 0.14]), a).add(new T.CylinderGeometry(0.19, 0.19, 0.16, 10).translate(0, 0.72, 0), b).add(ball(0.32, 0.3, 0.26, [0, -0.08, -0.46], 8), b); if (i % 2) k.add(new T.CylinderGeometry(0.182, 0.182, 0.1, 10).translate(0, 0.45, 0), b) })
  : lump((k) => { const color = c(['#ff8a3d', '#5aa9e6', '#e2a0b8', '#8fc45c'][i % 4]); k.add(ball(0.24, 0.4, 0.8, [0, 0, 0], 10), color); k.put({ z: 0.36, turn: [0, Math.PI / 2, 0] }, () => k.add(slab([[0.04, 0.06], [-0.3, 0.26], [-0.2, 0], [-0.3, -0.26], [0.04, -0.06]], -0.03, 0.06), deep(color))); for (const s of [-1, 1]) k.add(ball(0.06, 0.16, 0.16, [s * 0.1, 0.06, -0.2], 8), c('#ffffff')).add(ball(0.06, 0.08, 0.08, [s * 0.125, 0.06, -0.22], 6), c('#1d1526')) })

// ---------- what lies in the window and on the counter ----------
const gizmo: Partial<Record<Bought, () => Thing>> = {
  umbrella() { const u = umbrella(); let t = 0; return { ...u, tick(s) { t += s; const k = 0.5 + 0.5 * Math.sin(Math.min(1, Math.abs(((t * 0.35) % 2) - 1) * 1.6) * Math.PI - Math.PI / 2); u.spread(k); u.root.rotation.z = 0.12 } } },
  bounce() {
    const floor = lump((k) => { k.add(block(2.6, 0.24, 2.6, [0, 0.12, 0], { soft: 10, bevel: 0.05 }), c('#f1dfb8')); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) k.add(new T.BoxGeometry(0.6, 0.02, 0.6).translate(-0.93 + i * 0.62, 0.25, -0.93 + j * 0.62), c('#2f8f8c')) })
    const spring = lump((k) => k.add(worm(Array.from({ length: 26 }, (_, i): Corner => [Math.cos(i * 0.9) * 0.6, -0.75 + i * 0.03, Math.sin(i * 0.9) * 0.6]), [0.06, 0.06], { steps: 90, sides: 6 }), c('#8b969f')))
    const shoe = lump((k) => { k.add(loft([[0.08, 0.32, 0.78], [0.3, 0.33, 0.72, 0.04], [0.42, 0.28, 0.5, 0.22], [0.75, 0.24, 0.3, 0.42], [0.95, 0.27, 0.32, 0.42]], { soft: 2.6 }), c('#e0503f')).add(loft([[-0.04, 0.37, 0.84], [0.1, 0.37, 0.84]], { soft: 2.6 }), c('#ffffff')); for (const z of [-0.3, -0.1, 0.1]) k.add(new T.BoxGeometry(0.34, 0.05, 0.07).translate(0, 0.47 + (z + 0.3) * 0.5, z), c('#ffffff')) })
    let t = 0
    return thing(new T.Group().add(floor, spring, shoe), (s) => { t += s; const k = (t * 0.9) % 1; const up = 4 * k * (1 - k); const dip = Math.exp(-k * 9) * Math.cos(k * 34) * 0.16; floor.position.y = 0.8 - dip; spring.position.y = 0.8 - dip * 0.5; spring.scale.y = 1 - dip; shoe.position.y = 1.1 + up * 1.5; shoe.rotation.x = Math.sin(t * 2.8) * 0.2 })
  },
  rewind() {
    const body = lump((k) => { k.add(new T.CylinderGeometry(1, 1, 0.34, 32).rotateX(Math.PI / 2), c('#d9a441')).add(new T.CylinderGeometry(0.84, 0.84, 0.38, 32).rotateX(Math.PI / 2), c('#fffbe8')).add(new T.CylinderGeometry(0.16, 0.16, 0.3, 12).translate(0, 1.12, 0), c('#a87a2a')).add(new T.TorusGeometry(0.24, 0.06, 6, 16).translate(0, 1.4, 0), c('#d9a441')); for (let i = 0; i < 12; i++) k.put({ turn: [0, 0, (i / 12) * Math.PI * 2] }, () => k.add(new T.BoxGeometry(i % 3 ? 0.04 : 0.08, i % 3 ? 0.1 : 0.18, 0.02).translate(0, 0.7, -0.195), c(i < 3 ? '#e0503f' : '#33304a'))) })
    const hand = lump((k) => k.add(slab([[-0.05, -0.16], [0.05, -0.16], [0.03, 0.66], [-0.03, 0.66]], -0.24, 0.03), c('#e0503f')).add(ball(0.16, 0.16, 0.06, [0, 0, -0.225], 10), c('#33304a')))
    let t = 0
    return thing(new T.Group().add(body, hand), (s) => { t += s; const k = t % 5; hand.rotation.z = k < 3 ? -k * 0.52 * 1 : -1.56 * (1 - Math.min(1, (k - 3) / 0.6)) })
  },
  orbit() { const all = pebbles(); const you = lump((k) => k.add(loft([[0, 0.34, 0.3], [0.8, 0.26, 0.24], [0.95, 0.14, 0.14]], { soft: 2.4 }), c('#2f8f8c')).add(egg({ w: 0.36, h: 0.36, d: 0.34, y: 1.25 }).solid(16, 10), c('#e6b48c'))); let t = 0; return thing(new T.Group().add(you, ...all), (s) => { t += s; all.forEach((o, i) => { const a = t * (1.5 - i * 0.12) + i * 1.6; o.position.set(Math.cos(a) * 1.05, 0.9 + Math.sin(a + i) * 0.3, Math.sin(a) * 1.05); o.rotation.set(t, t * 1.3, 0) }) }) },
  scarf() { return thing(new T.Group().add(lump((k) => { const way = (a: number): Corner => [Math.cos(a) * (0.55 + a * 0.035), 0.42, Math.sin(a) * (0.55 + a * 0.035)]; for (let n = 0; n < 40; n++) { const [p, q] = [way(n * 0.36), way((n + 1) * 0.36)]; k.add(skinOf(1, 1, (u, v) => { const o = u ? q : p; return [o[0], v ? 0.84 : 0.02, o[2]] }, false), c(SCARF[Math.floor(n / 2) % 4])) } }))) },
  goose: () => { const g = lump((k) => { const [white, orange] = [c('#fbfaf2'), c('#f0852f')]; k.add(ball(1.1, 0.95, 1.7, [0, 0.7, 0.35], 16), white).add(worm([[0, 0.95, -0.35], [0, 1.6, -0.62], [0, 2.15, -0.6]], [0.24, 0.17, 0.2]), white).add(ball(0.5, 0.48, 0.62, [0, 2.24, -0.68], 14), white); for (const s of [-1, 1]) k.add(ball(0.05, 0.1, 0.1, [s * 0.225, 2.32, -0.8], 6), c('#1d1526')).add(ball(0.2, 0.6, 1.1, [s * 0.5, 0.78, 0.42], 10), deep(white, 0.9)); k.add(new T.CylinderGeometry(0.42, 0.1, 0.7, 14, 1, true).rotateX(-Math.PI / 2).translate(0, 2.18, -1.25), orange).add(loft([[0, 0.5, 0.5], [0.24, 0.42, 0.42]], { soft: 2 }), c('#33304a')) }); let t = 0; return thing(new T.Group().add(g), (s) => { t += s; const honk = t % 3 < 0.5 ? Math.sin((t % 3) * 40) * 0.05 : 0; g.scale.set(1 + honk, 1 - honk, 1 + honk * 2); g.rotation.z = Math.sin(t * 1.6) * 0.05 }) },
  bell: () => { const o = bell(); let t = 0; return { ...o, tick(s) { t += s; if (t > 3) { t = 0; o.ring() } o.tick(s, IDLE) } } },
}
/** A brass bell on a bracket, which swings when it is told to. */
export function bell(): Thing & { ring: () => void } {
  const cup = lump((k) => k.add(loft([[-1, 0.6, 0.6], [-0.92, 0.58, 0.58], [-0.55, 0.36, 0.36], [-0.2, 0.3, 0.3], [-0.05, 0.14, 0.14]], { soft: 2, sides: 20, open: true }), c('#e0a93a')).add(new T.TorusGeometry(0.6, 0.06, 6, 24).rotateX(Math.PI / 2).translate(0, -1, 0), c('#b9822a')).add(new T.TorusGeometry(0.12, 0.04, 6, 12), c('#b9822a')))
  const clapper = lump((k) => k.add(new T.CylinderGeometry(0.03, 0.03, 0.85, 6).translate(0, -0.5, 0), c('#33304a')).add(ball(0.22, 0.22, 0.22, [0, -0.98, 0], 8), c('#33304a')))
  const swing = new T.Group().add(cup, clapper)
  swing.position.y = 1.25
  const root = new T.Group().add(swing, lump((k) => k.add(worm([[0, 0, 0.75], [0, 1.1, 0.75], [0, 1.42, 0.5], [0, 1.38, 0]], [0.06, 0.06]), c('#33304a'))))
  let [much, time] = [0, 0]
  return { ...thing(root, (s) => { time += s; much *= Math.exp(-0.9 * s); swing.rotation.x = Math.sin(time * 7) * much * 0.8; clapper.rotation.x = Math.sin(time * 7 - 1) * much * 0.7 }), ring: () => { much = 1; time = 0 } }
}
/** Whoever is only what they were a while ago: each color once, as many parts share one. */
export function ghostly(root: T.Object3D) {
  const all = new Set<T.Material>()
  root.traverse((o) => { if (o instanceof T.Mesh) for (const m of [o.material].flat() as T.Material[]) all.add(m) })
  for (const m of all) if ('color' in m) (m.color as T.Color).lerp(c('#7fa8ff'), 0.25).multiply(c('#b4ccff'))
}
/** Fits something into so many feet, standing on the ground, wherever it was made. */
function fitted(t: Thing, size: number): Thing & { high: number } {
  t.tick(0.01, IDLE)
  t.root.updateMatrixWorld(true)
  const b = new T.Box3()
  t.root.traverse((o) => { if (o instanceof T.Mesh && o.visible) b.expandByObject(o) })
  const [mid, is] = [b.getCenter(new T.Vector3()), b.getSize(new T.Vector3())]
  const k = size / Math.max(is.x, is.y, is.z, 0.01)
  const inner = new T.Group().add(t.root)
  t.root.position.sub(new T.Vector3(mid.x, b.min.y, mid.z))
  inner.scale.setScalar(k)
  return { high: is.y * k, root: new T.Group().add(inner), tick: t.tick, dispose: () => { t.dispose(); inner.removeFromParent() } }
}
/** A small moving model of anything for sale, for windows and shelves. It stands on the origin and faces -z. */
export function showpiece(id: Bought, size = 2.5): Thing & { size: number; /** How high it is, as it stands there first. */ high: number } {
  const { slot } = boutiqueOf(id)
  const made = ((): Thing => {
    if (gizmo[id]) return gizmo[id]!()
    if (isHomely(id)) { const h = homely(id); h.root.rotation.y = Math.PI; return { ...h, root: new T.Group().add(h.root) } }
    if (isGun(id)) {
      const g = buildGun(stuff().faces, stuff().lines, shown(id, ON_GUN))
      g.root.rotation.y = Math.PI / 2
      let t = 0
      return { root: new T.Group().add(g.root), tick(n) { t += n; g.charge(t % 5 > 4 ? (t % 5) - 4 : 0); g.tick(n, 0) }, dispose: g.dispose }
    }
    if (id === 'club') {
      const [faces, lines] = [stuff().faces, stuff().lines]
      const o = buildClub(faces, lines)
      o.rotation.z = Math.PI - 0.5
      const root = new T.Group().add(o)
      return thing(root, () => {})
    }
    if (slot === 'pet') { const p = creatureOf(id)!; let t = 0; return { ...p, tick(s) { t += s; const walk = id === 'blob' || id === 'corner' ? t % 7 < 3 : false; p.tick(s, { ...IDLE, speed: walk ? 4 : 0, still: walk ? 0 : t % 7, to: new T.Vector3(Math.sin(t) * 2, 0, -3) }) } } }
    if (slot === 'head' || slot === 'back') { const w = wornOf(id)!; let t = 0; const flat = id === 'halo' || id === 'crown'; if (flat) w.root.rotation.x = -0.45; return { ...w, root: new T.Group().add(w.root), tick(s) { t += s; const run = t % 8 > 5; w.tick(s, { speed: run ? 12 : 0, grounded: !(id === 'wings' && t % 8 > 6), vy: 0, turn: Math.sin(t * 0.8) }) } } }
    if (slot === 'steps') {
      const all = [0, 1, 2, 3].map((n) => { const p = stepOf(id as Step, n + 2); p.root.position.set(n % 2 ? 0.42 : -0.42, 0.24, 1.35 - n * 0.9); return p })
      const tray = lump((k) => k.add(block(2.6, 0.22, 4.2, [0, 0.11, 0], { soft: 9, bevel: 0.05 }), c('#c9a878')))
      let t = 0
      const root = new T.Group().add(new T.Group().add(tray, ...all.map((p) => p.root)))
      root.children[0].rotation.x = -0.4
      return thing(root, (s) => { t += s; all.forEach((p, i) => p.grow(Math.max(0, Math.min(1, ((t % 9) - i * 0.6) * 0.9)))) })
    }
    if (slot === 'edge' || slot === 'drops' || slot === 'sound') {
      const door = buildDoor('#7bff4a', slot === 'edge' ? id : null)
      const root = new T.Group().add(door.root)
      door.root.rotation.y = Math.PI
      const falls = slot === 'drops' ? Array.from({ length: 5 }, (_, i) => dropOf(id as 'socks', i)) : []
      const notes = slot === 'sound' ? [0, 1, 2].map((i) => lump((k) => { const color = c(['#ff7fa8', '#ffd45c', '#8fb8ff'][i]); k.add(ball(0.75, 0.55, 0.4, [0, 0, 0], 10), color).add(new T.BoxGeometry(0.13, 1.6, 0.13).translate(0.3, 0.8, 0), color).add(slab([[0.24, 1.6], [0.95, 1.2], [0.85, 0.9], [0.24, 1.2]], -0.06, 0.12), color) }, false)) : []
      for (const o of falls) o.scale.setScalar(1.7)
      if (falls.length || notes.length) root.add(...falls, ...notes)
      let t = 0
      return { root, tick(s) {
        t += s
        for (let i = t > 1 ? 1 : 12; i--;) door.tick(Math.max(s, 0.02))
        falls.forEach((o, i) => { const k = (t * 0.45 + i / 5) % 1; o.position.set(Math.sin(i * 2.4) * (0.6 + k * 1.6), 4.4 + k * 2.2 - k * k * 6.4, -0.4 - k * 2.6); o.rotation.set(t * 2 + i, i * 2, t); o.scale.setScalar(1.7 * Math.min(1, k * 8, (1 - k) * 8)) })
        notes.forEach((o, i) => { const k = (t * 0.4 + i / 3) % 1; o.position.set((i - 1) * 1.9 + Math.sin(k * 6) * 0.3, 2.6 + k * 4, -0.8); o.rotation.z = Math.sin(t * 3 + i) * 0.2; o.scale.setScalar(Math.max(0.001, Math.sin(k * Math.PI))) })
      }, dispose() { door.dispose(); scrapped(root) } }
    }
    // everything else is on a ship
    if (BOUTIQUE[id].store === 'warranty' || slot === 'exhaust') {
      const ship = buildShip(hullOf(me()?.id))
      ship.wear([id])
      const root = new T.Group().add(ship.root)
      ship.root.rotation.set(0.1, 0.5, 0.05)
      return { root, tick(s) { ship.tick(s, { power: slot === 'exhaust' ? 1.1 : 0, legs: slot !== 'exhaust', on: true }) }, dispose: () => ship.dispose() }
    }
    if (id === 'echo') {
      const both = [0, 1].map(() => buildPerson(PALETTE.light.paper, me()?.looks ?? undefined))
      ghostly(both[1].root)
      both.forEach((p, i) => { p.root.position.set(i * 2.6 - 1.3, 0, i * 1.2); p.root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) for (const m of [o.material].flat() as T.Material[]) still(m) }) })
      let t = 0
      return { root: new T.Group().add(...both.map((p) => p.root)), tick(n) { t += n; both.forEach((p, i) => ((t - i * 1.2 + 6) % 6 < 2 ? p.wave(n) : p.stride(n, (t - i * 1.2 + 6) % 6 < 4 ? 7 : 0, true))) }, dispose: () => both.forEach((p) => p.dispose()) }
    }
    const s = shade()
    s.root.rotation.x = Math.PI / 2
    let t = 0
    return { root: new T.Group().add(s.root), tick(n) { t += n; s.pose(n, 1 + (Math.floor(t / 3) % 3), 0, 1) }, dispose: s.dispose }
  })()
  return { ...fitted(made, size), size }
}
