/** How everything looks that one can put up off the earth. The front of each is to positive z. */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { rect, turned } from '@/rules/home/house'
import type { Flag } from '@/rules/base/flags'
import { type Kind, KINDS } from '@/rules/space/outposts'
import type { Point } from '@/rules/home/plan'
import { HIGH, myFlag, paintFlag, WIDE } from '@/ui/flags'
import { still } from '@/scene/earth/land'
import { type Corner, meshOf, pen, Solid } from '@/engine/paint/solid'
import { bar, ring, rover, thing } from '@/scene/space/surface'

/** turn: what goes around, at so many radians a second. heap: what a drill has dug up, at its full size. */
export type Built = { o: T.Group; turns: { o: T.Object3D; speed: number }[]; heap: T.Object3D | null }
const paint = (c: string) => new T.Color(c)
const [WHITE, GRAY, DARK, GOLD, ORANGE, BLUE, RED, GREEN, SOIL, WOOD, CREAM, TEAL] = ['#f4f1e8', '#c9ced2', '#4a4d5b', '#e8b23a', '#f0803c', '#3558a8', '#d5402f', '#63b04a', '#6b4a38', '#b98554', '#f7e6c4', '#35b8ae'].map(paint)

/** Panes one can look through. They come after everything solid and leave no mark in the depth, so that nothing behind them is lost. */
function glass(draw: (s: Solid) => void, color = '#c4efff', opacity = 0.2) {
  const s = new Solid()
  draw(s)
  const m = still(new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: true, opacity, depthWrite: false }))
  const [mesh, ink] = meshOf(s.arrays(), m, still(pen(0.4)))
  mesh.renderOrder = 5
  return new T.Group().add(mesh, ink)
}
const quad = (s: Solid, [a, b, c, d]: Corner[], color: T.Color) => s.triangles([a, b, c, a, c, d], color)
const ball = (s: Solid, x: number, y: number, z: number, r: number, color: T.Color, flat = 1) => s.add(new T.SphereGeometry(r, 12, 8).scale(1, flat, 1).translate(x, y, z), color, 80)
const drum = (s: Solid, x: number, y: number, z: number, r: number, high: number, color: T.Color, foot = r, n = 16) => s.add(new T.CylinderGeometry(r, foot, high, n).translate(x, y + high / 2, z), color, 40)
/** What reaches down to the ground where that is lower. */
const SKIRT = 5

const [SIDES, ROWS, R, DOOR] = [12, 5, 15, 3]
const onDome = (i: number, j: number): Corner => {
  const [a, b] = [((i + 0.5) / SIDES) * Math.PI * 2, (j / ROWS) * (Math.PI / 2)]
  return [Math.sin(a) * Math.cos(b) * R, 0.4 + Math.sin(b) * R, Math.cos(a) * Math.cos(b) * R]
}
/** The panes of a dome, without the two over the door. */
const panes = Array.from({ length: SIDES }, (_, i) => Array.from({ length: ROWS }, (_, j) => ({ i, j }))).flat().filter(({ i, j }) => !(i === SIDES - 1 && j < 2))

