/**
 * The ship: a space camper that was parked too fast, and put together again in a yard. What came from the moon is the hull, a boiler, one
 * wing, the fin and the windscreen. The rest is from the house: a trash can to push with, a dryer hose, an ironing board for the other wing,
 * and tape. It seats four, and goes anywhere.
 */
import * as T from 'three'
import { type Piece, PIECES } from '@/rules/story/story'
import { still } from '@/scene/earth/land'
import { me } from '@/state/me'
import { people } from '@/state/people'
import type { Point } from '@/rules/home/plan'
import type { Shell } from '@/rules/home/shell'
import { shellsOf } from '@/scene/homes/shell'
import { canParts, lidParts } from '@/scene/things/ashcan'
import { buildFires } from './fires'
import { type Dress, dressShip, FITS } from './shipwares'
import { type Bought, BOUTIQUE } from '@/rules/things/boutiques'
import { type Corner, pen, Solid } from '@/engine/paint/solid'

/** Where one sits, from the middle of the ship; the first one flies. The nose is at the back of the plan. */
export const SEATS: Corner[] = [[-1.25, -2.9, -0.1], [1.25, -2.9, -0.1], [-1.15, -2.8, 2.35], [1.15, -2.8, 2.35]]
/** How high its middle is when it stands on its legs, and how far it reaches to each side. */
export const [STANDS, REACH] = [3.7, 9]
export const HULLS = ['#35b3a8', '#e0a04c', '#9db7d6', '#c79ac0', '#a7c78a', '#d98a78']
/** Everybody's has a color of its own. who: an account. */
export function hullOf(who: string | undefined) {
  if (!who || people().find((p) => p.id === who)?.host || (who === me()?.id && me()?.host)) return HULLS[0]
  return HULLS[1 + ([...who].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % (HULLS.length - 1))]
}
export type Ship = ReturnType<typeof buildShip>
/** The solar panel, from no sun to a lot of it: the blue of its cells, and the light that lies across them. */
const [CELL, SHEEN] = [['#1b2a63', '#2b62d0'], ['#2c4186', '#a9d2ff', '#ffe58a']].map((all) => all.map((s) => new T.Color(s)))
const under = (o: T.Object3D | null, top: T.Object3D): boolean => !!o && (o === top || under(o.parent, top))

