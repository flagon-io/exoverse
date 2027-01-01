/** What Overdue sells: each of them stands on the origin with its front to +z, and does something of its own. */
import * as T from 'three'
import type { Homely } from '@/rules/things/boutiques'
import { ball, block, Clay, deep, loft, plate, stroke, worm } from '@/engine/paint/clay'
import { lift, still } from '@/scene/earth/land'
import { play } from '@/engine/sound/noises'
import { buildPerson, type Person } from '@/scene/people/person'
import { me } from '@/state/me'
import { type Corner, PALETTE } from '@/engine/paint/solid'
import { c, eyesOf, glow, lump, scrapped, type Thing } from './wares'

/** use: what E does with it, and what one is told then. watch: where somebody is, from where it stands, and whether they look. */
export type Homey = Thing & { use: () => string; watch: (at: T.Vector3, seen: boolean) => void }
const board = (k: Clay, w: number, h: number, d: number, at: Corner, color: string) => k.add(block(w, h, d, at, { soft: 14, bevel: 0.03 }), c(color))
const BOOKS = ['How to Leave, part two: Still Here', 'The Second Half of a Cookbook. Everything goes back into the oven', 'Birds You Have Just Missed, volume two', 'More About Glue', 'The Long Way Home, part two: Nearly', 'Somebody Else’s Diary. Today: “Not him again”', 'Advanced Sitting', 'The Butler Did It Again', 'A Short History of Tomorrow, second printing']

