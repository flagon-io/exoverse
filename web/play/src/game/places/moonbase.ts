/**
 * The crew's own site on the moon, and the rover that is borrowed from it: a pad, two tents, a flag that nobody can agree on, a coffee maker.
 * Where everything stands and what is said is in rules/places/moonbase.ts. The driving itself is voyage.ts, as for every rover out there: this has
 * wheels that turn, dust behind them, and somebody on the radio.
 */
import * as T from 'three'
import { ARGUE, ARRIVE, arrives, BACK, BASE, BASE_NAME, COFFEES, CREW, FLAGS, FOUND, HEADING, HOME, leg, newRadio, ON_THE_WAY, owes, RETURNED, ROCKS, roverAt, share, SHIP, STANDS, TENT, WAITS } from '@/rules/places/moonbase'
import type { Site } from '@/rules/space/planets'
import { WRECK } from '@/rules/story/story'
import { note, type Strip } from '@/state/game'
import { still } from '@/scene/earth/land'
import { FOUR, helmet } from '@/game/places/launch/cabin'
import { buildPerson } from '@/scene/people/person'
import type { startSound } from '@/engine/sound/sound'
import { did, keep, speak, story } from '@/state/story'
import { bar, type Land, type Pad, ring, scrap, thing } from '@/scene/space/surface'
import { board } from './towns'

const paint = (c: string) => new T.Color(c)
const { abs, atan2, cos, hypot, max, min, PI, sin } = Math
const [ORANGE, WHITE, DARK, TEAL] = ['#ff8f45', '#f6f2e8', '#33343f', '#2f8f8c']
const WHEEL = 1.55
/** How far off somebody still sees any of it. */
const SEEN = 5000
const PUFFS = 96
/** Level ground for it, whatever else is built there. */
export const basePads = (site: Site): Pad[] => (site.id === WRECK.site ? [{ x: BASE.x, z: BASE.z, r: BASE.level }] : [])
/** Where no stones lie. */
export const baseSwept = (site: Site, x: number, z: number) => site.id === WRECK.site && hypot(x - BASE.x, z - BASE.z) < BASE.level + 6
/** The mark of the Administration, flat, with its foot at the origin. */
function arrow(s: Parameters<Parameters<typeof thing>[0]>[0], put: (u: number, v: number) => [number, number, number], high: number, color: T.Color) {
  const [w, h, wide] = [high * 0.13, high * 0.52, high * 0.42]
  const [a, b, c, d, e, f, g] = [put(-w, 0), put(w, 0), put(w, h), put(-w, h), put(-wide, h), put(wide, h), put(0, high)]
  s.triangles([a, b, c, a, c, d, e, f, g], color)
  s.line(a, b, c, f, g, e, d, a)
}