const DRAW: Record<Exclude<Kind, 'rover' | 'flag'>, () => Built> = {
  dome() {
    const o = thing((s) => {
      s.prism(ring(24, R + 0.5), -SKIRT, 0.4, CREAM, GRAY)
      // ribs along every pane, each drawn once
      const seen = new Set<string>()
      for (const { i, j } of panes) for (const [a, b] of [[[i, j], [i + 1, j]], [[i, j], [i, j + 1]], [[i + 1, j], [i + 1, j + 1]], [[i, j + 1], [i + 1, j + 1]]]) {
        const name = [a, b].map(([p, q]) => (q === ROWS ? 'top' : `${p % SIDES} ${q}`)).sort().join()
        if (seen.has(name) || name === 'top,top') continue
        seen.add(name)
        bar(s, onDome(a[0], a[1]), onDome(b[0], b[1]), j ? 0.28 : 0.4, WHITE)
      }
      // the way in
      for (const k of [-1, 1]) s.prism(rect(k * (DOOR + 0.5) - 0.5, R - 2.6, 1, 5), -SKIRT, 8.4, WHITE)
      s.prism(rect(-DOOR - 1.2, R - 2.8, DOOR * 2 + 2.4, 5.4), 8.4, 9.1, ORANGE)
      s.prism(rect(-DOOR, R - 0.5, DOOR * 2, 3.6), -SKIRT, 0.3, GRAY)
      // a round rug and what a home needs at the very least
      s.prism(ring(20, 5.2), 0.4, 0.46, TEAL)
      s.prism(ring(20, 3.6), 0.46, 0.5, CREAM)
      const bed = (p: Point[]) => p.map((q) => turned(-8.5, -6, -55, q))
      s.prism(bed(rect(-2, -3.4, 4, 6.8)), 0.4, 1.4, WOOD)
      s.prism(bed(rect(-1.9, -3.2, 3.8, 6.4)), 1.4, 2.1, WHITE)
      s.prism(bed(rect(-1.95, -1.2, 3.9, 4.5)), 2.1, 2.3, ORANGE)
      s.prism(bed(rect(-1.2, -3, 2.4, 1.3)), 2.1, 2.6, CREAM)
      s.prism(rect(-2.6, -11.6, 5.2, 2.2), 2.7, 2.95, WOOD)
      for (const x of [-2.3, 2]) for (const z of [-11.4, -9.9]) s.prism(rect(x, z, 0.3, 0.3), 0.4, 2.7, WOOD)
      s.prism(rect(-1.4, -11.4, 2.8, 0.2), 3.2, 5, DARK)
      s.prism(rect(-0.2, -11.2, 0.4, 0.3), 2.95, 3.3, DARK)
      drum(s, 1.9, 2.95, -10, 0.2, 0.4, RED)
      drum(s, 0, 0.4, -7.6, 0.8, 1.5, TEAL)
      // a plant that likes it here
      drum(s, 9.5, 0.4, -5, 1.3, 1.6, ORANGE, 0.9)
      for (let i = 0; i < 9; i++) { const a = i * 2.4; const f = 0.8 + (i % 3) * 0.5; ball(s, 9.5 + Math.cos(a) * f, 3 + i * 0.42, -5 + Math.sin(a) * f, 1.15 - i * 0.05, i % 2 ? GREEN : paint('#4c9640')) }
      ball(s, 8.5, 1.3, 4.5, 1.6, RED, 0.62)
      drum(s, -10, 0.4, 3.5, 1.1, 2.4, GRAY)
      drum(s, -10, 2.8, 3.5, 1.2, 0.2, WOOD)
      ball(s, -10, 3.7, 3.5, 0.7, GOLD)
    })
    o.add(glass((s) => panes.forEach(({ i, j }) => quad(s, [onDome(i, j), onDome(i + 1, j), onDome(i + 1, j + 1), onDome(i, j + 1)], WHITE))))
    return { o, turns: [], heap: null }
  },
  greenhouse() {
    const [w, d] = [7, 13]
    const arch = (k: number, z: number): Corner => { const a = (k / 8) * Math.PI; return [-Math.cos(a) * w, 0.4 + Math.sin(a) * 9.5, z] }
    const roll = dice(41)
    const o = thing((s) => {
      s.prism(rect(-w - 0.3, -d - 0.3, w * 2 + 0.6, d * 2 + 0.6), -SKIRT, 0.4, GRAY)
      for (const z of [-d, -d / 2, 0, d / 2, d]) for (let k = 0; k < 8; k++) bar(s, arch(k, z), arch(k + 1, z), 0.32, WHITE)
      for (const k of [2, 4, 6]) bar(s, arch(k, -d), arch(k, d), 0.26, WHITE)
      const leaves = [GREEN, paint('#8cc84b'), paint('#3f8f46')]
      for (const k of [-1, 1]) {
        s.prism(rect(k * 5 - 1.9, -d + 0.8, 3.8, d * 2 - 1.6), 0.4, 2.2, WOOD)
        s.prism(rect(k * 5 - 1.7, -d + 1, 3.4, d * 2 - 2), 2.2, 2.3, SOIL)
        for (let i = 0; i < 11; i++) for (const u of [-0.8, 0.8]) {
          const [x, z, tall] = [k * 5 + u, -d + 2 + i * 2.2, 0.9 + roll() * 0.7]
          const kind = Math.floor(i / 3)
          if (kind % 2) { bar(s, [x, 2.2, z], [x, 2.6 + tall * 2, z], 0.12, leaves[2]); ball(s, x, 3 + tall * 1.4, z, 0.65, leaves[2], 1.4); for (const q of [-0.5, 0.5]) ball(s, x + q, 2.8 + tall, z + q * 0.8, 0.24, RED) }
          else ball(s, x, 2.6, z, 0.55 + tall * 0.2, leaves[(i + (k > 0 ? 1 : 0)) % 2], 0.75)
        }
      }
    })
    o.add(glass((s) => { for (let k = 0; k < 8; k++) quad(s, [arch(k, -d), arch(k, d), arch(k + 1, d), arch(k + 1, -d)], WHITE) }, '#d2ffe0', 0.22))
    return { o, turns: [], heap: null }
  },
  solar() {
    const at = (u: number, k: number, up = 0): Corner => [u, 2.2 + k * 4.6 + up, 2.9 - k * 5.8]
    const o = thing((s) => {
      for (const x of [-4, 4]) { bar(s, [x, -SKIRT, 0], [x, 4.4, 0], 0.5, GRAY); bar(s, [x, 1.2, 0], [x, 3, 2], 0.25, GRAY) }
      quad(s, [at(-6, 0), at(6, 0), at(6, 1), at(-6, 1)], WHITE)
      const cells = [6, 3]
      for (let i = 0; i < cells[0]; i++) for (let j = 0; j < cells[1]; j++) {
        const [u0, u1, k0, k1] = [-5.8 + (i * 11.6) / 6 + 0.1, -5.8 + ((i + 1) * 11.6) / 6 - 0.1, 0.03 + (j * 0.94) / 3 + 0.012, 0.03 + ((j + 1) * 0.94) / 3 - 0.012]
        const q = [at(u0, k0, 0.12), at(u1, k0, 0.12), at(u1, k1, 0.12), at(u0, k1, 0.12)]
        quad(s, q, BLUE)
        // the light in it, as one stroke
        quad(s, [at(u0 + 0.5, k0, 0.16), at(u0 + 0.9, k0, 0.16), at(u0 + 1.5, k1, 0.16), at(u0 + 1.1, k1, 0.16)], paint('#6f9be0'))
        s.line(...q, q[0])
      }
      s.line(at(-6, 0), at(6, 0), at(6, 1), at(-6, 1), at(-6, 0))
    })
    return { o, turns: [], heap: null }
  },
  drill() {
    const o = thing((s) => {
      const top = 19
      const leg = (i: number, k: number): Corner => { const [x, z] = turned(0, 0, i * 90 + 45, [0, 4.6 * (1 - k) + 0.7 * k]); return [x, -0.4 + k * top, z] }
      for (let i = 0; i < 4; i++) {
        bar(s, [leg(i, 0)[0], -SKIRT, leg(i, 0)[2]], leg(i, 1), 0.5, ORANGE)
        for (const k of [0.2, 0.45, 0.7]) { bar(s, leg(i, k), leg(i + 1, k), 0.26, ORANGE); bar(s, leg(i, k), leg(i + 1, k + 0.2), 0.18, GOLD) }
      }
      drum(s, 0, 18.4, 0, 1.6, 2.2, DARK)
      drum(s, 0, 20.6, 0, 0.9, 1.2, RED)
      s.prism(rect(-1.6, -1.6, 3.2, 3.2), 9, 11, GRAY)
      drum(s, 0, -1, 0, 2.2, 1.4, SOIL, 3)
    })
    const bit = thing((s) => {
      drum(s, 0, 3, 0, 0.45, 15, GRAY)
      s.add(new T.ConeGeometry(1.1, 3, 6).rotateX(Math.PI).translate(0, 1.5, 0), DARK, 20)
      // the thread, which is what shows that it turns
      for (let i = 0; i < 26; i++) { const [a, b] = [i * 0.9, (i + 1) * 0.9]; quad(s, [[Math.cos(a) * 0.4, 2 + i * 0.26, Math.sin(a) * 0.4], [Math.cos(a) * 1.15, 2 + i * 0.26, Math.sin(a) * 1.15], [Math.cos(b) * 1.15, 2.26 + i * 0.26, Math.sin(b) * 1.15], [Math.cos(b) * 0.4, 2.26 + i * 0.26, Math.sin(b) * 0.4]], GOLD) }
    })
    const heap = thing((s) => {
      const roll = dice(9)
      for (let i = 0; i < 16; i++) { const [a, f] = [roll() * 6.3, roll() * 2.1]; s.add(new T.OctahedronGeometry(0.75, 0).scale(1, 1.3, 1).rotateY(roll() * 3).translate(Math.cos(a) * f, 0.4 + (2.1 - f) * 0.8, 5.6 + Math.sin(a) * f), paint(i % 3 ? '#7df0c8' : '#3fcf9d'), 20) }
    })
    o.add(bit, heap)
    return { o, turns: [{ o: bit, speed: 5 }], heap }
  },
  dish() {
    const o = thing((s) => { drum(s, 0, -SKIRT, 0, 1.4, SKIRT + 6.4, WHITE, 2.4); s.prism(rect(-1.2, 1.6, 2.4, 1.6), -1, 2.4, ORANGE) })
    const head = thing((s) => {
      const g = new T.SphereGeometry(6, 20, 6, 0, Math.PI * 2, 0, 1).translate(0, -6, 0).rotateX(Math.PI).rotateX(0.95).translate(0, 8, -0.4)
      s.add(g, WHITE, 60)
      const [c, tip]: Corner[] = [[0, 8, -0.4], [0, 10.6, 3.2]]
      for (const a of [0, 2.1, 4.2]) bar(s, [Math.cos(a) * 4, 8 + 1 + Math.sin(a) * 2.4, 1 - Math.sin(a) * 3], tip, 0.14, DARK)
      bar(s, c, tip, 0.2, GRAY)
      ball(s, ...tip, 0.6, RED)
      s.prism(rect(-0.8, -1.2, 1.6, 1.6), 6.4, 8.2, DARK)
    })
    o.add(head)
    return { o, turns: [{ o: head, speed: 0.12 }], heap: null }
  },
  pad() {
    const o = thing((s) => {
      s.prism(ring(28, 15), -SKIRT, 0.5, DARK, GRAY)
      s.prism(ring(28, 13.6), 0.5, 0.54, ORANGE)
      s.prism(ring(28, 12.4), 0.54, 0.58, DARK)
      s.prism(ring(28, 5.4), 0.58, 0.6, WHITE)
      s.prism(ring(28, 4.4), 0.6, 0.62, DARK)
      // three marks that point to the middle
      for (let i = 0; i < 3; i++) s.prism(([[-1.3, 11], [1.3, 11], [0, 7.4]] as Point[]).map((p) => turned(0, 0, i * 120, p)), 0.58, 0.62, WHITE)
    })
    const lights = new T.Mesh(new T.IcosahedronGeometry(0.4, 1), still(new T.MeshBasicMaterial({ color: '#ffe27a' })))
    for (let i = 0; i < 8; i++) { const l = i ? lights.clone() : lights; l.position.set(Math.cos((i + 0.5) * 0.785) * 14.6, 0.8, Math.sin((i + 0.5) * 0.785) * 14.6); o.add(l) }
    return { o, turns: [], heap: null }
  },
  tank() {
    const o = thing((s) => {
      for (let i = 0; i < 4; i++) { const [x, z] = turned(0, 0, i * 90 + 45, [0, 3]); bar(s, [x, -SKIRT, z], [x, 3, z], 0.45, DARK) }
      drum(s, 0, 2.6, 0, 3.6, 7.6, WHITE, 3.6, 20)
      drum(s, 0, 5, 0, 3.68, 2.2, BLUE, 3.68, 20)
      s.add(new T.SphereGeometry(3.6, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, 10.2, 0), GRAY, 60)
      s.add(new T.CylinderGeometry(0.2, 0.2, 2, 8).rotateX(Math.PI / 2).translate(0, 3.6, 4.1), DARK, 40)
      for (const x of [-0.6, 0.6]) bar(s, [x + 2, -1, 3.4], [x + 2, 10.4, 3.4], 0.14, DARK)
      for (let y = 0; y < 10; y++) bar(s, [1.4, y + 0.4, 3.4], [2.6, y + 0.4, 3.4], 0.12, DARK)
    })
    return { o, turns: [], heap: null }
  },
  lamp() {
    const o = thing((s) => { drum(s, 0, -SKIRT, 0, 0.5, SKIRT + 0.8, DARK, 0.7); bar(s, [0, 0.6, 0], [0, 9, 0], 0.24, GRAY); drum(s, 0, 10.3, 0, 0.5, 0.35, DARK, 0.9) })
    const bulb = new T.Mesh(new T.SphereGeometry(0.85, 14, 10), still(new T.MeshBasicMaterial({ color: '#fff0b8' })))
    bulb.position.y = 9.6
    o.add(bulb)
    return { o, turns: [], heap: null }
  },
  chair() {
    const o = thing((s) => {
      for (const x of [-1, 1]) { bar(s, [x, 0.9, 2.2], [x, 0.9, -0.8], 0.16, WOOD); bar(s, [x, 0.9, -0.8], [x, 2.7, -2.2], 0.16, WOOD); for (const z of [1.7, -0.6]) bar(s, [x, -1, z], [x, 0.9, z], 0.16, WOOD) }
      for (let i = 0; i < 6; i++) { const k = -1 + i / 3; quad(s, [[k, 1, 2.2], [k + 1 / 3, 1, 2.2], [k + 1 / 3, 1, -0.8], [k, 1, -0.8]], i % 2 ? TEAL : WHITE); quad(s, [[k, 1, -0.8], [k + 1 / 3, 1, -0.8], [k + 1 / 3, 2.7, -2.2], [k, 2.7, -2.2]], i % 2 ? TEAL : WHITE) }
      bar(s, [1.9, -1, -0.8], [1.9, 7, -0.8], 0.16, WOOD)
      for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map((n) => (n / 8) * Math.PI * 2); s.triangles([[1.9, 7.4, -0.8], [1.9 + Math.cos(a) * 3.4, 6, -0.8 + Math.sin(a) * 3.4], [1.9 + Math.cos(b) * 3.4, 6, -0.8 + Math.sin(b) * 3.4]], i % 2 ? WHITE : RED); s.line([1.9, 7.4, -0.8], [1.9 + Math.cos(a) * 3.4, 6, -0.8 + Math.sin(a) * 3.4], [1.9 + Math.cos(b) * 3.4, 6, -0.8 + Math.sin(b) * 3.4]) }
      drum(s, 1.9, -1, 1.2, 0.6, 2.2, WHITE)
      drum(s, 1.9, 1.2, 1.2, 0.16, 0.5, ORANGE)
      bar(s, [1.95, 1.5, 1.2], [2.1, 2.1, 1.2], 0.05, RED)
    })
    return { o, turns: [], heap: null }
  },
  gnome() {
    const skin = paint('#f0b890')
    const o = thing((s) => {
      for (const x of [-0.25, 0.25]) ball(s, x, 0.12, 0.12, 0.24, DARK, 0.6)
      drum(s, 0, 0.1, 0, 0.36, 1, BLUE, 0.52, 12)
      drum(s, 0, 0.55, 0, 0.5, 0.14, DARK, 0.5, 12)
      ball(s, 0, 1.4, 0, 0.36, skin)
      ball(s, 0, 1.12, 0.24, 0.32, WHITE, 1.2)
      ball(s, 0, 1.42, 0.38, 0.1, paint('#e08a6a'))
      s.add(new T.ConeGeometry(0.4, 1.1, 12).translate(0, 2.1, -0.02), RED, 40)
      for (const k of [-1, 1]) bar(s, [k * 0.38, 0.95, 0], [k * 0.56, 0.5, 0.28], 0.18, BLUE)
      bar(s, [0.58, -0.6, 0.32], [0.58, 2, 0.32], 0.07, WOOD)
    })
    o.add(glass((s) => ball(s, 0, 1.75, 0, 0.98, WHITE), '#c4efff', 0.24))
    return { o, turns: [], heap: null }
  },
}
export function buildModule(kind: Kind, flag?: Flag): Built {
  const b = kind === 'flag' ? banner(flag ?? myFlag()) : kind === 'rover' ? { o: rover(), turns: [], heap: null } : DRAW[kind]()
  b.o.traverse((c) => { if (c instanceof T.Mesh && !(c.material as T.Material).transparent) c.castShadow = c.receiveShadow = true })
  return b
}
/** A flag on its pole, with whatever its owner has put on it. */
function banner(flag: Flag): Built {
  const wave = (u: number) => Math.sin(u * 2) * 0.22
  const o = thing((s) => {
    drum(s, 0, -1, 0, 0.9, 1.5, GRAY, 1.3)
    bar(s, [0, 0, 0], [0, 14, 0], 0.26, WHITE)
    ball(s, 0, 14.2, 0, 0.35, GOLD)
    if (flag.shape !== 'pennant') bar(s, [0, 13.55, 0], [flag.shape === 'banner' ? 0.4 : 7, 13.55, 0], 0.1, WHITE)
  })
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = [WIDE * 2, HIGH * 2]
  const p = canvas.getContext('2d')!
  p.scale(2, 2)
  paintFlag(p, flag)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const cloth = new T.PlaneGeometry(7, 4.1, 20, 1).translate(3.5, 11.4, 0)
  const at = cloth.getAttribute('position')
  for (let i = 0; i < at.count; i++) at.setZ(i, wave(at.getX(i)))
  cloth.computeVertexNormals()
  const material = still(new T.MeshLambertMaterial({ map, alphaTest: 0.5, side: T.DoubleSide }))
  material.addEventListener('dispose', () => map.dispose())
  o.add(new T.Mesh(cloth, material))
  return { o, turns: [], heap: null }
}
export const label = (kind: Kind) => `${KINDS[kind].name}, ${KINDS[kind].say}, $${KINDS[kind].cost}`