const MAKE: Record<Homely, () => Homey> = {
  chair() {
    const seat = lump((k) => {
      const [red, dark, wood] = [c('#c9542f'), c('#a34022'), c('#6e4b39')]
      k.add(block(2.3, 0.6, 2.1, [0, 1.35, 0.05], { soft: 5 }), red).add(block(2.1, 0.3, 1.9, [0, 1.72, 0.12], { soft: 4 }), deep(red, 1.12))
      k.put({ y: 2.7, z: -0.92, turn: [-0.14, 0, 0] }, () => k.add(block(2.3, 2.5, 0.5, [0, 0, 0], { soft: 4, bevel: 0.2 }), red).add(plate(0.2, 0.2, [-0.5, 0.35, 0.24], { deep: 0.06 }), dark).add(plate(0.2, 0.2, [0.5, 0.35, 0.24], { deep: 0.06 }), dark).add(plate(0.2, 0.2, [0, -0.3, 0.24], { deep: 0.06 }), dark))
      for (const s of [-1, 1]) k.add(block(0.42, 0.95, 2.1, [s * 1.12, 1.85, 0], { soft: 4 }), dark)
      for (const x of [-0.85, 0.85]) for (const z of [-0.75, 0.75]) k.add(worm([[x, 1.1, z], [x * 1.05, 0.55, z * 1.05], [x * 1.2, 0.04, z * 1.2]], [0.13, 0.09, 0.11]), wood)
    })
    const root = new T.Group().add(seat)
    let [yaw, want, hop, near] = [0, 0, 0, 0]
    const spot = new T.Vector3()
    return { root, use() { hop = 1; play('spring'); return 'It is glad that you asked' }, watch(at, seen) {
      if (at.length() < 24) want = Math.atan2(at.x, at.z)
      // it only gets closer behind one's back
      if (!seen && at.length() > 4.5) near = Math.min(0.9, near + 0.02)
      spot.set(at.x, 0, at.z).normalize().multiplyScalar(near)
    }, tick(s) {
      const by = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw))
      yaw += by * (1 - Math.exp(-2.6 * s))
      hop = Math.max(0, hop - s * 1.6)
      const shuffle = Math.min(1, Math.abs(by) * 3)
      seat.position.set(near ? spot.x : 0, Math.abs(Math.sin(yaw * 16)) * 0.14 * shuffle + Math.sin(hop * Math.PI) * 0.6, near ? spot.z : 0)
      seat.rotation.set(0, yaw, Math.sin(yaw * 16) * 0.06 * shuffle)
    }, dispose: () => scrapped(root) }
  },
  pane() {
    const root = new T.Group().add(lump((k) => {
      const [w, h] = [4.6, 6]
      for (const s of [-1, 1]) { board(k, 0.42, h + 0.8, 0.5, [s * (w / 2), 3.9, 0], '#fbf3df'); board(k, 0.9, 0.3, 1.1, [s * 1.6, 0.15, 0], '#8a5a3a'); board(k, 0.3, 0.6, 0.3, [s * 1.6, 0.4, 0], '#8a5a3a') }
      board(k, w + 0.7, 0.42, 0.62, [0, 7.05, 0], '#fbf3df'); board(k, w + 0.9, 0.3, 0.95, [0, 0.8, 0.1], '#fbf3df')
      board(k, 0.14, h, 0.2, [0, 3.95, 0], '#fbf3df'); board(k, w, 0.14, 0.2, [0, 4.6, 0], '#fbf3df')
      // a pot on the sill, with something that has seen a lot of views
      k.add(loft([[0.95, 0.24, 0.24], [1.4, 0.32, 0.32], [1.5, 0.34, 0.34]], { soft: 2 }).map((g) => g.translate(1.5, 0, 0.3)), c('#c9742f'))
      for (let i = 0; i < 6; i++) k.put({ x: 1.5, y: 1.45, z: 0.3, turn: [0, i * 1.05, 0] }, () => k.add(worm([[0, 0, 0], [0.12, 0.42, 0], [0.4, 0.6 - (i % 2) * 0.2, 0]], [0.05, 0.08, 0.015]), c(i % 2 ? '#5aa84f' : '#79c25a')))
    }))
    const uniforms = { which: { value: 0 }, was: { value: 0 }, blend: { value: 1 }, time: { value: 0 }, from: { value: new T.Vector3(0, 5, 12) } }
    const view = still(new T.ShaderMaterial({ uniforms, side: T.DoubleSide, vertexShader: '#include <common>\nvarying vec3 at; void main() { at = position;\n#include <begin_vertex>\n#include <project_vertex>\n}', fragmentShader: VIEW }))
    const glass = new T.Mesh(new T.PlaneGeometry(4.3, 6).translate(0, 3.95, 0.02), view)
    root.add(glass)
    // it hangs in a frame, and shows what lies behind that from wherever one stands: only on its front
    const board_ = new T.Mesh(new T.PlaneGeometry(4.3, 6).rotateY(Math.PI).translate(0, 3.95, -0.03), glow('#8a5a3a'))
    root.add(board_)
    glass.onBeforeRender = (_r, _s, camera) => {
      // on earth it stands as much higher as the land does, and only the graphics card knows
      const [eye, foot] = [new T.Vector3().setFromMatrixPosition(camera.matrixWorld), new T.Vector3().setFromMatrixPosition(root.matrixWorld)]
      if (!view.userData.still) eye.y -= lift(foot.x, foot.z)
      uniforms.from.value.copy(root.worldToLocal(eye))
    }
    const SAY = ['Two suns, and nobody in', 'An ice sea, with a neighbor', 'It is under water. It does not mind', 'Allhours, at midnight. Somebody waves']
    return { root, use() { uniforms.was.value = uniforms.which.value; uniforms.which.value = (uniforms.which.value + 1) % 4; uniforms.blend.value = 0; play('open'); return SAY[uniforms.which.value] }, watch() {}, tick(s) { uniforms.time.value += s; uniforms.blend.value = Math.min(1, uniforms.blend.value + s * 2.2) }, dispose: () => scrapped(root) }
  },
  early() {
    const root = new T.Group().add(lump((k) => {
      board(k, 1.9, 0.6, 1.2, [0, 0.3, 0], '#5a3226'); board(k, 1.5, 4, 0.95, [0, 2.5, 0], '#7a4632'); board(k, 1.9, 1.95, 1.2, [0, 5.4, 0], '#5a3226')
      k.add(new T.CylinderGeometry(0.95, 0.95, 1.15, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(0, 6.36, 0), c('#5a3226'))
      board(k, 0.95, 2.9, 0.1, [0, 2.6, 0.45], '#2c1a22')
      k.add(ball(0.24, 0.34, 0.24, [0, 7.42, 0.1], 10), c('#e0a93a'))
      k.add(new T.CylinderGeometry(0.78, 0.78, 0.08, 32).rotateX(Math.PI / 2).translate(0, 5.5, 0.6), c('#e0a93a')).add(new T.CylinderGeometry(0.69, 0.69, 0.1, 32).rotateX(Math.PI / 2).translate(0, 5.5, 0.6), c('#fffbe8'))
      // thirteen hours. The last one is in red
      for (let i = 0; i < 13; i++) k.put({ y: 5.5, z: 0.66, turn: [0, 0, (-i / 13) * Math.PI * 2] }, () => k.add(new T.BoxGeometry(0.05, 0.15, 0.02).translate(0, 0.57, 0), c(i ? '#33304a' : '#e0503f')))
    }))
    const hand = (l: number, w: number, z: number) => { const o = lump((k) => k.add(new T.BoxGeometry(w, l, 0.03).translate(0, l / 2 - 0.08, 0), c('#33304a')), false); o.position.set(0, 5.5, z); return o }
    const [long, short] = [hand(0.62, 0.05, 0.7), hand(0.42, 0.08, 0.68)]
    const pendulum = lump((k) => k.add(new T.BoxGeometry(0.06, 2, 0.04).translate(0, -1, 0), c('#e0a93a')).add(new T.CylinderGeometry(0.32, 0.32, 0.08, 20).rotateX(Math.PI / 2).translate(0, -2, 0), c('#e0a93a')))
    pendulum.position.set(0, 3.95, 0.56)
    root.add(long, short, pendulum)
    let [time, left, wait] = [40, 0, 0]
    return { root, use() { if (left) return 'It is still counting'; left = 14; wait = 0; return 'Thirteen. It is early' }, watch() {}, tick(s) {
      time += s
      // backwards, and in jumps, as clocks do
      const at = Math.floor(time) + Math.min(1, (time % 1) * 7)
      long.rotation.z = at * 0.1047
      short.rotation.z = at * 0.00873 + 1
      pendulum.rotation.z = Math.sin(time * Math.PI) * 0.13
      if (!left) return
      if ((wait -= s) < 0) { left--; wait = left ? 0.62 : 0; play(left ? 'strike' : 'sorry') }
      root.rotation.z = left ? Math.sin(wait * 30) * 0.008 * Math.max(0, wait) : 0
    }, dispose: () => scrapped(root) }
  },
  hearth() {
    const root = new T.Group().add(lump((k) => {
      const tones = ['#b9b3c4', '#a59fb4', '#c9c4d2']
      board(k, 5.4, 0.35, 2, [0, 0.17, 0], '#8f89a0')
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) board(k, 1.12 + (i % 2) * 0.1, 0.62, 1.5, [s * 2.02, 0.68 + i * 0.64, -0.2], tones[(i + (s > 0 ? 1 : 0)) % 3])
      for (let i = 0; i < 5; i++) board(k, 1.02, 0.72, 1.5, [-2.08 + i * 1.04, 4.05, -0.2], tones[(i * 2) % 3])
      board(k, 5.6, 0.32, 2, [0, 4.6, -0.05], '#7a4632')
      board(k, 3.2, 3.5, 0.2, [0, 2.1, -0.85], '#2c2342'); board(k, 3.2, 0.12, 1.4, [0, 0.42, -0.2], '#2c2342')
      for (const [x, z, t] of [[0, 0.1, 0.12], [-0.1, -0.35, -0.1], [0.05, -0.12, 0.5]] as const) k.put({ x, y: t === 0.5 ? 0.98 : 0.68, z, turn: [0, t, 0] }, () => k.add(new T.CylinderGeometry(0.2, 0.2, 2.1, 10).rotateZ(Math.PI / 2), c('#7a5a4a')).add(new T.CylinderGeometry(0.15, 0.15, 2.14, 10).rotateZ(Math.PI / 2), c('#d9b48a')))
      // there is ice on the mantel, and somebody's cup, frozen to it
      for (const [x, h] of [[-2.2, 0.6], [-1.8, 0.35], [-1.3, 0.5], [0.9, 0.3], [1.5, 0.62], [2.1, 0.4]]) k.add(new T.ConeGeometry(0.09, h, 6).rotateX(Math.PI).translate(x, 4.42 - h / 2, 0.88), c('#c9f0fa'))
      k.add(loft([[4.76, 0.2, 0.2], [5.15, 0.24, 0.24]], { soft: 2 }).map((g) => g.translate(1.6, 0, 0.2)), c('#e0503f'))
    }))
    const licks = Array.from({ length: 7 }, (_, i) => { const g = new T.Group(); for (const [r, h, color] of [[0.42, 1.7, '#3f6fe0'], [0.28, 1.15, '#7fd4f5'], [0.14, 0.65, '#ffffff']] as const) { const o = new T.Mesh(new T.ConeGeometry(r, h, 9).translate(0, h / 2, 0), glow(color)); o.position.z = r === 0.42 ? 0 : r === 0.28 ? 0.2 : 0.36; g.add(o) } g.position.set(-1.02 + i * 0.34, 0.85, -0.1 + (i % 2) * 0.22); return g })
    root.add(...licks)
    let [on, k, time] = [true, 1, 0]
    return { root, use() { on = !on; play('cold'); return on ? 'It gets cooler at once' : 'Out. The room warms up' }, watch() {}, tick(s) { time += s; k += ((on ? 1 : 0) - k) * (1 - Math.exp(-5 * s)); licks.forEach((g, i) => { g.visible = k > 0.03; const f = 0.72 + 0.28 * Math.sin(time * (6 + i * 0.7) + i * 2.1) + 0.14 * Math.sin(time * 13 + i); g.scale.set(k * (0.9 + 0.1 * Math.sin(time * 9 + i)), Math.max(0.001, k * f * (1.15 - Math.abs(i - 3) * 0.14)), k); g.rotation.z = Math.sin(time * 5 + i * 1.4) * 0.09 }) }, dispose: () => scrapped(root) }
  },
  shelf() {
    const root = new T.Group().add(lump((k) => { for (const s of [-1, 1]) board(k, 0.25, 6.9, 1.25, [s * 2.18, 3.45, 0], '#7a4632'); for (let i = 0; i < 5; i++) board(k, 4.2, 0.2, 1.2, [0, 0.3 + i * 1.62, 0], '#8a5a3a'); board(k, 4.2, 6.6, 0.1, [0, 3.5, -0.55], '#5a3226') }))
    const colors = ['#c9542f', '#2f8f8c', '#e8b23a', '#6a5a8a', '#3f6fc4', '#8fae5a', '#f1dfb8', '#a34022']
    const books: T.Group[] = []
    for (let r = 0; r < 4; r++) for (let x = -1.95, i = 0; x < 1.62; i++) {
      const f = (n: number) => { const v = Math.sin((r * 31 + i) * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v) }
      const [w, h] = [0.2 + f(1) * 0.2, 0.92 + f(2) * 0.38]
      if (f(3) < 0.1) { x += 0.3; continue }
      const o = lump((k) => k.add(block(w, h, 0.85, [0, h / 2, 0], { soft: 12, bevel: 0.02 }), c(colors[Math.floor(f(4) * 8)])).add(new T.BoxGeometry(w * 0.6, h * 0.12, 0.02).translate(0, h * 0.72, 0.43), c('#fbf3df')).add(new T.BoxGeometry(w * 1.02, 0.05, 0.02).translate(0, h * 0.2, 0.43), c('#e0a93a')))
      o.position.set(x + w / 2, 0.41 + r * 1.62, 0.02)
      books.push(o)
      root.add(o)
      x += w + 0.015
    }
    let [out, k, n]: [T.Group | null, number, number] = [null, 0, 3]
    return { root, use() { if (out) out.position.z = 0.02; n++; out = books[(n * 17) % books.length]; k = 0; play('page'); return BOOKS[n % BOOKS.length] }, watch() {}, tick(s) { if (!out) return; k += s * 0.4; const v = Math.sin(Math.min(1, k) * Math.PI) ** 0.5; out.position.z = 0.02 + v * 0.75; out.rotation.x = v * 0.32; if (k >= 1) { out.rotation.x = 0; out = null } }, dispose: () => scrapped(root) }
  },
  door() {
    const root = new T.Group().add(lump((k) => {
      for (const s of [-1, 1]) board(k, 0.36, 7.4, 0.62, [s * 1.7, 3.7, 0.18], '#fbf3df')
      board(k, 4.1, 0.42, 0.72, [0, 7.4, 0.18], '#fbf3df'); board(k, 3.2, 0.12, 1, [0, 0.06, 0], '#8a5a3a')
      for (const s of [-1, 1]) board(k, 0.08, 7.2, 1, [s * 1.56, 3.6, -0.3], '#33304a'); board(k, 3.2, 0.08, 1, [0, 7.18, -0.3], '#33304a')
    }))
    const leaf = new T.Group().add(lump((k) => { board(k, 3, 7, 0.2, [1.5, 3.6, 0], '#3f7f9a'); for (const [y, h] of [[1.75, 2.3], [5.2, 2.9]]) for (const x of [0.82, 2.18]) board(k, 0.98, h, 0.08, [x, y, 0.1], '#4f93b0'); k.add(ball(0.26, 0.26, 0.26, [2.72, 3.5, 0.24], 10), c('#e0a93a')).add(new T.TorusGeometry(0.22, 0.05, 6, 16).translate(1.5, 5, 0.18), c('#e0a93a')) }))
    leaf.position.set(-1.5, 0, 0.3)
    /** What stands behind it, one after the other. */
    const bricks = lump((k) => { board(k, 3.1, 7.1, 0.1, [0, 3.6, -0.72], '#d9cfc0'); for (let r = 0; r < 14; r++) for (let i = -1; i < 4; i++) { const x = -1.2 + i * 0.8 + (r % 2) * 0.4; if (Math.abs(x) < 1.25) board(k, 0.74, 0.44, 0.16, [x, 0.4 + r * 0.5, -0.66], ['#b5553d', '#a84a34', '#c2634a'][(r * 3 + i + 3) % 3]) } })
    const less = lump((k) => { board(k, 3.1, 7.1, 0.1, [0, 3.6, -0.72], '#e9c7a0'); for (const [z, m] of [[-0.62, 1], [-0.5, 0.62], [-0.38, 0.36]] as const) { board(k, 2.4 * m, 5.6 * m, 0.1, [0, 0.15 + 2.8 * m, z], '#fbf3df'); board(k, 2 * m, 5.3 * m, 0.1, [0, 0.15 + 2.65 * m, z + 0.04], ['#3f7f9a', '#c9542f', '#2f8f8c'][m === 1 ? 0 : m > 0.5 ? 1 : 2]); k.add(ball(0.2 * m, 0.2 * m, 0.2 * m, [0.75 * m, 2.7 * m, z + 0.14], 8), c('#e0a93a')) } })
    const night = new T.Group().add(lump((k) => board(k, 3.1, 7.1, 0.1, [0, 3.6, -0.72], '#150f24')))
    const watching = [[-0.6, 5.4, 0.34], [0.55, 3.3, 0.5], [-0.3, 1.4, 0.24], [0.8, 5.9, 0.2]].map(([x, y, r]) => { const e = eyesOf(r, r * 0.8); e.root.position.set(x, y, -0.6); e.root.rotation.y = Math.PI; night.add(e.root); return e })
    const sorry = lump((k) => { board(k, 3.1, 7.1, 0.1, [0, 3.6, -0.72], '#9fd3e0'); k.add(ball(1.5, 0.7, 0.2, [-0.5, 5.6, -0.6]), c('#ffffff')).add(ball(1.1, 0.5, 0.2, [0.6, 5.3, -0.56]), c('#ffffff')).add(stroke([[-1.5, 1.6], [-0.4, 2.1], [0.6, 1.7], [1.5, 2.2]], 1.1, -0.62, 0.06), c('#79c25a')).add(stroke([[-1.5, 0.7], [0, 1.1], [1.5, 0.6]], 1.4, -0.56, 0.06), c('#5aa84f')) })
    const you = new T.Group().add(lump((k) => board(k, 3.1, 7.1, 0.1, [0, 3.6, -0.72], '#c9b8e0')))
    let who: Person | null = null
    const rooms = [bricks, less, night, you, sorry]
    const SAY = ['Bricks. It says sorry', 'Another door. And another one', 'Somebody is in there, and would like you to close it', 'You. They were just going to open it as well', 'The garden that would have been there']
    root.add(leaf, ...rooms)
    rooms.forEach((r) => (r.visible = false))
    let [open, k, n, time] = [false, 0, -1, 0]
    return { root, use() {
      open = !open
      play('open')
      if (!open) return 'It is shut. It would like another try'
      n = (n + 1) % rooms.length
      rooms.forEach((r, i) => (r.visible = i === n))
      if (n === 3 && !who) { who = buildPerson(PALETTE.light.paper, me()?.looks ?? undefined); who.root.rotation.y = Math.PI; who.root.position.set(0, 0.12, -0.45); who.root.scale.set(0.92, 0.92, 0.3); you.add(who.root) }
      return SAY[n]
    }, watch() {}, tick(s) {
      time += s
      k += ((open ? 1 : 0) - k) * (1 - Math.exp(-6 * s))
      leaf.rotation.y = -k * 1.95 + (open ? 0 : Math.max(0, Math.sin(time * 0.7) - 0.97) * -2)
      if (k < 0.02 && !open) rooms.forEach((r) => (r.visible = false))
      if (n === 2) watching.forEach((e, i) => e.tick(s, Math.sin(time * 0.8 + i) * 0.8, 0.1))
      if (n === 3 && open) who?.wave(s)
    }, dispose() { who?.dispose(); scrapped(root) } }
  },
}
export const homely = (id: Homely): Homey => MAKE[id]()