/** A car for a place without roads: a white tub on four fat wheels, two seats, and a hoop to hold on to. Its front is to -z. */
export function buildRover() {
  const [orange, white, dark, teal, gray, lamp, yellow] = [ORANGE, WHITE, DARK, TEAL, '#b9bfc6', '#fff3b0', '#ffd23f'].map(paint)
  const body = thing((s) => {
    // the tub: high in front, low where one gets in
    s.prism([[-2, -4.4], [2, -4.4], [2.2, -3.2], [2.2, 3.9], [-2.2, 3.9], [-2.2, -3.2]], 1.7, 2.15, gray, white)
    s.prism([[-1.7, -4.7], [1.7, -4.7], [2.1, -2.6], [-2.1, -2.6]], 2.15, 3.5, white, white)
    s.prism([[-1.72, -4.74], [1.72, -4.74], [1.78, -4.4], [-1.78, -4.4]], 2.3, 2.6, orange, orange)
    for (const k of [-1, 1]) {
      s.add(new T.CylinderGeometry(0.42, 0.42, 0.3, 18).rotateX(PI / 2).translate(k * 1.15, 3.1, -4.76), dark, 40)
      s.add(new T.CylinderGeometry(0.32, 0.32, 0.34, 18).rotateX(PI / 2).translate(k * 1.15, 3.1, -4.78), lamp, 40)
      // the seats
      s.prism([[k - 0.85, -0.3], [k + 0.85, -0.3], [k + 0.85, 1.4], [k - 0.85, 1.4]], 2.15, 2.65, teal, teal)
      s.add(new T.BoxGeometry(1.7, 2, 0.32).rotateX(-0.1).translate(k, 3.6, 1.5), teal, 30)
      s.add(new T.BoxGeometry(1.1, 0.5, 0.3).rotateX(-0.1).translate(k, 4.86, 1.63), white, 30)
      // guards over the wheels, in three flat pieces each
      for (const z of [-3.3, 3.3]) for (const [a, y, l] of [[-0.62, 3.2, 1.3], [0, 3.5, 1.5], [0.62, 3.2, 1.3]] as const) s.add(new T.BoxGeometry(1.5, 0.14, l).rotateX(a).translate(k * 3.05, y, z + a * 2.05), a ? white : orange, 30)
      // what the wheels hang from
      for (const z of [-3.3, 3.3]) bar(s, [k * 1.6, 1.9, z], [k * 2.7, WHEEL, z], 0.34, dark)
      // the hoop
      bar(s, [k * 2, 2.1, 2.1], [k * 1.8, 6.9, 2.4], 0.24, orange)
      bar(s, [k * 1.8, 6.9, 2.4], [k * 1.9, 2.4, 3.8], 0.18, orange)
    }
    bar(s, [-1.86, 6.9, 2.4], [1.86, 6.9, 2.4], 0.24, orange)
    // a stick between the knees of whoever drives, and one clock too many
    bar(s, [0.95, 2.3, -2.2], [0.95, 3.9, -1.5], 0.16, dark)
    s.add(new T.BoxGeometry(1.3, 0.22, 0.22).translate(0.95, 3.95, -1.48), dark, 30)
    s.prism([[-1.7, -2.6], [1.7, -2.6], [1.5, -2.2], [-1.5, -2.2]], 3.1, 3.7, dark, dark)
    for (const x of [-1.2, -0.5, 0.2]) s.add(new T.CylinderGeometry(0.2, 0.2, 0.06, 14).rotateX(PI / 2).translate(x, 3.42, -2.17), white, 40)
    // a box for stones, and a pennant to be found by
    s.prism([[-1.7, 2.7], [1.7, 2.7], [1.7, 3.8], [-1.7, 3.8]], 2.15, 3.2, orange, orange)
    bar(s, [-1.95, 2.2, 3.6], [-1.95, 9.4, 3.9], 0.09, dark)
    s.triangles([[-1.95, 9.3, 3.9], [-1.95, 8.3, 3.86], [-1.95, 8.8, 5.6]], orange)
    s.triangles([[-1.95, 9.3, 3.9], [-1.95, 8.8, 5.6], [-1.95, 8.3, 3.86]], orange)
    s.line([-1.95, 9.3, 3.9], [-1.95, 8.8, 5.6], [-1.95, 8.3, 3.86])
    // the tag from the shop
    bar(s, [1.3, 6.8, 2.36], [1.3, 6.2, 2.34], 0.04, dark)
    s.add(new T.BoxGeometry(0.62, 0.8, 0.04).translate(1.3, 5.85, 2.34), yellow, 30)
  })
  const slip = thing((s) => { s.add(new T.BoxGeometry(0.7, 0.03, 1).rotateY(0.2).translate(0.5, 3.54, -3.6), paint('#fffdf2'), 30); s.add(new T.BoxGeometry(0.46, 0.035, 0.12).rotateY(0.2).translate(0.42, 3.55, -3.9), paint('#d5402f'), 30) })
  const wheels = [-1, 1].flatMap((x) => [-3.3, 3.3].map((z) => {
    const w = thing((s) => {
      s.add(new T.CylinderGeometry(WHEEL - 0.12, WHEEL - 0.12, 1.2, 22).rotateZ(PI / 2), paint('#454652'), 50)
      for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 2; s.add(new T.BoxGeometry(1.24, 0.24, 0.34).translate(0, WHEEL - 0.12, 0).rotateX(a), paint('#2b2c36'), 30) }
      s.add(new T.CylinderGeometry(0.72, 0.72, 1.3, 14).rotateZ(PI / 2), paint(WHITE), 50)
      for (let i = 0; i < 3; i++) s.add(new T.BoxGeometry(1.36, 1.2, 0.2).rotateX((i / 3) * PI), paint(ORANGE), 30)
    })
    const hub = new T.Group().add(w)
    hub.position.set(x * 3.05, WHEEL, z)
    return { hub, w, front: z < 0 }
  }))
  const o = new T.Group().add(body, slip, ...wheels.map((w) => w.hub))
  o.rotation.order = 'YXZ'
  o.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = true })
  let steer = 0
  return {
    o, slip,
    /** far: how many feet it went forward since the last picture. turn: how much it turned. */
    roll(far: number, turn: number, seconds: number) {
      const want = abs(far) > 0.01 ? max(-0.5, min(0.5, (turn / far) * 9)) : 0
      steer += (want - steer) * (1 - Math.exp(-8 * seconds))
      for (const w of wheels) { w.w.rotation.x -= far / WHEEL; if (w.front) w.hub.rotation.y = steer }
    },
  }
}

