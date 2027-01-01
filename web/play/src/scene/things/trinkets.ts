/** What the Heap sells, drawn: each stands on the origin with its front to +z, and some have a part that moves. All of it is our own. */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import type { Trinket } from '@/rules/things/shop'
import type { Solid } from '@/engine/paint/solid'
import { bar } from '@/scene/space/surface'

type Draw = (s: Solid) => void
type V = [number, number, number]
const c = (color: string) => new T.Color(color)
const box = (s: Solid, [x, y, z]: V, [w, h, d]: V, color: string, turn: V = [0, 0, 0]) => s.add(new T.BoxGeometry(w, h, d).rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(x, y, z), c(color), 30)
const ball = (s: Solid, [x, y, z]: V, [w, h, d]: V, color: string, n = 12) => s.add(new T.SphereGeometry(1, n, Math.max(6, n - 4)).scale(w, h, d).translate(x, y, z), c(color), 60)
const tube = (s: Solid, [x, y, z]: V, r0: number, r1: number, high: number, color: string, n = 16) => s.add(new T.CylinderGeometry(r1, r0, high, n).translate(x, y + high / 2, z), c(color), 40)
const stick = (s: Solid, a: V, b: V, thick: number, color: string) => bar(s, a, b, thick, c(color))
const eyes = (s: Solid, y: number, z: number, apart: number, r = 0.05) => { for (const k of [-1, 1]) ball(s, [k * apart, y, z], [r, r, r], '#1d1526', 8) }

