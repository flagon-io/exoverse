/**
 * The cabin at the top of somebody else's rocket: four people who know what all of it does, a crate, and a seat for whoever is not on the list.
 * It is the same one on the way up and where it comes down. Its frame is that of rules/space/launch.ts: the window and the hatch on the left, the
 * floor at 0, everybody looking up the plan.
 */
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { CABIN, type Flight, clockOf, heard, push, SEAT, SWITCH, WINDOW, CREW, lasts, NUDGE } from '@/rules/space/launch'
import type { Looks } from '@/rules/people/looks'
import { still } from '@/scene/earth/land'
import { BOWL, buildPerson, type Person } from '@/scene/people/person'
import { type Corner, Solid } from '@/engine/paint/solid'
import { type Mood, paint, Stage } from '@/scene/earth/famous/set'
import { bar, scrap, thing } from '@/scene/space/surface'
import { board, lit } from '@/game/places/towns'

const { cos, sin, PI, max, min, hypot, atan2, floor, round, abs } = Math
const INSIDE: Mood = { lit: '#fff8ea', shade: '#a99fb8', from: 7.6, above: '#e6e2f0' }
const [CREAM, TEAL, APRICOT, DARK, GRAY, YELLOW] = ['#efe8d8', '#2f7f8a', '#ff8f45', '#333846', '#b7bec4', '#ffd35a']

// ---------- the walls ----------
/** Where the window is, seen from the middle, and half of the flat piece of wall that it is in. */
const LEFT = atan2(WINDOW.z, WINDOW.x)
const HALF = 2.9
const TURN = Math.asin(HALF / CABIN.r)
const FAR = CABIN.r * cos(TURN)
/** A spot on that piece of wall: along it, how high, and how far in. */
const pane = (u: number, y: number, d = 0): Corner => [cos(LEFT) * (FAR - d) - sin(LEFT) * u, y, sin(LEFT) * (FAR - d) + cos(LEFT) * u]
/** The same on the round part of it. */
const wall = (a: number, y: number, d = 0): Corner => [cos(a) * (CABIN.r - d), y, sin(a) * (CABIN.r - d)]
/** Something flat that is drawn with x to the right and y up, and hangs on the wall there and looks in. */
const hung = (g: T.BufferGeometry, a: number, y: number, d: number) => g.rotateY(-a - PI / 2).translate(...wall(a, y, d))

/** A shape as a shell: what is behind the window, all around it. */
function shell() {
  const q = new Stage().light(INSIDE)
  const { s } = q
  const n = 22
  const [from, to] = [LEFT + TURN, LEFT - TURN + PI * 2]
  const bands: [number, number, string][] = [[0, 2.6, TEAL], [2.6, 2.95, APRICOT], [2.95, CABIN.high, CREAM]]
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]
    for (const [y0, y1, c] of bands) q.quad(wall(a, y0), wall(b, y0), wall(b, y1), wall(a, y1), c)
    if (i % 2 === 0) s.line(wall(a, 0), wall(a, CABIN.high))
    q.quad(wall(a, CABIN.high), wall(b, CABIN.high), [cos(b) * 3.4, CABIN.high + 1.5, sin(b) * 3.4], [cos(a) * 3.4, CABIN.high + 1.5, sin(a) * 3.4], i % 2 ? '#ded6c6' : CREAM, i % 2 === 0)
  }
  // the flat piece, with a hole in it, and how thick it is there
  const o = new T.Shape([[-HALF, 0], [HALF, 0], [HALF, CABIN.high], [-HALF, CABIN.high]].map(([x, y]) => new T.Vector2(x, y)))
  o.holes.push(new T.Path().absarc(0, WINDOW.y, WINDOW.r, 0, PI * 2, true))
  const g = new T.ShapeGeometry(o, 32)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...pane(p.getX(i), p.getY(i)))
  g.computeVertexNormals()
  s.add(g, paint(CREAM), 60)
  q.quad(pane(-HALF, 0, 0.03), pane(HALF, 0, 0.03), pane(HALF, 2.4, 0.03), pane(-HALF, 2.4, 0.03), TEAL)
  const c: Corner[] = [pane(-HALF, CABIN.high), pane(HALF, CABIN.high)]
  q.quad(c[0], c[1], [cos(LEFT - TURN) * 3.4, CABIN.high + 1.5, sin(LEFT - TURN) * 3.4], [cos(LEFT + TURN) * 3.4, CABIN.high + 1.5, sin(LEFT + TURN) * 3.4], CREAM, true)
  s.line(pane(-HALF, 0), pane(-HALF, CABIN.high)); s.line(pane(HALF, 0), pane(HALF, CABIN.high))
  const m = 32
  const ring = (r: number, d: number, i: number) => pane(cos((i / m) * PI * 2) * r, WINDOW.y + sin((i / m) * PI * 2) * r, d)
  for (let i = 0; i < m; i++) {
    const r = WINDOW.r
    q.quad(ring(r, -1.1, i), ring(r, -1.1, i + 1), ring(r, 0.3, i + 1), ring(r, 0.3, i), '#8d949c')
    q.quad(ring(r, 0.3, i), ring(r, 0.3, i + 1), ring(r + 0.42, 0.3, i + 1), ring(r + 0.42, 0.3, i), GRAY)
    q.quad(ring(r + 0.42, 0.3, i), ring(r + 0.42, 0.3, i + 1), ring(r + 0.42, 0, i + 1), ring(r + 0.42, 0, i), '#8d949c')
    s.line(ring(r, 0.3, i), ring(r, 0.3, i + 1)); s.line(ring(r + 0.42, 0.3, i), ring(r + 0.42, 0.3, i + 1)); s.line(ring(r, -1.1, i), ring(r, -1.1, i + 1))
    if (i % 4 === 0) s.add(new T.SphereGeometry(0.075, 6, 5).translate(...pane(cos(((i + 2) / m) * PI * 2) * (r + 0.21), WINDOW.y + sin(((i + 2) / m) * PI * 2) * (r + 0.21), 0.33)), paint(DARK), 90)
  }
  // a bar to hold on to, under the window
  for (const u of [-1.6, 1.6]) bar(s, pane(u, 1.95, 0), pane(u, 1.95, 0.6), 0.14, paint(YELLOW))
  bar(s, pane(-1.8, 1.95, 0.6), pane(1.8, 1.95, 0.6), 0.2, paint(YELLOW))
  // the floor: plates, and a round lamp overhead
  q.round(0, 0, CABIN.r, 0.02, '#8f959f', 30)
  for (let i = -3; i <= 3; i++) { const h = Math.sqrt(CABIN.r ** 2 - (i * 2) ** 2); s.line([i * 2, 0.04, -h], [i * 2, 0.04, h]) }
  q.light(undefined, true); q.round(0, 0, 3.4, CABIN.high + 1.5, '#fff6da', 28)
  q.light(INSIDE)
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; bar(s, [cos(a) * 3.4, CABIN.high + 1.4, sin(a) * 3.4], [cos(a) * 7.4, CABIN.high - 0.1, sin(a) * 7.4], 0.3, paint(GRAY)) }

  // ---------- the hatch, which one came in by
  const h = PI - 0.3
  const plate = new T.Shape().absellipse(0, 0, 2.35, 3.3, 0, PI * 2, false)
  s.add(hung(new T.ExtrudeGeometry(plate, { depth: 0.3, bevelEnabled: false, curveSegments: 20 }), h, 3.7, 0.55), paint('#d8d0bf'), 40)
  s.add(hung(new T.RingGeometry(2.35, 2.75, 28).scale(1, 1.36, 1), h, 3.7, 0.28), paint(APRICOT), 40)
  s.add(hung(new T.TorusGeometry(0.75, 0.12, 6, 18), h, 3.7, 0.95), paint(DARK), 60)
  for (let i = 0; i < 3; i++) s.add(hung(new T.BoxGeometry(0.12, 1.5, 0.12).rotateZ((i / 3) * PI), h, 3.7, 0.95), paint(DARK), 30)

  // ---------- bags, hoses and boxes along the wall, for everything that must not fly around
  for (const [a, w, y0, y1, c] of [[1.95, 0.34, 3.4, 6.2, '#d6b88a'], [1.2, 0.34, 3.4, 6.8, '#e3cba2'], [0.45, 0.3, 3.4, 5.8, '#cf9f74'], [1.57, 0.7, 7.2, 8.9, '#e0d8c8'], [0.6, 0.4, 7, 8.9, '#d2c7b4']] as const) {
    const f: Corner[] = [wall(a - w, y0, 0.8), wall(a + w, y0, 0.8), wall(a + w, y1, 0.8), wall(a - w, y1, 0.8)]
    const b: Corner[] = [wall(a - w, y0), wall(a + w, y0), wall(a + w, y1), wall(a - w, y1)]
    q.quad(f[0], f[1], f[2], f[3], c, true)
    for (let i = 0; i < 4; i++) q.quad(f[i], f[(i + 1) % 4], b[(i + 1) % 4], b[i], c, true)
    for (const k of [0.33, 0.66]) q.quad(wall(a - w, y0 + (y1 - y0) * k, 0.83), wall(a + w, y0 + (y1 - y0) * k, 0.83), wall(a + w, y0 + (y1 - y0) * k + 0.14, 0.83), wall(a - w, y0 + (y1 - y0) * k + 0.14, 0.83), APRICOT)
  }
  for (const [a, c] of [[2.3, APRICOT], [2.42, GRAY], [0.02, YELLOW]] as const) { let last = wall(a, 0, 0.3); for (let i = 1; i <= 8; i++) { const p_ = wall(a + sin(i * 0.9) * 0.05, (i / 8) * CABIN.high, 0.3); bar(s, last, p_, 0.22, paint(c)); last = p_ } }
  return q
}