const tent = () => thing((s) => {
  const [cloth, band, ground, dark, rope] = [WHITE, ORANGE, '#d9d4c6', DARK, '#8b8d99'].map(paint)
  const [R, L, N] = [6.6, 15, 10]
  const at = (i: number, z: number): [number, number, number] => { const a = (i / N) * PI; return [cos(a) * R, sin(a) * R * 1.08, z] }
  // a cloth over five hoops, and two of its strips are orange
  const rows = [-1, -0.62, -0.5, 0.5, 0.62, 1].map((k) => (k * L) / 2)
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < N; i++) { const [a, b, c, d] = [at(i, rows[j]), at(i + 1, rows[j]), at(i + 1, rows[j + 1]), at(i, rows[j + 1])]; s.triangles([a, b, c, a, c, d], j % 2 ? band : cloth) }
  for (const z of rows) s.line(...Array.from({ length: N + 1 }, (_, i) => at(i, z)))
  for (const k of [-1, 1]) {
    const z = (k * L) / 2
    for (let i = 0; i < N; i++) s.triangles([[0, 0, z], at(i, z), at(i + 1, z)], ground)
    for (const x of [-1, 1]) { bar(s, [x * 4.6, 5.1, z], [x * 6.6, 0, z + k * 5], 0.08, rope); s.add(new T.CylinderGeometry(0.16, 0.16, 0.8, 8).translate(x * 6.6, 0.2, z + k * 5), band, 40) }
  }
  // the way in, half open
  const z = L / 2 + 0.06
  s.triangles([[-1.9, 0, z], [1.9, 0, z], [0, 5.4, z]], dark)
  s.triangles([[-1.9, 0, z + 0.04], [-0.5, 0, z + 0.04], [0, 5.4, z + 0.04]], cloth)
  s.line([-1.9, 0, z], [0, 5.4, z], [1.9, 0, z]); s.line([-0.5, 0, z + 0.05], [0, 5.4, z + 0.05])
  arrow(s, (u, v) => [-3.6 + u, 1.7 + v, z], 1.7, band)
})
const pad = () => thing((s) => {
  const [deck, white, orange, dark] = ['#7d7c86', WHITE, ORANGE, DARK].map(paint)
  const round = (r: number, y: number, x = 0, z = 0, n = 40): [number, number, number][] => ring(n, r, 0).map(([a, b]) => [x + a, y, z + b])
  s.prism(ring(40, 25, 0), -2, 0.12, deck, dark)
  const [a, b] = [round(22.6, 0.17), round(21, 0.17)]
  for (let i = 0; i < 40; i++) { const j = (i + 1) % 40; if (i % 4) s.triangles([a[i], b[i], b[j], a[i], b[j], a[j]], white) }
  arrow(s, (u, v) => [u, 0.17, 6 - v], 13, white)
  for (let i = 0; i < 8; i++) { const [x, z] = ring(8, 27, 0.5)[i]; bar(s, [x, -0.4, z], [x, 1.7, z], 0.26, dark); s.add(new T.SphereGeometry(0.42, 14, 10).translate(x, 1.9, z), orange, 60) }
})
const coffee = () => thing((s) => {
  const [top, leg_, box, glass, brown, white] = ['#dfe3e6', '#8b8d99', ORANGE, '#cfe9f2', '#6b3f26', WHITE].map(paint)
  s.prism([[-2.6, -1.1], [2.6, -1.1], [2.6, 1.1], [-2.6, 1.1]], 2.7, 2.9, top, top)
  for (const x of [-2.2, 2.2]) for (const k of [-1, 1]) bar(s, [x - 0.4 * k, 0, -0.8 * k], [x + 0.4 * k, 2.7, 0.8 * k], 0.12, leg_)
  // the machine, and the pot in it
  s.prism([[-2.1, -0.8], [-0.1, -0.8], [-0.1, 0.8], [-2.1, 0.8]], 2.9, 3.25, box, box)
  s.prism([[-2.1, -0.8], [-0.1, -0.8], [-0.1, -0.2], [-2.1, -0.2]], 3.25, 5.3, box, box)
  s.prism([[-2.1, -0.8], [-0.1, -0.8], [-0.1, 0.8], [-2.1, 0.8]], 4.9, 5.6, box, box)
  s.add(new T.CylinderGeometry(0.5, 0.6, 0.62, 18).translate(-1.1, 3.58, 0.3), brown, 50)
  s.add(new T.CylinderGeometry(0.36, 0.5, 0.42, 18).translate(-1.1, 4.1, 0.3), glass, 50)
  for (const [x, z] of [[0.7, 0.3], [1.4, -0.3], [2, 0.4]]) { s.add(new T.CylinderGeometry(0.26, 0.21, 0.52, 14).translate(x, 3.16, z), white, 50); s.add(new T.CylinderGeometry(0.22, 0.22, 0.03, 14).translate(x, 3.42, z), brown, 50) }
})
const flag = () => thing((s) => {
  const [pole, cloth, orange, hole] = ['#c9ced4', WHITE, ORANGE, '#55535c'].map(paint)
  bar(s, [0, -0.6, 0], [0, 9, 0], 0.17, pole)
  bar(s, [0, 8.9, 0], [5.6, 8.9, 0], 0.11, pole)
  // it hangs from a rod, since nothing up here would hold it out, and it still has its creases
  const wave = (u: number) => sin(u * 2.1) * 0.14
  for (let i = 0; i < 8; i++) { const [u, v] = [i * 0.68, (i + 1) * 0.68]; s.triangles([[u, 5.6, wave(u)], [v, 5.6, wave(v)], [v, 8.8, wave(v)], [u, 5.6, wave(u)], [v, 8.8, wave(v)], [u, 8.8, wave(u)]], cloth) }
  s.line([0, 5.6, 0], ...Array.from({ length: 8 }, (_, i): [number, number, number] => [(i + 1) * 0.68, 5.6, wave((i + 1) * 0.68)]), [5.44, 8.8, wave(5.44)])
  for (const k of [-1, 1]) arrow(s, (u, v) => [2.72 + u * k, 6 + v, wave(2.72 + u * k) + k * 0.08], 2.4, orange)
  // where it has stood before
  for (const [x, z] of [[-2.6, 2], [2.4, 3], [1, -3.4]]) { s.add(new T.CylinderGeometry(0.34, 0.34, 0.1, 14).translate(x, 0.02, z), hole, 50); s.add(new T.TorusGeometry(0.44, 0.13, 8, 14).rotateX(PI / 2).translate(x, 0.06, z), paint('#d5d1ca'), 60) }
})
const boulder = (r: number, n: number) => thing((s) => {
  // a lump with a few large faces: every corner of a ball, moved in or out by where it is, so that all the faces around it still meet
  const g = new T.IcosahedronGeometry(1, 1)
  const at = g.attributes.position
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)]
    const k = 0.94 + 0.13 * sin(x * 3.1 + n * 1.7) + 0.11 * sin(z * 3.7 + y * 1.9 + n * 2.3) + 0.07 * cos(y * 5.3 + n)
    at.setXYZ(i, x * k, y * k * (y > 0.7 ? 0.84 : 1), z * k)
  }
  s.add(g.scale(r, r * (0.74 + 0.14 * (n % 3)), r * 0.92).rotateY(n * 1.3).translate(0, r * 0.26, 0), paint(['#9b99a1', '#a5a2a6', '#918f99'][n % 3]), 24)
})