export const DRAW: Record<Trinket, Draw> = {
  coal(s) {
    // a cage of iron, as they had it in the case
    tube(s, [0, 0, 0], 0.66, 0.6, 0.2, '#4b3441')
    for (let i = 0; i < 6; i++) { const [x, z] = [Math.cos(i * 1.047) * 0.55, Math.sin(i * 1.047) * 0.55]; stick(s, [x, 0.2, z], [x * 1.1, 1.3, z * 1.1], 0.07, '#5f4452'); stick(s, [x * 1.1, 1.3, z * 1.1], [0, 1.9, 0], 0.07, '#5f4452') }
    s.add(new T.TorusGeometry(0.18, 0.05, 6, 12).translate(0, 2.08, 0), c('#d9a441'), 40)
    for (let i = 0; i < 5; i++) s.add(new T.IcosahedronGeometry(0.2, 0).translate(Math.cos(i * 1.26) * 0.28, 0.3, Math.sin(i * 1.26) * 0.28), c('#2c171f'), 20)
    s.add(new T.IcosahedronGeometry(0.34, 0).translate(0, 0.78, 0), c('#ff6a24'), 20)
    s.add(new T.IcosahedronGeometry(0.2, 0).translate(0, 1, 0.12), c('#ffd25a'), 20)
  },
  scab(s) {
    // on a saucer, since nobody knew where else to put it: dark and hard, with both colors still in the cracks
    s.add(new T.LatheGeometry([[0, 0], [0.36, 0], [0.62, 0.12], [0.6, 0.16], [0.34, 0.06], [0, 0.06]].map(([x, y]) => new T.Vector2(x, y)), 22), c('#fff6e2'), 50)
    const lean: V = [-0.5, 0, 0.16]
    s.add(new T.CylinderGeometry(0.5, 0.56, 0.16, 9).rotateX(Math.PI / 2 + lean[0]).rotateZ(lean[2]).translate(0, 0.66, -0.06), c('#4a1a26'), 20)
    for (const [x, y, w, color] of [[-0.2, 0.86, 0.2, '#6d2433'], [0.18, 0.72, 0.24, '#5a2030'], [-0.12, 0.5, 0.22, '#6d2433'], [0.2, 0.42, 0.15, '#7a2a38']] as const) s.add(new T.IcosahedronGeometry(w, 0).scale(1, 1, 0.45).rotateX(lean[0]).translate(x, y, 0.12 - (y - 0.66) * 0.5), c(color), 20)
    for (const [a, b, color] of [[[-0.34, 0.66], [0, 0.6], '#c4283a'], [[0, 0.6], [0.12, 0.94], '#5fd06a'], [[0, 0.6], [0.08, 0.3], '#5fd06a'], [[0.12, 0.94], [0.3, 0.98], '#c4283a']] as const) stick(s, [a[0], a[1], 0.12 - (a[1] - 0.66) * 0.5], [b[0], b[1], 0.12 - (b[1] - 0.66) * 0.5], 0.06, color)
  },
  closed(s) {
    const lean: V = [-0.2, 0, 0]
    box(s, [0, 1.3, 0], [2, 2.5, 0.14], '#5a3038', lean)
    box(s, [0, 1.31, 0.07], [1.66, 2.14, 0.06], '#fff6e2', lean)
    for (let i = 0; i < 6; i++) box(s, [-0.1 + (i % 2) * 0.08, 2.1 - i * 0.24, 0.11 - (0.8 - i * 0.24) * 0.2], [1.2 - (i % 3) * 0.2, 0.05, 0.03], '#8a7a80', lean)
    // the stamp, a little crooked, since somebody was trying to be quiet
    for (const [x, y, w, h] of [[0.1, 1.12, 1.3, 0.07], [0.1, 0.68, 1.3, 0.07], [-0.52, 0.9, 0.07, 0.5], [0.72, 0.9, 0.07, 0.5]]) box(s, [x, y, 0.13 + (1.3 - y) * 0.2], [w, h, 0.03], '#c4283a', lean)
    for (let i = 0; i < 6; i++) box(s, [-0.36 + i * 0.18, 0.9, 0.22], [0.11, 0.24, 0.03], '#c4283a', lean)
    stick(s, [0, 1.6, -0.12], [0, 0, -0.42], 0.1, '#5a3038')
  },
  duck(s) {
    ball(s, [0, 0.24, 0], [0.3, 0.24, 0.38], '#ffd23e')
    ball(s, [0, 0.54, 0.16], [0.2, 0.2, 0.2], '#ffd23e')
    box(s, [0, 0.5, 0.38], [0.18, 0.06, 0.16], '#f0852f')
    s.add(new T.ConeGeometry(0.12, 0.2, 5).rotateX(-0.9).translate(0, 0.38, -0.36), c('#f2bd27'), 40)
    eyes(s, 0.58, 0.32, 0.1, 0.035)
  },
  clock(s) {
    tube(s, [0, 0, 0], 0.4, 0.34, 0.12, '#7a4a30')
    s.add(new T.CylinderGeometry(0.6, 0.6, 0.3, 24).rotateX(Math.PI / 2).translate(0, 0.74, 0), c('#c9542f'), 40)
    s.add(new T.CylinderGeometry(0.5, 0.5, 0.05, 24).rotateX(Math.PI / 2).translate(0, 0.74, 0.16), c('#f6f3ea'), 40)
    stick(s, [0, 0.74, 0.2], [-0.2, 0.86, 0.2], 0.05, '#1d1526')
    stick(s, [0, 0.74, 0.2], [0.3, 0.92, 0.2], 0.04, '#1d1526')
    for (const k of [-1, 1]) ball(s, [k * 0.36, 1.3, 0], [0.17, 0.12, 0.14], '#e8b23a')
  },
  cactus(s) {
    tube(s, [0, 0, 0], 0.26, 0.36, 0.5, '#c97a4a')
    s.add(new T.CapsuleGeometry(0.2, 0.75, 4, 9).translate(0, 0.95, 0), c('#4fa866'), 40)
    for (const [k, y] of [[-1, 0.8], [1, 1]] as const) { stick(s, [k * 0.15, y, 0], [k * 0.36, y, 0], 0.16, '#4fa866'); s.add(new T.CapsuleGeometry(0.09, 0.24, 3, 7).translate(k * 0.36, y + 0.18, 0), c('#4fa866'), 40) }
    ball(s, [0, 1.58, 0], [0.12, 0.09, 0.12], '#ff7fa8', 8)
  },
  vase(s) {
    s.add(new T.LatheGeometry([[0, 0], [0.24, 0], [0.4, 0.3], [0.34, 0.66], [0.16, 0.86], [0.22, 0.98], [0.17, 0.98], [0.1, 0.8]].map(([x, y]) => new T.Vector2(x, y)), 18), c('#3f8f8a'), 60)
    s.add(new T.TorusGeometry(0.395, 0.03, 5, 20).rotateX(Math.PI / 2).translate(0, 0.36, 0), c('#ffd45c'), 60)
    for (const [i, color] of ['#ff8fb4', '#ffd23e', '#ffffff', '#c98fff', '#ff8a5a'].entries()) {
      const [x, z, y] = [Math.cos(i * 2.4) * (i ? 0.32 : 0), Math.sin(i * 2.4) * (i ? 0.26 : 0), 1.95 - (i ? 0.2 + (i % 2) * 0.2 : 0)]
      stick(s, [x * 0.2, 0.8, z * 0.2], [x, y, z], 0.04, '#4f9a4a')
      for (let k = 0; k < 6; k++) ball(s, [x + Math.cos(k * 1.047) * 0.12, y, z + Math.sin(k * 1.047) * 0.12], [0.09, 0.04, 0.09], color, 7)
      ball(s, [x, y + 0.03, z], [0.07, 0.05, 0.07], color === '#ffd23e' ? '#8a4a26' : '#ffc233', 7)
    }
  },
  fern(s) {
    tube(s, [0, 0, 0], 0.3, 0.42, 0.62, '#d2794a')
    tube(s, [0, 0.6, 0], 0.46, 0.46, 0.1, '#e08c5a')
    tube(s, [0, 0.66, 0], 0.38, 0.38, 0.05, '#5a4030')
    // it leans in, to hear better
    for (let i = 0; i < 11; i++) {
      const [a, far, high] = [i * 2.4, 0.55 + (i % 3) * 0.14, 1.5 + ((i * 5) % 4) * 0.2]
      const on = (t: number): V => [Math.cos(a) * far * t, 0.7 + (high - 0.7) * Math.sin(t * 2.1) * 1.05, Math.sin(a) * far * t + t * 0.12]
      for (let k = 0; k < 4; k++) stick(s, on(k / 4), on((k + 1) / 4), 0.035, '#3f8f55')
      for (let k = 1; k < 6; k++) for (const e of [-1, 1]) { const [x, y, z] = on(k / 5.4); const l = 0.2 - k * 0.022; ball(s, [x - Math.sin(a) * e * l * 0.6, y, z + Math.cos(a) * e * l * 0.6], [Math.abs(Math.sin(a)) * l * 0.6 + 0.04, 0.02, Math.abs(Math.cos(a)) * l * 0.6 + 0.04], i % 2 ? '#5fb868' : '#4fa866', 6) }
    }
  },
  candle(s) {
    tube(s, [0, 0, 0], 0.27, 0.27, 0.07, '#d9a441')
    tube(s, [0, 0.06, 0], 0.2, 0.19, 0.6, '#fff0d6')
    ball(s, [0.16, 0.52, 0.08], [0.05, 0.13, 0.05], '#fff0d6', 7)
    stick(s, [0, 0.64, 0], [0, 0.76, 0], 0.03, '#33303a')
  },
  snowglobe(s) {
    tube(s, [0, 0, 0], 0.4, 0.34, 0.24, '#7a4a30')
    box(s, [0, 0.12, 0.37], [0.3, 0.1, 0.04], '#ffd45c')
    tube(s, [0, 0.24, 0], 0.3, 0.33, 0.07, '#f6fbff')
    box(s, [-0.08, 0.42, 0], [0.2, 0.2, 0.18], '#d5563f')
    s.add(new T.ConeGeometry(0.17, 0.15, 4).rotateY(Math.PI / 4).translate(-0.08, 0.59, 0), c('#f6fbff'), 30)
    for (const y of [0.4, 0.5, 0.6]) s.add(new T.ConeGeometry(0.12 - (y - 0.4) * 0.3, 0.15, 7).translate(0.15, y, 0.02), c('#4fa866'), 30)
    // the edge of the glass, all that one sees of it
    s.add(new T.TorusGeometry(0.37, 0.018, 5, 30).translate(0, 0.62, 0), c('#e6f6fb'), 60)
    s.add(new T.TorusGeometry(0.37, 0.018, 5, 30).rotateY(Math.PI / 2).translate(0, 0.62, 0), c('#e6f6fb'), 60)
  },
  fish(s) {
    box(s, [0, 0.1, 0], [1.7, 0.2, 0.6], '#7a4a30')
    box(s, [0, 0.8, -0.12], [1.8, 1.2, 0.14], '#8d5a3a')
  },
  lamp(s) {
    tube(s, [0, 0, 0], 0.34, 0.2, 0.5, '#6d5acf')
    s.add(new T.CylinderGeometry(0.15, 0.27, 1, 14, 1).translate(0, 1, 0), c('#ffb8e0'), 40)
    tube(s, [0, 1.5, 0], 0.16, 0.08, 0.28, '#6d5acf')
  },
  rug(s) {
    for (const [r, y, color] of [[3, 0.03, '#c9542f'], [2.5, 0.045, '#f1dfb8'], [2, 0.06, '#2f8f8c'], [1.2, 0.075, '#e8b23a']] as const) tube(s, [0, 0, 0], r, r, y, color, 32)
  },
  globe(s) {
    tube(s, [0, 0, 0], 0.5, 0.36, 0.14, '#7a4a30')
    tube(s, [0, 0.14, 0], 0.07, 0.07, 0.7, '#7a4a30', 8)
    s.add(new T.TorusGeometry(0.82, 0.05, 6, 24, Math.PI).rotateZ(-Math.PI / 2 + 0.4).translate(0, 1.6, 0), c('#e8b23a'), 60)
  },
  button(s) {
    box(s, [0, 0.12, 0], [1.4, 0.24, 1.4], '#3b3f52')
    box(s, [0, 1.1, 0], [0.8, 1.8, 0.8], '#e8b23a')
    for (const y of [0.6, 1.2]) box(s, [0, y, 0.405], [0.8, 0.22, 0.02], '#22202a', [0, 0, 0])
    box(s, [0, 2.1, 0], [1.3, 0.2, 1.3], '#3b3f52')
    tube(s, [0, 2.2, 0], 0.52, 0.5, 0.12, '#d5dade', 24)
  },
  flamingo(s) {
    for (const k of [-1, 1]) stick(s, [k * 0.12, 0, 0], [k * 0.1, 1.5, 0], 0.05, '#4a4f63')
    ball(s, [0, 1.8, -0.1], [0.36, 0.38, 0.62], '#ff7fa8')
    s.add(new T.ConeGeometry(0.2, 0.5, 6).rotateX(-1.9).translate(0, 1.9, -0.75), c('#f2648f'), 40)
    const neck: V[] = [[0, 1.95, 0.4], [0, 2.35, 0.66], [0, 2.75, 0.5], [0, 3.02, 0.55]]
    neck.slice(1).forEach((p, i) => stick(s, neck[i], p, 0.13, '#ff7fa8'))
    ball(s, [0, 3.05, 0.62], [0.13, 0.13, 0.18], '#ff7fa8', 9)
    s.add(new T.ConeGeometry(0.07, 0.3, 6).rotateX(2.2).translate(0, 2.96, 0.86), c('#22202a'), 40)
    eyes(s, 3.1, 0.68, 0.11, 0.03)
  },
  gnome(s) {
    for (const k of [-1, 1]) ball(s, [k * 0.17, 0.1, 0.1], [0.16, 0.1, 0.26], '#5a3a28', 8)
    tube(s, [0, 0.1, 0], 0.42, 0.28, 0.75, '#3f6fb5')
    tube(s, [0, 0.42, 0], 0.4, 0.38, 0.1, '#5a3a28')
    ball(s, [0, 1.05, 0], [0.27, 0.26, 0.26], '#eab996')
    s.add(new T.ConeGeometry(0.26, 0.62, 10).rotateX(Math.PI).translate(0, 0.78, 0.17), c('#f6f3ea'), 40)
    ball(s, [0, 1.04, 0.28], [0.08, 0.08, 0.08], '#e08f6c', 8)
    eyes(s, 1.14, 0.23, 0.1, 0.035)
    s.add(new T.ConeGeometry(0.34, 0.92, 12).rotateX(-0.08).translate(0, 1.62, -0.03), c('#d5402f'), 40)
  },
  rock(s) {
    s.add(new T.IcosahedronGeometry(0.8, 1).scale(1.25, 0.8, 1).rotateY(0.6).translate(0, 0.55, 0), c('#a9a7ad'), 12)
    for (const [x, y, z, r] of [[0.3, 1.02, 0.4, 0.17], [-0.4, 0.96, 0.3, 0.12], [0, 0.6, 0.82, 0.14]] as const) ball(s, [x, y, z], [r, r * 0.4, r], '#8a878f', 9)
    box(s, [0.55, 0.3, 0.82], [0.62, 0.42, 0.03], '#f6f3ea', [-0.3, 0.3, 0])
    ball(s, [0.72, 0.24, 0.88], [0.07, 0.07, 0.03], '#d5402f', 8)
  },
  gum(s) {
    tube(s, [0, 0, 0], 0.55, 0.45, 0.14, '#b5322b')
    tube(s, [0, 0.14, 0], 0.11, 0.11, 1.5, '#d5dade')
    tube(s, [0, 1.6, 0], 0.5, 0.4, 0.8, '#d5402f')
    box(s, [0, 1.95, 0.44], [0.32, 0.4, 0.1], '#d5dade')
    ball(s, [0, 2.95, 0], [0.62, 0.62, 0.62], '#cfeaf2', 16)
    const colors = ['#ff5d73', '#ffd23e', '#5fc93a', '#4a90c9', '#f0943c', '#c46be0']
    for (let i = 0; i < 26; i++) { const a = i * 2.4; const y = -0.42 + (i % 9) * 0.09; const r = Math.sqrt(0.41 - y * y); ball(s, [Math.cos(a) * r, 2.95 + y, Math.sin(a) * r], [0.1, 0.1, 0.1], colors[i % 6], 7) }
    tube(s, [0, 3.5, 0], 0.32, 0.12, 0.3, '#d5402f')
  },
  wavy(s) {
    tube(s, [0, 0, 0], 1.1, 0.9, 1.1, '#33363f')
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; box(s, [Math.cos(a) * 1.02, 0.5, Math.sin(a) * 1.02], [0.1, 0.7, 0.1], '#8f98a3', [0, -a, 0]) }
  },
  armor(s) {
    box(s, [0, 0.12, 0], [2, 0.24, 1.5], '#7a4a30')
    for (const k of [-1, 1]) {
      tube(s, [k * 0.32, 0.4, 0], 0.18, 0.26, 2.3, '#aab4bd')
      box(s, [k * 0.32, 0.36, 0.16], [0.34, 0.24, 0.72], '#8f98a3')
      ball(s, [k * 0.32, 1.55, 0.12], [0.26, 0.24, 0.22], '#c3ccd3', 9)
      ball(s, [k * 0.78, 4.55, 0], [0.38, 0.3, 0.36], '#c3ccd3', 10)
      tube(s, [k * 0.86, 2.9, 0.06], 0.13, 0.19, 1.55, '#aab4bd')
      ball(s, [k * 0.86, 2.8, 0.1], [0.2, 0.22, 0.22], '#8f98a3', 9)
    }
    tube(s, [0, 2.6, 0], 0.66, 0.5, 0.6, '#8f98a3')
    ball(s, [0, 3.9, 0], [0.72, 0.95, 0.52], '#c3ccd3', 14)
    ball(s, [0, 5.45, 0], [0.42, 0.52, 0.46], '#aab4bd', 12)
    box(s, [0, 5.5, 0.42], [0.56, 0.08, 0.12], '#1d1526')
    for (const k of [-0.12, 0, 0.12]) box(s, [k, 5.24, 0.42], [0.04, 0.22, 0.08], '#1d1526')
    s.add(new T.ConeGeometry(0.16, 0.7, 7).rotateX(-0.7).translate(0, 6.05, -0.2), c('#d5402f'), 40)
    stick(s, [0.95, 0.24, 0.45], [0.95, 5.9, 0.45], 0.1, '#7a4a30')
    s.add(new T.ConeGeometry(0.17, 0.5, 4).translate(0.95, 6.1, 0.45), c('#d5dade'), 30)
  },
  disco(s) {
    tube(s, [0, 0, 0], 0.9, 0.7, 0.2, '#33363f')
    tube(s, [0, 0.2, 0], 0.08, 0.08, 4.9, '#d5dade', 8)
  },
  bones(s) {
    // the whole length of it along x, with the head to the right
    const bone = '#efe6d0'
    box(s, [0, 0.1, 0], [15, 0.2, 3.6], '#7a4a30')
    for (const x of [-2.2, 2.4]) stick(s, [x, 0.2, 0], [x, 4.6, 0], 0.09, '#33363f')
    const spine: V[] = [[-7.3, 2.2, 0], [-5.6, 3, 0], [-3.8, 3.9, 0], [-1.8, 4.6, 0], [0.4, 4.9, 0], [2.4, 4.9, 0], [4, 5.5, 0], [5, 6.4, 0]]
    spine.slice(1).forEach((p, i) => {
      const a = spine[i]
      stick(s, a, p, 0.16 + Math.min(i, 5) * 0.03, bone)
      for (let k = 0; k < 4; k++) { const [x, y] = [a[0] + ((p[0] - a[0]) * k) / 4, a[1] + ((p[1] - a[1]) * k) / 4]; s.add(new T.IcosahedronGeometry(0.17 + Math.min(i, 5) * 0.025, 0).translate(x, y, 0), c(bone), 20); stick(s, [x, y, 0], [x - 0.12, y + 0.42, 0], 0.08, bone) }
    })
    for (let i = 0; i < 8; i++) {
      const x = -1.7 + i * 0.58
      const y = 4.75
      const deep = 1.5 - Math.abs(i - 4) * 0.13
      for (const k of [-1, 1]) { const rib: V[] = [[x, y, 0], [x + 0.1, y - 0.5, k * 0.85], [x + 0.2, y - deep, k * 0.8], [x + 0.3, y - deep - 0.6, k * 0.25]]; rib.slice(1).forEach((p, j) => stick(s, rib[j], p, 0.1, bone)) }
    }
    for (const k of [-1, 1]) {
      const leg: V[] = [[-1.9, 4.4, k * 0.5], [-0.9, 2.7, k * 0.95], [-2.1, 1.4, k * 0.95], [-1.7, 0.35, k * 0.95], [-0.8, 0.3, k * 0.95]]
      leg.slice(1).forEach((p, i) => stick(s, leg[i], p, 0.26 - i * 0.035, bone))
      for (const t of [-0.3, 0.3]) stick(s, leg[3], [-0.8, 0.3, k * 0.95 + t], 0.12, bone)
      const arm: V[] = [[2.7, 4.1, k * 0.5], [3.1, 3.4, k * 0.6], [3.7, 3.6, k * 0.6]]
      arm.slice(1).forEach((p, i) => stick(s, arm[i], p, 0.11, bone))
    }
    // the head, which has seen it coming
    s.add(new T.BoxGeometry(1.9, 0.5, 0.8).rotateZ(-0.08).translate(5.9, 6.9, 0), c(bone), 30)
    s.add(new T.BoxGeometry(0.9, 0.6, 0.95).translate(5.3, 7.1, 0), c(bone), 30)
    s.add(new T.BoxGeometry(1.7, 0.2, 0.7).rotateZ(-0.28).translate(5.9, 6.2, 0), c(bone), 30)
    for (const k of [-1, 1]) { ball(s, [5.5, 7.15, k * 0.48], [0.17, 0.17, 0.05], '#1d1526', 9); for (let i = 0; i < 6; i++) s.add(new T.ConeGeometry(0.06, 0.26, 4).rotateX(Math.PI).translate(5.5 + i * 0.25, 6.56 - i * 0.02, k * 0.32), c('#fbf7ea'), 30) }
    // and the one that is always left over
    stick(s, [6.4, 0.3, 1.1], [7, 0.3, 1.4], 0.12, bone)
    box(s, [0, 0.42, 1.76], [1.8, 0.4, 0.06], '#e8b23a', [-0.4, 0, 0])
  },
  throne(s) {
    box(s, [0, 0.15, 0], [3.3, 0.3, 3.1], '#7c2430')
    box(s, [0, 1.3, 0.1], [2.5, 2, 2.4], '#b0812c')
    box(s, [0, 2.4, 0.2], [2, 0.3, 2.1], '#a3322f')
    box(s, [0, 4.3, -1], [2.5, 4, 0.35], '#d09a35')
    box(s, [0, 4.2, -0.8], [1.8, 3, 0.12], '#a3322f')
    for (const k of [-1, 1]) {
      box(s, [k * 1.22, 3.2, 0.1], [0.34, 0.26, 2.3], '#d09a35')
      box(s, [k * 1.22, 2.7, 1.1], [0.3, 0.9, 0.3], '#d09a35')
      ball(s, [k * 1.22, 3.45, 1.2], [0.22, 0.22, 0.22], '#f0c04a', 10)
      tube(s, [k * 1.2, 6.2, -1], 0.16, 0.08, 0.7, '#d09a35', 8)
      ball(s, [k * 1.2, 7, -1], [0.16, 0.16, 0.16], '#f0c04a', 9)
    }
    for (let i = -2; i <= 2; i++) s.add(new T.ConeGeometry(0.2, 0.9 - Math.abs(i) * 0.12, 4).translate(i * 0.4, 6.7, -1), c('#f0c04a'), 30)
    ball(s, [0, 5.6, -0.74], [0.16, 0.2, 0.08], '#35b8ae', 8)
  },
  volcano(s) {
    box(s, [0, 0.12, 0], [4, 0.24, 4], '#5b7f4a')
    const ring = (r: number, y: number, wob: number): V[] => Array.from({ length: 14 }, (_, i): V => { const a = (i / 14) * Math.PI * 2; const q = r * (1 + Math.sin(i * 2.7 + wob) * 0.1); return [Math.cos(a) * q, y, Math.sin(a) * q] })
    const rings = [ring(1.9, 0.24, 0), ring(1.3, 1.1, 1), ring(0.85, 2, 2), ring(0.5, 2.7, 3)]
    const hot = [2, 3, 8]
    for (let j = 0; j < 3; j++) for (let i = 0; i < 14; i++) { const n = (i + 1) % 14; const [a, b, d, e] = [rings[j][i], rings[j][n], rings[j + 1][n], rings[j + 1][i]]; s.triangles([a, d, b, a, e, d], c(hot.includes(i) && (i !== 3 || j > 0) ? '#ff7a2e' : ['#6b5148', '#7a5d52', '#5f4840'][(i + j) % 3])); s.line(b, d) }
    s.flat(rings[3].map(([x, , z]): Point => [x, z]), () => 2.62, c('#ffb23e'))
    for (const [x, z] of [[1.6, 1.6], [-1.6, 1.5], [1.5, -1.6]]) { tube(s, [x, 0.24, z], 0.05, 0.05, 0.3, '#7a4a30', 6); ball(s, [x, 0.68, z], [0.17, 0.22, 0.17], '#4fa866', 7) }
  },
  butler(s) {
    tube(s, [0, 0, 0], 0.8, 0.62, 0.5, '#3b3f52')
    for (let i = 0; i < 6; i++) ball(s, [Math.sin(i * 1.047) * 0.74, 0.12, Math.cos(i * 1.047) * 0.74], [0.13, 0.13, 0.13], '#8f98a3', 8)
    tube(s, [0, 0.5, 0], 0.5, 0.36, 2.2, '#22202a')
  },
  machine(s) {
    box(s, [0, 0.15, 0], [4, 0.3, 4], '#4a4f63')
    for (const x of [-1.8, 1.8]) for (const z of [-1.8, 1.8]) tube(s, [x, 0.3, z], 0.12, 0.12, 6.3, '#c98d5a', 10)
    box(s, [0, 6.7, 0], [4, 0.3, 4], '#4a4f63')
    tube(s, [0, 6.85, 0], 0.9, 0.3, 0.6, '#c98d5a')
    box(s, [0, 3.4, -1.75], [3.4, 6, 0.12], '#c98f52')
    box(s, [0, 1.1, -0.6], [1.5, 0.3, 1.5], '#a3322f')
    box(s, [0, 2, -1.3], [1.5, 1.9, 0.25], '#a3322f')
    for (const k of [-1, 1]) for (const z of [-1, 0]) stick(s, [k * 0.6, 0.3, z], [k * 0.6, 1, z], 0.12, '#4a4f63')
    stick(s, [1.4, 0.3, 0.4], [1.2, 2.5, 0.2], 0.12, '#d5dade')
    ball(s, [1.2, 2.6, 0.2], [0.17, 0.17, 0.17], '#d5402f', 9)
    box(s, [-1.4, 2.6, 0.2], [0.5, 1, 1.1], '#39406a')
    for (const y of [2.35, 2.62, 2.89]) box(s, [-1.13, y, 0.2], [0.04, 0.18, 0.85], '#8dff6a')
    box(s, [0, 6.2, 1.86], [2.6, 0.6, 0.1], '#ffd23e')
  },
  pineapple(s) {
    tube(s, [0, 0, 0], 0.75, 0.6, 0.2, '#7a4a30')
    tube(s, [0, 0.2, 0], 0.3, 0.3, 1.2, '#f1eadb')
    tube(s, [0, 1.4, 0], 0.4, 0.62, 0.22, '#f1eadb')
    s.add(new T.BoxGeometry(1.05, 0.28, 1.05).translate(0, 1.76, 0), c('#7c2f8c'), 30)
    for (const x of [-1, 1]) for (const z of [-1, 1]) ball(s, [x * 0.54, 1.74, z * 0.54], [0.09, 0.09, 0.09], '#f0c04a', 7)
    s.add(new T.IcosahedronGeometry(0.5, 1).scale(0.95, 1.25, 0.95).translate(0, 2.5, 0), c('#f0b92e'), 12)
    s.add(new T.TorusGeometry(0.5, 0.05, 6, 20).rotateX(Math.PI / 2).translate(0, 2.5, 0), c('#c98d1a'), 60)
  },
  gem(s) {
    tube(s, [0, 0, 0], 0.8, 0.7, 0.2, '#33363f')
    tube(s, [0, 0.2, 0], 0.4, 0.4, 1.9, '#f1eadb')
    box(s, [0, 2.2, 0], [1.5, 0.22, 1.5], '#39406a')
  },
  moon(s) {
    // an easel, and what is framed on it: very official
    for (const k of [-1, 1]) stick(s, [k * 1, 0, 0.5], [k * 0.3, 4.6, -0.2], 0.12, '#a8683d')
    stick(s, [0, 0, -0.9], [0, 4.4, -0.25], 0.12, '#a8683d')
    box(s, [0, 1.7, 0.42], [2, 0.12, 0.3], '#a8683d')
    const tilt = -0.15
    box(s, [0, 3, 0.26], [2.3, 2.5, 0.12], '#b0812c', [tilt, 0, 0])
    box(s, [0, 3, 0.34], [2, 2.2, 0.04], '#f8f1dc', [tilt, 0, 0])
    s.add(new T.CylinderGeometry(0.42, 0.42, 0.03, 20).rotateX(Math.PI / 2 + tilt).translate(0, 3.5, 0.3), c('#c3c9cf'), 40)
    s.add(new T.CylinderGeometry(0.42, 0.42, 0.03, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2 + tilt).translate(0, 3.5, 0.32), c('#5b6070'), 40)
    for (const [y, w] of [[2.85, 1.5], [2.65, 1.6], [2.45, 1.2]]) box(s, [0, y, 0.37 + (3 - y) * 0.15], [w, 0.06, 0.02], '#5b5866', [tilt, 0, 0])
    ball(s, [0.7, 2.16, 0.5], [0.17, 0.17, 0.05], '#d5402f', 9)
  },
}