/** Four places, all of them drawn far behind the glass, so that they stay where they are while one walks past it. */
const VIEW = /* glsl */ `
  uniform float which, was, blend, time; uniform vec3 from; varying vec3 at;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float hill(float x, float a, float b) { return a * sin(x * 1.7 + b) + a * 0.6 * sin(x * 3.9 + b * 2.0) + a * 0.3 * sin(x * 8.3 + b * 3.0); }
  vec3 view(float n, vec2 p, vec2 q) {
    vec3 c;
    if (n < 0.5) {
      c = p.y > 0.42 ? vec3(0.96, 0.62, 0.42) : p.y > 0.2 ? vec3(0.98, 0.72, 0.48) : vec3(1.0, 0.82, 0.58);
      if (length(p - vec2(0.24, 0.5)) < 0.13) c = vec3(1.0, 0.96, 0.8);
      if (length(p - vec2(-0.02, 0.36)) < 0.06) c = vec3(0.93, 0.36, 0.24);
      if (p.y < 0.08 + hill(p.x, 0.05, 1.0)) c = vec3(0.82, 0.44, 0.34);
      if (p.y < -0.06 + hill(p.x + 3.0, 0.07, 2.0)) c = vec3(0.68, 0.32, 0.3);
      if (q.y < -0.3 + hill(q.x * 0.8, 0.07, 4.0)) c = vec3(0.5, 0.22, 0.27);
    } else if (n < 1.5) {
      c = p.y > 0.5 ? vec3(0.2, 0.22, 0.45) : p.y > 0.24 ? vec3(0.28, 0.33, 0.58) : vec3(0.42, 0.5, 0.74);
      vec2 d = p - vec2(0.05, 0.42); float r = length(d); vec2 t = vec2(d.x * 0.94 + d.y * 0.34, d.y * 0.94 - d.x * 0.34);
      float ring = length(t * vec2(1.0, 4.2));
      if (ring > 0.3 && ring < 0.44 && !(r < 0.21 && t.y > 0.0)) c = ring < 0.36 ? vec3(0.96, 0.86, 0.68) : vec3(0.85, 0.7, 0.56);
      if (r < 0.21 && !(ring > 0.3 && ring < 0.44 && t.y < 0.0)) c = d.x - d.y * 0.3 > 0.06 ? vec3(0.66, 0.42, 0.5) : mod(t.y * 22.0, 2.0) < 1.0 ? vec3(0.95, 0.68, 0.56) : vec3(0.98, 0.78, 0.62);
      if (p.y < 0.06) c = mod(p.y * 40.0 + sin(p.x * 9.0 + time * 0.5) * 0.5, 3.0) < 0.35 ? vec3(0.8, 0.95, 1.0) : vec3(0.32, 0.56, 0.74);
      vec2 b = q - vec2(-0.35 + 0.02 * sin(time * 0.6), -0.12 + 0.012 * sin(time)); if (abs(b.x) * 1.1 + max(b.y, -b.y * 3.0) < 0.2) c = b.x > 0.0 ? vec3(0.7, 0.86, 0.94) : vec3(0.95, 1.0, 1.0);
      if (q.y < -0.42 + hill(q.x, 0.03, 2.0)) c = vec3(0.92, 0.97, 1.0);
    } else if (n < 2.5) {
      c = p.y > 0.4 ? vec3(0.32, 0.76, 0.82) : p.y > 0.1 ? vec3(0.2, 0.6, 0.73) : vec3(0.13, 0.43, 0.6);
      float beam = p.x + p.y * 0.5; if (mod(beam * 3.0 + 0.2 * sin(time * 0.3), 1.0) < 0.22 && p.y > -0.05) c = mix(c, vec3(0.7, 0.95, 0.95), 0.25);
      for (int i = 0; i < 6; i++) { float f = float(i); float dir = mod(f, 2.0) * 2.0 - 1.0; vec2 o = vec2(dir * (mod(time * (0.1 + f * 0.012) + f * 0.37, 2.4) - 1.2), 0.46 - f * 0.13 + 0.03 * sin(time + f)); vec2 d = (p - o) * vec2(dir, 1.0); float s = 0.05 + 0.02 * mod(f, 3.0);
        if (length(d * vec2(0.6, 1.0)) < s * 0.62 || (d.x < -s * 0.6 && d.x > -s * 1.7 && abs(d.y) < (-d.x - s * 0.5) * 0.6)) c = mod(f, 3.0) < 0.5 ? vec3(1.0, 0.62, 0.3) : mod(f, 3.0) < 1.5 ? vec3(0.98, 0.86, 0.42) : vec3(0.92, 0.5, 0.62);
        if (length(d - vec2(s * 0.5, s * 0.14)) < s * 0.14) c = vec3(0.1, 0.07, 0.15); }
      if (p.y < -0.22 + hill(p.x, 0.05, 5.0)) c = vec3(0.1, 0.32, 0.48);
      for (int i = 0; i < 5; i++) { float f = float(i); float x = q.x + 0.55 - f * 0.27 + 0.035 * sin(time * 1.1 + q.y * 7.0 + f); if (abs(x) < 0.028 && q.y < 0.05 - 0.13 * mod(f, 2.0) + 0.04 * f) c = vec3(0.2, 0.62, 0.42); }
      vec2 bub = vec2(q.x - 0.3 - 0.02 * sin(time * 3.0), fract(q.y * 1.4 - time * 0.22) - 0.5); if (abs(length(bub * vec2(1.4, 1.0)) - 0.05) < 0.012) c = vec3(0.86, 1.0, 1.0);
    } else {
      c = p.y > 0.34 ? vec3(0.1, 0.08, 0.2) : p.y > 0.1 ? vec3(0.2, 0.13, 0.35) : vec3(0.36, 0.18, 0.48);
      if (length(p - vec2(0.3, 0.55)) < 0.09) c = vec3(0.98, 0.93, 0.76);
      for (int k = 0; k < 2; k++) { vec2 s = k == 0 ? p : q; float w = k == 0 ? 0.13 : 0.22; float i = floor(s.x / w); float high = (k == 0 ? 0.1 : -0.18) + 0.34 * hash(vec2(i, float(k)));
        if (s.y < high) { c = k == 0 ? vec3(0.17, 0.11, 0.3) : vec3(0.1, 0.07, 0.18); vec2 g = vec2(fract(s.x / w) * 4.0, s.y * (k == 0 ? 30.0 : 18.0)); vec2 cell = floor(g) + i * 7.0; vec2 e = fract(g);
          if (g.x > 0.4 && g.x < 3.6 && e.x > 0.25 && e.x < 0.8 && e.y > 0.25 && e.y < 0.75 && hash(cell + floor(time * 0.12 + hash(cell) * 9.0)) > 0.52) { float o = hash(cell + 3.0); c = o < 0.4 ? vec3(1.0, 0.82, 0.42) : o < 0.7 ? vec3(1.0, 0.45, 0.68) : vec3(0.4, 0.88, 0.94); } } }
      vec2 r = vec2(fract(q.x * 7.0 + q.y * 0.6), fract(q.y * 1.6 + time * 1.7 + hash(vec2(floor(q.x * 7.0 + q.y * 0.6), 1.0)))); if (abs(r.x - 0.5) < 0.035 && r.y < 0.1) c = vec3(0.62, 0.66, 0.9);
    }
    return c;
  }
  void main() {
    vec3 d = at - from;
    vec2 p = d.xy / max(0.4, -d.z) * 0.55 + vec2(0.0, 0.16);
    vec2 q = p * 0.7 + (at.xy - vec2(0.0, 4.2)) * 0.12;
    float n = at.y > 0.95 + (1.0 - blend) * 6.0 ? which : was;
    vec3 c = view(n, p, q);
    gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0);
  }`