export function startBase(scene: T.Scene, site: Site, land: Pick<Land, 'height'>, sound: ReturnType<typeof startSound>, paper: string, /** One comes down in the rocket, so there has to be a rover. */ seated: boolean) {
  if (site.id !== WRECK.site) return null
  const root = new T.Group()
  const camp = new T.Group()
  scene.add(root)
  const at = (o: { x: number; z: number }) => ({ x: BASE.x + o.x, z: BASE.z + o.z })
  const things: { o: T.Group; kind: string; x: number; z: number; r: number }[] = []
  const put = (o: T.Group, p: { x: number; z: number }, turn = 0, r = 0, kind = 'base') => { o.position.set(p.x, land.height(p.x, p.z), p.z); o.rotation.y = turn; if (r) things.push({ o, kind, ...p, r }); return o }
  camp.add(put(pad(), at({ x: 0, z: 0 })), ...STANDS.tents.map((t) => put(tent(), at(t), t.turn, t.r)), put(coffee(), at(STANDS.coffee), STANDS.coffee.turn, STANDS.coffee.r), put(flag(), at(STANDS.flag), 0.3))
  const sign = new T.Group().add(thing((s) => { for (const x of [-3, 3]) bar(s, [x, -0.6, 0], [x, 6.6, 0], 0.26, paint(DARK)); s.add(new T.BoxGeometry(7.4, 3.4, 0.24).translate(0, 5.1, 0.1), paint(WHITE), 30); arrow(s, (u, v) => [-2.6 + u, 4 + v, 0.24], 2.2, paint(ORANGE)) }))
  const words = [board('SITE B', 1.5, DARK, null), board('ALTITUDE ADMINISTRATION', 0.52, DARK, null)]
  words[0].position.set(0.9, 5.45, 0.26); words[1].position.set(0.9, 4.35, 0.26)
  camp.add(put(sign.add(...words), at(STANDS.sign), STANDS.sign.turn, STANDS.sign.r))
  root.add(camp, ...ROCKS.map((r, i) => put(boulder(r.r, i), r, 0, r.r * 0.94, 'rock')))
  // ---------- the crew ----------
  const folk = STANDS.crew.map((c, i) => {
    const p = buildPerson(paper, FOUR[i])
    helmet(p)
    p.root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) for (const m of [o.material].flat() as T.Material[]) still(m) })
    const spot = at(c)
    const to = i < 3 ? at(STANDS.flag) : at(STANDS.coffee)
    camp.add(put(p.root, spot, atan2(spot.x - to.x, spot.z - to.z)))
    return { ...spot, p, i, home: p.root.rotation.y, said: 0 }
  })
  root.traverse((c) => { if (c instanceof T.Mesh && !(c.material as T.Material).transparent) c.castShadow = c.receiveShadow = true })
  // ---------- the rover ----------
  const rover = buildRover()
  root.add(rover.o)
  const car = { o: rover.o, kind: 'rover', x: 0, z: 0, r: 0 }
  things.push(car)
  const stand = (x: number, z: number, yaw: number) => { rover.o.position.set(x, land.height(x, z), z); rover.o.rotation.set(0, yaw, 0); Object.assign(car, { x, z }) }
  const start = at(STANDS.rover)
  stand(start.x, start.z, HEADING)
  const dust = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), still(new T.MeshLambertMaterial({ color: '#d2cdc6', flatShading: true })), PUFFS)
  dust.frustumCulled = false
  root.add(dust)
  const puffs = Array.from({ length: PUFFS }, () => ({ x: 0, y: -1e4, z: 0, vx: 0, vy: 0, vz: 0, left: 0, r: 0 }))
  let [placed, next, spill, time, cups, argued, pause] = [false, 0, 0, 0, 0, 0, 2]
  let said: { who: number; say: string; left: number } | null = null
  let near: { kind: 'crew'; who: (typeof folk)[number] } | { kind: 'tent' | 'coffee' | 'flag' | 'rover' } | null = null
  let radio: ReturnType<typeof newRadio> | null = null
  let back = false
  /** Whether it has been away from the site since one sat down in it. */
  let away = false
  let drives = false
  let out = !seated
  let comes: { from: T.Vector2; to: T.Vector2; far: number; gone: number } | null = null
  let here = { x: 0, z: 0, afoot: false }
  const was = { x: 0, z: 0, yaw: 0 }
  const m4 = new T.Matrix4()
  const offset = () => hypot(rover.o.position.x - here.x, rover.o.position.z - here.z)
  /** It has been left behind somewhere, and nobody here has a ship to get it with. */
  const lost = () => here.afoot && !drives && !comes && leg(story()) === 'drive' && offset() > 70

  return {
    things,
    /** Whoever has come without a rocket, in the middle of it, begins here. */
    start: () => (leg(story()) ? ARRIVE : null),
    /** Where there is something to do about it. */
    marks(): Strip['marks'] {
      const [now, color] = [leg(story()), '#ffd45c']
      const its = { at: [rover.o.position.x, rover.o.position.z] as [number, number], name: 'The rover', color, least: 14 }
      if (now === 'take') return [its]
      if (now === 'drive') return [{ at: [SHIP.x, SHIP.z], name: 'The ship', color, least: 60 }, ...(drives ? [] : [{ ...its, color: '#ff8f45' }])]
      return owes(story()) ? [drives ? { at: [BASE.x, BASE.z], name: BASE_NAME.title, color, least: 40 } : its] : []
    },
    /** What stands over the hint: who is talking, or where one is. */
    says(): { title: string; say: string } | null {
      const l = radio?.now()
      if (l) return { title: l.who, say: `“${l.say}”` }
      if (said) return { title: CREW[said.who].name, say: `“${said.say}”` }
      const now = leg(story())
      return hypot(here.x - BASE.x, here.z - BASE.z) < BASE.level * 2 ? BASE_NAME : now === 'drive' ? { title: 'Somewhere on the moon', say: `${((hypot(here.x - SHIP.x, here.z - SHIP.z) - FOUND * 0.5) / 5280).toFixed(1)} miles to go, says Tilda. As the crow flies, if there were any` } : null
    },
    hint(): string | null {
      if (near?.kind === 'crew') return 'E: talk'
      if (near?.kind === 'rover') return leg(story()) === 'take' ? 'E: borrow the rover. The key is in it' : owes(story()) ? 'E: drive the rover. There is a ticket on it' : 'E: drive the rover'
      if (near?.kind === 'coffee') return 'E: have a coffee'
      if (near?.kind === 'tent') return 'E: look into the tent'
      if (near?.kind === 'flag') return 'E: look at the flag'
      return lost() ? 'U: the rover comes to you' : null
    },
    use(): boolean {
      if (!near || near.kind === 'rover') return false
      if (near.kind === 'crew') { const { who } = near; const c = CREW[who.i]; said = null; pause = 6; sound.mumble(false); speak(c.name, [c.lines[who.said++ % c.lines.length]]); return true }
      sound.click()
      note(near.kind === 'coffee' ? COFFEES[cups++ % COFFEES.length] : near.kind === 'tent' ? TENT : FLAGS, 'space')
      return true
    },
    /** Has it come to whoever has lost it. False when there is no need of that. */
    call(yaw: number): boolean {
      if (!lost()) return false
      const p = rover.o.position
      const [bx, bz] = [here.x + sin(yaw) * 90, here.z + cos(yaw) * 90]
      if (offset() > 140) stand(bx, bz, yaw)
      const from = new T.Vector2(p.x, p.z)
      const to = new T.Vector2(here.x + cos(yaw) * 11, here.z - sin(yaw) * 11)
      comes = { from, to, far: max(1, from.distanceTo(to)), gone: 0 }
      note('It comes by itself. That must be in the manual', 'space')
      return true
    },
    /** Somebody sits down in something. */
    boards(o: T.Object3D) {
      if (o !== rover.o) return
      ;[comes, drives, away] = [null, true, hypot(o.position.x - BASE.x, o.position.z - BASE.z) > HOME * 3]
      sound.click(); sound.tock(0.8)
      if (leg(story()) === 'take') did('rover:take')
      if (leg(story()) === 'drive') radio = back || !radio ? newRadio(ON_THE_WAY) : radio, (back = false)
      else if (owes(story()) && share(o.position.x, o.position.z) > 0.5) radio = back && radio ? radio : newRadio(BACK), (back = true)
      Object.assign(was, { x: o.position.x, z: o.position.z, yaw: o.rotation.y })
    },
    tick(me: { x: number; z: number }, seconds: number, afoot: boolean, /** How fast somebody drives it, or null. */ speed: number | null, gas: number, halt: boolean) {
      here = { x: me.x, z: me.z, afoot }
      const s = story()
      if (!placed) {
        placed = true
        const where = seated ? 'base' : roverAt(s)
        if (where === 'ship') stand(WAITS.x, WAITS.z, WAITS.yaw)
        else if (where === 'here' && hypot(me.x - BASE.x, me.z - BASE.z) > BASE.level * 1.5) stand(me.x + 11, me.z, HEADING)
      }
      time += seconds
      const p = rover.o.position
      for (const d of halt ? [] : arrives(s, me.x, me.z)) { if (d === 'land:base' && leg(story()) !== 'land') continue; did(d) }
      if (drives && speed === null) { drives = false; sound.tick({ driving: false, speed: 0, gas: 0, slide: 0, indoors: true, night: false, wild: false, traffic: null, deep: 1.7, rain: 0, jet: 0, paused: false }) }
      if (drives) sound.tick({ driving: !halt, speed: speed!, gas: halt ? 0 : abs(gas), slide: 0, indoors: true, night: false, wild: false, traffic: null, deep: 1.7, rain: 0, jet: 0, paused: halt })
      // ---------- it comes by itself ----------
      if (comes) {
        comes.gone += 38 * seconds
        const k = min(1, comes.gone / comes.far)
        const [x, z] = [comes.from.x + (comes.to.x - comes.from.x) * k, comes.from.y + (comes.to.y - comes.from.y) * k]
        stand(x, z, atan2(comes.from.x - comes.to.x, comes.from.y - comes.to.y))
        if (k === 1) comes = null
      }
      // ---------- wheels, and what they throw up ----------
      const yaw = rover.o.rotation.y
      const [dx, dz] = [p.x - was.x, p.z - was.z]
      const far = -(dx * sin(yaw) + dz * cos(yaw))
      if (hypot(dx, dz) < 20) rover.roll(far, atan2(sin(yaw - was.yaw), cos(yaw - was.yaw)), seconds)
      Object.assign(was, { x: p.x, z: p.z, yaw })
      Object.assign(car, { x: p.x, z: p.z })
      rover.slip.visible = owes(s)
      const pace = seconds > 0 ? abs(far) / seconds : 0
      const down = p.y - land.height(p.x, p.z) < 1.2
      if (pace > 9 && pace < 90 && down && (spill += seconds * pace * 1.1) > 1) {
        spill = 0
        for (const x of [-3.05, 3.05]) {
          const q = puffs[(next = (next + 1) % PUFFS)]
          const [a, e] = [Math.random() - 0.5, 0.45 + Math.random()]
          Object.assign(q, { x: p.x + cos(yaw) * x + sin(yaw) * 4.6, z: p.z - sin(yaw) * x + cos(yaw) * 4.6, vx: sin(yaw) * pace * 0.22 * e + cos(yaw) * a * 9, vz: cos(yaw) * pace * 0.22 * e - sin(yaw) * a * 9, vy: (3 + pace * 0.09) * e, left: 1, r: 0.13 + ((next * 5) % 7) * 0.035 })
          q.y = land.height(q.x, q.z) + 0.3
        }
      }
      for (const [i, q] of puffs.entries()) {
        // nothing holds it up here, so it comes down in a clean curve
        if (q.left > 0) { q.vy -= 5.3 * seconds; q.x += q.vx * seconds; q.y += q.vy * seconds; q.z += q.vz * seconds; if (q.vy < 0 && q.y < land.height(q.x, q.z)) q.left = 0 }
        const r = q.left > 0 ? q.r : 0
        dust.setMatrixAt(i, m4.makeScale(r, r * 0.8, r).setPosition(q.x, q.y, q.z))
      }
      dust.instanceMatrix.needsUpdate = true
      dust.visible = puffs.some((q) => q.left > 0)
      // ---------- the radio ----------
      const k = share(me.x, me.z)
      if (radio && !halt) { if (radio.tick(back ? 1 - k : k, drives ? seconds : seconds * 0.5)) sound.mumble(false) }
      // there is somebody else to listen to at the ship
      if (radio && !back && !leg(story()) && !radio.now()) radio = null
      // ---------- and it is back ----------
      const off = hypot(p.x - BASE.x, p.z - BASE.z)
      if (drives && off > HOME * 3) away = true
      if (drives && away && off < HOME && abs(speed!) < 16 && owes(s)) {
        away = false
        radio = null
        keep('They are happy to see it. Nobody asks. Somebody hands you a coffee')
        did('valet')
        sound.chime(false)
        speak(CREW[0].name, RETURNED)
      }
      // ---------- the crew ----------
      const close = hypot(me.x - BASE.x, me.z - BASE.z)
      camp.visible = close < SEEN
      // until one has climbed out they are all still in the cabin
      if (!halt) out = true
      for (const f of folk) f.p.root.visible = out
      near = null
      if (close > 420) { said = null; return }
      if (said && (said.left -= seconds) < 0) said = null, (pause = 1.1)
      const hears = !halt && close < 130 && !radio?.now()
      if (!said && hears && (pause -= seconds) < 0) { const [who, say] = ARGUE[argued++ % ARGUE.length]; said = { who, say, left: 1.6 + say.length / 17 }; pause = 1.1; if (argued % ARGUE.length === 0) pause = 14; sound.mumble(false) }
      for (const f of folk) {
        const d = hypot(f.x - me.x, f.z - me.z)
        // whoever comes close is looked at
        const to = afoot && d < 11 ? atan2(f.x - me.x, f.z - me.z) : f.home
        f.p.root.rotation.y += atan2(sin(to - f.p.root.rotation.y), cos(to - f.p.root.rotation.y)) * (1 - Math.exp(-5 * seconds))
        f.p.stride(seconds, 0, true)
        f.p.talk(said?.who === f.i)
      }
      if (!afoot) return
      const spots = [
        ...folk.map((who) => ({ d: hypot(who.x - me.x, who.z - me.z), r: 6.5, is: { kind: 'crew' as const, who } })),
        { d: hypot(BASE.x + STANDS.coffee.x - me.x, BASE.z + STANDS.coffee.z - me.z), r: 7, is: { kind: 'coffee' as const } }, { d: hypot(BASE.x + STANDS.flag.x - me.x, BASE.z + STANDS.flag.z - me.z), r: 5, is: { kind: 'flag' as const } },
        ...STANDS.tents.map((t) => ({ d: hypot(BASE.x + t.x - me.x, BASE.z + t.z - me.z), r: 14, is: { kind: 'tent' as const } })),
      ].filter((o) => o.d < o.r).sort((a, b) => a.d - b.d)
      near = spots[0]?.is ?? null
      if (offset() < 13 && (!spots[0] || offset() < spots[0].d + 4)) near = { kind: 'rover' }
    },
    dispose() { for (const f of folk) f.p.dispose(); root.removeFromParent(); dust.dispose(); scrap(root) },
  }
}
export type Base = NonNullable<ReturnType<typeof startBase>>