/** The part of it that moves, where that is, and how: time runs on, since is how many seconds ago somebody used it. */
export type Moving = { draw: Draw; at: V; tick: (o: T.Object3D, time: number, since: number) => void }
const bob = (since: number, long: number) => (since < long ? Math.sin((since / long) * Math.PI) : 0)
export const MOVES: Partial<Record<Trinket, Moving[]>> = {
  fish: [{
    at: [0.15, 0.85, 0.16],
    draw(s) {
      ball(s, [0, 0, 0], [0.62, 0.27, 0.15], '#5f9a6c')
      s.add(new T.ConeGeometry(0.3, 0.45, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.3).translate(-0.72, 0, 0), c('#4a7f58'), 30)
      s.add(new T.ConeGeometry(0.16, 0.34, 4).scale(1, 1, 0.3).translate(-0.05, 0.32, 0), c('#4a7f58'), 30)
      ball(s, [0.4, 0.07, 0.13], [0.07, 0.07, 0.04], '#f6f3ea', 8)
      ball(s, [0.41, 0.07, 0.17], [0.03, 0.03, 0.02], '#1d1526', 7)
      box(s, [0.6, -0.07, 0], [0.12, 0.05, 0.14], '#ff7fa8')
    },
    tick(o, time, since) { o.rotation.y = since < 5 ? -0.5 + Math.sin(time * 9) * 0.35 : 0; o.rotation.z = since < 5 ? Math.sin(time * 18) * 0.12 : 0 },
  }],
  candle: [{ at: [0, 0.74, 0], draw: (s) => { s.add(new T.SphereGeometry(0.08, 9, 7).scale(1, 1.7, 1).translate(0, 0.12, 0), c('#ffb23e'), 60); s.add(new T.SphereGeometry(0.045, 8, 6).scale(1, 1.6, 1).translate(0, 0.09, 0.05), c('#fff0a0'), 60) }, tick(o, time, since) { const lit = Math.max(0.001, since < 0.12 ? 1 - since / 0.12 : Math.min(1, Math.max(0, (since - 2.2) * 3))); o.scale.set(lit, lit * (1 + Math.sin(time * 5.3) * 0.08 + Math.sin(time * 8.9) * 0.05), lit); o.rotation.z = Math.sin(time * 2.3) * 0.09 } }],
  snowglobe: Array.from({ length: 9 }, (_, i): Moving => ({ at: [0, 0.35, 0], draw: (s) => ball(s, [0, 0, 0], [0.022, 0.022, 0.022], '#ffffff', 5), tick(o, _, since) { const t = Math.min(1, since / (4 + (i % 4))); const [a, r] = [i * 2.4 + (1 - t) * 5, 0.08 + (i % 3) * 0.07]; o.position.set(Math.cos(a) * r, 0.335 + (1 - t) * (0.3 + (i % 5) * 0.06), Math.sin(a) * r) } })),
  lamp: [0, 1, 2, 3].map((i): Moving => ({ at: [0, 0.7, 0], draw: (s) => ball(s, [0, 0, 0], [1, 1, 1], i % 2 ? '#ff5d73' : '#ff8a3d', 10), tick(o, time) { const k = 0.5 + 0.5 * Math.sin(time * (0.23 + i * 0.05) + i * 2.1); const r = 0.27 - k * 0.09; o.scale.set(r, r * (1.1 + Math.sin(time * 0.7 + i) * 0.2), r); o.position.set(Math.sin(i * 2.3 + time * 0.2) * 0.03, 0.62 + k * 0.72, Math.cos(i * 1.7) * 0.03) } })),
  globe: [{
    at: [0, 1.6, 0],
    draw(s) {
      ball(s, [0, 0, 0], [0.7, 0.7, 0.7], '#4a90c9', 18)
      for (const [a, b, r, color] of [[0.3, 0.4, 0.3, '#8fc45c'], [1.4, -0.2, 0.26, '#8fc45c'], [2.7, 0.5, 0.36, '#8fc45c'], [3.8, -0.4, 0.22, '#8fc45c'], [4.9, 0.1, 0.3, '#8fc45c'], [5.7, -0.7, 0.2, '#ff5d73']] as const) s.add(new T.SphereGeometry(0.6, 9, 7).scale(r * 1.7, r * 1.4, 0.3).translate(0, 0, 0.54).rotateX(-b).rotateY(a), c(color), 60)
    },
    tick(o, _, since) { o.rotation.z = 0.4; const turns = 9 * (1 - Math.exp(-Math.min(since, 9) * 0.55)); o.rotation.y = since > 1e6 ? 0.6 : 0.6 + turns * 2.1 },
  }],
  button: [{ at: [0, 2.3, 0], draw: (s) => { tube(s, [0, 0, 0], 0.42, 0.4, 0.22, '#d5402f', 24); ball(s, [0, 0.2, 0], [0.4, 0.2, 0.4], '#ff5a47', 16) }, tick: (o, _, since) => { o.position.y = 2.3 - bob(since, 0.35) * 0.16 } }],
  wavy: [0, 1, 2, 3, 4].map((i): Moving => ({
    at: [0, 1, 0],
    draw(s) {
      tube(s, [0, 0, 0], 0.62 - i * 0.03, 0.59 - i * 0.03, 2.25, i % 2 ? '#ff5d3b' : '#ff7a2e', 12)
      if (i === 3) for (const k of [-1, 1]) { stick(s, [k * 0.4, 1.4, 0], [k * 1.6, 2.5, 0], 0.34, '#ffd23e'); stick(s, [k * 1.6, 2.5, 0], [k * 2.2, 3.7, 0], 0.26, '#ffd23e') }
      if (i === 4) { eyes(s, 1.3, 0.46, 0.2, 0.12); box(s, [0, 0.8, 0.48], [0.5, 0.16, 0.06], '#1d1526'); for (let k = 0; k < 7; k++) stick(s, [Math.cos(k * 0.9) * 0.3, 2.2, Math.sin(k * 0.9) * 0.3], [Math.cos(k * 0.9) * 0.6, 3, Math.sin(k * 0.9) * 0.6], 0.09, '#ffd23e') }
    },
    // each piece stands on the end of the one below, so the wave runs up the whole of him
    tick(o, time) {
      let [x, y, z] = [0, 1, 0]
      const lean = (n: number): [number, number] => [Math.sin(time * 3.1 - n * 0.9) * (0.1 + n * 0.1), Math.sin(time * 2.3 - n * 0.8 + 1) * (0.06 + n * 0.07)]
      for (let n = 0; n < i; n++) { const [a, b] = lean(n); x -= Math.sin(a) * 2.12; z += Math.sin(b) * 2.12; y += Math.cos(a) * Math.cos(b) * 2.12 }
      const [a, b] = lean(i)
      o.position.set(x, y, z)
      o.rotation.set(b, 0, a)
    },
  })),
  disco: [{
    at: [0, 5.9, 0],
    draw(s) {
      const g = new T.SphereGeometry(0.95, 14, 10).toNonIndexed()
      const p = g.getAttribute('position')
      const tones = ['#d5dade', '#aab4bd', '#f4f5ff', '#8fa6c9', '#c9b8e0'].map(c)
      for (let i = 0; i < p.count; i += 3) s.triangles([0, 1, 2].map((k): V => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]), tones[Math.floor(i / 6) % 5 === 0 ? 2 : (Math.floor(i / 6) * 7) % 5])
      s.add(new T.TorusGeometry(0.96, 0.02, 4, 28).rotateX(Math.PI / 2), c('#4a4f63'), 60)
    },
    tick(o, time) { o.rotation.y = time * 0.5 },
  }],
  volcano: [0, 1, 2, 3, 4, 5].map((i): Moving => ({ at: [0, 2.6, 0], draw: (s) => ball(s, [0, 0, 0], [0.2, 0.2, 0.2], i % 2 ? '#ffb23e' : '#ff5d3b', 7), tick(o, _, since) { const t = since - i * 0.12; const on = t > 0 && t < 1.5; o.visible = on; if (on) o.position.set(Math.cos(i * 1.05) * t * 1.1, 2.6 + t * 4.4 - t * t * 4, Math.sin(i * 1.05) * t * 1.1) } })),
  butler: [{
    at: [0, 2.6, 0],
    draw(s) {
      tube(s, [0, 0, 0], 0.42, 0.62, 1.7, '#22202a')
      box(s, [0, 0.95, 0.56], [0.42, 1.3, 0.06], '#f6f3ea', [0.12, 0, 0])
      for (const k of [-1, 1]) s.add(new T.ConeGeometry(0.13, 0.24, 4).rotateZ((k * Math.PI) / 2).translate(k * 0.12, 1.66, 0.64), c('#d5402f'), 30)
      ball(s, [0, 2.4, 0], [0.46, 0.55, 0.46], '#d9b45a', 14)
      eyes(s, 2.5, 0.42, 0.18, 0.08)
      stick(s, [-0.3, 2.22, 0.44], [0, 2.3, 0.5], 0.09, '#22202a')
      stick(s, [0.3, 2.22, 0.44], [0, 2.3, 0.5], 0.09, '#22202a')
      tube(s, [0, 2.9, 0], 0.4, 0.4, 0.08, '#22202a')
      tube(s, [0, 2.95, 0], 0.27, 0.29, 0.5, '#22202a')
      stick(s, [-0.6, 1.5, 0], [-0.85, 0.5, 0.15], 0.17, '#22202a')
      stick(s, [0.6, 1.5, 0], [0.85, 0.9, 0.3], 0.17, '#22202a')
      stick(s, [0.85, 0.9, 0.3], [0.8, 1, 1], 0.15, '#22202a')
      tube(s, [0.8, 1.1, 1.1], 0.55, 0.58, 0.05, '#d5dade', 20)
    },
    tick(o, _, since) { o.rotation.x = bob(since, 2.2) * 0.75 },
  }],
  machine: [{ at: [0, 6.2, 1.93], draw: (s) => { for (let k = 0; k < 6; k++) ball(s, [-1 + k * 0.4, 0, 0], [0.1, 0.1, 0.05], '#ff5d3b', 8) }, tick(o, time, since) { o.visible = since > 20 || Math.floor(time * 3) % 2 === 0 } }],
  pineapple: [
    { at: [0, 3.1, 0], draw: (s) => { for (let i = 0; i < 9; i++) { const a = i * 0.7; const l = 0.55 + (i % 3) * 0.14; s.add(new T.ConeGeometry(0.1, l, 4).translate(0, l / 2, 0).rotateX(0.65 - (i % 3) * 0.22).rotateY(a), c(i % 2 ? '#4fa866' : '#3f8f55'), 30) } }, tick: (o, _, since) => { o.position.y = 3.1 + (since < 5 ? 0.25 : 0) } },
  ],
  gem: [{
    at: [0, 3.05, 0],
    draw(s) {
      const n = 8
      const ring = (r: number, y: number, o = 0): V[] => Array.from({ length: n }, (_, i): V => [Math.cos(((i + o) / n) * Math.PI * 2) * r, y, Math.sin(((i + o) / n) * Math.PI * 2) * r])
      const [table, girdle] = [ring(0.45, 0.5, 0.5), ring(0.8, 0.18)]
      const tones = ['#e8fbff', '#bfeaf5', '#9fd8ec', '#d6f5fb'].map(c)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        s.triangles([girdle[i], table[i], girdle[j]], tones[i % 4])
        s.triangles([table[i], table[j], girdle[j]], tones[(i + 1) % 4])
        s.triangles([girdle[i], girdle[j], [0, -0.75, 0]], tones[(i + 2) % 4])
        s.line(girdle[i], girdle[j], [0, -0.75, 0]); s.line(girdle[i], table[i], girdle[j]); s.line(table[i], table[j])
      }
      s.flat(table.map(([x, , z]): Point => [x, z]), () => 0.5, tones[0])
    },
    tick(o, time) { o.rotation.y = time * 0.35 },
  }],
}

/** A parcel with the mark of the shop on it. */
export const PARCEL: Draw = (s) => {
  box(s, [0, 0.6, 0], [1.5, 1.2, 1.1], '#c98f52')
  box(s, [0, 0.605, 0], [0.24, 1.215, 1.115], '#f1dfb8')
  s.triangles([[-0.62, 0.3, 0.565], [-0.2, 0.3, 0.565], [-0.41, 0.72, 0.565]], c('#e4573d'))
  s.line([-0.62, 0.3, 0.57], [-0.2, 0.3, 0.57], [-0.41, 0.72, 0.57], [-0.62, 0.3, 0.57])
}