// ---------- what they look at ----------
/** Where the desk with the screens is: a piece of the round, in front of everybody. */
const [FRONT, REACH] = [-PI / 2 + 0.1, 0.98]
const DESK = 5.9
const at = (a: number, y: number, r: number): Corner => [cos(a) * r, y, sin(a) * r]
function desk() {
  const q = new Stage().light(INSIDE)
  const { s } = q
  const n = 10
  const face = (a0: number, a1: number, rows: [number, number][], c: string) => { for (let j = 0; j + 1 < rows.length; j++) q.quad(at(a0, rows[j][0], rows[j][1]), at(a1, rows[j][0], rows[j][1]), at(a1, rows[j + 1][0], rows[j + 1][1]), at(a0, rows[j + 1][0], rows[j + 1][1]), c) }
  for (let i = 0; i < n; i++) {
    const [a, b] = [FRONT - REACH + (2 * REACH * i) / n, FRONT - REACH + (2 * REACH * (i + 1)) / n]
    // a table, a screen that leans, and a shelf over it that comes back at one
    face(a, b, [[0, DESK + 0.6], [2.5, DESK - 0.1]], '#4b5262'); face(a, b, [[2.5, DESK - 0.1], [2.8, DESK - 0.9], [3.3, DESK + 0.1]], '#6a7384')
    face(a, b, [[3.3, DESK + 0.1], [4.2, DESK + 0.5], [7.2, DESK + 0.7]], DARK); face(a, b, [[7.2, DESK + 0.7], [7.3, DESK], [9.2, DESK - 1]], '#5c6474'); face(a, b, [[9.2, DESK - 1], [9.4, DESK + 1.2]], '#4b5262')
    s.line(at(a, 2.8, DESK - 0.9), at(b, 2.8, DESK - 0.9)); s.line(at(a, 7.3, DESK), at(b, 7.3, DESK)); s.line(at(a, 9.2, DESK - 1), at(b, 9.2, DESK - 1)); s.line(at(a, 3.3, DESK + 0.1), at(b, 3.3, DESK + 0.1))
  }
  for (const a of [FRONT - REACH, FRONT + REACH]) { const p = [at(a, 0, DESK + 0.6), at(a, 2.8, DESK - 0.9), at(a, 3.3, DESK + 0.1), at(a, 7.2, DESK + 0.7), at(a, 9.2, DESK - 1), at(a, 9.3, CABIN.r), at(a, 0, CABIN.r)]; for (let i = 1; i + 1 < p.length; i++) s.triangles([p[0], p[i], p[i + 1]], paint('#4b5262')); s.line(...p) }
  // the one that came with the ship: a plate of its own, darker than the rest, and worn at the edges
  const spot = new T.Vector3(SWITCH.x, SWITCH.y, SWITCH.z)
  const facing = new T.Matrix4().lookAt(new T.Vector3(SEAT.x, SEAT.y + 1, SEAT.z), spot, new T.Vector3(0, 1, 0)).setPosition(spot)
  const own = (g: T.BufferGeometry, c: string, crease = 30) => s.add(g.applyMatrix4(facing), paint(c), crease)
  own(new T.BoxGeometry(1.3, 1.7, 0.3).translate(0, 0, -0.2), '#6d6480'); own(new T.BoxGeometry(1.05, 1.42, 0.06), '#8a80a0')
  for (const [x, y] of [[-0.52, 0.72], [0.52, 0.72], [-0.52, -0.72], [0.52, -0.72]]) own(new T.SphereGeometry(0.06, 6, 5).translate(x, y, 0.02), '#e8dcff')
  bar(s, [SWITCH.x, SWITCH.y, SWITCH.z], [SWITCH.x * 1.25, SWITCH.y + 0.3, SWITCH.z * 1.25], 0.6, paint('#6d6480'))
  return { q, facing }
}
/** Its writing: a circle that is not closed, a stroke, and three dots. Whoever has been at the Office knows the hand. */
const glyph = (s: Solid) => {
  s.add(new T.TorusGeometry(0.2, 0.035, 5, 16, PI * 1.45).translate(-0.18, -0.45, 0.06), paint('#fff2b8'), 60); s.add(new T.BoxGeometry(0.06, 0.42, 0.03).rotateZ(-0.4).translate(0.2, -0.45, 0.06), paint('#fff2b8'), 30)
  for (let i = 0; i < 3; i++) s.add(new T.SphereGeometry(0.045, 6, 5).translate(0.36, -0.6 + i * 0.15, 0.06), paint('#fff2b8'), 60)
}

