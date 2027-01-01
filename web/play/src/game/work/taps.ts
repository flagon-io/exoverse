/**
 * The three thin spots around a home, what one finds behind their doors. What the lines bring comes out in the
 * lab (labring.ts). The wet one and the hot one stand where the server puts them, the same for everybody; the loud one is under one's own sidewalk. What somebody has
 * built there is seen by nobody else. The frame of each is x to the right and z to whoever stands in front of it.
 */
import * as T from 'three'
import type { Worn } from '@/rules/base/answers'
import { covers, lacking, tellLoad } from '@/rules/things/goods'
import { rect, turned } from '@/rules/home/house'
import { parts } from '@/rules/home/furniture'
import type { Item } from '@/rules/home/layout'
import { aside } from '@/rules/home/placing'
import type { Point } from '@/rules/home/plan'
import { BREAKERS, GREEN, HOLD, HURRY, inGreen, type Puzzle, puzzleOf, type Said, solved, STRANDS, touch, wait } from '@/rules/story/puzzles'
import { past, wants } from '@/rules/story/story'
import { nextLevel, TAPS, THIN, type Thin } from '@/rules/story/taps'
import { addGround, dropLot, moveLot, support } from '@/rules/play/walk'
import { type Eyes, frontOf, homeSpot, stuffOf } from '@/scene/homes/around'
import { blackout, daylight } from '@/scene/light/daylight'
import { note } from '@/state/game'
import { lift, still } from '@/scene/earth/land'
import { call } from '@/state/live'
import type { startMail } from './mail'
import type { Neighborhood, Pad } from '@/scene/earth/neighborhood'
import type { Solid } from '@/engine/paint/solid'
import type { startSound } from '@/engine/sound/sound'
import { deed, did, story } from '@/state/story'
import { load, save } from '@/engine/base/storage'
import { bar, scrap, thing } from '@/scene/space/surface'
import { board } from '@/game/places/towns'

type V = [number, number, number]
/** The one at home, which is another one for everybody, needs no number of its own. */
const OWN = '000000000000'
const SEEN = 900
/** How wide and deep the ground under a cabinet is that has to be level. */
const [WIDE, DEEP] = [12, 7]
/** The front of what is worked on, where it begins and ends, and how high it is. */
const FRONT = 0.14
const SHOP: Record<Thin, { half: number; low: number; high: number }> = { loud: { half: 1.75, low: 2.5, high: 5.35 }, wet: { half: 2.3, low: 1.1, high: 6.5 }, hot: { half: 2.3, low: 1.1, high: 6.5 } }
const STRAND = ['#ff5a4a', '#ffc93d', '#5dff8f', '#4fc3ff', '#e08bff']
const HUE: Record<Thin, string> = { loud: '#ffb04d', wet: '#6dffb0', hot: '#8fd8ff' }
const SAYS: Record<Thin, string> = { loud: 'A cover in the sidewalk', wet: 'A pump, says the sign', hot: 'A gray box that hums' }
const paint = (c: string) => new T.Color(c)
const flat = (c: string, more: T.MeshBasicMaterialParameters = {}) => still(new T.MeshBasicMaterial({ color: c, ...more }))
const box = (s: Solid, x: [number, number], y: [number, number], z: [number, number], c: string, bare = false) => s.part({ form: 'box', x, y, z, tone: 0, bare }, 0, 0, 0, 0, paint(c))
const disc = (s: Solid, x: number, y: number, z: number, r: number, thick: number, c: string, n = 20) => s.add(new T.CylinderGeometry(r, r, thick, n).rotateX(Math.PI / 2).translate(x, y, z), paint(c), 40)
const at = <O extends T.Object3D>(o: O, x: number, y: number, z: number) => (o.position.set(x, y, z), o)

