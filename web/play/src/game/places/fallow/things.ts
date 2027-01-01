/** What stands and lies in the gap on Fallow: the old table in its six pieces, the chair that nobody sits on, its card, the mail cart and the map. */
import * as T from 'three'
import { PALE, PINE } from '@/game/places/assembly/site'
import { box, paint, sheet } from '@/game/places/assembly/parts'
import { middleOf, OLD, pieceOf } from '@/rules/places/fallow'
import { made } from '@/engine/paint/finishes'
import type { Point } from '@/rules/home/plan'
import { bar, thing } from '@/scene/space/surface'

const { sin, cos, PI } = Math
const [OAK, OAKS, BRASS, NAVY, DARK, RUST] = ['#6b3f2c', ['#70432f', '#64392a', '#784a34'], '#d9a441', '#33507f', '#33363f', '#c9542f'] as const
const can = (s: Parameters<Parameters<typeof thing>[0]>[0], x: number, y: number, z: number, r: number, h: number, c: string, top = r, n = 16) => s.add(new T.CylinderGeometry(top, r, h, n).translate(x, y + h / 2, z), paint(c), 40)

/** A piece of the table that everybody had, around its own middle, with its top at 0. Dark, old, and with its legs folded away. */
export function tray(slot: number) {
  const [mx, mz] = middleOf(slot)
  const q = pieceOf(slot).map(([x, z]): Point => [x - mx, z - mz])
  const top = thing((s) => {
    s.prism(q, -0.3, 0, made('wood', OAKS[slot % 3], { turn: 90 }), paint('#46281d'))
    // a line of brass that once ran around all of it
    for (const e of [-1, 1]) for (let k = 0; k < 3; k++) s.triangles([[-1.2 + k, 0.012, e * 3.05], [-0.5 + k, 0.012, e * 3.05], [-0.5 + k, 0.012, e * 3.15]], paint(BRASS))
  })
  // the last one hardly has a middle, so its legs are where there is wood
  const x = slot === 5 ? -0.5 : 0
  const legs = [-1, 1].map((e) => { const g = new T.Group().add(thing((s) => { bar(s, [0, 0, 0], [0, -OLD.high + 0.25, 0], 0.36, paint(OAK)); box(s, 0, -OLD.high + 0.12, 0, 0.7, 0.2, 0.7, OAK) })); g.position.set(x, -0.2, e * 2.6); return g })
  return { root: new T.Group().add(top, ...legs), legs: (k: number) => legs.forEach((l, i) => { l.rotation.x = (i ? 1 : -1) * 1.52 * (1 - k); l.visible = k > 0.03 }) }
}
/** Lunch, for a tray. */
export const lunch = () => thing((s) => { can(s, -0.4, 0, -1.6, 0.62, 0.36, '#e8dcc0', 0.78); can(s, -0.4, 0.3, -1.6, 0.66, 0.04, '#d98a3c'); box(s, 0.4, 0, 0.4, 0.9, 0.4, 0.6, '#c98f4f'); can(s, -0.5, 0, 1.7, 0.26, 0.7, '#5a9a8f', 0.3, 10) })
/** The mark that it has left in the ground, for whichever piece goes there. */
export function mark(slot: number) {
  const [mx, mz] = middleOf(slot)
  const q = pieceOf(slot).map(([x, z]): Point => [x - mx, z - mz])
  const draw = (c: string) => thing((s) => s.flat(q.map(([x, z]): Point => [x * 0.97, z * 0.99]), () => 0.05, paint(c)))
  const [plain, picked] = [draw('#b9a56c'), draw('#f0dc94')]
  return { root: new T.Group().add(plain, picked), pick: (on: boolean) => { picked.visible = on; plain.visible = !on } }
}