/** Hundreds of small ones: they are drawn all at once. */
function switches() {
  const spots: { p: Corner; look: Corner; c: string }[] = []
  const colors = ['#f0ead9', '#f0ead9', '#f0ead9', '#cfd6da', '#ff8f45', '#5fd0b0', '#ffd35a', '#e0574a']
  const roll = (n: number) => { const v = sin(n * 127.1) * 43758.5; return v - floor(v) }
  let k = 0
  const row = (y: number, r: number, out: number, many: number, from = -REACH, to = REACH) => { for (let i = 0; i < many; i++) { const a = FRONT + from + ((to - from) * (i + 0.5)) / many; if (roll(k * 3.7) > 0.1) spots.push({ p: at(a, y, r), look: at(a, y + out, 0), c: colors[floor(roll(++k) * colors.length)] }); else k++ } }
  for (const [y, r] of [[7.6, 5.8], [8, 5.6], [8.4, 5.4], [8.8, 5.18]] as const) row(y, r, -4, 46)
  for (const [y, r] of [[2.95, 5.18], [3.12, 5.5]] as const) row(y, r, 6, 40)
  row(3.75, 6.18, 1, 44)
  const g = new T.BoxGeometry(0.11, 0.2, 0.16)
  const o = new T.InstancedMesh(g, still(new T.MeshBasicMaterial({ color: '#ffffff' })), spots.length)
  const m = new T.Matrix4()
  const [eye, to] = [new T.Vector3(), new T.Vector3()]
  spots.forEach(({ p, look, c }, i) => { m.lookAt(eye.set(...look), to.set(...p), new T.Vector3(0, 1, 0)).setPosition(to); o.setMatrixAt(i, m); o.setColorAt(i, paint(c)) })
  o.userData.colors = spots.map((q) => paint(q.c))
  return o
}