// ---------- what they look like from outside ----------
function cabinet(s: Solid, kind: 'wet' | 'hot') {
  const [skin, trim, dark] = kind === 'wet' ? ['#4f9a94', '#3b7772', '#1d2b30'] : ['#8c9590', '#6d7672', '#22262b']
  s.prism(rect(-3.6, -3.2, 7.2, 4), 0, 0.3, paint('#c9c5ba'))
  // a box without a front
  s.prism(rect(-2.9, -2.8, 5.8, 0.2), 0.3, 6.9, paint(skin))
  for (const k of [-1, 1]) s.prism(rect(k > 0 ? 2.45 : -2.9, -2.6, 0.45, 2.9), 0.3, 6.9, paint(skin))
  s.prism(rect(-2.45, -2.6, 4.9, 2.9), 0.3, 0.95, paint(trim))
  s.prism(rect(-3.1, -3, 6.2, 3.5), 6.9, 7.2, paint(trim))
  s.prism(rect(-2.45, -0.3, 4.9, 0.2), 0.95, 6.9, paint(dark))
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) s.prism(rect(k > 0 ? 2.9 : -3.05, -2.4, 0.15, 1.9), 1.3 + i * 0.5, 1.5 + i * 0.5, paint(trim))
  if (kind === 'wet') {
    // what goes in on one side doesn't have to come out on the other
    for (const [k, c] of [[-1, '#3f7fb0'], [1, '#58b56a']] as const) {
      const way: V[] = [[k * 4.4, 0, -1.4], [k * 4.4, 3.4, -1.4], [k * 4, 4, -1.4], [k * 2.8, 4, -1.4]]
      way.slice(1).forEach((b, i) => bar(s, way[i], b, 0.7, paint(c)))
      for (const y of [0.35, 2.6]) s.add(new T.CylinderGeometry(0.52, 0.52, 0.24, 14).translate(k * 4.4, y, -1.4), paint(trim), 40)
    }
  } else {
    for (const x of [-1.7, 0, 1.7]) {
      for (let i = 0; i < 4; i++) s.add(new T.CylinderGeometry(0.2 + (i % 2 ? 0 : 0.16), 0.2 + (i % 2 ? 0 : 0.16), 0.24, 14).translate(x, 7.32 + i * 0.24, -1.8), paint('#8a4b32'), 40)
      s.add(new T.SphereGeometry(0.16, 10, 8).translate(x, 8.25, -1.8), paint('#c9d0d4'), 90)
    }
    bar(s, [-1.7, 8.25, -1.8], [0, 8.25, -1.8], 0.07, paint('#2b2f36'))
    bar(s, [0, 8.25, -1.8], [1.7, 8.25, -1.8], 0.07, paint('#2b2f36'))
  }
}
/** One half of the door, with its hinge at the origin. */
function leaf(s: Solid, kind: 'wet' | 'hot', side: number) {
  const [skin, trim] = kind === 'wet' ? ['#5aa8a1', '#3b7772'] : ['#99a29d', '#6d7672']
  const x = (a: number, b: number): [number, number] => (side < 0 ? [a, b] : [-b, -a])
  box(s, x(0, 2.42), [1, 6.85], [0, 0.12], skin)
  for (let i = 0; i < 3; i++) box(s, x(0.35, 2.05), [1.4 + i * 0.28, 1.5 + i * 0.28], [0.12, 0.15], trim, true)
  if (side > 0) { disc(s, -2.2, 3.7, 0.16, 0.15, 0.1, '#c7ccd1', 5); box(s, [-2.32, -2.08], [3.95, 4.25], [0.12, 0.2], '#22262b') }
  for (const y of [1.6, 6.1]) box(s, x(-0.04, 0.2), [y, y + 0.4], [0.1, 0.19], trim)
}
/** The cover of a vault, for a street that has none yet: the one that a plan can have, with its orange mark. */
const vault = (s: Solid) => { for (const p of parts('fibervault', 3.2, 0.16, 2.2)) s.part(p, 0, 0, 0, 0, paint(p.tone as string)) }
/** What comes up out of it: a board on two posts, which begins at the origin and stands as high as it will. */
function riser(s: Solid) {
  const { half, low, high } = SHOP.loud
  for (const k of [-1, 1]) bar(s, [k * 1.2, 0, -0.12], [k * 1.2, low + 0.1, -0.12], 0.16, paint('#aab3bc'))
  box(s, [-half - 0.08, half + 0.08], [low - 0.08, high + 0.08], [-0.24, 0.06], '#59626d')
  box(s, [-half + 0.06, half - 0.06], [low + 0.06, high - 0.06], [0.06, 0.09], '#1d2329', true)
}

// ---------- what is worked on ----------
const row = (i: number) => 4.98 - i * 0.52
const VALVE_AT: Point[] = [-1.45, 0, 1.45].map((x) => [x, 2.1])
const BREAKER_AT: Point[] = Array.from({ length: BREAKERS }, (_, i) => [-1.76 + i * 0.88, 2.5])
/** Where a finger can go, by the numbers that the puzzles know. */
const partsOf = (kind: Thin): Point[] => (kind === 'wet' ? VALVE_AT : kind === 'hot' ? BREAKER_AT : [...Array(STRANDS * 2).keys()].map((i): Point => [i < STRANDS ? -0.78 : 1.12, row(i % STRANDS)]))
const REACH: Record<Thin, number> = { loud: 0.36, wet: 0.72, hot: 0.55 }
const angle = (v: number) => Math.PI * (1.2 - 1.4 * v)
const DIAL: V = [0, 3.95, FRONT + 0.03]