/** A plain kitchen chair. Two people knitted the cushion: one of them had just learned how. Whoever sits on it looks to -z. */
export function chair() {
  const wood = paint('#c98f55')
  const root = thing((s) => {
    for (const e of [-1, 1]) { bar(s, [e * 0.8, 0, -0.75], [e * 0.76, 1.7, -0.7], 0.2, wood); bar(s, [e * 0.8, 0, 0.85], [e * 0.76, 1.8, 0.75], 0.2, wood); bar(s, [e * 0.76, 1.8, 0.75], [e * 0.8, 4.5, 1.15], 0.2, wood); bar(s, [e * 0.79, 0.7, -0.75], [e * 0.79, 0.7, 0.8], 0.12, wood) }
    box(s, 0, 1.62, 0, 1.9, 0.18, 1.8, wood); for (const x of [-0.4, 0, 0.4]) bar(s, [x, 1.8, 0.8], [x, 3.6, 1.05], 0.13, wood)
    // the board that something may be written on
    s.add(new T.BoxGeometry(2.1, 0.86, 0.16).rotateX(0.14).translate(0, 4.1, 1.1), wood, 30)
    // the cushion: rows of stitches, even on one half. On the other there is one missing now and then
    box(s, 0, 1.8, 0, 1.6, 0.22, 1.5, '#5b7fa6')
    for (let r = 0; r < 9; r++) for (let k = 0; k < 10; k++) {
      if (k >= 5 && (r * 7 + k * 5) % 11 === 0) continue
      const wob = k >= 5 ? 0.03 * sin(r * 2.7 + k) : 0
      const [x, z] = [-0.7 + k * 0.155 + wob, -0.64 + r * 0.16 + wob]
      const c = paint(k < 5 ? '#e7d6b4' : '#e2a53c')
      for (const e of [-1, 1]) s.triangles([[x, 2.03, z + 0.05], [x + e * 0.06, 2.03, z - 0.05], [x + e * 0.025, 2.03, z - 0.05]], c)
    }
  })
  const name = sheet(1.9, 0.7, 512)
  name.mesh.position.set(0, 4.1, 1.19); name.mesh.rotation.x = 0.14
  root.add(name.mesh)
  const write = (text: string) => { name.mesh.visible = !!text; name.draw(text, (p, w, h) => { p.fillStyle = '#c98f55'; p.fillRect(0, 0, w, h); p.fillStyle = '#2b2438'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = `800 ${h * 0.62}px "Segoe Print", "Bradley Hand", cursive`; p.save(); p.translate(w / 2, h / 2); p.rotate(-0.03); p.fillText(text, 0, 0, w * 0.92); p.restore() }) }
  return { root, write, dispose: name.dispose }
}
/** Its card: nothing on the back, and on the front one word and two names. Its front is at +z. */
export function card() {
  const front = sheet(1.5, 1, 768)
  front.draw('next', (p, w, h, font) => {
    p.fillStyle = '#fff6e2'; p.fillRect(0, 0, w, h)
    p.strokeStyle = '#c9b68e'; p.lineWidth = 6; p.strokeRect(16, 16, w - 32, h - 32)
    p.fillStyle = '#2b2438'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = `800 ${h * 0.42}px ${font}`; p.fillText('NEXT', w / 2, h * 0.36)
    // two names, each in the other one's hand. Nobody can read them, and one of them has been put right
    p.strokeStyle = '#3b4a8a'; p.lineJoin = p.lineCap = 'round'
    const name = (x: number, y: number, wide: number, high: number, n: number, k: number) => { p.beginPath(); for (let i = 0; i <= n * 8; i++) { const t = i / (n * 8); const [u, v] = [x + t * wide + sin(t * n * PI * 2) * high * 0.4, y - cos(t * n * PI * 2) * high * (0.5 + 0.4 * sin(t * k)) + (i < 5 ? -high : 0)]; if (i) p.lineTo(u, v); else p.moveTo(u, v) } p.stroke() }
    p.lineWidth = 6; name(w * 0.14, h * 0.76, w * 0.28, h * 0.07, 5, 9)
    p.lineWidth = 9; name(w * 0.56, h * 0.77, w * 0.3, h * 0.085, 4, 5)
    p.lineWidth = 5; p.beginPath(); p.moveTo(w * 0.68, h * 0.75); p.lineTo(w * 0.73, h * 0.79); p.stroke(); p.beginPath(); p.arc(w * 0.705, h * 0.65, h * 0.028, 0, PI * 1.6); p.stroke()
  })
  front.mesh.position.z = 0.012
  const root = new T.Group().add(thing((s) => box(s, 0, -0.5, 0, 1.5, 1, 0.02, '#f1e4c4')), front.mesh)
  return { root, dispose: front.dispose }
}
/** A box that something came in during the war, with a cushion on it. */
export const crate = (c: string) => thing((s) => { box(s, 0, 0, 0, 2.7, 1.5, 2.4, '#7f8a4c'); for (const e of [-1, 1]) box(s, e * 0.95, -0.01, 0, 0.26, 1.54, 2.46, '#616b36'); box(s, 0, 0.6, 1.2, 0.8, 0.4, 0.08, '#e8dcc0'); box(s, 0, 1.5, 0, 2.3, 0.26, 2, c) })