/** Three screens in one picture: how much is left of the rocket, the clock, and where one is. */
function screens() {
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [1536, 384]
  const p = c.getContext('2d')!
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const n = 24
  const g = new T.PlaneGeometry(1, 1, n, 1)
  const q = g.getAttribute('position')
  const wide = 0.74
  for (let i = 0; i < q.count; i++) { const [u, v] = [q.getX(i) + 0.5, q.getY(i) + 0.5]; q.setXYZ(i, ...at(FRONT - wide + 2 * wide * u, 4.35 + v * 2.7, DESK + 0.42 + v * 0.16)) }
  const o = new T.Mesh(g, still(new T.MeshBasicMaterial({ map, side: T.DoubleSide })))
  o.frustumCulled = false
  const font = getComputedStyle(document.body).fontFamily
  const say = (text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center') => { p.font = `800 ${size}px ${font}`; p.textAlign = align; p.fillStyle = color; p.fillText(text, x, y) }
  const [GREEN, AMBER, DIM, RED] = ['#7dffc2', '#ffc861', '#3c6a62', '#ff6a55']
  const miles = (feet: number) => { const m = feet / 5280; return m < 10 ? `${m.toFixed(1)} mi` : `${round(m).toLocaleString('en-US')} mi` }
  /** How high it was, for the line on the right. */
  const trace: number[] = []
  return {
    mesh: o,
    draw(f: Flight, moon: number, time: number) {
      p.fillStyle = '#151a26'; p.fillRect(0, 0, 1536, 384)
      const blink = floor(time * 3) % 2 === 0
      for (const x of [8, 520, 1032]) { p.fillStyle = '#0e2a2e'; p.beginPath(); p.roundRect(x, 8, 496, 368, 26); p.fill() }
      // the stack, from its foot to its nose, on its side: what is gone is only an outline
      const long = lasts(f) ?? 1
      const left = [f.phase === 'one' ? 1 - f.t / long : ['poll', 'ask', 'count'].includes(f.phase) ? 1 : 0, f.phase === 'two' ? 1 - f.t / long : f.dropped > 1 || f.phase === 'light2' ? 0 : 1, f.phase === 'three' ? 1 - (f.t / long) * 0.5 : ['float', 'sit', 'cruise'].includes(f.phase) ? 0.5 : f.phase === 'brake' ? 0.5 - (f.t / long) * 0.3 : f.phase === 'down' ? 0.2 - (f.t / long) * 0.15 : ['turn'].includes(f.phase) ? 0.2 : ['dust', 'landed'].includes(f.phase) ? 0.05 : 1]
      ;[[40, 190], [240, 130], [380, 60]].forEach(([x, w], i) => {
        const [gone, now] = [f.dropped > i, f.phase === `light${i + 1}`]
        p.strokeStyle = gone ? DIM : now && blink ? RED : GREEN; p.lineWidth = 6
        p.setLineDash(gone ? [10, 10] : []); p.strokeRect(x, 90, w, 110); p.setLineDash([])
        if (!gone) { p.fillStyle = now ? RED : i === 2 ? AMBER : GREEN; p.fillRect(x + 10, 100, (w - 20) * max(0, left[i]), 90) }
        say(String(i + 1), x + w / 2, 250, 44, gone ? DIM : GREEN)
      })
      p.strokeStyle = GREEN; p.beginPath(); p.moveTo(446, 96); p.lineTo(486, 145); p.lineTo(446, 194); p.stroke()
      say(f.phase.startsWith('light') ? 'EMPTY' : push(f) > 0.05 ? 'ENGINE ON' : ['poll', 'ask', 'count'].includes(f.phase) ? 'FULL' : 'ENGINE OFF', 256, 335, 52, f.phase.startsWith('light') ? (blink ? RED : '#5a2f35') : push(f) > 0.05 ? AMBER : GREEN)
      // the clock
      const clock = clockOf(f)
      say(clock, 768, 180, clock.length > 9 ? 84 : 118, GREEN)
      const said = { poll: 'WAITING FOR ALL', ask: 'WAITING FOR YOU', count: 'HOLD ON', one: 'STAGE 1', light1: 'LET GO OF 1', drop1: '1 IS AWAY', two: 'STAGE 2', light2: 'LET GO OF 2', drop2: '2 IS AWAY', three: 'STAGE 3', float: 'ON THE WAY', sit: 'ON THE WAY', cruise: 'ON THE WAY', brake: 'SLOWING DOWN', turn: 'TURNING OVER', down: 'GOING DOWN', dust: 'DOWN', landed: 'DOWN' }[f.phase]
      say(said, 768, 290, 58, f.phase === 'ask' || f.phase.startsWith('light') ? (blink ? AMBER : DIM) : AMBER)
      // how far, and how heavy
      const down = f.phase === 'down' || f.phase === 'dust' || f.phase === 'landed'
      say(f.way > 0.5 || down ? 'TO THE MOON' : 'TO THE GROUND', 1066, 66, 34, '#5fb7a4', 'left')
      const far = f.way > 0.5 || down ? moon : f.high
      say(down ? `${round(far).toLocaleString('en-US')} ft` : miles(far), 1066, 140, 74, GREEN, 'left')
      if (!down && f.way === 0) { say('SPEED', 1066, 196, 34, '#5fb7a4', 'left'); say(`${round(f.speed * 0.6818).toLocaleString('en-US')} mph`, 1066, 258, 56, GREEN, 'left') }
      if (trace.length > 60) trace.shift()
      trace.push(down ? min(1, moon / 1500) : f.way > 0 ? 1 - f.way : min(1, Math.log10(1 + f.high / 1000) / 5))
      p.strokeStyle = AMBER; p.lineWidth = 7; p.beginPath(); trace.forEach((h, i) => p[i ? 'lineTo' : 'moveTo'](1066 + i * 7, 350 - h * 70)); p.stroke()
      map.needsUpdate = true
    },
    dispose() { map.dispose(); g.dispose(); (o.material as T.Material).dispose() },
  }
}

// ---------- who is there ----------
const SUIT = { top: 'jacket', topColor: '#ff8f45', bottom: 'trousers', bottomColor: '#ff8f45', shoes: '#f6f2e8', hat: 'none', hatColor: '#f6f2e8' } as const
const [Commander, Pilot, Engineer, Doctor]: Looks[] = [
  { ...SUIT, skin: '#7c5238', hair: '#c9c2b4', cut: 'short', beard: 'mustache', eyewear: 'none', build: 'broad', tall: 5.9 },
  { ...SUIT, skin: '#e8bd98', hair: '#c0563a', cut: 'short', beard: 'none', eyewear: 'none', build: 'slim', tall: 5.6 },
  { ...SUIT, skin: '#d09f78', hair: '#2f2a2b', cut: 'curls', beard: 'full', eyewear: 'square', build: 'usual', tall: 5.7 },
  { ...SUIT, skin: '#a97650', hair: '#2f2a2b', cut: 'tail', beard: 'none', eyewear: 'round', build: 'usual', tall: 5.5 },
]
/** The commander, the pilot, the engineer and the doctor. */
export const FOUR: Looks[] = [Commander, Pilot, Engineer, Doctor]
/** Where the seat cushions are, and who is on them. The third row is one's own, and a crate. */
const SEATS: { who: string; looks?: Looks; x: number; z: number; turn: number }[] = [
  { who: CREW.boss, looks: Commander, x: -3.3, z: -2.9, turn: -0.12 }, { who: CREW.pilot, looks: Pilot, x: 1.5, z: -2.6, turn: 0 }, { who: CREW.nuts, looks: Engineer, x: 4.7, z: -0.5, turn: 0.35 }, { who: CREW.doc, looks: Doctor, x: 3.9, z: 3.4, turn: 0.25 }, { who: '', x: SEAT.x, z: SEAT.z, turn: 0 },
]
const HIGH = 1.5
export const suited = (o: Looks): Looks => ({ ...o, ...SUIT })
/** A ring for the neck and a bowl over the head, which is all that a suit needs here. */
export function helmet(p: Person) {
  const bowl = new T.Mesh(new T.SphereGeometry(BOWL, 24, 16), still(new T.MeshBasicMaterial({ color: '#d8f4ff', transparent: true, opacity: 0.16, depthWrite: false })))
  const ring = thing((s) => s.add(new T.CylinderGeometry(0.74, 0.86, 0.3, 18).translate(0, -1.02, 0), paint('#e6e2d6'), 60))
  p.head.add(bowl, ring)
  return { bowl, ring }
}
/** Whatever of somebody never moves while they sit there becomes one shape for each paint: a crew of four is a hundred pieces otherwise. */
function settle(p: Person) {
  const { root } = p
  const pieces: (T.Mesh | T.LineSegments)[] = []
  root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) pieces.push(o) })
  const seats = () => { root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert(); return pieces.map((o) => back.clone().multiply(o.matrixWorld)) }
  const was = seats()
  p.talk(true)
  const now = seats()
  p.talk(false)
  p.sit()
  const inHead = (o: T.Object3D | null): boolean => !!o && (o === p.head || inHead(o.parent))
  const shown = (o: T.Object3D | null): boolean => !o || (o.visible && (o === root || shown(o.parent)))
  const kinds = new Map<T.Material, { o: T.Mesh | T.LineSegments; at: T.Matrix4 }[]>()
  for (const [i, o] of pieces.entries()) {
    if (inHead(o) || !shown(o) || Array.isArray(o.material) || was[i].elements.some((v, k) => abs(v - now[i].elements[k]) > 1e-5)) continue
    kinds.set(o.material, [...(kinds.get(o.material) ?? []), { o, at: was[i] }])
  }
  for (const [paint, some] of kinds) {
    if (some.length < 2) continue
    const shapes = some.map(({ o, at }) => o.geometry.clone().applyMatrix4(at))
    const one = mergeGeometries(shapes)
    for (const g of shapes) g.dispose()
    if (!one) continue
    const made = some[0].o instanceof T.Mesh ? new T.Mesh(one, paint) : new T.LineSegments(one, paint)
    made.castShadow = some[0].o.castShadow; made.receiveShadow = some[0].o.receiveShadow
    root.add(made)
    for (const { o } of some) { o.geometry.dispose(); o.removeFromParent() }
  }
}
const seat = (s: Solid) => {
  s.add(new T.BoxGeometry(2, 0.4, 1.9).translate(0, HIGH - 0.2, -0.1), paint('#5d6f7f'), 30); s.add(new T.BoxGeometry(1.9, 2.3, 0.34).rotateX(-0.08).translate(0, HIGH + 1.05, 0.92), paint('#5d6f7f'), 30); s.add(new T.BoxGeometry(1.4, 0.16, 0.4).rotateX(-0.08).translate(0, HIGH + 1.9, 0.94), paint(APRICOT), 30)
  for (const x of [-1.1, 1.1]) { s.add(new T.BoxGeometry(0.22, 0.22, 1.7).translate(x, HIGH + 1.05, 0), paint(DARK), 30); s.add(new T.BoxGeometry(0.16, 1.1, 0.16).translate(x, HIGH + 0.5, 0.7), paint(GRAY), 30) }
  s.add(new T.CylinderGeometry(0.3, 0.7, HIGH - 0.4, 10).translate(0, (HIGH - 0.4) / 2, 0), paint(GRAY), 40)
}
/** For the Office. It hums. */
export const crate = () => {
  const g = thing((s) => {
    s.add(new T.BoxGeometry(2.7, 2.5, 2.7).translate(0, 1.25, 0), paint('#c99a5f'), 30)
    for (const x of [-1.38, 1.38]) for (const z of [-1.38, 1.38]) s.add(new T.BoxGeometry(0.3, 2.6, 0.3).translate(x, 1.3, z), paint('#a87a44'), 30)
    for (const y of [0.14, 2.46]) for (const [w, d, x, z] of [[2.9, 0.16, 0, -1.42], [2.9, 0.16, 0, 1.42], [0.16, 2.9, -1.42, 0], [0.16, 2.9, 1.42, 0]]) s.add(new T.BoxGeometry(w, 0.3, d).translate(x, y, z), paint('#a87a44'), 30)
    s.add(new T.BoxGeometry(2.96, 0.18, 0.34).translate(0, 2.62, 0), paint(APRICOT), 30)
  })
  const words = (text: string, y: number, high: number) => { const o = board(text, high, '#3a2a1c', null, true); o.scale.setScalar(1); return { o, y } }
  for (const [turn, x, z] of [[0, 0, 1.4], [-PI / 2, -1.4, 0], [PI, 0, -1.4]]) for (const { o, y } of [words('FOR THE', 1.65, 0.62), words('OFFICE', 1.05, 0.72)]) { o.position.set(x, y, z); o.rotation.y = turn; g.add(o); o.scale.x = 0.92 }
  const top = board('FOR THE OFFICE', 0.52, '#3a2a1c', null, true)
  top.position.set(0, 2.52, 0.75); top.rotation.set(-PI / 2, 0, 0)
  g.add(top)
  return g
}