type Works = { root: T.Group; show: (p: Puzzle, eyes: Point | null, aim: number, seconds: number) => void }
const SPOT = new T.CircleGeometry(1, 18)
/** A lamp that is on or not. */
function lamps(root: T.Group, spots: Point[], r: number, on: string, off: string) {
  const [lit, dark] = [flat(on), flat(off)]
  const all = spots.map(([x, y]) => at(new T.Mesh(SPOT.clone().scale(r, r, 1), dark), x, y, FRONT + 0.05))
  root.add(...all)
  // both have to go with the scene, whichever is in use then
  const keep = new T.Mesh(SPOT.clone(), [lit, dark])
  keep.visible = false
  root.add(keep)
  return (n: (i: number) => boolean) => all.forEach((m, i) => (m.material = n(i) ? lit : dark))
}
function strandsOf(p: Puzzle & { kind: 'loud' }): Works {
  const root = new T.Group()
  root.add(thing((s) => p.left.forEach((c, i) => {
    box(s, [-1.66, -1.4], [row(i) - 0.13, row(i) + 0.13], [0.08, 0.3], '#59626d')
    disc(s, 1.12, row(p.right.indexOf(c)), 0.14, 0.2, 0.12, STRAND[c])
    disc(s, 1.12, row(p.right.indexOf(c)), 0.2, 0.11, 0.05, '#0f1215')
  })))
  const skins = p.left.map((_, c) => flat(STRAND[c]))
  const plugs = p.left.map(() => thing((s) => { box(s, [-0.02, 0.26], [-0.1, 0.1], [-0.1, 0.1], '#e9e6dc'); box(s, [0.26, 0.36], [-0.06, 0.06], [-0.06, 0.06], '#c9a24a') }))
  const cords = p.left.map((_, c) => new T.Mesh(new T.BufferGeometry(), skins[c]))
  root.add(...plugs, ...cords)
  // the one who is on the phone, in their own words
  const talk = board('blah blah blah', 0.26, '#22262b', '#fff6e2', true)
  root.add(talk)
  const was: string[] = []
  let time = 0
  return { root, show(q, eyes, _, seconds) {
    if (q.kind !== 'loud') return
    time += seconds
    q.left.forEach((c, i) => {
      const y = row(i)
      const chatty = c === q.talks && !q.open
      const to: V = q.done.includes(c) ? [0.86, row(q.right.indexOf(c)), 0.24] : q.held === c && eyes ? [Math.max(-1, Math.min(0.86, eyes[0] - 0.3)), Math.max(2.6, Math.min(5.3, eyes[1])), 0.42] : [-0.96, y - 0.05 + (chatty ? Math.sin(time * 19) * 0.018 : 0), 0.26]
      const name = to.map((n) => n.toFixed(2)).join()
      if (was[i] === name) return
      was[i] = name
      plugs[c].position.set(...to)
      const way = new T.CatmullRomCurve3([new T.Vector3(-1.4, y, 0.2), new T.Vector3(-1.2, y - 0.02, 0.26), new T.Vector3((to[0] - 1.2) / 2, (y + to[1]) / 2 - 0.12, 0.32), new T.Vector3(...to)])
      cords[c].geometry.dispose()
      cords[c].geometry = new T.TubeGeometry(way, 14, 0.05, 6)
    })
    talk.visible = !q.open && Math.sin(time * 0.9) > -0.3
    talk.position.set(-0.1, row(q.left.indexOf(q.talks)) + 0.24 + Math.sin(time * 2.4) * 0.02, 0.5)
  } }
}
function pumpOf(p: Puzzle & { kind: 'wet' }): Works {
  const root = new T.Group()
  const tube = 5.72
  root.add(thing((s) => {
    disc(s, DIAL[0], DIAL[1], FRONT - 0.04, 1.02, 0.12, '#c9a24a', 28)
    disc(s, DIAL[0], DIAL[1], FRONT + 0.01, 0.92, 0.04, '#fbf6e6', 28)
    for (const k of [-1, 1]) disc(s, k * 2.12, tube, 0.1, 0.36, 0.36, '#8d949c')
    for (const [x, y] of VALVE_AT) { bar(s, [x, y, -0.1], [x, y, 0.2], 0.2, paint('#aab3bc')); bar(s, [x, y + 0.2, 0], [x, 2.95, 0], 0.18, paint('#58b56a')) }
    bar(s, [-1.45, 2.95, 0], [1.45, 2.95, 0], 0.18, paint('#58b56a'))
  }))
  // its scale: where it should be is green, and nobody has written down why
  const arc = (from: number, to: number, r0: number, r1: number, c: string, z: number) => at(new T.Mesh(new T.RingGeometry(r0, r1, 24, 1, angle(to), angle(from) - angle(to)), flat(c)), DIAL[0], DIAL[1], z)
  root.add(arc(0, 1, 0.7, 0.8, '#d9d2bd', FRONT + 0.035), arc(Math.max(0, p.green - GREEN), Math.min(1, p.green + GREEN), 0.56, 0.86, '#3fbf4e', FRONT + 0.04))
  const needle = at(new T.Group().add(thing((s) => { box(s, [-0.16, 0.78], [-0.035, 0.035], [0, 0.03], '#d23b2a'); disc(s, 0, 0, 0.03, 0.1, 0.06, '#33363f', 12) })), DIAL[0], DIAL[1], FRONT + 0.05)
  const wheels = VALVE_AT.map(([x, y]) => at(thing((s) => {
    s.add(new T.TorusGeometry(0.5, 0.075, 8, 22), paint('#d9503c'), 60)
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; bar(s, [0, 0, 0], [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0], 0.09, paint('#d9503c')) }
    s.add(new T.SphereGeometry(0.12, 10, 8).translate(0, 0.5, 0.05), paint('#fff6e2'), 90)
  }), x, y, 0.26))
  const glass = at(new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 4.1, 16, 1, true).rotateZ(Math.PI / 2), flat('#bff5dd', { transparent: true, opacity: 0.22, depthWrite: false })), 0, tube, 0.14)
  const wet = at(new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 4.1, 14).rotateZ(Math.PI / 2), flat('#39d98a', { transparent: true, opacity: 0.55, depthWrite: false })), 0, tube, 0.14)
  // whatever it is, it is in no hurry
  const beast = thing((s) => {
    s.add(new T.SphereGeometry(0.17, 12, 9).scale(1.5, 1, 1), paint('#24443c'), 90)
    for (const [k, r] of [[1, 0.1], [2, 0.07], [3, 0.045]] as const) s.add(new T.SphereGeometry(r, 8, 6).translate(-0.2 - k * 0.14, 0, 0), paint('#24443c'), 90)
    s.add(new T.SphereGeometry(0.075, 8, 6).translate(0.13, 0.05, 0.13), paint('#fff6e2'), 90)
    s.add(new T.SphereGeometry(0.035, 8, 6).translate(0.15, 0.05, 0.2), paint('#14161a'), 90)
  })
  beast.visible = false
  // flat against the glass, or one would only see the water
  beast.scale.z = 0.4
  root.add(needle, ...wheels, wet, beast, glass)
  const hold = lamps(root, Array.from({ length: 6 }, (_, i) => [-0.6 + i * 0.24, 5.17]), 0.075, '#7dff62', '#2a3b30')
  const turn = [0, 0, 0]
  let [time, swims] = [0, -1]
  return { root, show(q, _, __, seconds) {
    if (q.kind !== 'wet') return
    time += seconds
    needle.rotation.z = angle(q.needle) + (q.open ? 0 : Math.sin(time * 31) * 0.012)
    wheels.forEach((w, i) => { const to = q.set[i]; turn[i] += (to + (to < turn[i] - 0.5 ? 4 : 0) - turn[i]) * (1 - Math.exp(-9 * seconds)); if (turn[i] > 3.98) turn[i] -= 4; w.rotation.z = (-turn[i] * Math.PI) / 2 })
    hold((i) => q.open || q.held > ((i + 1) / 6) * HOLD - 0.2)
    if (q.swum && !q.open && swims < 0) swims = 0
    if (swims >= 0 && swims < 1) swims = Math.min(1, swims + seconds / 3.2)
    beast.visible = swims > 0 && swims < 1
    beast.position.set(-2 + swims * 4, tube + Math.sin(time * 5) * 0.05, 0.5)
  } }
}
function breakersOf(): Works {
  const root = new T.Group()
  root.add(thing((s) => {
    for (const [x, y] of BREAKER_AT) {
      box(s, [x - 0.3, x + 0.3], [y - 0.62, y + 0.62], [-0.1, 0.12], '#3a414a')
      box(s, [x - 0.07, x + 0.07], [y - 0.48, y + 0.48], [0.12, 0.125], '#0f1215', true)
      box(s, [x - 0.2, x + 0.2], [3.45, 5.55], [-0.1, 0.1], '#2b3037')
    }
    box(s, [-2.06, 2.06], [5.9, 6.12], [-0.1, 0.12], '#2b3037')
  }))
  const grips = BREAKER_AT.map(([x, y]) => at(thing((s) => { box(s, [-0.2, 0.2], [-0.13, 0.13], [0, 0.34], '#e0543c'); box(s, [-0.2, 0.2], [-0.02, 0.02], [0.34, 0.345], '#fff6e2', true) }), x, y, FRONT))
  const hum = lamps(root, BREAKER_AT.flatMap(([x]) => Array.from({ length: 5 }, (_, k): Point => [x, 3.66 + k * 0.42])), 0.13, '#ffc93d', '#4a4436')
  const time = at(new T.Mesh(new T.PlaneGeometry(4, 0.13).translate(2, 0, 0), flat('#ff6a4a')), -2, 6.01, FRONT + 0.02)
  root.add(...grips, time)
  let t = 0
  return { root, show(q, _, __, seconds) {
    if (q.kind !== 'hot') return
    t += seconds
    grips.forEach((g, i) => { g.position.y += (BREAKER_AT[i][1] + (q.down[i] ? -0.34 : 0.34) - g.position.y) * (1 - Math.exp(-16 * seconds)); g.position.x = BREAKER_AT[i][0] + (q.down[i] ? 0 : Math.sin(t * 70 + i) * q.hum[i] * 0.0025) })
    // the topmost lamp of each is not quite sure
    hum((n) => { const [i, k] = [Math.floor(n / 5), n % 5]; return k < q.hum[i] - 1 || (k === q.hum[i] - 1 && Math.sin(t * 17 + i * 2) > -0.93) })
    time.scale.x = Math.max(0.001, q.open || !q.down.some(Boolean) ? 0.001 : q.left / HURRY)
  } }
}
const worksOf = (p: Puzzle): Works => (p.kind === 'loud' ? strandsOf(p) : p.kind === 'wet' ? pumpOf(p) : breakersOf())