/** Three wheels, a motor that one hardly hears, and a bed with a table on it. It drives to -z. */
export function cart() {
  const root = thing((s) => {
    box(s, 0, 1.0, 1.6, 4, 0.3, 6.4, PINE); for (const e of [-1, 1]) { box(s, e * 2.05, 1.3, 1.6, 0.14, 0.7, 6.4, NAVY); box(s, e * 1.3, 1.0, -3.0, 0.16, 0.4, 3.2, DARK) }
    box(s, 0, 1.3, -1.4, 3, 1.1, 1.3, NAVY); box(s, 0, 2.4, -1.4, 2.4, 0.24, 1.3, '#8a5a3c'); box(s, 0, 2.5, -0.7, 2.4, 1.5, 0.2, '#8a5a3c')
    box(s, 0, 1.0, -3.5, 2.6, 0.24, 2.6, DARK); s.add(new T.BoxGeometry(2.4, 2.4, 0.2).rotateX(-0.22).translate(0, 2.4, -4.4), paint(NAVY), 30); box(s, 0, 2.3, -4.75, 1.3, 0.8, 0.12, '#fff3dc')
    s.triangles([[-0.5, 3.0, -4.82], [0.5, 3.0, -4.82], [0, 2.62, -4.83]], paint(RUST))
    bar(s, [0, 3.2, -4.1], [0, 3.7, -3.6], 0.14, paint(DARK)); s.add(new T.TorusGeometry(0.46, 0.07, 6, 18).rotateX(-1.0).translate(0, 3.74, -3.56), paint(DARK), 60)
    for (const e of [-1, 1]) { bar(s, [e * 1.5, 1.6, -0.6], [e * 1.5, 6.9, -0.6], 0.14, paint(DARK)); bar(s, [e * 1.2, 3.2, -4.3], [e * 1.5, 6.9, -3.6], 0.14, paint(DARK)) }
    s.add(new T.BoxGeometry(3.7, 0.14, 3.9).translate(0, 6.95, -2.1), paint('#fff3dc'), 30); for (let i = 0; i < 5; i += 2) box(s, -1.48 + i * 0.74, 6.98, -2.1, 0.72, 0.08, 3.94, RUST)
    box(s, 0.9, 1.3, 4.1, 1.8, 1.5, 1.2, '#c99a63'); box(s, 0.9, 1.9, 4.1, 1.84, 0.3, 1.24, NAVY)
  })
  const wheels = ([[0, -4.2, 0.75], [-2.35, 2.6, 0.95], [2.35, 2.6, 0.95]] as const).map(([x, z, r]) => { const g = thing((s) => { s.add(new T.CylinderGeometry(r, r, 0.42, 20).rotateZ(PI / 2), paint(DARK), 40); s.add(new T.CylinderGeometry(r * 0.5, r * 0.5, 0.46, 12).rotateZ(PI / 2), paint('#fff3dc'), 40); for (let i = 0; i < 3; i++) s.add(new T.BoxGeometry(0.48, r * 0.9, 0.12).rotateX((i / 3) * PI), paint(RUST), 30) }); g.position.set(x, r, z); root.add(g); return { g, r } })
  return { root, roll: (feet: number) => { for (const { g, r } of wheels) g.rotation.x -= feet / r } }
}
/** The disc that closes the hole in the middle of the round one. */
export const hub = () => thing((s) => s.prism(Array.from({ length: 24 }, (_, i): Point => [sin((i / 24) * PI * 2) * 1.12, cos((i / 24) * PI * 2) * 1.12]), -0.26, -0.13, paint(PALE), paint(PINE)))
/** The soup that somebody always has on. */
export const soup = () => thing((s) => { can(s, 0, 0, 0, 0.9, 1.0, RUST, 1.0, 20); can(s, 0, 0.92, 0, 0.92, 0.04, '#e0963c', 0.92, 20); for (const e of [-1, 1]) box(s, e * 1.12, 0.6, 0, 0.3, 0.16, 0.5, '#8a3f26'); bar(s, [0.3, 0.9, 0.1], [1.0, 2.0, 0.5], 0.1, paint('#c98f55')); for (let i = 0; i < 5; i++) { const x = -4.6 + i * 1.5 + (i > 2 ? 3 : 0); can(s, x, 0, (i % 2 ? 1 : -1) * 2.1, 0.4, 0.22, ['#fff3dc', '#8fb3d9', '#e8b23a'][i % 3], 0.52, 14) } })
/** As large as a tablecloth, and a tablecloth for the rest of the year. All of the way there is, in a loop, and one white spot on it. */
export function map() {
  const cloth = sheet(6.6, 4.4, 1024)
  cloth.mesh.rotation.x = -PI / 2
  cloth.draw('map', (p, w, h, font) => {
    p.fillStyle = '#26315c'; p.fillRect(0, 0, w, h)
    p.strokeStyle = '#4a5a94'; p.lineWidth = 2; for (let i = 1; i < 6; i++) { p.beginPath(); p.moveTo((i * w) / 6, 0); p.lineTo((i * w) / 6, h); p.moveTo(0, (i * h) / 6); p.lineTo(w, (i * h) / 6); p.stroke() }
    const on = (a: number): Point => [w / 2 + cos(a) * w * (0.36 + 0.05 * sin(a * 3)), h / 2 + sin(a) * h * (0.33 + 0.06 * cos(a * 4))]
    p.strokeStyle = '#ffd84a'; p.lineWidth = 9; p.setLineDash([26, 15]); p.beginPath(); for (let i = 0; i <= 90; i++) { const [x, y] = on((i / 90) * PI * 2); if (i) p.lineTo(x, y); else p.moveTo(x, y) } p.stroke(); p.setLineDash([])
    for (let i = 0; i < 13; i++) { const [x, y] = on((i / 13) * PI * 2 + 0.2); p.fillStyle = ['#8fe0a8', '#f0a8bf', '#8fb3d9', '#e79a5b'][i % 4]; p.beginPath(); p.arc(x, y, 14 + (i % 3) * 5, 0, PI * 2); p.fill(); p.strokeStyle = '#e8ecff'; p.lineWidth = 3; p.beginPath(); for (let k = 0; k < 7; k++) p.lineTo(x + 26 + k * 9, y + 8 - (k % 2) * 13); p.stroke() }
    // it had always been taken for a printing error
    const [x, y] = [w * 0.5, h * 0.52]
    p.fillStyle = '#ffffff'; p.beginPath(); p.arc(x, y - 26, 30, 0, PI * 2); p.fill()
    p.font = `800 66px "Segoe Print", "Bradley Hand", cursive, ${font}`; p.textAlign = 'center'; p.fillText('EARTH', x, y + 78)
  })
  return { root: new T.Group().add(cloth.mesh), dispose: cloth.dispose }
}