/** Whatever flies around as soon as nothing holds it: what it is, and where it lies until then. */
type Loose = { o: T.Object3D; rest: T.Vector3; p: T.Vector3; v: T.Vector3; spin: T.Vector3; tied?: number }
const LOOSE: { at: Corner; tied?: number; draw: (s: Solid) => void }[] = [
  { at: [-0.7, 3.15, -5], tied: 1.6, draw: (s) => { s.add(new T.CylinderGeometry(0.05, 0.05, 0.8, 6).rotateZ(PI / 2), paint(YELLOW), 60); s.add(new T.ConeGeometry(0.05, 0.16, 6).rotateZ(-PI / 2).translate(0.48, 0, 0), paint('#e8cfa8'), 60); s.add(new T.CylinderGeometry(0.055, 0.055, 0.12, 6).rotateZ(PI / 2).translate(-0.45, 0, 0), paint('#e8808a'), 60) } },
  { at: [2.6, 3.1, -4.9], draw: (s) => { s.add(new T.BoxGeometry(0.62, 0.05, 0.8), paint('#fffaf0'), 30); s.add(new T.BoxGeometry(0.62, 0.07, 0.14).translate(0, 0.01, -0.36), paint(TEAL), 30); for (let i = 0; i < 4; i++) s.add(new T.BoxGeometry(0.42, 0.01, 0.03).translate(0, 0.03, -0.16 + i * 0.14), paint('#8d949c'), 30) } },
  { at: [0.7, 3.2, -5], draw: (s) => { s.add(new T.BoxGeometry(0.44, 0.62, 0.16), paint('#d8dde0'), 30); s.add(new T.CylinderGeometry(0.06, 0.06, 0.16, 8).translate(0, 0.38, 0), paint('#e0574a'), 40); s.add(new T.BoxGeometry(0.34, 0.22, 0.18), paint(APRICOT), 30) } },
  { at: [5.2, 0.2, 2.2], draw: (s) => { s.add(new T.SphereGeometry(0.2, 12, 9), paint('#ff9a2f'), 90); s.add(new T.ConeGeometry(0.1, 0.05, 6).translate(0, 0.2, 0), paint('#5f8f4f'), 40) } },
  { at: [3.6, 3.2, -4.4], draw: (s) => { s.add(new T.TorusGeometry(0.17, 0.045, 5, 14), paint(DARK), 60); s.add(new T.TorusGeometry(0.17, 0.045, 5, 14).translate(0.42, 0, 0), paint(DARK), 60); s.add(new T.BoxGeometry(0.12, 0.05, 0.05).translate(0.21, 0.04, 0), paint(DARK), 30) } },
  { at: [-5.4, 0.2, 3.4], draw: (s) => { s.add(new T.CylinderGeometry(0.13, 0.13, 0.62, 10).rotateZ(PI / 2), paint(YELLOW), 40); s.add(new T.CylinderGeometry(0.19, 0.13, 0.2, 10).rotateZ(-PI / 2).translate(0.38, 0, 0), paint(DARK), 40) } },
]