export function buildShip(hull = HULLS[0]) {
  const root = new T.Group()
  root.rotation.order = 'YXZ'
  const faces = still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  const lines = still(pen(0.85))
  const shade = still(new T.MeshDepthMaterial({ side: T.DoubleSide }))
  const made: { dispose: () => void }[] = [faces, lines, shade]
  const c = (s: string) => new T.Color(s)
  const group = (draw: (s: Solid) => void) => {
    const s = new Solid()
    draw(s)
    const [mesh, ink] = s.build(faces, lines) as [T.Mesh, T.LineSegments]
    mesh.customDepthMaterial = shade
    made.push(mesh.geometry, ink.geometry)
    return new T.Group().add(mesh, ink)
  }
  const main = c(hull)
  const [dull, dark, steel] = [main.clone().multiplyScalar(0.66), c('#3b3a4c'), c('#b9bfc8')]
  /** The hull is narrower than it is long. */
  const [W, L] = [0.74, 1.04]
  const ring = (s: Solid, r: number, y: number, n = 40) => s.line(...Array.from({ length: n + 1 }, (_, i): Corner => [Math.cos((i / n) * Math.PI * 2) * r * W, y, Math.sin((i / n) * Math.PI * 2) * r * L]))
  /** Something round about an axis that points back. */
  const barrel = (s: Solid, x: number, y: number, z: number, r0: number, r1: number, long: number, color: T.Color, creases = 40) => s.add(new T.CylinderGeometry(r1, r0, long, 18, 1).rotateX(Math.PI / 2).translate(x, y, z), color, creases)
  const [cream, coral, tub, zinc, tape, bare] = ['#f6ead0', '#ff7a5c', '#5a5468', '#aab2ba', '#cfd4d8', '#8f8a86'].map(c)
  /** The painted deck: how high it is, by how far from the middle, and a spot on it. */
  const DECK: [number, number][] = [[7.8, 0.75], [6.9, 1.25], [5.4, 1.62], [4.5, 1.7]]
  const high = (r: number) => { const i = Math.max(1, DECK.findIndex(([q]) => q <= r)); const [[a, u], [b, v]] = [DECK[i - 1], DECK[i]]; return u + ((v - u) * (a - r)) / (a - b) }
  const on = (a: number, r: number, up = 0.05): Corner => [Math.cos(a) * r * W, high(r) + up, Math.sin(a) * r * L]
  /** A sheet of something, bent over the deck and riveted down. */
  const patch = (s: Solid, a0: number, a1: number, r0: number, r1: number, color: T.Color, rivets = true, up = 0.06) => {
    const [n, rs] = [Math.max(2, Math.ceil((a1 - a0) / 0.13)), [r0, ...DECK.map(([r]) => r).filter((r) => r < r1 - 0.05 && r > r0 + 0.05).reverse(), r1]]
    const a = (i: number) => a0 + ((a1 - a0) * i) / n
    for (let i = 0; i < n; i++) for (let j = 1; j < rs.length; j++) { const q = [on(a(i), rs[j - 1], up), on(a(i + 1), rs[j - 1], up), on(a(i + 1), rs[j], up), on(a(i), rs[j], up)]; s.triangles([q[0], q[1], q[2], q[0], q[2], q[3]], color) }
    s.line(...Array.from({ length: n + 1 }, (_, i) => on(a(i), r0, up)), ...rs.slice(1).map((r) => on(a1, r, up)), ...Array.from({ length: n }, (_, i) => on(a(n - 1 - i), r1, up)), ...rs.slice(0, -1).reverse().map((r) => on(a0, r, up)))
    if (rivets) for (const [u, r] of [[a0 + 0.05, r0 + 0.25], [a1 - 0.05, r0 + 0.25], [a0 + 0.05, r1 - 0.25], [a1 - 0.05, r1 - 0.25]]) s.add(new T.SphereGeometry(0.1, 6, 4).translate(...on(u, r, up)), dark, 80)
  }
  const rod = (s: Solid, a: Corner, b: Corner, r: number, color: T.Color) => {
    const [p, q] = [new T.Vector3(...a), new T.Vector3(...b)]
    s.add(new T.CylinderGeometry(r, r, p.distanceTo(q), 7).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize())).translate(...p.add(q).multiplyScalar(0.5).toArray()), color, 60)
  }
  const body = group((s) => {
    const lathe = (points: [number, number][], color: T.Color) => s.add(new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), 36).scale(W, 1, L), color, 34)
    // a round belly, a belt around it, and a painted deck
    lathe([[0.01, -2.1], [2.8, -2], [5.4, -1.45], [7.2, -0.6], [7.9, 0.2]], cream)
    lathe([[7.9, 0.2], [8, 0.45], [7.8, 0.75]], coral)
    lathe([[7.8, 0.75], [6.9, 1.25], [5.4, 1.62], [4.5, 1.7]], main)
    lathe([[4.5, 1.7], [4.25, 1.5], [4.1, -1.2], [0.01, -1.3]], tub)
    for (const [r, y] of [[7.9, 0.2], [7.8, 0.75], [4.5, 1.7], [5.4, -1.45]]) ring(s, r, y)
    // where the paint came off on the way down, and the sheets that somebody found for the holes: a car's hood, a baking tray, half a road sign
    patch(s, -1.32, -0.92, 5, 7.3, bare, false, 0.03)
    patch(s, 2.45, 3.3, 4.7, 6.7, c('#a8423a'))
    patch(s, -0.62, -0.2, 5.1, 6.8, zinc)
    patch(s, 0.62, 1.02, 5, 7.5, c('#f2c230'))
    patch(s, -2.6, -2.3, 5.6, 7.6, main.clone().lerp(cream, 0.55))
    // the seams between the plates of the hull
    for (const a of [-1.9, -0.05, 1.95, 3.6]) s.line(on(a, 4.5), on(a, 5.4), on(a, 6.9), on(a, 7.8))
    // a bumper that hangs on one side, and the lamp that is left of two
    s.add(new T.BoxGeometry(4.2, 0.34, 0.4).rotateZ(0.09).translate(0, -0.35, -8.05), steel, 30)
    barrel(s, 2.45, 0.22, -7.6, 0.66, 0.55, 1.1, cream)
    s.add(new T.CylinderGeometry(0.5, 0.5, 0.3, 14).rotateX(Math.PI / 2).translate(-2.45, 0.22, -7.35), dark, 40)
    // inside: a dashboard, a wheel out of the same old car, and four seats that don't match
    s.add(new T.BoxGeometry(5.2, 0.85, 1).translate(0, 0.45, -3), c('#6e4b39'), 30)
    s.add(new T.BoxGeometry(5, 0.12, 0.8).rotateX(0.35).translate(0, 0.95, -2.9), c('#2f2e3c'), 30)
    s.add(new T.TorusGeometry(0.55, 0.07, 6, 18).rotateX(-0.5).translate(-1.25, 0.75, -2.05), dark, 60)
    for (const [i, color] of ['#8a4f36', '#8a4f36', '#4f7f86', '#b08a3e'].entries()) {
      const [x, , z] = SEATS[i]
      if (i === 3) {
        // the fourth is a lawn chair, and nobody wants it
        for (let n = 0; n < 5; n++) {
          s.add(new T.BoxGeometry(1.6, 0.07, 0.26).translate(x, -0.48, z - 0.62 + n * 0.31), n % 2 ? cream : c('#5aa86a'), 30)
          s.add(new T.BoxGeometry(1.6, 0.3, 0.07).rotateX(0.14).translate(x, -0.1 + n * 0.38, z + 0.82 + n * 0.055), n % 2 ? cream : c('#5aa86a'), 30)
        }
        for (const k of [-1, 1]) { rod(s, [x + k * 0.84, -1.2, z + 0.5], [x + k * 0.84, 1.7, z + 1.1], 0.06, steel); rod(s, [x + k * 0.84, -1.2, z + 0.8], [x + k * 0.84, -0.4, z - 0.75], 0.06, steel) }
        continue
      }
      s.add(new T.BoxGeometry(1.7, 0.6, 1.6).translate(x, -0.75, z), c(color), 30)
      s.add(new T.BoxGeometry(1.7, 2.1, 0.4).rotateX(0.14).translate(x, 0.45, z + 0.95), c(color), 30)
    }
  })
  // the wing that was still there: short and thick
  const wing = [-1].map((k) => group((s) => {
    s.prism([[k * 5.2, -0.6], [k * 8.1, 2.2], [k * 8.1, 4.6], [k * 4.6, 4.6]], 0.15, 0.55, main, dull)
    s.prism([[k * 7.7, 1.9], [k * 8.4, 2.4], [k * 8.4, 4.9], [k * 7.7, 4.9]], -0.1, 1.5, coral)
  }))
  // the fin
  const tail = group((s) => {
    const fin = (x: number): Corner[] => [[x, 1.3, 5], [x, 5.4, 8.4], [x, 5.4, 9.3], [x, 1.2, 8]]
    for (const x of [-0.14, 0.14]) { const f = fin(x); s.triangles([f[0], f[1], f[2], f[0], f[2], f[3]], coral); s.line(...f, f[0]); s.line([x, 3, 6.4], [x, 3.4, 8.7]) }
    s.triangles([[-0.14, 1.3, 5], [0.14, 1.3, 5], [0.14, 5.4, 8.4], [-0.14, 1.3, 5], [0.14, 5.4, 8.4], [-0.14, 5.4, 8.4]], cream)
  })
  // the boiler, its hoops, and a chimney that nobody dares to take off
  const boiler = group((s) => {
    barrel(s, 0, 0.35, 7.6, 1.75, 1.6, 2.6, steel)
    barrel(s, 0, 0.35, 9.05, 1.3, 1.45, 0.4, dark)
    for (const z of [6.9, 8.2]) barrel(s, 0, 0.35, z, 1.82, 1.82, 0.22, c('#c98a4a'))
    s.add(new T.CylinderGeometry(0.26, 0.26, 1.7, 10).translate(-1.9, 1.9, 5.9), steel, 50)
    s.add(new T.ConeGeometry(0.5, 0.4, 10).translate(-1.9, 2.95, 5.9), coral, 50)
    // a roll of blankets on the back
    s.add(new T.CylinderGeometry(0.42, 0.42, 2.6, 12).rotateZ(Math.PI / 2).translate(1.9, 1.75, 5.6), c('#e0b04a'), 50)
  })
  // from here on it is a household. The can: no bottom, strapped to the boiler, a little crooked, with its lid for a flap
  const can = group((s) => {
    const parts: [T.BufferGeometry, T.Color, number][] = [
      // on the ship its mouth points back
      ...canParts([-1]).map(([g, color, creases]): [T.BufferGeometry, T.Color, number] => [g.rotateX(Math.PI), color, creases]),
      // its strap, and the lid on a hinge
      [new T.CylinderGeometry(1.92, 1.95, 0.34, 20, 1, true).translate(0, 0.95, 0), c('#ff8a2a'), 60], [new T.BoxGeometry(0.5, 0.5, 0.3).translate(0, 0.95, 1.98), dark, 30],
    ]
    // up on it is forward on the ship: the narrow end sits on the boiler
    for (const [g, color, creases] of parts) s.add(g.rotateX(-Math.PI / 2).rotateY(0.05).rotateX(-0.04).translate(0, 0.35, 9.9), color, creases)
    // the lid stands open, on a hinge, and still has its handle
    const lid = (g: T.BufferGeometry) => g.translate(0, 0, 1.8).rotateX(-0.55).translate(0, 2.3, 11.35)
    for (const [g, color, creases] of lidParts()) s.add(lid(g), color, creases)
    s.add(new T.BoxGeometry(1.5, 0.5, 0.5).translate(0, 2.2, 11.4), dark, 30)
  })
  // the hose of a dryer: over the chimney, in one wide bend, and through a hole in the side of the can. A collar at each end, and a strap that holds it
  const hose = group((s) => {
    const way = new T.CatmullRomCurve3([[-1.9, 3, 5.9], [-1.98, 3.75, 6.0], [-2.45, 4.35, 6.55], [-3.1, 4.25, 7.35], [-3.4, 3.45, 8.1], [-2.95, 2.5, 8.5], [-2.1, 1.85, 8.6], [-1.2, 1.25, 8.6]].map((p) => new T.Vector3(...p)))
    const along = (p: T.Vector3, q: T.Vector3, r0: number, r1: number, color: T.Color, creases: number) => s.add(new T.CylinderGeometry(r1, r0, p.distanceTo(q), 14).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize())).translate(...p.clone().add(q).multiplyScalar(0.5).toArray()), color, creases)
    // every rib goes out and in again. Only the narrow spots get a line, else it is all ink
    const [n, wide, slim, foil, shadow] = [15, 0.62, 0.5, c('#dfe4e8'), c('#aab3bd')]
    for (let i = 0; i < n; i++) {
      const [p, m, q] = [0, 0.5, 1].map((k) => way.getPointAt((i + k) / n))
      along(p, m, slim, wide, foil, 179)
      along(m, q, wide, slim, shadow, 179)
      if (!i) continue
      const turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.getTangentAt(i / n))
      s.line(...Array.from({ length: 15 }, (_, k): Corner => { const a = (k / 14) * Math.PI * 2; return new T.Vector3(Math.cos(a) * (slim + 0.02), 0, Math.sin(a) * (slim + 0.02)).applyQuaternion(turn).add(p).toArray() as Corner }))
    }
    for (const [from, to, r] of [[0, 0.035, 0.68], [0.045, 0.065, 0.72], [0.93, 0.95, 0.72], [0.955, 1, 0.76]] as const) along(way.getPointAt(from), way.getPointAt(to), r, r, r === 0.72 ? c('#ff8a2a') : steel, 50)
    s.add(new T.CylinderGeometry(0.62, 0.62, 0.7, 14).translate(-1.9, 2.75, 5.9), steel, 50)
  })
  // an ironing board is a wing that never got the chance: its cover still on, its legs folded up below
  const board = group((s) => {
    const shape: Point[] = [[3.9, 1.1], [8.6, 1.35], [10.2, 1.9], [10.9, 2.7], [10.2, 3.5], [8.6, 4.05], [3.9, 4.3]]
    s.prism(shape, 0.3, 0.52, c('#7ec4cf'), cream)
    for (let i = 0; i < 6; i++) { const x = 4.9 + i * 0.95; s.triangles([[x, 0.54, 1.3 + i * 0.03], [x, 0.54, 4.15 - i * 0.03], [x + 0.32, 0.54, 4.12 - i * 0.03], [x, 0.54, 1.3 + i * 0.03], [x + 0.32, 0.54, 4.12 - i * 0.03], [x + 0.32, 0.54, 1.33 + i * 0.03]], cream) }
    for (const z of [2, 3.4]) rod(s, [4.3, 0.12, z], [9.4, 0.02, 5.4 - z], 0.09, zinc)
    // two clamps, since it has no slot
    for (const z of [1.7, 3.7]) { s.add(new T.BoxGeometry(0.7, 0.9, 0.4).translate(5.5, 0.4, z), coral, 30); rod(s, [5.5, -0.5, z], [5.5, 0, z], 0.08, dark) }
  })
  /** The solar panel stands on the back deck, tilted, clear of the glass. Half its size, and its legs: from a spot of the panel to one of the deck. */
  const PANEL = new T.Matrix4().makeRotationFromEuler(new T.Euler(0.62, 0.3, 0, 'YXZ')).setPosition(3.35, 3.05, 5.15)
  const [PW, PL] = [2, 1.3]
  const PROPS: [Point, Corner][] = [[[-1.4, -0.9], [2.4, 1.5, 4.7]], [[1.4, -0.9], [4.6, 1.3, 3.7]], [[-1.4, 1], [2.5, 1.2, 6.3]], [[1.4, 1], [4.7, 0.9, 5.2]]]
  const onPanel = (x: number, z: number, y = 0): Corner => new T.Vector3(x, y, z).applyMatrix4(PANEL).toArray() as Corner
  // and everything that is held by nothing but tape: a flashlight, a desk lamp, a colander that listens, a lawn chair
  const odds = group((s) => {
    barrel(s, -2.45, 0.42, -7.7, 0.4, 0.4, 1.7, c('#e8b23a'))
    barrel(s, -2.45, 0.42, -8.6, 0.44, 0.66, 0.5, dark)
    s.add(new T.BoxGeometry(1.5, 0.95, 0.3).rotateZ(0.16).translate(-2.45, 0.42, -7.5), tape, 30)
    const foot = on(-1.25, 6.1)
    s.add(new T.CylinderGeometry(0.5, 0.55, 0.16, 14).translate(...foot), coral, 40)
    const [knee, head]: Corner[] = [[foot[0] + 0.25, foot[1] + 1.25, foot[2] + 0.75], [foot[0] + 0.1, foot[1] + 1.9, foot[2] - 0.5]]
    rod(s, foot, knee, 0.07, zinc); rod(s, knee, head, 0.07, zinc)
    s.add(new T.CylinderGeometry(0.2, 0.62, 0.8, 14, 1, true).rotateX(Math.PI / 2).translate(head[0], head[1], head[2] - 0.35), coral, 40)
    // the colander, on what is left of a broomstick, taped to the top of the fin
    const pole: Corner = [0, 4.7, 8.75]
    rod(s, pole, [pole[0], pole[1] + 1.5, pole[2]], 0.09, c('#c98a4a'))
    s.add(new T.SphereGeometry(1.05, 14, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.62, 1).rotateX(-1).translate(pole[0], pole[1] + 1.9, pole[2] - 0.45), zinc, 60)
    s.add(new T.TorusGeometry(1.05, 0.08, 5, 20).rotateX(Math.PI / 2 - 1).translate(pole[0], pole[1] + 1.9, pole[2] - 0.45), dark, 80)
    rod(s, [pole[0], pole[1] + 1.5, pole[2]], [pole[0], pole[1] + 2.55, pole[2] - 0.75], 0.05, dark)
    s.add(new T.BoxGeometry(0.5, 0.34, 0.75).translate(0, 5.1, 8.8), tape, 30)
    // a solar panel off somebody's garden shed. It is what the ship runs on, until there is something better
    s.add(new T.BoxGeometry(PW * 2, 0.24, PL * 2).applyMatrix4(PANEL), c('#eef1f4'), 30)
    for (const [[x, z], foot] of PROPS) { rod(s, foot, onPanel(x, z, -0.1), 0.12, zinc); s.add(new T.BoxGeometry(0.42, 0.36, 0.42).translate(...foot), coral, 30) }
    // tape over whatever used to be a crack
    for (const [a0, a1, r0, r1] of [[-2.02, -1.8, 4.9, 5.5], [-2.0, -1.82, 6.2, 6.8], [-0.12, 0.05, 5.6, 6.2], [1.84, 2.06, 5.2, 5.8], [2.36, 2.54, 5.6, 6.2], [3.5, 3.72, 5.9, 6.5]]) patch(s, a0, a1, r0, r1, tape, false, 0.1)
    // stickers, from places that do not sell any
    patch(s, -1.78, -1.64, 6.1, 6.9, c('#7dff62'), false, 0.08); patch(s, -1.6, -1.47, 6.3, 6.8, c('#ff5fa8'), false, 0.08)
  })
  // eight cells, and one stroke of light across them, as on any window
  const [cells, sheen] = [CELL[1], SHEEN[1]].map((color) => still(new T.MeshBasicMaterial({ color })))
  {
    const flat = (color: T.Material, all: Point[][], up: number) => {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(all.flatMap(([a, b, d, e]) => [a, d, b, a, e, d].flatMap(([x, z]) => onPanel(x, z, up))), 3))
      made.push(g)
      odds.add(new T.Mesh(g, color))
    }
    const [w, l] = [(PW * 2 - 0.3) / 4, (PL * 2 - 0.3) / 2]
    const at = Array.from({ length: 8 }, (_, i): Point => [-PW + 0.15 + (i % 4) * w, -PL + 0.15 + Math.floor(i / 4) * l])
    flat(cells, at.map(([x, z]) => [[x + 0.07, z + 0.07], [x + w - 0.07, z + 0.07], [x + w - 0.07, z + l - 0.07], [x + 0.07, z + l - 0.07]]), 0.135)
    flat(sheen, at.map(([x, z]) => [[x + w * 0.62, z + 0.07], [x + w * 0.82, z + 0.07], [x + w * 0.38, z + l - 0.07], [x + w * 0.18, z + l - 0.07]]), 0.15)
  }
  made.push(cells, sheen)
  root.add(body, boiler, ...wing, tail, can, hose, board, odds)
  // a lamp on the dashboard, which is on when all is well
  const juice = still(new T.MeshBasicMaterial({ color: '#ffd45c' }))
  const tube = new T.Mesh(new T.SphereGeometry(0.24, 12, 8).translate(2.15, 1.35, -2.75), juice)
  // lamps around the rim that chase each other, and the headlights
  const bulbs = Array.from({ length: 16 }, (_, i) => {
    const m = still(new T.MeshBasicMaterial({ color: '#ffd45c' }))
    const o = new T.Mesh(new T.SphereGeometry(0.2, 8, 6), m)
    const a = ((i + 0.5) / 16) * Math.PI * 2
    o.position.set(Math.cos(a) * 8.05 * W, 0.45, Math.sin(a) * 8.05 * L)
    made.push(o.geometry, m)
    root.add(o)
    return m
  })
  const shine = still(new T.MeshBasicMaterial({ color: '#fff4c9' }))
  for (const [r, x, y, z, to] of [[0.46, 2.45, 0.22, -8.25, body], [0.56, -2.45, 0.42, -8.87, odds], [0.5, on(-1.25, 6.1)[0] + 0.1, on(-1.25, 6.1)[1] + 1.9, on(-1.25, 6.1)[2] - 1.2, odds]] as const) {
    const o = new T.Mesh(new T.CircleGeometry(r, 16).rotateY(Math.PI).translate(x, y, z), shine)
    made.push(o.geometry)
    to.add(o)
  }
  // the bubble: hardly there, but for its rim and two strokes where the light catches it
  const glass = still(new T.MeshBasicMaterial({ color: '#c9f6ff', transparent: true, opacity: 0.17, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }))
  const bubble = new T.Mesh(new T.SphereGeometry(4.45, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(W, 0.8, L).translate(0, 1.7, 0), glass)
  bubble.renderOrder = 5
  const spark = still(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }))
  const strokes = [[0.62, 0.5, 0.2, 0.5], [0.62, 1.12, 0.2, 0.12]].map(([up, from, tall, long]) => {
    const o = new T.Mesh(new T.SphereGeometry(4.48, 10, 3, from, long, up, tall).scale(W, 0.8, L).translate(0, 1.7, 0), spark)
    o.renderOrder = 6
    made.push(o.geometry)
    return o
  })
  // the ribs that hold it: one across, and one along
  const ribs = group((s) => {
    s.add(new T.TorusGeometry(4.45, 0.11, 6, 26, Math.PI).scale(W, 0.8, 1).translate(0, 1.7, -0.9), c('#f6ead0'), 60)
    s.add(new T.TorusGeometry(4.45, 0.11, 6, 13, Math.PI / 2).rotateY(-Math.PI / 2).scale(1, 0.8, L).translate(0, 1.7, 0), c('#f6ead0'), 60)
  })
  const glass_ = new T.Group().add(bubble, ribs, ...strokes)
  root.add(tube, glass_)
  /** What comes off, and goes back on. */
  const pieces: Record<Piece, T.Object3D[]> = { boiler: [boiler], wing, fin: [tail], glass: [glass_], can: [can], hose: [hose], board: [board], odds: [odds] }
  made.push(tube.geometry, juice, shine, bubble.geometry, glass, spark)
  // three legs, which fold away
  const legs = [Math.PI * 1.5, Math.PI * 0.18, Math.PI * 0.82].map((a, i) => {
    const g = group((s) => {
      s.add(new T.CylinderGeometry(0.2, 0.16, 2.9, 8).rotateZ(0.32).translate(0.45, -1.35, 0), steel, 50)
      // one of them stands in a paint bucket
      if (i === 1) s.add(new T.CylinderGeometry(0.72, 0.6, 0.95, 14).translate(0.92, -2.42, 0), cream, 40)
      else s.add(new T.CylinderGeometry(0.75, 0.85, 0.24, 14).translate(0.92, -2.78, 0), dark, 40)
    })
    const o = new T.Group().add(g)
    o.position.set(Math.cos(a) * 4.6 * W, -0.85, Math.sin(a) * 4.6)
    o.rotation.y = -a
    root.add(o)
    return g
  })
  // what comes out behind
  const fires = buildFires([0, 0.3, 10.9])
  root.add(fires.root)
  made.push(fires)
  // and what it has got for that so far, one more for each fuel. The panel for the first is among the odds. The hole moves back with them
  const [moon, blue, warm, cold] = ['#8f9fc4', '#4f8bff', '#ff8a2f', '#7fdcff'].map(c)
  const ENGINE: { out: number; draw: (s: Solid) => void }[] = [
    // a smaller trash can, inside of the first, and the pipe that feeds it moon metal from a pressure cooker
    { out: 12.1, draw: (s) => {
      s.add(new T.CylinderGeometry(1.18, 1.3, 2.6, 18, 1, true).rotateX(-Math.PI / 2).translate(0, 0.3, 11.5), moon, 40)
      s.add(new T.CylinderGeometry(1.08, 1.2, 2.56, 18, 1, true).rotateX(-Math.PI / 2).translate(0, 0.3, 11.5), dark, 179)
      for (const [z, color] of [[12.8, blue], [12.1, zinc]] as const) s.add(new T.TorusGeometry(z > 12.5 ? 1.3 : 1.27, 0.12, 6, 20).translate(0, 0.3, z), color, 70)
      s.add(new T.CylinderGeometry(0.72, 0.72, 1.05, 14).translate(2.5, 0.75, 8), moon, 40)
      s.add(new T.CylinderGeometry(0.8, 0.8, 0.18, 14).translate(2.5, 1.36, 8), blue, 40)
      s.add(new T.BoxGeometry(0.5, 0.2, 0.24).translate(2.5, 1.55, 8), dark, 30)
      s.add(new T.BoxGeometry(1.6, 0.42, 0.9).translate(1.85, 0.6, 8), tape, 30)
      const pipe: Corner[] = [[2.5, 0.6, 8.6], [2.6, 0.35, 9.6], [2.45, 0.2, 11.3], [1.3, 0.2, 12.3]]
      for (let i = 1; i < pipe.length; i++) { rod(s, pipe[i - 1], pipe[i], 0.17, blue); s.add(new T.SphereGeometry(0.25, 8, 6).translate(...pipe[i]), dark, 80) }
    } },
    // the press: an iron that is strapped to the boiler, and two garden hoses from it around the can, one that glows and one that freezes. They turn into its two flames
    { out: 12.1, draw: (s) => {
      const iron = (g: T.BufferGeometry) => g.rotateX(0.05).rotateZ(-0.62).translate(1.25, 1.85, 7.5)
      const sole = (w: number, y0: number, y1: number) => { const g = new T.ExtrudeGeometry(new T.Shape([[-w, 1.1], [w, 1.1], [w, -0.1], [0, -1.35], [-w, -0.1]].map(([x, z]) => new T.Vector2(x, -z))), { depth: y1 - y0, bevelEnabled: false }); return g.rotateX(-Math.PI / 2).translate(0, y0, 0) }
      s.add(iron(sole(0.72, 0, 0.16)), zinc, 30)
      s.add(iron(sole(0.6, 0.16, 0.55)), coral, 30)
      for (const z of [-0.35, 0.85]) s.add(iron(new T.BoxGeometry(0.22, 0.5, 0.22).translate(0, 0.78, z)), dark, 30)
      s.add(iron(new T.BoxGeometry(0.26, 0.24, 1.6).translate(0, 1.1, 0.25)), dark, 30)
      s.add(iron(new T.BoxGeometry(1.75, 0.08, 0.34).translate(0, 0.58, 0.25)), tape, 30)
      for (const [from, color] of [[0, warm], [Math.PI, cold]] as const) {
        const n = 44
        const way = (i: number): Corner => { const a = from + (i / n) * 1.75 * Math.PI * 2; return [Math.cos(a) * 2.12, 0.35 + Math.sin(a) * 2.12, 9.35 + (i / n) * 1.75] }
        for (let i = 0; i < n; i++) {
          const [p, q] = [new T.Vector3(...way(i)), new T.Vector3(...way(i + 1))]
          // a band every now and then, so that one can see that it is wound
          const band = i % 11 === 5
          s.add(new T.CylinderGeometry(band ? 0.27 : 0.2, band ? 0.27 : 0.2, p.distanceTo(q) * 1.1, 8).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize())).translate(...p.add(q).multiplyScalar(0.5).toArray()), band ? dark : color, band ? 60 : 179)
        }
      }
    } },
    // a funnel without a bottom, over the end of it all, and the three lumps that hum in its rim
    { out: 13.2, draw: (s) => {
      const violet = c('#6a4fa8')
      s.add(new T.CylinderGeometry(1.95, 1.38, 1.3, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0.3, 13.25), violet, 40)
      s.add(new T.CylinderGeometry(1.88, 1.3, 1.28, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0.3, 13.26), c('#120e1c'), 179)
      s.add(new T.TorusGeometry(1.94, 0.12, 6, 24).translate(0, 0.3, 13.9), dark, 70)
      for (const a of [-0.35, -Math.PI / 2, Math.PI + 0.35]) s.add(new T.IcosahedronGeometry(0.42, 0).translate(Math.cos(a) * 2.14, 0.3 + Math.sin(a) * 2.14, 13.45), c('#d9ff8f'), 20)
      for (const k of [-1, 1]) s.add(new T.BoxGeometry(0.12, 0.6, 1.3).rotateY(k * -0.12).translate(k * 1.58, 0.3, 12.25), tape, 30)
    } },
  ]
  const engine: T.Group[] = []
  /** Puts on every part up to this fuel, and takes off the rest. They are only made once somebody has them. */
  const fit = (fuel: number) => {
    while (engine.length < fuel) { const g = group(ENGINE[engine.length].draw); can.add(g); engine.push(g) }
    engine.forEach((g, i) => (g.visible = i < fuel))
    fires.root.position.z = fuel ? ENGINE[fuel - 1].out : 10.9
  }
  const [gold, off] = [c('#ffd45c'), c('#8a6a3a')]
  let [time, power, gear, glow] = [0, 0, 1, 1]
  /** What was bought for it on Exo, and is on: see shipwares.ts. */
  let dress: { of: readonly Bought[]; is: Dress | null } = { of: [], is: null }
  let shelled: { has: number; all: Shell[] } = { has: -1, all: [] }
  return {
    root,
    pieces,
    /** What of it is in the way, in its own space, with the pieces that are on it now. */
    shells() {
      const has = PIECES.filter(({ id }) => pieces[id][0].visible).length + 100 * engine.filter((g) => g.visible).length
      if (has !== shelled.has) shelled = { has, all: shellsOf(root, (o) => under(o, fires.root) || !!dress.is?.owns(o)) }
      return shelled.all
    },
    /** Shows as many of its pieces as are on it. */
    show(n: number) { PIECES.forEach(({ id }, i) => pieces[id].forEach((o) => (o.visible = i < n))) },
    /** Puts on what its owner has bought for it, and takes the rest off. */
    wear(ids: readonly Bought[]) {
      if (ids === dress.of) return
      const now = ids.filter((id) => BOUTIQUE[id] && BOUTIQUE[id].slot in FITS)
      if (now.join() !== (dress.is?.ids ?? []).join()) {
        dress.is?.dispose()
        dress.is = now.length ? dressShip(now, { root, body, wings: [...wing, body], tail, main, dull, group, on, patch, legs: STANDS }) : null
      }
      dress.of = ids
    },
    /** power: how hard it pushes, from 0 to 3. legs: whether they are out. on: whether anyone is in it. fuel: what it burns, from sunlight on; see rules/space/range.ts. sun: how much of that there is, 1 at home. */
    tick(seconds: number, now: { power: number; legs: boolean; on: boolean; fuel?: number; sun?: number }) {
      time += seconds
      power += (now.power - power) * (1 - Math.exp(-6 * seconds))
      gear += ((now.legs ? 1 : 0) - gear) * (1 - Math.exp(-5 * seconds))
      legs.forEach((g) => { g.visible = gear > 0.03; g.rotation.z = (1 - gear) * 1.35; g.scale.setScalar(0.4 + 0.6 * gear) })
      bulbs.forEach((m, i) => m.color.copy(now.on && i % 7 !== 3 ? (Math.floor(time * (5 + power * 6)) + i) % 4 < 2 ? gold : off : off))
      shine.color.set(now.on ? '#fff4c9' : '#a9a596')
      const sun = now.sun ?? 1
      glow += (sun - glow) * (1 - Math.exp(-3 * seconds))
      cells.color.copy(CELL[0]).lerp(CELL[1], Math.min(1, glow))
      sheen.color.copy(SHEEN[glow < 1 ? 0 : 1]).lerp(SHEEN[glow < 1 ? 1 : 2], glow < 1 ? glow : Math.min(1, (glow - 1) / 0.9))
      const fuel = Math.max(0, Math.min(3, now.fuel ?? 0))
      fit(fuel)
      juice.color.copy(fires.tick(time, { power: now.on ? Math.max(0.14, power) : power, fuel, sun: glow, hidden: !!dress.is?.cold }))
      dress.is?.tick(seconds, { power, legs: now.legs, on: now.on })
    },
    dispose() {
      root.removeFromParent()
      dress.is?.dispose()
      for (const m of made) m.dispose()
    },
  }
}