/** A tap: a coil of brass around nothing at all, with one more turn for every level. */
function coil(kind: Thin, level: number) {
  const o = thing((s) => {
    s.add(new T.CylinderGeometry(0.42, 0.56, 0.3, 16).translate(0, 0.15, 0), paint('#59626d'), 40)
    for (const k of [-1, 1]) bar(s, [k * 0.44, 0.25, 0], [k * 0.44, 0.62 + level * 0.32, 0], 0.09, paint('#8a6a2a'))
    for (let i = 0; i < level; i++) s.add(new T.TorusGeometry(0.44, 0.085, 8, 24).rotateX(Math.PI / 2).translate(0, 0.62 + i * 0.32, 0), paint('#e0ab45'), 60)
  })
  const drop = new T.Mesh(new T.SphereGeometry(0.17, 14, 10), flat(HUE[kind]))
  o.add(drop)
  return { root: o, tick(time: number) { const k = (time * 0.55) % 1; drop.position.y = 0.45 + k * (0.35 + level * 0.34); drop.scale.setScalar(Math.sin(k * Math.PI) * 0.9 + 0.12) } }
}

// ---------- all of them ----------
type Site = { id: string; kind: Thin; spot: Point; turn: number; at?: Worn['at']; next: string; root: T.Group; doors: T.Object3D[]; up: T.Object3D | null; lid: T.Object3D | null; works: Works; puzzle: Puzzle; wide: number; open: boolean; tap: { o: ReturnType<typeof coil>; level: number } | null }
const DONE = 'house:thin'
export type Taps = ReturnType<typeof startTaps>