// ---------- all of it ----------
/** The button that is one's own: on a post next to the seat, with a light in it. */
export const BUTTON = { x: -2.05, y: 3.1, z: -1 }
export type Cabin = ReturnType<typeof buildCabin>
export function buildCabin(paper: string) {
  const root = new T.Group()
  const stage = new T.Group().add(shell().built())
  const { q, facing } = desk()
  const table = q.built()
  const [many, screen] = [switches(), screens()]
  stage.add(table, many, screen.mesh)
  root.add(stage)
  const crew = SEATS.flatMap((o) => {
    if (!o.looks) return []
    const is = buildPerson(paper, o.looks)
    is.sit()
    const k = is.root.scale.y
    is.root.position.set(o.x, HIGH + 0.36 - SIT * k, o.z + 0.35)
    is.root.rotation.y = o.turn
    // they sit in a cabin, and not on the hills around the pad: nothing of the land lifts them
    is.root.traverse((c) => { if (c instanceof T.Mesh || c instanceof T.LineSegments) for (const m of [c.material].flat()) still(m) })
    settle(is)
    root.add(is.root)
    return [{ who: o.who, is, ...helmet(is), turn: o.turn, base: is.root.position.clone(), look: 0, up: 0 }]
  })
  const box = crate()
  box.position.set(0.2, 0, 1.6)
  root.add(box)
  // straps over the crate, since it is worth more than anybody here
  const fixed = thing((s) => {
    for (const x of [-0.6, 0.95]) s.add(new T.BoxGeometry(0.2, 2.8, 3).translate(x, 1.42, 1.6), paint('#5d6f7f'), 30)
    // all five seats
    for (const o of SEATS) seat({ add: (g: T.BufferGeometry, c: T.Color, n: number) => s.add(g.rotateY(o.turn).translate(o.x, 0, o.z), c, n) } as Solid)
    // the post with one's own button
    const { x, y, z } = BUTTON
    s.add(new T.CylinderGeometry(0.14, 0.2, y - 0.3, 8).translate(x, (y - 0.3) / 2, z), paint(GRAY), 40); s.add(new T.BoxGeometry(1.1, 0.5, 0.9).rotateX(0.5).translate(x, y - 0.24, z), paint('#48596a'), 30)
    s.add(new T.CylinderGeometry(0.4, 0.44, 0.12, 20).rotateX(0.5).translate(x, y + 0.02, z + 0.02), paint(YELLOW), 40)
  })
  const [off, on] = ['#a8402f', '#ff5a3c'].map((c) => { const o = lit((s) => s.add(new T.CylinderGeometry(0.27, 0.3, 0.24, 20).rotateX(0.5), paint(c), 40)); o.position.set(BUTTON.x, BUTTON.y + 0.12, BUTTON.z + 0.07); return o })
  const glow = new T.Mesh(new T.CircleGeometry(0.62, 28).rotateX(-PI / 2 + 0.5), still(new T.MeshBasicMaterial({ color: '#ffb27a', transparent: true, opacity: 0.6, depthWrite: false })))
  glow.position.set(BUTTON.x, BUTTON.y + 0.1, BUTTON.z + 0.05)
  root.add(fixed, off, on, glow)
  // the switch: what it stands on is drawn with the desk
  const lever = lit((s) => { glyph(s); s.add(new T.CylinderGeometry(0.2, 0.22, 0.1, 16).rotateX(PI / 2).translate(0, 0.22, 0.05), paint('#e8dcff'), 40) })
  lever.applyMatrix4(facing)
  const stick = lit((s) => { s.add(new T.CylinderGeometry(0.06, 0.08, 0.5, 10).rotateX(PI / 2).translate(0, 0, 0.25), paint('#c9b8f0'), 40); s.add(new T.SphereGeometry(0.12, 10, 8).translate(0, 0, 0.52), paint('#fff2ff'), 80) })
  stick.position.set(0, 0.22, 0.05).applyMatrix4(facing)
  const straight = new T.Quaternion().setFromRotationMatrix(facing)
  const halo = new T.Mesh(new T.RingGeometry(0.82, 0.92, 28), still(new T.MeshBasicMaterial({ color: '#c9b8ff', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })))
  halo.scale.set(1, 1.25, 1); halo.applyMatrix4(facing)
  root.add(lever, stick, halo)
  // a needle for how heavy one is, on the wall next to the window
  const dial = lit((s) => { s.add(new T.CylinderGeometry(0.72, 0.72, 0.14, 24).rotateX(PI / 2), paint(DARK), 40); s.add(new T.CylinderGeometry(0.6, 0.6, 0.06, 24).rotateX(PI / 2).translate(0, 0, 0.07), paint('#fff6e2'), 40); for (let i = 0; i <= 5; i++) s.add(new T.BoxGeometry(0.05, i % 5 ? 0.12 : 0.2, 0.02).translate(0, 0.48, 0.12).rotateZ(1.9 - i * 0.76), paint(i > 3 ? '#e0574a' : DARK), 30) })
  const needle = lit((s) => { s.add(new T.BoxGeometry(0.055, 0.46, 0.03).translate(0, 0.2, 0.15), paint('#e0574a'), 30); s.add(new T.SphereGeometry(0.07, 8, 6).translate(0, 0, 0.15), paint(DARK), 60) })
  const heavy = board('HOW HEAVY', 0.3, '#333846', null)
  const gauge = new T.Group().add(dial, needle)
  const GA = LEFT + TURN + 0.2
  gauge.position.set(...wall(GA, 6.4, 0.1)); gauge.rotation.y = -GA - PI / 2
  heavy.position.set(0, -0.95, 0.05); gauge.add(heavy)
  root.add(gauge)
  // small signs, so that one knows whose place this is
  for (const [text, high, a, y, under] of [['MIND YOUR HEAD', 0.42, PI - 0.3, 7.6, YELLOW], ['SOUP', 0.34, 1.57, 8.05, null], ['MORE SOUP', 0.34, 1.2, 5.9, null], ['SOCKS', 0.34, 1.95, 5.4, null]] as const) { const o = board(text, high, '#333846', under); o.position.set(...wall(a, y, 0.92)); o.rotation.y = -a - PI / 2; root.add(o) }

  // what isn't held down
  const loose: Loose[] = LOOSE.map(({ at: a, tied, draw }, i) => { const o = thing(draw); const rest = new T.Vector3(...a); o.position.copy(rest); root.add(o); return { o, rest, p: rest.clone(), v: new T.Vector3(sin(i * 2.4) * 0.16, 0.2 + 0.05 * i, cos(i * 1.7) * 0.18), spin: new T.Vector3(0.3 + i * 0.07, 0.2 - i * 0.09, 0.24), tied } })
  const string = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(9 * 3), 3)), still(new T.LineBasicMaterial({ color: '#3a2f36' })))
  string.frustumCulled = false
  root.add(string)

  // the sun comes in through the window, and what it hits lies on the other wall
  const patch = new T.Mesh(new T.CircleGeometry(WINDOW.r, 28), still(new T.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })))
  root.add(patch)
  const glass = new T.Mesh(new T.CircleGeometry(WINDOW.r, 32), still(new T.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.05, depthWrite: false, side: T.DoubleSide })))
  glass.position.set(...pane(0, WINDOW.y, -0.5)); glass.rotation.y = -LEFT - PI / 2
  root.add(glass)

  const mood = paint('#ffffff')
  let [time, drawn, flick, held] = [0, 1, 0, 0]
  /** The pencil: 0 is on its string, 1 on its way to the switch, 2 anywhere. */
  let away = 0
  const eye = new T.Vector3()
  const faces = [...stage.children].flatMap((g) => g.children).filter((o): o is T.Mesh<T.BufferGeometry, T.MeshBasicMaterial> => o instanceof T.Mesh)
  return {
    root, crew,
    /** Which way it is through the window, from the middle of the cabin. */
    out: new T.Vector3(cos(LEFT), 0, sin(LEFT)),
    /** Where the middle of the window is. */
    window: new T.Vector3(...pane(0, WINDOW.y)),
    glass: glass.material as T.MeshBasicMaterial,
    /** What somebody whose eyes are there is looking at. */
    aim(eyes: T.Vector3, way: T.Vector3): 'button' | 'switch' | 'window' | null {
      const near = (x: number, y: number, z: number, r: number) => { const d = new T.Vector3(x, y, z).sub(eyes); const l = d.length() || 1; return d.dot(way) / l > cos(Math.atan(r / l)) }
      if (near(BUTTON.x, BUTTON.y, BUTTON.z, 1)) return 'button'
      if (near(SWITCH.x, SWITCH.y, SWITCH.z, 1.15)) return 'switch'
      return near(...pane(0, WINDOW.y), WINDOW.r) ? 'window' : null
    },
    /** press: how far one's own button is down. flash: light of a fire outside, from 0 to 1. sun: where it is, in here. moon: feet to its ground. seated: whether one is in one's own seat. */
    tick(f: Flight, seconds: number, o: { flash?: number; sun?: T.Vector3 | null; moon?: number; press?: number; night?: number; me?: T.Vector3 } = {}) {
      time += seconds
      const { flash = 0, sun = null, moon = 0, press = 0, night = 0, me } = o
      const waits = f.phase === 'ask' || f.phase === 'light1' || f.phase === 'light2'
      const blink = waits && time % 0.7 < 0.42
      on.visible = blink || press > 0; off.visible = !on.visible
      ;(glow.material as T.MeshBasicMaterial).opacity = blink ? 0.6 : 0
      for (const b of [off, on]) b.position.y = BUTTON.y + 0.12 - press * 0.1
      // light: a lamp, and whatever is on fire below
      flick += (flash * (0.75 + 0.25 * sin(time * 31) * sin(time * 17.3)) - flick) * (1 - Math.exp(-14 * seconds))
      mood.setRGB(1, 1, 1).lerp(paint('#8f93c8'), night * 0.4).lerp(paint('#ffd3a0'), flick * 0.55)
      for (const m of faces) m.material.color.copy(mood)
      const all = many.userData.colors as T.Color[]
      // now and then one of the small lights goes on or off
      if (floor(time * 5) !== floor((time - seconds) * 5)) { const i = floor((sin(time * 91.7) * 0.5 + 0.5) * all.length) % all.length; many.setColorAt(i, held++ % 2 ? all[i] : paint('#fff2a8')); many.instanceColor!.needsUpdate = true }
      if ((drawn += seconds) > 0.1) drawn = 0, screen.draw(f, moon, time)
      needle.rotation.z = 1.9 - min(5, f.g + (flash > 0 ? sin(time * 23) * 0.05 : 0)) * 0.76
      const seen = f.phase === 'float' && !f.switched
      ;(halo.material as T.MeshBasicMaterial).opacity = seen ? 0.35 + 0.35 * sin(time * 3) : 0
      stick.quaternion.copy(straight).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), f.switched ? 0.35 : -0.35))
      // the people
      const line = heard(f)
      const free = f.g < 0.05
      for (const [i, c] of crew.entries()) {
        const talks = line?.who === c.who
        c.is.talk(talks)
        // whoever talks turns to whom they talk to, as far as the straps let them
        const to = talks && me ? atan2(-(me.x - c.base.x), -(me.z - c.base.z)) : c.turn
        const by = atan2(sin(to - c.turn), cos(to - c.turn))
        c.look += (max(-0.75, min(0.75, by)) - c.look) * (1 - Math.exp(-3 * seconds))
        c.is.head.rotation.y = c.look
        c.up += ((free && i !== 1 ? 0.16 + 0.05 * sin(time * 0.7 + i * 2) : 0) - c.up) * (1 - Math.exp(-0.9 * seconds))
        c.is.root.position.copy(c.base).add(new T.Vector3(0, c.up - max(0, f.g - 1) * 0.045, 0))
        c.is.root.rotation.set(free ? sin(time * 0.5 + i) * 0.04 : 0, c.turn + (free ? sin(time * 0.33 + i * 1.4) * 0.05 : 0), 0)
      }
      // the loose ones
      const [pencil, goal] = [loose[0], f.phase === 'float' && !f.short && !f.switched ? NUDGE - f.t : 9]
      // with nobody at the switch the pencil lets go of its string, and has a look at it by itself
      if (goal < 5) { if (away === 0) away = 1; pencil.p.lerp(eye.set(SWITCH.x - 0.35, SWITCH.y, SWITCH.z + 0.3), min(1, seconds / max(seconds, goal))); if (pencil.v.length() > 0.1) pencil.v.multiplyScalar(0.9) }
      else if (away === 1 && f.switched) away = 2, pencil.v.set(-0.35, -0.12, 0.3)
      if (!free) away = 0
      string.visible = away === 0
      for (const l of loose) {
        if (free) {
          l.p.addScaledVector(l.v, seconds)
          const r = hypot(l.p.x, l.p.z)
          if (r > CABIN.r - 1.2) { const [x, z] = [l.p.x / r, l.p.z / r]; const d = l.v.x * x + l.v.z * z; if (d > 0) { l.v.x -= 1.8 * d * x; l.v.z -= 1.8 * d * z } }
          if (l.p.z < -4.4 && l.v.z < 0 && !(l.tied && !away)) l.v.z *= -0.9
          if ((l.p.y > 8.4 && l.v.y > 0) || (l.p.y < 0.6 && l.v.y < 0)) l.v.y *= -0.9
          if (l.tied && !(l === pencil && away)) { const d = l.p.clone().sub(l.rest); if (d.length() > l.tied) { const n = d.normalize(); l.p.copy(l.rest).addScaledVector(n, l.tied); const k = l.v.dot(n); if (k > 0) l.v.addScaledVector(n, -1.6 * k) } }
          l.o.rotation.x += l.spin.x * seconds; l.o.rotation.y += l.spin.y * seconds; l.o.rotation.z += l.spin.z * seconds
        } else {
          // everything goes back to where somebody puts it
          l.p.lerp(l.rest, 1 - Math.exp(-(1.5 + 3 * f.g) * seconds))
          for (const k of ['x', 'y', 'z'] as const) l.o.rotation[k] *= Math.exp(-4 * seconds)
        }
        l.o.position.copy(l.p)
        if (flash > 0) l.o.position.y += abs(sin(time * 40 + l.rest.x)) * 0.03 * flash
      }
      const line_ = string.geometry.getAttribute('position') as T.BufferAttribute
      const [a, b] = [pencil.rest, pencil.p]
      const slack = max(0, pencil.tied! - a.distanceTo(b)) * (free ? 0.3 : 0.05)
      for (let i = 0; i < 9; i++) { const k = i / 8; line_.setXYZ(i, a.x + (b.x - a.x) * k + sin(k * PI) * slack * 0.4, a.y - 0.05 + (b.y - a.y) * k + sin(k * PI) * slack, a.z + (b.z - a.z) * k + (1 - k) * -0.2) }
      line_.needsUpdate = true
      // the sun on the wall
      const m = patch.material as T.MeshBasicMaterial
      const in_ = sun ? -sun.dot(this.out) : 0
      m.opacity = 0
      if (sun && in_ < -0.15) {
        const from = this.window
        const d = sun.clone().negate()
        // to where the round wall is, or the floor
        const [A, B, C] = [d.x * d.x + d.z * d.z, 2 * (from.x * d.x + from.z * d.z), from.x ** 2 + from.z ** 2 - (CABIN.r - 0.9) ** 2]
        const t = min((-B + Math.sqrt(max(0, B * B - 4 * A * C))) / (2 * A || 1), d.y < 0 ? (0.05 - from.y) / d.y : (CABIN.high - from.y) / (d.y || 1e-6))
        patch.position.copy(from).addScaledVector(d, t * 0.985)
        const low = patch.position.y < 0.4
        if (low) patch.rotation.set(-PI / 2, 0, 0)
        else { const w = atan2(patch.position.z, patch.position.x); patch.rotation.set(0, -w - PI / 2, 0) }
        m.opacity = 0.4 * min(1, (-in_ - 0.15) / 0.2)
      }
    },
    dispose() {
      for (const c of crew) c.is.dispose()
      screen.dispose()
      many.geometry.dispose(); (many.material as T.Material).dispose(); many.dispose()
      scrap(root)
    },
  }
}
/** From the soles to where one sits, for somebody of the usual size. */
const SIT = 2.52