export function startTaps(scene: T.Object3D, hood: Neighborhood, items: Item[], sound: ReturnType<typeof startSound>, mail: ReturnType<typeof startMail>, tellPads: (pads: Pad[]) => void) {
  const root = new T.Group()
  scene.add(root)
  const sites = new Map<string, Site>()
  /** The ones that somebody has worked out already, so that they can go and get what is missing. */
  const through = new Set(load<string[]>(DONE, localStorage) ?? [])
  let [asked, gone, time, look] = ['', false, 0, 0]
  let aim: { site: Site; part: number } | null = null

  const knows = () => story().kit.includes('cutter') && (story().ideas.includes('spots') || past(story(), 'pages'))
  /** Whether it is the turn of one of a kind, or was already. */
  const due = (k: Thin) => !!story().taps[k] || past(story(), k) || wants(story(), `thin:${k}`) || wants(story(), `tap:${k}`)
  const mine = (s: Site) => story().taps[s.kind]?.spot === s.id
  const ready = (kind: Thin, id: string) => (story().taps[kind]?.spot === id || through.has(kind + id) ? solved(kind, id) : puzzleOf(kind, id))

  function build(kind: Thin, id: string, turn: number, more: Partial<Site>): Site {
    const o = new T.Group()
    const puzzle = ready(kind, id)
    const works = worksOf(puzzle)
    const s: Site = { id, kind, spot: [NaN, NaN], turn, next: '', root: o, doors: [], up: null, lid: null, works, puzzle, wide: 0, open: false, tap: null, ...more }
    if (kind === 'loud') {
      s.up = new T.Group().add(thing(riser), works.root)
      // the hole it comes out of
      const hole = thing((k) => { box(k, [-1.55, 1.55], [0.17, 0.18], [-1.05, 1.05], '#101317'); for (const i of [-1, 1]) box(k, i < 0 ? [-1.66, -1.58] : [1.58, 1.66], [0.17, 1.7], [-1.05, 1.05], '#6a6e74') })
      s.doors = [hole]
      o.add(s.up, hole)
    } else {
      o.add(thing((k) => cabinet(k, kind)), works.root)
      s.doors = [-1, 1].map((k) => at(thing((l) => leaf(l, kind, k)), k * 2.5, 0, 0.32))
      const [ink, under] = kind === 'wet' ? ['#1d4a48', '#d8efe9'] : ['#22262b', '#ffc93d']
      ;(kind === 'wet' ? ['WATER. MOSTLY'] : ['HIGH VOLTAGE', 'LOW PATIENCE']).forEach((t, i) => s.doors[i].add(at(board(t, 0.42, ink, under), i ? -1.2 : 1.2, 5.2, 0.15)))
      o.add(...s.doors)
      addGround(`thin ${id}`, [{ kind: 'wall', outline: rect(-3, -2.9, 6, 3.3), low: 0, high: 7.2 }, ...(kind === 'wet' ? [-1, 1].map((k) => ({ kind: 'wall' as const, outline: rect(k * 4.4 - 0.4, -1.8, 0.8, 0.8), low: 0, high: 4.3 })) : [])], { x: 0, z: 0, turn })
    }
    o.traverse((c) => { if (c instanceof T.Mesh && c.material instanceof T.MeshLambertMaterial) c.castShadow = c.receiveShadow = true })
    root.add(o)
    sites.set(kind + id, s)
    place(s)
    return s
  }
  function place(s: Site) {
    s.root.rotation.y = (-s.turn * Math.PI) / 180
    if (!Number.isNaN(s.spot[0])) s.root.position.set(s.spot[0], lift(...s.spot) + (s.kind === 'loud' ? Math.max(0, support(...s.spot, 1.5)) : 0), s.spot[1])
  }
  function drop(s: Site) {
    scrap(s.root)
    dropLot(`thin ${s.id}`)
    sites.delete(s.kind + s.id)
    if (aim?.site === s) aim = null
  }
  function fetchThem(name: string, e: number, s: number) {
    asked = name
    call<Worn[]>('GET', `/api/world/thin?e=${e}&s=${s}`).then((all) => {
      if (gone || asked !== name) return
      for (const o of [...sites.values()]) if (o.kind !== 'loud' && !all.some((w) => w.id === o.id)) drop(o)
      for (const w of all) if (!sites.has(w.kind + w.id)) build(w.kind, w.id, w.turn, { at: w.at, next: w.next })
      tellPads(all.map((w) => ({ at: w.at, turn: w.turn, half: WIDE / 2, deep: DEEP / 2 })))
      // the map was busy, and there is more to it
      if (new Set(all.map((w) => w.kind)).size < 2) setTimeout(() => asked === name && (asked = ''), 30_000)
    }, (e: Error) => {
      console.warn('No thin spots:', e.message)
      setTimeout(() => asked === name && (asked = ''), 30_000)
    })
  }
  /** Where the internet comes into the street: at the cover in one's own sidewalk, or next to the mailbox where there is none. */
  function findOwn() {
    const own = stuffOf(hood, items).find((t) => t.kind === 'fibervault')
    const b = mail.box()
    const there = sites.get(`loud${OWN}`)
    // one that is in no plan only turns up once somebody knows what it is
    if (!own && !knows() && !due('loud')) return there && drop(there)
    const front = frontOf(hood)
    const free = (p: Point) => !hood.built(...p) && Math.abs(support(p[0], p[1], 1)) < 0.5
    const spot = own ?? (b && ([[4, 0.2], [-4, 0.2], [6, 0.2], [-6, 0.2]] as Point[]).map((p) => turned(b.x, b.z, b.turn, p)).filter(free).map(([x, z]) => ({ x, z, turn: b.turn }))[0]) ?? aside(front.at, front.turn, 2, b ? [{ ...b, y: 0 }] : [])
    if (!spot) return
    const s = there ?? build('loud', OWN, spot.turn, {})
    if (!own && !s.lid) s.root.add((s.lid = thing(vault)))
    if (s.lid) s.lid.visible = !own
    if (Math.hypot(s.spot[0] - spot.x, s.spot[1] - spot.z) < 0.05) return
    s.spot = [spot.x, spot.z]
    if (!s.open) s.turn = spot.turn
    place(s)
  }
  const inFront = (s: Site, eyes: Eyes): { eye: V; way: V } => {
    const [x, z] = turned(0, 0, -s.turn, [eyes.x - s.spot[0], eyes.z - s.spot[1]])
    const yaw = eyes.yaw + (s.turn * Math.PI) / 180
    return { eye: [x, eyes.y + lift(eyes.x, eyes.z) - s.root.position.y, z], way: [-Math.sin(yaw) * Math.cos(eyes.pitch), Math.sin(eyes.pitch), -Math.cos(yaw) * Math.cos(eyes.pitch)] }
  }
  function heard(s: Site, said: Said) {
    if (said === 'right') sound.click(), sound.tock(0.8)
    if (said === 'wait') sound.mumble(false), note('“Not me, please. I’m on the phone”', 'thin')
    if (said === 'swim') sound.splash(), note('Something swam past. It did not apologize', 'thin')
    if (said === 'wrong' || said === 'late') {
      sound.clang(9)
      if (s.kind === 'loud') note('A spark. That one belongs to somebody else', 'thin')
      else { sound.warp('drop'); blackout(20); note(said === 'late' ? 'Too slow. All of them jump back up, and the street goes dark' : 'That one was louder than another. The street goes dark, and somebody down there swears', 'thin') }
    }
    if (said === 'open') {
      through.add(s.kind + s.id)
      save(DONE, [...through].slice(-40), localStorage)
      sound.chime(true)
      note({ loud: '“Fine. I will call you back”', wet: 'It holds. Something hums, and is content', hot: 'All of them down. It is very quiet now' }[s.kind], 'thin')
    }
  }
  function build_(s: Site) {
    const next = nextLevel(story(), s.kind)
    const moves = !!story().taps[s.kind] && !mine(s)
    if (!moves && !next) return note('It can’t get any better than this', 'thin')
    const missing = moves ? {} : lacking(story().goods, next!.cost)
    if (!moves && !covers(story().goods, next!.cost)) return sound.tock(0.4), note(`Still missing in your pockets: ${tellLoad(missing)}`, 'thin')
    const first = !story().taps[s.kind]
    if (!deed({ do: 'tap', kind: s.kind, spot: s.id })) return note('Not now', 'thin')
    sound.clang(8)
    sound.warp('drop')
    note(moves ? 'Your line comes out here now' : first ? 'A tap on nothing at all. Something runs through it' : 'Better. It hums a little lower', 'thin')
  }
  const wide = (s: Site) => s.open && s.wide > 0.9
  function turnTo(s: Site, eyes: Eyes) {
    // it comes up with its face to whoever stands there
    const own = (Math.atan2(-(eyes.x - s.spot[0]), eyes.z - s.spot[1]) * 180) / Math.PI
    s.turn = s.turn + Math.round((own - s.turn) / 180) * 180
    place(s)
  }
  let last: Eyes | null = null
  return {
    where(): Point[] {
      const out: Point[] = []
      for (const k of THIN) {
        if (!wants(story(), `thin:${k}`) && !wants(story(), `tap:${k}`)) continue
        const all = [...sites.values()].filter((s) => s.kind === k && !Number.isNaN(s.spot[0]))
        const from = homeSpot(hood)
        const best = all.sort((a, b) => Math.hypot(a.spot[0] - from.x, a.spot[1] - from.z) - Math.hypot(b.spot[0] - from.x, b.spot[1] - from.z))[0]
        if (best) out.push(best.spot)
      }
      return out
    },
    near(x: number, z: number) {
      if (knows()) for (const s of sites.values()) if (s.kind !== 'loud' && Math.hypot(x - s.spot[0], z - s.spot[1]) < 14) return TAPS[s.kind].name
      return null
    },
    /** For whoever looks after it while this is being built. */
    state: () => ({ sites: [...sites.values()].map(({ id, kind, spot, turn, open, wide, puzzle, next }) => ({ id, kind, spot, turn, open, wide, puzzle, next })), aim: aim && [aim.site.kind, aim.part] }),
    hint(): { say: string; hint: string } | null {
      if (!aim) return null
      const { site: s, part } = aim
      if (!s.open) return !knows() ? { say: SAYS[s.kind], hint: 'bolts with five sides. Something in there hums' } : { say: TAPS[s.kind].name, hint: due(s.kind) ? 'E to cut it open' : 'it can wait. One after the other' }
      if (s.puzzle.open) {
        const [t, next] = [story().taps[s.kind], nextLevel(story(), s.kind)]
        if (t && !mine(s)) return { say: TAPS[s.kind].name, hint: 'E to have your line come out here instead' }
        return { say: t ? `Your tap, level ${t.level}` : 'Bare metal, and something behind it', hint: next ? `E to ${t ? 'make it better' : 'put a tap on it'}: ${tellLoad(next.cost)}` : 'as good as it gets' }
      }
      const p = s.puzzle
      if (part < 0) return { say: TAPS[s.kind].name, hint: TAPS[s.kind].say }
      if (p.kind === 'wet') return { say: `Valve ${part + 1}`, hint: 'E for a quarter turn. The needle belongs in the green' }
      if (p.kind === 'hot') return p.down[part] ? { say: `Breaker ${part + 1}`, hint: 'off' } : { say: `Breaker ${part + 1}`, hint: 'E to throw it. The quietest one goes first' }
      if (part < STRANDS) return { say: p.left[part] === p.talks && !p.open ? 'A strand that talks' : 'A strand', hint: p.done.includes(p.left[part]) ? 'where it belongs' : p.held === p.left[part] ? 'E to let go of it' : 'E to take it' }
      return { say: 'A socket', hint: p.held === null ? 'take a strand first' : 'E to plug it in' }
    },
    key(code: string): boolean {
      if (code !== 'KeyE') return false
      if (!aim) return false
      const { site: s, part } = aim
      if (!s.open) {
        if (!knows()) return sound.tock(0.5), note('Bolts with five sides. Somebody really wants this shut', 'thin'), true
        if (!due(s.kind)) return sound.tock(0.4), note('It hums along with another one. That one first', 'thin'), true
        if (s.kind === 'loud' && last) turnTo(s, last)
        s.open = true
        sound.clang(7)
        did(`thin:${s.kind}`)
        return true
      }
      if (!wide(s)) return true
      if (s.puzzle.open) return build_(s), true
      if (part < 0) return true
      const r = touch(s.puzzle, part)
      if (s.kind === 'wet') sound.door()
      else if (r.p !== s.puzzle && !r.said) sound.click()
      s.puzzle = r.p
      heard(s, r.said)
      return true
    },
    tick(eyes: Eyes, seconds: number, fetch: boolean) {
      time += seconds
      last = eyes
      if ((look -= seconds) < 0) {
        look = 0.8
        findOwn()
      }
      if (fetch && knows()) {
        const w = hood.where(eyes.x, eyes.z)
        const [e, s] = [w.e, w.s].map((n) => Math.round(n / 4) * 4)
        if (asked !== `${e} ${s}`) fetchThem(`${e} ${s}`, e, s)
      }
      const night = 1 + 1.3 * daylight().dark
      let best = 0.86
      const was = aim
      aim = null
      for (const s of sites.values()) {
        if (s.at) {
          const spot = hood.scene(s.at)
          if (spot[0] !== s.spot[0] || spot[1] !== s.spot[1]) { s.spot = spot; place(s); moveLot(`thin ${s.id}`, { x: spot[0], z: spot[1], turn: s.turn }) }
        }
        const far = Math.hypot(eyes.x - s.spot[0], eyes.z - s.spot[1])
        s.root.visible = far < SEEN
        if (!s.root.visible) { s.open = false; s.wide = 0; continue }
        // the hills arrive a little later than what stands on them
        if (s.kind !== 'loud') s.root.position.y = lift(...s.spot)
        const level = mine(s) ? story().taps[s.kind]!.level : 0
        if ((s.tap?.level ?? 0) !== level) {
          if (s.tap) scrap(s.tap.o.root)
          s.tap = level ? { level, o: coil(s.kind, level) } : null
          if (s.tap) s.root.add(s.tap.o.root)
        }
        if (far > 45 && s.open) {
          s.open = false
          s.puzzle = ready(s.kind, s.id)
          sound.door()
        }
        s.wide = Math.max(0, Math.min(1, s.wide + (s.open ? seconds / 0.8 : -seconds / 0.5)))
        const k = s.wide * s.wide * (3 - 2 * s.wide)
        if (s.up) {
          s.up.visible = s.doors[0].visible = s.wide > 0
          // it unfolds out of the street
          s.up.scale.y = Math.max(0.01, k)
          s.up.position.y = 0.15 * k
        } else s.doors.forEach((d, i) => (d.rotation.y = (i ? 1 : -1) * k * 1.95))
        s.works.root.visible = s.wide > 0
        if (s.tap) { s.tap.o.root.position.set(0, s.up ? 0.16 + k * (SHOP.loud.high + 0.05) : 7.2, s.up ? -0.1 * k : -0.9); s.tap.o.tick(time) }
        if (far > 60) continue
        s.root.traverse((c) => { if (c instanceof T.Mesh && c.material instanceof T.MeshLambertMaterial) c.material.color.setScalar(night) })
        let point: Point | null = null
        if (eyes.afoot && far < 12) {
          const { eye, way } = inFront(s, eyes)
          if (s.open) {
            const t = (FRONT + 0.1 - eye[2]) / way[2]
            const [x, y] = [eye[0] + way[0] * t, eye[1] + way[1] * t]
            const { half, low, high } = SHOP[s.kind]
            if (eye[2] > 0.4 && t > 0 && t < 9) {
              point = [x, y]
              if (Math.abs(x) < half + 0.3 && y > low - 0.3 && y < high + 0.4) {
                const near = partsOf(s.kind).map(([u, v], i) => [Math.hypot(u - x, v - y), i]).sort((a, b) => a[0] - b[0])[0]
                aim = { site: s, part: near[0] < REACH[s.kind] ? near[1] : -1 }
                best = 2
              }
            }
          } else {
            const d = [-eye[0], (s.kind === 'loud' ? 0.2 : 4) - eye[1], 0.3 - eye[2]]
            const l = Math.hypot(...d)
            const on = (d[0] * way[0] + d[1] * way[1] + d[2] * way[2]) / l
            if (l < 9 && on > best && (s.kind === 'loud' || eye[2] > 0.4)) [best, aim] = [on, { site: s, part: -1 }]
          }
        }
        if (s.wide > 0) {
          if (wide(s)) {
            const r = wait(s.puzzle, seconds)
            s.puzzle = r.p
            heard(s, r.said)
            if (s.puzzle.kind === 'wet' && inGreen(s.puzzle) && !s.puzzle.open && Math.floor(s.puzzle.held) !== Math.floor(s.puzzle.held - seconds)) sound.tock(0.3)
          }
          s.works.show(s.puzzle, point, aim?.site === s ? aim.part : -1, seconds)
        }
      }
      if (aim && was?.part !== aim.part && aim.part >= 0) sound.tock(0.05)
    },
    shift([x, z]: readonly [number, number]) {
      for (const s of sites.values()) { s.spot = [s.spot[0] - x, s.spot[1] - z]; place(s) }
    },
    dispose() {
      gone = true
      for (const s of [...sites.values()]) drop(s)
      root.removeFromParent()
    },
  }
}
