/**
 * The stops of the story on its way outward (rules/story/stops.ts): what stands there, who is there, and what comes of it when somebody does
 * something. One stop is run by itself, in its own frame; startStops puts those on the earth next to their landmark, and voyage.ts those
 * on other ground.
 */
import { load, save } from '@/engine/base/storage'
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { turned } from '@/rules/home/house'
import { countsAs, type Due, dueAt, faces, type Folk, inTime, offBy, onBeat, type Prop, type Question, seen, standing, type Stop, STOPS, sung, type Task, wrongBy } from '@/rules/story/stops'
import { knows, open, past, stepOf, wants } from '@/rules/story/story'
import { support } from '@/rules/play/walk'
import { type Alien, buildAlien, type Shape, SPECIES } from '@/scene/people/aliens'
import type { Eyes } from '@/scene/homes/around'
import { buildSet, HUNTED, lamplit } from '@/game/work/hunt'
import { wishes } from '@/engine/base/wishes'
import { hud, note, setHud } from '@/state/game'
import { lift } from '@/scene/earth/land'
import { swipe } from '@/game/places/launch/things'
import { pictured } from '@/scene/things/articles'
import { buildMarker } from '@/scene/things/marker'
import type { Monuments } from '@/scene/earth/monuments'
import { someone } from '@/rules/people/looks'
import { TILDA as COVERED, UNCOVERED } from '@/scene/people/cast'
import { buildPerson, type Person } from '@/scene/people/person'
import type { Solid } from '@/engine/paint/solid'
import type { startSound } from '@/engine/sound/sound'
import { leavable, type Leaving, leftName, MUG } from '@/rules/story/leaving'
import { ask, deed, did, speak, story } from '@/state/story'
import { quiet } from '@/state/track'
import { bar, scrap, thing } from '@/scene/space/surface'
import { board, lit } from '@/game/places/towns'
import { halfStone } from '@/scene/things/bluestone'

const paint = (c: string) => new T.Color(c)
const [WOOD, DARK, STEEL, BRASS, PAPER, BLUE, STONE] = ['#8a5a3a', '#33363f', '#b9bfc8', '#d9a441', '#fff6e2', '#3f7fd0', '#d9bd8a']
const box = (s: Solid, x: number, y: number, z: number, w: number, h: number, d: number, c: string) => s.add(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), paint(c), 30)
const tube = (s: Solid, x: number, y: number, z: number, r: number, h: number, c: string, n = 14, top = r) => s.add(new T.CylinderGeometry(top, r, h, n).translate(x, y + h / 2, z), paint(c), 40)
const put = <O extends T.Object3D>(o: O, x: number, y: number, z: number, turn = 0) => (o.position.set(x, y, z), (o.rotation.y = turn), o)

// ---------- what stands there ----------
type Drawn = { root: T.Group; /** How high the middle of it is, for whoever looks at it. */ mid: number; /** Shows how something stands: a needle, a dial, how many of something. */ show?: (n: number) => void }
const sign = (text: string, high: number, y: number, z: number, ink = '#22262b', under = PAPER) => put(board(text, high, ink, under), 0, y, z)
/** A post with a slanted top, for whatever there is to read. */
const stand = (s: Solid, w = 2.6) => { bar(s, [0, 0, 0], [0, 3, 0], 0.4, paint(DARK)); s.add(new T.BoxGeometry(w, 0.16, 1.9).rotateX(0.5).translate(0, 3.2, 0), paint(WOOD), 30) }
const needle = (y: number, z: number, long: number, c: string) => put(lit((s) => box(s, 0, 0, 0, long * 0.09, long, 0.05, c)), 0, y, z)
/** A block of old stone, long and flat, with a corner gone. */
const slab = (s: Solid) => s.prism([[-2.1, -1], [2.1, -1], [2.1, 0.2], [1.3, 1], [-2.1, 1]], 0, 1.1, paint(STONE))
const gap = (w: number, h: number, corner = false): Drawn => ({ mid: h / 2 + 0.6, root: thing((s) => {
  // two courses of the wall, with something missing from the lower one
  for (const k of [-1, 1]) box(s, k * (w / 2 + 2.2), 0, 0, 4.4, h + 0.5, 3, STONE)
  box(s, 0, h + 0.5, -0.3, w + 8.8, 2.4, 3.2, '#cfae78')
  box(s, 0, 0, -1.2, w, h + 0.5, 0.6, '#5d4636')
  if (corner) box(s, w / 2 - 0.5, 0, 0.4, 0.9, h * 0.55, 1.6, STONE)
}) })
const DRAW: Record<Prop['kind'], (p: Prop) => Drawn> = {
  case: () => {
    const root = thing((s) => {
      s.prism([[-3.4, -1.6], [3.4, -1.6], [3.4, 1.6], [-3.4, 1.6]], 0, 2.6, paint('#5a6b58'))
      box(s, 0, 2.6, 0, 7.2, 0.24, 3.6, BRASS)
      s.add(new T.BoxGeometry(3.6, 0.1, 2.6).rotateX(0.3).translate(0, 3.15, 0), paint('#efdcb4'), 30)
      for (let i = 0; i < 7; i++) s.add(new T.BoxGeometry(2.7 - (i % 3) * 0.3, 0.03, 0.07).translate(0, 0.08, -0.9 + i * 0.24).rotateX(0.3).translate(0, 3.15, 0), paint('#8a6248'), 30)
    })
    const glass = new T.Mesh(new T.BoxGeometry(6.8, 1.5, 3.2).translate(0, 3.5, 0), new T.MeshBasicMaterial({ color: '#bfe6df', transparent: true, opacity: 0.22, depthWrite: false }))
    return { root: root.add(glass), mid: 3.2 }
  },
  lamp: () => ({ mid: 4.6, root: thing((s) => { stand(s); bar(s, [0.9, 3, -0.7], [0.9, 5.4, -0.7], 0.14, paint(DARK)); bar(s, [0.9, 5.4, -0.7], [0, 5.5, 0.1], 0.14, paint(DARK)) }).add(put(lit((s) => s.add(new T.ConeGeometry(0.75, 0.7, 14).translate(0, 5.3, 0.1), paint('#7b6bff'), 40)), 0, 0, 0)) }),
  cap: () => ({ mid: 5, root: thing((s) => {
    bar(s, [0, 0, 0], [0, 6, 0], 0.3, paint(WOOD)); box(s, 0, 0, 0, 1.8, 0.2, 1.8, WOOD); bar(s, [0, 5.2, 0], [0, 5.5, 0.8], 0.12, paint(BRASS))
    s.add(new T.SphereGeometry(0.72, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 5.05, 0.9), paint('#c9542f'), 60)
    s.add(new T.CylinderGeometry(0.7, 0.7, 0.08, 16, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 1.25).translate(0, 5.06, 1.25), paint('#a63f22'), 60)
  }) }),
  telescope: () => ({ mid: 4.9, root: thing((s) => {
    tube(s, 0, 0, 0, 1, 0.3, DARK); tube(s, 0, 0.3, 0, 0.32, 3.8, STEEL)
    s.add(new T.CylinderGeometry(0.95, 0.95, 1.1, 18).rotateX(Math.PI / 2).translate(0, 4.9, 0), paint('#4f7fa8'), 40)
    for (const k of [-0.4, 0.4]) { s.add(new T.CylinderGeometry(0.3, 0.3, 0.9, 12).rotateX(Math.PI / 2).translate(k, 5, -0.8), paint(DARK), 40); s.add(new T.CylinderGeometry(0.2, 0.26, 0.4, 12).rotateX(Math.PI / 2).translate(k, 5, 0.7), paint(DARK), 40) }
    // and something to talk into, which the others of its kind don't have
    s.add(new T.ConeGeometry(0.55, 0.9, 14, 1, true).rotateX(-Math.PI / 2).translate(0, 4.2, 0.9), paint(BRASS), 40)
  }) }),
  cabinet: (p) => ({ mid: 4, root: thing((s) => { box(s, 0, 0, 0, 5.6, 7.4, 2, BLUE); box(s, 0, 7.4, 0, 6, 0.4, 2.4, '#2d5f9f'); box(s, 0, 3.9, 1, 2.6, 0.34, 0.1, '#0f1622'); for (const y of [1.2, 2.4]) box(s, 0, y, 1, 4.6, 0.08, 0.06, '#2d5f9f') }).add(sign(p.word!, 0.8, 5.8, 1.06, '#fff6e2', '#2d5f9f')) }),
  returns: (p) => ({ mid: 4, root: thing((s) => { box(s, 0, 0, 0, 3, 5.6, 1.8, '#5b93d6'); box(s, 0, 5.6, 0, 3.3, 0.34, 2.1, '#2d5f9f'); box(s, 0, 3.4, 0.9, 1.9, 0.34, 0.1, '#0f1622') }).add(sign(p.word!, 0.55, 4.6, 0.96, '#fff6e2', '#2d5f9f')) }),
  tag: (p) => ({ mid: 4, root: thing((s) => { bar(s, [0, 0, 0], [0, 5.4, 0], 0.26, paint(WOOD)) }).add(sign(p.word!, 1.15, 4.6, 0.2, '#a63f22', '#ffd84a')) }),
  radio: () => {
    const root = thing((s) => {
      box(s, 0, 0, 0, 3.2, 2.4, 1.8, WOOD); box(s, 0, 2.4, 0, 3.6, 2.6, 2, '#a96c42'); box(s, 0, 3.4, 1, 2.9, 1.3, 0.06, PAPER)
      for (let i = 0; i < 9; i++) box(s, -1.2 + i * 0.3, 3.5, 1.04, 0.04, i % 2 ? 0.3 : 0.5, 0.03, DARK)
      for (const k of [-0.9, 0.9]) s.add(new T.CylinderGeometry(0.3, 0.3, 0.3, 14).rotateX(Math.PI / 2).translate(k, 2.9, 1.1), paint(BRASS), 40)
      bar(s, [1.5, 5, -0.6], [2.2, 11, -1.4], 0.08, paint(STEEL))
    })
    const n = needle(3.45, 1.09, 1.1, '#d23b2a')
    root.add(n)
    return { root, mid: 3.6, show: (k) => void (n.position.x = -1.2 + k * 2.4) }
  },
  pennies: () => {
    const root = thing((s) => { box(s, 0, 0, 0, 4.6, 0.4, 2, WOOD); for (const k of [-1, 1]) bar(s, [k * 2, 0.4, 0], [k * 2, 8.4, 0], 0.3, paint(WOOD)); bar(s, [-2, 8.4, 0], [2, 8.4, 0], 0.34, paint(WOOD)); box(s, 2.9, 2.6, 0.5, 1.6, 0.14, 1.4, BRASS); bar(s, [2.9, 0, 0.5], [2.9, 2.6, 0.5], 0.2, paint(DARK)) })
    const swing = put(thing((s) => { bar(s, [0, 0, 0], [0, -5.6, 0], 0.12, paint(STEEL)); s.add(new T.CylinderGeometry(0.95, 0.95, 0.36, 20).rotateX(Math.PI / 2).translate(0, -5.8, 0), paint(BRASS), 40); box(s, 0, -4.2, 0, 1, 0.1, 0.9, DARK) }), 0, 8.2, 0)
    const all = Array.from({ length: 8 }, (_, i) => put(thing((s) => tube(s, 0, 0, 0, 0.36, 0.11, '#b5643a', 16)), 0, -4.08 + i * 0.12, 0))
    swing.add(...all)
    root.add(swing)
    let t = 0
    return { root, mid: 4, show: (n) => { t += 0.016; swing.rotation.z = Math.sin(t * 3.1) * 0.12; all.forEach((o, i) => (o.visible = i < n)) } }
  },
  penny: () => ({ mid: 0.5, root: thing((s) => { for (let i = 0; i < 5; i++) tube(s, (i % 2) * 0.05, i * 0.13, 0, 0.4, 0.12, '#b5643a', 18) }) }),
  // the number itself is on the building: see famous/colosseum.ts
  plate: () => ({ mid: 6, root: new T.Group() }),
  cut: () => ({ mid: 2, root: new T.Group() }),
  stone: () => ({ mid: 0.6, root: thing(slab) }),
  square: () => gap(2.6, 2.6), tall: () => gap(1.5, 4), long: () => gap(4.6, 1.5, true),
  book: () => ({ mid: 3.4, root: thing((s) => { stand(s, 3); s.add(new T.BoxGeometry(2.4, 0.1, 1.5).rotateX(0.5).translate(0, 3.36, 0), paint(PAPER), 30); for (const k of [-0.6, 0.6]) for (let i = 0; i < 4; i++) s.add(new T.BoxGeometry(0.9, 0.02, 0.08).translate(k, 0.07, -0.45 + i * 0.28).rotateX(0.5).translate(0, 3.36, 0), paint(i === 1 ? '#c9542f' : '#8d8a80'), 30) }) }),
  chimes: () => {
    const hue = ['#d9503c', '#ffc93d', '#3fbf8f', '#3f8bff']
    const root = thing((s) => { for (const k of [-1, 1]) bar(s, [k * 3.4, 0, 0], [k * 3.4, 8, 0], 0.4, paint('#c8472f')); bar(s, [-3.8, 8, 0], [3.8, 8, 0], 0.5, paint('#c8472f')) })
    const pipes = hue.map((c, i) => put(thing((s) => { bar(s, [0, 0, 0], [0, -0.7, 0], 0.08, paint(DARK)); s.add(new T.CylinderGeometry(0.36, 0.36, 5.4 - i * 0.8, 14).translate(0, -0.7 - (5.4 - i * 0.8) / 2, 0), paint(c), 40) }).add(put(board(String(i + 1), 0.8, '#fff6e2', c), 0, -1.6, 0.42)), -2.4 + i * 1.6, 7.8, 0))
    root.add(...pipes)
    const go = [0, 0, 0, 0]
    // a number below zero says that time goes by, any other one is the pipe that was struck
    return { root, mid: 4.5, show: (n) => { if (n >= 0) go[n] = 1; pipes.forEach((p, i) => { go[i] *= 0.95; p.rotation.x = Math.sin(performance.now() / 60 + i) * go[i] * 0.16 }) } }
  },
  peel: () => ({ mid: 0.5, root: thing((s) => s.add(new T.SphereGeometry(0.85, 10, 8, 0, 1.3, 0.3, 2.2).rotateZ(1.2).translate(0, 0.1, 0), paint('#f28a2a'), 50)) }),
  table: () => {
    const root = thing((s) => { tube(s, 0, 0, 0, 0.9, 0.2, DARK); tube(s, 0, 0.2, 0, 0.18, 2.6, DARK); tube(s, 0, 2.8, 0, 1.8, 0.18, PAPER, 22) })
    const orange = put(thing((s) => { s.add(new T.SphereGeometry(0.75, 18, 12), paint('#f28a2a'), 80); s.line(...Array.from({ length: 17 }, (_, i): [number, number, number] => [0, Math.cos((i / 16) * Math.PI * 2) * 0.76, Math.sin((i / 16) * Math.PI * 2) * 0.76]), ...Array.from({ length: 17 }, (_, i): [number, number, number] => [Math.sin((i / 16) * Math.PI * 2) * 0.76, Math.cos((i / 16) * Math.PI * 2) * 0.76, 0])) }), 0, 3.7, 0)
    root.add(orange)
    return { root, mid: 3, show: (n) => void (orange.visible = n > 0) }
  },
  desk: () => {
    const root = thing((s) => {
      box(s, 0, 0, 0, 6, 2.6, 2.4, '#7d8a86'); box(s, 0, 2.6, 0, 6.4, 0.2, 2.8, STEEL); box(s, 0, 2.8, -0.6, 4.2, 3, 0.7, '#5d6a66')
      s.add(new T.CylinderGeometry(1.2, 1.2, 0.1, 28).rotateX(Math.PI / 2).translate(0, 4.3, -0.2), paint(PAPER), 40)
      box(s, 0, 5.1, -0.13, 0.16, 0.36, 0.04, '#d23b2a'); tube(s, 0, 2.8, 0.7, 0.4, 0.24, '#d23b2a', 18)
    })
    const n = needle(4.3, -0.1, 1, '#22262b')
    root.add(n)
    return { root, mid: 4, show: (k) => void (n.rotation.z = -k * Math.PI * 2) }
  },
  // half of a stone, out of the ground that a ship has torn open
  blue: () => { const root = thing((s) => { for (const [x, z, r] of [[-1, 0.5, 0.8], [1, 0.3, 0.65], [0.1, -0.9, 0.9]]) s.add(new T.IcosahedronGeometry(r, 0).scale(1.2, 0.6, 1).translate(x, 0.2, z), paint('#b4b0b6'), 20); halfStone(s, 0.75, [0, 0.35, 0], 0.5) }); return { mid: 1, root } },
  map: () => ({ mid: 0.4, root: thing((s) => { s.add(new T.BoxGeometry(2, 0.05, 1.5).translate(0, 0.12, 0), paint(PAPER), 30); for (const [x, z, r] of [[-0.5, 0.2, 0.3], [0.4, -0.2, 0.42], [0.6, 0.45, 0.16]]) s.add(new T.CylinderGeometry(r, r, 0.03, 16).translate(x, 0.16, z), paint('#a9a6ae'), 40) }) }),
  fender: () => {
    const maps = thing((s) => { for (let i = 0; i < 4; i++) s.add(new T.BoxGeometry(1.5, 0.06, 1).rotateX(-0.5 + i * 0.35).translate((i % 2) * 0.2, 2.5 - Math.abs(i - 1.5) * 0.24, -1 + i * 0.7), paint(i % 2 ? PAPER : '#efe3c6'), 30); for (const z of [-0.7, 0.7]) box(s, 0, 2.52, z, 1.6, 0.04, 0.2, STEEL) })
    return { root: new T.Group().add(maps), mid: 2, show: (n) => void (maps.visible = n > 0) }
  },
  // two rows of them, side by side: grown-up boots, and somebody small with one shoe
  prints: () => ({ mid: 0.3, root: thing((s) => {
    const dark = paint('#5c5a6c')
    const flat = (x: number, z: number, w: number, d: number) => s.add(new T.CylinderGeometry(1, 1, 0.05, 18).scale(w, 1, d).translate(x, 0.06, z), dark, 30)
    for (let i = 0; i < 6; i++) {
      const z = 4 - i * 1.7
      const e = i % 2 ? 1 : -1
      flat(-1.3 + e * 0.42, z, 0.3, 0.56); flat(-1.3 + e * 0.42, z + 0.74, 0.25, 0.24)
      const x = 1.1 + e * 0.26
      if (e < 0) flat(x, z, 0.19, 0.38)
      // the bare one: toes, a ball, and three heels
      else { flat(x, z - 0.08, 0.17, 0.24); for (const k of [-1, 0, 1]) { flat(x + k * 0.12, z - 0.42, 0.055, 0.08); flat(x + k * 0.13, z + 0.3 + Math.abs(k) * 0.05, 0.075, 0.1) } }
    }
  }) }),
  mirror: () => ({ mid: 3, root: thing((s) => { bar(s, [0, 0, 0], [0, 2.6, 0], 0.2, paint(STEEL)); s.add(new T.BoxGeometry(2.4, 1.1, 0.3).rotateX(-0.4).translate(0, 3, 0), paint(DARK), 30); for (let i = 0; i < 14; i++) s.add(new T.CircleGeometry(0.13, 3).translate(-0.99 + (i % 7) * 0.33, i < 7 ? 0.24 : -0.24, 0.17).rotateX(-0.4).translate(0, 3, 0), paint('#9fe0f0'), 30) }) }),
  dish: () => {
    const head = put(thing((s) => { s.add(new T.SphereGeometry(2, 18, 4, 0, Math.PI * 2, Math.PI * 0.7, Math.PI * 0.3).translate(0, 1.7, 0).rotateX(0.9), paint(STEEL), 40); bar(s, [0, 0, 0], [0, 1.1, 1.3], 0.1, paint(DARK)) }), 0, 4.4, 0)
    return { root: thing((s) => { bar(s, [0, 0, 0], [0, 4.4, 0], 0.4, paint(DARK)); bar(s, [0, 2.4, 0], [0.9, 2.4, 0.3], 0.16, paint(BRASS)) }).add(head), mid: 3.4, show: (k) => void (head.rotation.y = k * Math.PI * 2) }
  },
  bolt: (p) => ({ mid: 0.5, root: thing((s) => (p.name === 'A bolt' ? (tube(s, 0, 0, 0, 0.6, 0.4, STEEL, 6), tube(s, 0, 0.4, 0, 0.26, 1, STEEL, 10)) : (tube(s, 0, 0, 0, 0.95, 0.4, STEEL, 20), tube(s, 0, 0.4, 0, 0.7, 0.05, DARK, 20)))) }),
  /** A shoebox, as large as the number on it says. */
  box: (p) => {
    const w = [2.6, 5, 27][Math.min(2, p.word!.replace(/\D/g, '').length - 1)]
    const [h, d] = [w * 0.36, w * 0.5]
    return { mid: Math.min(5, h * 0.6), root: thing((s) => { box(s, 0, 0, 0, w, h * 0.78, d, '#e9dcc0'); box(s, 0, h * 0.72, 0, w * 1.03, h * 0.28, d * 1.05, '#7d3f5f') }).add(sign(p.word!, Math.min(2.6, h * 0.36), h * 0.38, d / 2 + 0.06)) }
  },
  /** A board that somebody has tried a color on, or two of them in stripes. */
  patch: (p) => ({ mid: 4, root: thing((s) => {
    const [a, b = a] = p.word!.split(' ')
    for (const k of [-2.4, 2.4]) bar(s, [k, 0, -0.5], [k, 7.2, 0], 0.34, paint(WOOD))
    for (let i = 0; i < 6; i++) box(s, 0, 1.9 + i * 0.85, 0.2, 6, 0.85, 0.3, i % 2 ? b : a)
    // it has run a little
    for (const [x, long] of [[-2, 0.8], [-0.4, 0.4], [1.7, 1.1]]) box(s, x, 1.9 - long, 0.3, 0.26, long, 0.14, a)
  }) }),
  /** A hammer and a feather, each on its own peg, and as high as somebody would hold them. */
  pair: () => {
    const root = thing((s) => { bar(s, [0, 0, -0.5], [0, 6, -0.5], 0.3, paint(STEEL)); bar(s, [-1.7, 5.9, -0.5], [1.7, 5.9, -0.5], 0.24, paint(STEEL)); for (const x of [-1.5, 1.5]) bar(s, [x, 5.9, -0.5], [x, 5.7, 0.2], 0.12, paint(DARK)) })
    const hammer = thing((s) => { bar(s, [0, 0, 0], [0, 1.3, 0], 0.17, paint(WOOD)); box(s, 0.05, 1.2, 0, 0.95, 0.36, 0.34, '#5d6673') })
    const feather = thing((s) => { s.prism([[-0.05, 0], [0.24, -0.5], [0.3, -1.1], [0, -1.7], [-0.3, -1.1], [-0.22, -0.5]], 0, 0.06, paint('#8a6248')); s.prism([[-0.03, 0.5], [0.03, 0.5], [0.03, -1.6], [-0.03, -1.6]], 0.02, 0.07, paint(PAPER)) })
    feather.rotation.x = Math.PI / 2
    const fall = (n: number) => { hammer.position.set(-1.5, 0.1 + 4.3 * (1 - n), 0.3); hammer.rotation.z = n * 1.5; feather.position.set(1.5, 0.12 + 5 * (1 - n), 0.3); feather.rotation.x = Math.PI / 2 * (1 - n) }
    fall(0)
    root.add(hammer, feather)
    return { root, mid: 4.4, show: fall }
  },
  winch: () => ({ mid: 3.2, root: thing((s) => {
    for (const k of [-1.6, 1.6]) box(s, k, 0, 0, 0.5, 4.2, 1.6, WOOD)
    s.add(new T.CylinderGeometry(0.7, 0.7, 2.8, 16).rotateZ(Math.PI / 2).translate(0, 3.2, 0), paint('#e2c892'), 40)
    for (let i = 0; i < 4; i++) bar(s, [2.1, 3.2, 0], [2.1, 3.2 + Math.sin((i * Math.PI) / 2) * 1.5, Math.cos((i * Math.PI) / 2) * 1.5], 0.2, paint(WOOD))
    bar(s, [0, 3.8, 0.3], [0, 11, 0.3], 0.16, paint('#e2c892'))
  }) }),
  trunk: () => ({ mid: 1.6, root: thing((s) => {
    box(s, 0, 0, 0, 3.6, 2.4, 1.3, '#8a4a3a'); for (const k of [-1.1, 1.1]) box(s, k, -0.02, 0, 0.34, 2.46, 1.38, BRASS)
    box(s, 0, 2.4, 0, 1, 0.3, 0.3, DARK); s.add(new T.BoxGeometry(0.9, 0.6, 0.05).rotateZ(0.3).translate(0.9, 1.9, 0.72), paint(PAPER), 30)
    for (let i = 0; i < 4; i++) s.add(new T.CylinderGeometry(0.07, 0.07, 0.03, 3 + i).rotateX(Math.PI / 2).rotateZ(0.3).translate(0.62 + i * 0.18, 1.82 + i * 0.05, 0.76), paint('#2d5f9f'), 30)
  }) }),
  ...HUNTED,
  swipe,
  // the place has it already, or has somebody there
  here: () => ({ mid: 4, root: new T.Group() }),
  page: () => ({ mid: 1.4, root: thing((s) => { for (const [x, y, t, c] of [[-0.3, 0.1, 0.2, '#efdcb4'], [0.25, 0.16, -0.35, PAPER]] as const) { s.add(new T.BoxGeometry(2.2, 0.05, 3).rotateY(t).translate(x, y, 0), paint(c), 30); for (let i = 0; i < 5; i++) s.add(new T.BoxGeometry(1.5 - (i % 3) * 0.3, 0.02, 0.1).translate(0, 0.05, -0.9 + i * 0.4).rotateY(t).translate(x, y, 0), paint(i === 2 ? '#c4283a' : '#5a4a50'), 30) } }) }),
  form: (p) => ({ mid: 3.6, root: thing((s) => stand(s, 3)).add(put(board(p.word!, 0.7, '#22262b', PAPER), 0, 4.4, 0.1)) }),
}
/** What a blue door hides in where the tour stops. People from here are not to see it, and nobody looks twice at any of these. */
const HIDES = [
  { say: 'A portable toilet', word: 'OUT OF ORDER', wall: '#4f8f8a', trim: '#e9f0ea', top: '#dfe8e2' },
  { say: 'A closet for brooms', word: 'STAFF ONLY', wall: '#7d8791', trim: '#5b646e', top: '#59616b' },
  { say: 'A ticket booth', word: 'BACK IN 5 MINUTES', wall: '#b5523f', trim: '#f3e3c3', top: '#8a3b2e' },
] as const
/** The blue door that waits wherever the tour stops: it goes on, and it goes back. It is shut away in something dull, and shows only to somebody who walks right up to it. */
export function hideout(which: number) {
  const is = HIDES[which % HIDES.length]
  const root = thing((s) => {
    box(s, 0, 0, 0, 5.4, 0.4, 5, DARK)
    for (const k of [-1, 1]) { box(s, k * 2.5, 0.4, 0, 0.3, 8.2, 4.6, is.wall); box(s, k * 2.45, 0.4, 2.3, 0.5, 8.2, 0.3, is.trim) }
    box(s, 0, 0.4, -2.25, 5, 8.2, 0.3, is.wall)
    box(s, 0, 7.9, 2.3, 4.4, 0.7, 0.3, is.trim)
    s.prism([[-2.9, -2.7], [2.9, -2.7], [2.9, 2.9], [-2.9, 2.9]], 8.6, 9.1, paint(is.top))
    tube(s, 1.7, 9.1, -1.6, 0.22, 1.3, is.trim)
  })
  const glow = put(lit((s) => box(s, 0, 0, 0, 4.6, 8, 0.1, '#3f9dff')), 0, 0.5, -1.95)
  const leaf = put(thing((s) => {
    box(s, 2.2, 0, 0, 4.36, 7.4, 0.2, is.wall)
    for (const y of [0.7, 5.9]) box(s, 2.2, y, 0.12, 3.5, 0.24, 0.1, is.trim)
    box(s, 3.9, 3.4, 0.2, 0.22, 0.8, 0.25, BRASS)
  }).add(put(board(is.word, is.word.length > 12 ? 0.32 : 0.46, '#22262b', PAPER), 2.2, 5, 0.16)), -2.2, 0.45, 2.36)
  root.add(glow, leaf)
  let ajar = 0
  glow.visible = false
  return {
    root, say: is.say,
    open: () => ajar > 0.5,
    /** Lets it open for somebody close by, and shuts it behind them. Says when it begins to open. */
    tick(near: boolean, seconds: number) {
      const was = ajar
      ajar = Math.max(0, Math.min(1, ajar + (near ? 2.4 : -1.8) * seconds))
      glow.visible = ajar > 0
      leaf.rotation.y = -1.85 * ajar * ajar * (3 - 2 * ajar)
      return !was && ajar > 0
    },
  }
}

// ---------- one stop ----------
type Me = { x: number; z: number; yaw: number; afoot: boolean; /** The feet over the ground of the place, for one with more than one floor. */ y?: number }
/** How the ground lies there, in the frame of the stop. */
export type Lie = { /** What to go to first, for whoever wants to get to something that is on another floor or around a corner. */ lead?: (me: [x: number, y: number, z: number], to: [x: number, z: number, y?: number][]) => [x: number, z: number, y?: number][]; height: (x: number, z: number) => number; /** How high the land is that lifts a person by itself. Whoever is from elsewhere is not, and nothing of the stop is. */ land?: (x: number, z: number) => number; paper: string; /** What the floors of it are counted from. */ ground?: () => number; /** Where the landmark is in the scene, for the rooms in it. */ spot?: () => { x: number; z: number; turn: number }; /** Lifts whoever plays by so much. */ ride?: (dy: number, /** Or along, in the scene. */ along?: Point) => void; /** One of the heads moves its mouth. */ talk?: (who: number, seconds: number) => void }
type Someone = Folk & { is: Alien | Person; alien: boolean; to: number; yaw: number; pace: number; talks: number; said: number; stays?: boolean; /** Whether they have their lunch in their hand, and how far they have turned to whoever sits next to them. */ bite?: boolean; turns?: number }
type Target = { id: string; name: string; x: number; z: number; y?: number; mid: number; reach: number }
const NOTES = [196, 246.9, 293.7, 392]
/** What the tower, the stones and the hatch have in common. */
const HUM = 98
const DOOR = 'door'
/** What a clock of the Office strikes, which counts from midnight. */
/** How far somebody is let down who sits at a desk, and how high their keys are above that. */
const [SEAT, KEYS] = [-0.75, 4.15]
const hand = new T.Vector3()
/** The backs of the hands up, the left one first, as over keys. */
const FLAT = [-1.25, 1.25].map((a) => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), a))
const STRIKES: Record<number, string> = { 10: 'ten', 11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen' }

/** Puts gloves on somebody with long sleeves: over all the skin of the arm that shows. */
function dressed(p: Person, gloves?: string) {
  if (!gloves) return p
  const to = new T.Color(gloves)
  p.root.traverse((o) => {
    if (o.name !== 'forearm') return
    for (const m of o.children) {
      const g = (m as T.Mesh).isMesh && (m as T.Mesh).geometry
      if (!g) continue
      const [at, c] = [g.getAttribute('position'), g.getAttribute('color')]
      // the tip of a finger says what is skin
      let tip = 0
      for (let i = 1; i < at.count; i++) if (at.getY(i) < at.getY(tip)) tip = i
      const [r, gr, b] = [c.getX(tip), c.getY(tip), c.getZ(tip)]
      for (let i = 0; i < at.count; i++) if (Math.abs(c.getY(i) / c.getX(i) - gr / r) < 0.01 && Math.abs(c.getZ(i) / c.getX(i) - b / r) < 0.01) c.setXYZ(i, to.r, to.g, to.b)
      c.needsUpdate = true
    }
  })
  return p
}

export function runStop(stop: Stop, lie: Lie, sound: ReturnType<typeof startSound>) {
  const root = new T.Group()
  const props = stop.props.map((p) => ({ ...p, is: DRAW[p.kind](p) }))
  const folk: Someone[] = stop.folk.map((f) => {
    // nobody looks like they are from elsewhere before one has seen who runs the Office. Until then it is a person who says the same strange things
    const alien = typeof f.who === 'object' && knows(story())
    const number = typeof f.who === 'number' ? f.who : [...f.id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7)
    const who = ((number % 89) + 1) / 91
    // whoever is no longer in the book is a Longshanks
    const is = f.who === 'tilda' ? buildPerson(lie.paper, stop.quest === 'mess' ? UNCOVERED : COVERED) : alien && typeof f.who === 'object' ? buildAlien(f.who.shape in SPECIES ? (f.who.shape as Shape) : 'stilt', f.who.skin, f.who.cloth, undefined, undefined, f.who.kind) : dressed(buildPerson(lie.paper, f.wears ? { ...someone(who * 9973), ...f.wears } : who), f.gloves)
    if (f.busy === 'stamp' && !alien) (is as Person).carry(thing((s) => { s.add(new T.CylinderGeometry(0.06, 0.08, 0.5, 8), paint('#8a5a3a'), 40); s.add(new T.BoxGeometry(0.5, 0.16, 0.34).translate(0, -0.32, 0), paint('#b3322a'), 30) }), 'fist')
    if (f.holds === 'wrench' && !alien) (is as Person).carry(thing((s) => { const steel = paint('#8d98a3'); s.add(new T.BoxGeometry(0.13, 1.5, 0.09), steel, 30); s.add(new T.BoxGeometry(0.42, 0.16, 0.12).translate(0.08, 0.78, 0), steel, 30); for (const x of [-0.07, 0.22]) s.add(new T.BoxGeometry(0.13, 0.26, 0.12).translate(x, 0.96, 0), steel, 30) }), 'fist')
    return { ...f, is, alien, to: 0, yaw: 0, pace: 0, talks: 0, said: -1 }
  })
  const set = lie.spot && 'mark' in stop.on ? buildSet(stop.on.mark) : null
  if (set) for (const o of [...props, ...folk]) if (o.y !== undefined && set.within(o.x, o.z, o.y + 1)) lamplit(o.is.root)
  for (const p of props) root.add(p.is.root)
  for (const f of folk) root.add(f.is.root)
  const door = stop.door && hideout([...stop.name].reduce((n, c) => n + c.charCodeAt(0), 0))
  if (door) root.add(door.root)
  root.traverse((c) => { if (c instanceof T.Mesh && c.material instanceof T.MeshLambertMaterial) c.castShadow = c.receiveShadow = true })
  // its rooms have a light of their own, and no shadows
  if (set) root.add(set.root)
  const marks = Array.from({ length: 4 }, () => buildMarker('#ffb04d', 3))
  for (const m of marks) root.add(m.root)

  const blink = new T.Mesh(new T.SphereGeometry(1, 14, 10), new T.MeshBasicMaterial({ color: '#c9f4ff' }))
  blink.visible = false
  root.add(blink)

  let [time, laid, here, held, walked, told] = [0, 0, 0, 0, 0, -1]
  let aim: Target | null = null
  let me: Me = { x: 1e9, z: 1e9, yaw: 0, afoot: false }
  /** What was done of a step, and which step that was: with the next one all of it begins anew. */
  const asked = (step: string) => { const was = load<{ step: string; by: string[] }>('asked'); return new Set(step && was?.step === step ? was.by : []) }
  let [step, had] = ['', new Set<string>()]
  let since: number | null = null
  let [dial, many] = [0, 0]
  let song: { from: number; right: number; played: number } | null = null
  let echo: number | null = null
  /** When something was let go of. */
  let fell: number | null = null
  /** What one carries, what was typed so far, since when something is down and how far, and the hour that a clock was turned to. */
  let [carries, typed, down, low, hour] = [null as string | null, '', null as number | null, 0, 0]
  const strolls = new Set(Object.values(stop.tasks).flatMap((t) => (t.do === 'along' ? [t.with] : [])))
  /** Whether the quest is past a step. */
  const behind = (on: string) => {
    const q = open(story()).find((o) => o.id === stop.quest)
    return q ? stepOf(story(), q).i > q.steps.findIndex((t) => t.on.includes(on)) : past(story(), stop.quest)
  }

  const due = (): Due | null => dueAt(story(), stop)
  const floor = (o: { x: number; z: number; y?: number }) => (o.y === undefined ? lie.height(o.x, o.z) : (lie.ground?.() ?? 0) + o.y)
  /** Whether one is on the same floor as something. */
  const level = (y?: number) => y === undefined || me.y === undefined || Math.abs(me.y - y) < 7
  /** The blue door stands at the end of the place where one is: the other one is too far off to see. */
  const gateway = () => { const { later, land } = stop; return later && Math.hypot(me.x - later.land[0], me.z - later.land[1]) < Math.hypot(me.x - land![0], me.z - land![1]) ? later.door : stop.door! }
  const lay = () => {
    for (const p of props) put(p.is.root, p.x, floor(p), p.z, (-(p.turn ?? 0) * Math.PI) / 180)
    if (door) { const [x, z, turn] = gateway(); put(door.root, x, lie.height(x, z), z, (-turn * Math.PI) / 180) }
  }
  /** What is meant by a task: the things that one could turn to. */
  const of = (t: Task): string[] => (t.do === 'touch' || t.do === 'pick' ? t.of : t.do === 'ask' ? t.of.map((q) => q.at) : t.do === 'talk' ? [t.to] : t.do === 'fetch' ? [t.to, ...Object.keys(t.items)] : t.do === 'shade' ? [t.at, ...t.of] : t.do === 'lower' ? [t.at, t.of] : 'at' in t ? [t.at] : t.do === 'along' ? [t.with] : [])
  const there = (id: string) => {
    if (id === carries || set?.shows?.(id) === false) return false
    const p = props.find((o) => o.id === id); return !p || (standing(story(), stop, p) && !(had.has(id) && !!p.until)) }
  /** Whether somebody is there. Nobody vanishes in front of one's eyes, so whoever has come stays. */
  const about = (f: Someone) => (f.stays ||= standing(story(), stop, f))
  const targets = (): Target[] => [
    ...props.filter((p) => there(p.id) && (p.kind !== 'here' || due()?.all.some(([, t]) => of(t).includes(p.id)))).map((p) => ({ id: p.id, name: p.name, x: p.x, z: p.z, y: p.y, mid: p.is.mid, reach: p.kind === 'plate' ? 17 : p.kind === 'case' || p.kind === 'long' || p.kind === 'square' || p.kind === 'tall' ? 10 : 8 })),
    ...folk.filter(about).map((f) => ({ id: f.id, name: f.name, x: f.x, z: f.z, y: f.y, mid: 4.5, reach: 9 })),
    ...(set?.own.map((o) => ({ ...o, mid: 4.3, reach: 7 })) ?? []),
    ...(stop.door ? [{ id: DOOR, name: door ? door.say : '', x: gateway()[0], z: gateway()[1], mid: 4.5, reach: 9 }] : []),
  ]
  /** Which way of doing what is due the thing in front of one is part of. */
  const way = () => { const d = due(); const id = aim?.id; return (d && id && d.all.find(([, t]) => of(t).includes(id) && !(had.has(id) && (t.do === 'touch' || t.do === 'ask')))) || null }
  /** What there was to read on something, for whoever looks at it again. */
  const again = (id: string) => { for (const [on, t] of Object.entries(stop.tasks)) if (t.do === 'touch' && t.tell?.[id] && (had.has(id) || behind(on))) return t.tell[id]; return null }
  const done = (on: string, n = 1) => { for (let i = 0; i < n; i++) did(on) }
  const right = (loud = false) => (loud ? sound.chime(true) : (sound.click(), sound.tock(0.7)))
  function question(on: string, q: Question) {
    const head = /^scope(\d)$/.exec(q.at)?.[1]
    const says = (lines: string[]) => head && lie.talk?.(+head, 1.5 + lines.join('').length / 16)
    says(q.lines)
    ask(q.who, q.lines, q.options, (n) => {
      says([n === q.right ? q.yes : q.no])
      const hush = () => head && lie.talk?.(+head, 0)
      if (n !== q.right) return speak(q.who, [q.no], hush)
      had.add(q.at)
      save('asked', { step, by: [...had] }) // or the same one would say yes again after a reload
      speak(q.who, [q.yes], () => { hush(); right(true); done(on) })
    })
  }
  const chat = (f: Someone) => {
    f.talks = 4
    f.said = (f.said + 1) % f.lines.length
    sound.mumble(false)
    speak(f.name, [f.lines[f.said]])
  }
  /** Somebody in one's ear, who waits until nobody else talks, and doesn't mind a no. */
  let [quietly, no] = [0, 0]
  function inEar(on: string, t: Extract<Task, { do: 'ear' }>, seconds: number) {
    const { talk, over, letter, film } = hud()
    if (!me.afoot || talk || letter || over || film !== null || !level(t.y) || (t.y !== undefined && me.y === undefined)) return void (quietly = 0)
    if ((quietly += seconds) < (no ? 35 : 5)) return
    quietly = 0
    sound.click()
    ask(`${t.who}, in your ear`, (no && t.again) || t.lines, t.options, (n) => {
      const will = !t.right || t.right.includes(n)
      if (t.keeps) save(t.keeps, n)
      speak(`${t.who}, in your ear`, [t.replies[n]], () => { if (will) no = 0, right(true), done(on); else no++ }, 'ear')
    }, 'ear')
  }
  function use(): boolean {
    if (!aim) return false
    if (aim.id === DOOR) return document.exitPointerLock?.(), setHud({ over: 'departures' }), true
    if (set?.use(aim.id)) return sound.click(), true
    const f = folk.find((o) => o.id === aim!.id)
    const [on, t] = way() ?? [null, null]
    const read = on || f ? null : again(aim.id)
    if (read) return sound.click(), speak(aim.name, read), true
    if (!on || !t) return f ? (chat(f), true) : false
    if (t.do === 'touch') {
      if (t.sound === 'clang') sound.clang(8)
      else right(t.sound === 'chime')
      had.add(aim.id)
      if (t.tell?.[aim.id]) return speak(aim.name, t.tell[aim.id], () => done(on)), true
      if (!t.secs) return done(on), true
      since ??= time
      if (t.of.every((id) => had.has(id))) since = null, done(on, t.of.length)
      else note(`${t.of.length - had.size} to go`, 'stop')
    } else if (t.do === 'talk') {
      if (f) f.talks = 6
      if (t.quiet) sound.pour()
      else sound.mumble(false)
      const back = t.recall && (t.recall.says[load<number>(t.recall.of) ?? -1] ?? t.recall.says.at(-1)!)
      const lines = back === undefined ? t.lines : t.lines.map((l) => l.replace('{}', back))
      if (!t.options) return speak(aim.name, lines, () => done(on)), true
      const who = aim.name
      ask(who, lines, t.options, (n) => speak(who, [t.replies![n]], () => { if (t.right === undefined || n === t.right) right(true), done(on) }))
    } else if (t.do === 'ask') question(on, t.of.find((q) => q.at === aim!.id)!)
    else if (t.do === 'dial') {
      dial = (dial + 1) % t.places
      const off = offBy(dial, t.right, t.places)
      sound.tock(0.4)
      sound.sing(HUM * 2 ** (off * 1.7), off ? 0.5 : 3, off ? 0.4 : 1)
      if (off) note(t.says[off > 0.3 ? 0 : 1], 'stop')
      else done(on)
    } else if (t.do === 'weigh') {
      many = many >= t.most ? 0 : many + 1
      sound.tock(0.9)
      if (wrongBy(t, many) === 0) right(true), done(on)
      else if (!many) note('The tray is empty, so you take all of them off again', 'stop')
    } else if (t.do === 'pick') {
      if (aim.id === t.right) { right(true); if (t.says) speak(aim.name, t.says, () => done(on)); else done(on) } else sound.tock(0.8), note(t.tell?.[aim.id] ?? t.wrong, 'stop')
    } else if (t.do === 'fetch') {
      if (t.items[aim.id]) carries = aim.id, sound.tock(0.7), note(t.items[aim.id], 'stop')
      else {
        if (f) f.talks = 6, sound.mumble(false)
        if (!carries) return speak(aim.name, t.lines), true
        const what = carries
        carries = null
        if (countsAs(t, what) === t.right) speak(aim.name, [t.yes], () => { right(true); done(on) })
        else speak(aim.name, [t.wrong[what]])
      }
    } else if (t.do === 'code') typed = '', sound.click()
    else if (t.do === 'lower') {
      if (aim.id !== t.at) right(true), down = null, done(on)
      else if (down === null) down = time, sound.click(), sound.sing(98, 2.5, 0.6)
    } else if (t.do === 'shade') {
      if (aim.id === t.at) {
        hour = (hour + 1) % t.hours.length
        sound.chime(false)
        note(`It strikes ${STRIKES[t.hours[hour]] ?? t.hours[hour]}`, 'stop')
      } else if (t.of.indexOf(aim.id) !== hour) sound.tock(0.8), note(t.dark, 'stop')
      else if (aim.id === t.right) sound.scratch(), right(true), done(on)
      else sound.scratch(), note(t.wrong[aim.id], 'stop')
    } else if (t.do === 'song') song = { from: time, right: 0, played: -1 }
    else if (t.do === 'beat') {
      if (onBeat(time, t.every, t.within)) sound.beep(true), done(on)
      else sound.beep(false), note('Not at zero. Wait for the needle', 'stop')
    } else if (t.do === 'drop') {
      if (fell === null) fell = time, sound.click()
    } else if (t.do === 'echo') {
      if (echo === null) echo = time, sound.beep(false)
      else {
        const late = time - echo
        echo = null
        if (inTime(late, t.after, t.within)) sound.beep(true), done(on)
        else note(late < t.after ? 'Too early. It is still on the way' : 'Too late. It has been here already', 'stop')
      }
    } else if (t.do === 'leave') {
      const [name, all] = [aim.name, leavable(story()).slice(0, 4)]
      // the best of what one has first, and always one thing that everybody has
      const what = all.includes(MUG) ? all : [...all.slice(0, 3), MUG as Leaving]
      ask(name, t.lines, [...what.map(leftName), 'Not yet'], (n) => { if (what[n] && deed({ do: 'leave', what: what[n] })) sound.chime(true), speak(name, [t.yes]) })
    } else if (t.do === 'sneak') {
      const g = folk.find((o) => o.id === t.past)!
      if (!seen({ x: g.x, z: g.z, yaw: g.yaw }, me.x, me.z, t.sees)) right(), done(on)
      else { g.talks = 4; g.yaw = Math.atan2(-(me.x - g.x), -(me.z - g.z)); sound.mumble(true); note(t.caught, 'stop') }
    } else if (f) chat(f)
    return true
  }
  /** Lunch, on a bench: a bite now and then, and a look at whoever sits next to them. */
  function eats(f: Someone, p: Person, t: number, seconds: number) {
    f.bite ??= (() => { const o = pictured('sandwich', 1.05); const holds = new T.Group().add(o.root); o.root.position.set(0, -0.3, -0.16); p.carry(holds, 'fist'); return true })()
    // while she talks she looks at whoever it is, and holds it still
    const asks = f.talks > 0 || hud().talk?.who === f.name
    const s = t % 11
    const up = asks ? 0 : Math.min(1, Math.max(0, s - 7)) * (1 - Math.min(1, Math.max(0, s - 8.6)))
    const k = up * up * (3 - 2 * up)
    p.hand(1, hand.set(0.42 - k * 0.3, 3.5 + k * 1.15, -1.25 + k * 0.1))
    p.hand(0, hand.set(-0.5, 3.2, -1.1), FLAT[0])
    f.turns = (f.turns ?? 0) + ((me.afoot && Math.hypot(me.x - f.x, me.z - f.z) < 14 && (asks || t % 17 > 9) ? 1 : 0) - (f.turns ?? 0)) * (1 - Math.exp(-3 * seconds))
    const way = Math.atan2(-(me.x - f.x), -(me.z - f.z)) - f.yaw
    p.neck.rotation.y = Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(way), Math.cos(way)))) * f.turns * (1 - k)
  }
  /** Somebody at a desk, who goes on with it until they are spoken to. */
  function sits(f: Someone, seconds: number) {
    const p = f.is as Person
    f.talks = Math.max(0, f.talks - seconds)
    f.yaw = ((f.faces ?? 0) * Math.PI) / 180
    p.root.visible = (!f.y || level(f.y)) && (!(f.from || f.until) || about(f))
    if (!p.root.visible) return
    put(p.root, f.x, floor(f) + SEAT - (lie.land?.(f.x, f.z) ?? 0), f.z, f.yaw)
    // everybody in time of their own
    const mine = Math.abs(f.x * 0.37 + f.z * 0.91)
    const [was, t] = [time - seconds + mine, time + mine]
    p.sit()
    p.talk(f.talks > 0)
    if (f.busy === 'eat') return eats(f, p, t, lie.talk ? seconds : 0)
    const works = f.talks <= 0
    const near = Math.max(0, 1 - Math.hypot(me.x - f.x, me.z - f.z) / 22)
    if (f.busy === 'type') {
      // a line of it, and then a pause to wonder what it was about
      const at = (s: number) => (s % 6 < 4.2 ? s * 7 : 0)
      const beat = works ? at(t) : 0
      for (const i of [0, 1] as const) p.hand(i, hand.set((i ? 1 : -1) * 0.42, KEYS + (beat && Math.floor(beat) % 2 === i ? Math.abs(Math.sin(beat * Math.PI)) * 0.16 : 0.05), -1.6), FLAT[i])
      if (near > 0 && beat && Math.floor(beat) !== Math.floor(at(was))) sound.tock(near * 0.12)
    } else {
      const s = works ? (t % 2.2) / 2.2 : 0
      const up = Math.max(0, Math.sin(Math.min(1, s / 0.7) * Math.PI))
      p.hand(1, hand.set(0.5 - up * 0.1, KEYS - 0.25 + up * 0.9, -1.5))
      p.hand(0, hand.set(-0.6, KEYS - 0.5, -1.5), FLAT[0])
      if (near > 0 && works && Math.floor(t / 2.2 + 0.3) !== Math.floor(was / 2.2 + 0.3)) sound.tock(near * 0.6)
    }
  }
  function moves(f: Someone, seconds: number, stays: boolean) {
    if (f.busy && !f.alien) return sits(f, seconds)
    f.talks = Math.max(0, f.talks - seconds)
    let yaw = f.yaw
    const near = Math.hypot(me.x - f.x, me.z - f.z)
    f.pace = 0
    if (f.way && !f.talks && !stays) {
      const [x, z] = f.way[f.to]
      const [dx, dz] = [x - f.x, z - f.z]
      const far = Math.hypot(dx, dz)
      if (far < 0.6) f.to = (f.to + 1) % f.way.length
      else {
        yaw = Math.atan2(-dx, -dz)
        f.pace = stop.folk.find((o) => o.id === f.id)!.pace ?? 3
        const go = Math.min(far, f.pace * seconds)
        f.x += (dx / far) * go
        f.z += (dz / far) * go
      }
    } else if (near < 16) yaw = Math.atan2(-(me.x - f.x), -(me.z - f.z))
    f.yaw += Math.atan2(Math.sin(yaw - f.yaw), Math.cos(yaw - f.yaw)) * (1 - Math.exp(-4 * seconds))
    put(f.is.root, f.x, floor(f) - (f.alien ? 0 : (lie.land?.(f.x, f.z) ?? 0)), f.z, f.yaw)
    if (f.alien) (f.is as Alien).tick(seconds, f.pace, f.talks > 0)
    else { const p = f.is as Person; p.stride(seconds, f.pace, true); p.talk(f.talks > 0) }
  }
  function tasks(seconds: number) {
    const d = due()
    const now = d ? `${d.quest.id} ${d.step}` : ''
    if (now !== step) { step = now; had = asked(now); since = null; song = echo = fell = null; carries = down = null; typed = ''; dial = many = 0; held = walked = 0; told = -1 }
    blink.visible = false
    const lowers = Object.values(stop.tasks).find((t) => t.do === 'lower')
    if (lowers?.do === 'lower') {
      const was = low
      low = Math.max(0, Math.min(1, low + (down === null ? -seconds : seconds) / lowers.down))
      if (low !== was && Math.floor(low * 14) !== Math.floor(was * 14)) sound.tock(0.35)
      if (was < 1 && low === 1) sound.clang(3)
      if (down !== null && time - down > lowers.down + lowers.stays) down = null, note(lowers.late, 'stop')
    }
    if (!d) return
    for (const [on, t] of d.all) {
      if (t.do === 'ear') inEar(on, t, seconds)
      if (t.do === 'arrive' && stop.land && Math.hypot(me.x - stop.land[0], me.z - stop.land[1]) < 240) {
        // first one looks, and only then somebody says something about it
        if ((here += seconds) > 4) here = 0, done(on)
      }
      if (t.do === 'touch' && t.secs && since !== null) {
        const left = t.secs - (time - since)
        if (left < 0) since = null, had = new Set(), sound.warp('drop'), note(t.late!, 'stop')
        else if (Math.floor(left) !== Math.floor(left + seconds) && (left < 11 || Math.floor(left) % 10 === 0)) sound.tock(left < 11 ? 0.6 : 0.25)
      }
      if (t.do === 'face') {
        held = me.afoot && level(t.y) && faces(me, t) === 'yes' ? held + seconds : 0
        if (held > 1.4) held = 0, right(true), done(on)
      }
      if (t.do === 'reach' && level(t.y) && Math.hypot(me.x - t.spot[0], me.z - t.spot[1]) < t.within) right(true), done(on)
      if (t.do === 'along') {
        const f = folk.find((o) => o.id === t.with)!
        if (Math.hypot(me.x - f.x, me.z - f.z) < t.within) walked += seconds
        const line = Math.min(t.lines.length - 1, Math.floor((walked / t.secs) * t.lines.length))
        if (walked > 0 && line > told) { told = line; f.talks = 0; sound.mumble(false); note(`“${t.lines[line]}”`, 'stop') }
        if (walked > t.secs) walked = 0, right(true), done(on)
      }
      if (t.do === 'song' && song) {
        const n = Math.floor((time - song.from) / 0.62)
        if (n < t.notes.length && n > song.played) { song.played = n; sound.sing(NOTES[t.notes[n]], 1.1); props.find((p) => p.id === t.at)!.is.show!(t.notes[n]) }
      }
      if (t.do === 'drop' && fell !== null) {
        const [was, now_] = [time - seconds - fell, time - fell].map((s) => Math.min(1, (s / t.secs) ** 2))
        props.find((p) => p.id === t.at)!.is.show!(now_)
        // both at once, and a moment to look at it
        if (was < 1 && now_ === 1) sound.tock(0.9), sound.step(false, true)
        if (time - fell > t.secs + 1.6) right(true), done(on)
      }
      if (t.do === 'echo' && echo !== null) {
        const [p, late] = [props.find((o) => o.id === t.at)!, time - echo]
        // a flash that leaves, and the same one again when it is back
        blink.visible = late < 0.25 || Math.abs(late - t.after) < 0.16
        blink.position.set(p.x, lie.height(p.x, p.z) + p.is.mid - (lie.land?.(p.x, p.z) ?? 0), p.z)
        if (late > t.after + 1.5) echo = null, note('That was it. Once more', 'stop')
      }
    }
  }
  type Goal = [x: number, z: number, y?: number]
  const goals = (): Goal[] => {
    const all = plain()
    // on another floor: first the way there
    const now = me.y ?? 0
    if (lie.lead) return lie.lead([me.x, now, me.z], all)
    const led = set?.lead?.({ x: me.x, z: me.z, y: now }, all)
    if (led) return led
    const via = all.length && all.every(([, , y]) => y !== undefined && Math.abs(y - now) > 9) ? set?.via(now, all[0][2]!) : null
    return via ? [[...via, now]] : all
  }
  const plain = (): Goal[] => {
    const d = due()
    if (!d) return []
    const all = targets()
    const only = (id: string) => all.filter((a) => a.id === id).map((a): Goal => [a.x, a.z, a.y])
    return d.all.flatMap(([on, t]): Goal[] => (t.do === 'face' ? [t.from] : t.do === 'reach' || t.do === 'own' ? [[...t.spot, t.y]] : t.do === 'fetch' ? only(t.to) : t.do === 'shade' ? only(t.at) : t.do === 'lower' ? only(low === 1 ? t.of : t.at) : t.do === 'arrive' ? [] : t.do === 'pick' && t.of.length > 4 ? [] : of(t).flatMap((id) => (on && had.has(id) ? [] : all.filter((a) => a.id === id).map((a): Goal => [a.x, a.z, a.y])))))
  }
  lay()
  return {
    root, stop,
    /** Where there is something to do now, in the frame of the stop. */
    goals: (): Point[] => goals().map(([x, z]) => [x, z]),
    /** The moment that it is there, if that matters. */
    sun: () => { const t = Object.values(stop.tasks).find((o) => o.do === 'shade'); return t?.do === 'shade' && stop.sun !== undefined ? stop.sun + (t.hours[hour] - t.hours[0]) * 3_600_000 : null },
    within: () => !!set?.within(me.x, me.z, me.y ?? 0),
    roar: () => set?.roar?.() ?? null,
    wet: (x: number, z: number, y: number) => set?.wet?.(x, z, y) ?? null,
    sways: () => set?.sways?.() ?? null,
    seat: () => set?.seat?.() ?? null,
    rise: () => set?.rise?.(),
    hint(): { say: string; hint: string } | null {
      const d = due()
      const along = d?.all.find(([, t]) => t.do === 'along')?.[1]
      if (along?.do === 'along' && walked > 0) return { say: 'Out for a walk', hint: walked && aim ? `keep up: ${Math.floor((walked / along.secs) * 100)}%` : 'you are falling behind' }
      const face = d?.all.find(([, t]) => t.do === 'face')?.[1]
      const said = aim ? null : set?.says?.()
      if (said) return said
      if (!aim) return face?.do === 'face' && faces(me, face) !== 'far' ? { say: face.hint, hint: held > 0 ? 'there. Hold it' : 'look around' } : null
      const mine = set?.own.find((o) => o.id === aim!.id)
      if (mine) return { say: mine.name, hint: mine.hint }
      if (aim.id === DOOR) return door && door.open() ? { say: 'A blue door, on the house', hint: 'E to see where it goes' } : { say: door ? door.say : '', hint: 'E to try the door' }
      const t = way()?.[1]
      const f = folk.some((o) => o.id === aim!.id)
      if (!t) return f ? { say: aim.name, hint: 'E to talk' } : { say: aim.name, hint: again(aim.id) ? 'E to look at it again' : 'nothing to do with it right now' }
      if (t.do === 'fetch') return { say: aim.name, hint: t.items[aim.id] ? 'E to take it' : carries ? t.hint : f ? 'E to talk' : 'E to look at it' }
      if (t.do === 'code') return { say: `${aim.name}: ${typed.padEnd(4, '·')}`, hint: t.hint }
      if (t.do === 'lower') return { say: aim.name, hint: aim.id === t.of ? t.swap : down === null ? t.hint : low < 1 ? 'it is on its way' : `it stays for ${Math.ceil(t.down + t.stays - (time - down))} seconds` }
      if (t.do === 'shade') return { say: aim.name, hint: aim.id === t.at ? t.hint : t.lift }
      if (t.do === 'weigh') { const off = wrongBy(t, many); return { say: `${many} ${many === 1 ? 'penny' : 'pennies'}: ${Math.abs(off)} seconds too ${off < 0 ? 'slow' : 'fast'} a day`, hint: 'E for one more' } }
      if (t.do === 'song' && song) return time - song.from < t.notes.length * 0.62 ? { say: 'It sings', hint: 'listen' } : { say: `Play it back: ${song.right} of ${t.notes.length}`, hint: '1 to 4. E to hear it again' }
      if (t.do === 'echo' && echo !== null) return { say: 'It is on its way', hint: 'E when the flash is back' }
      if (t.do === 'touch' && t.secs && since !== null) return { say: aim.name, hint: `${t.hint}. ${Math.ceil(t.secs - (time - since))} seconds` }
      if (t.do === 'sneak') { const g = folk.find((o) => o.id === t.past)!; return { say: aim.name, hint: seen(g, me.x, me.z, t.sees) ? 'not now. The guard can see you' : t.hint } }
      return { say: aim.name, hint: t.do === 'talk' ? 'E to talk' : 'hint' in t ? t.hint : 'E' }
    },
    /** Whether it wants a number, from 1 to 4 or any, for whoever has no keys with numbers on them. */
    takes(): 'notes' | 'code' | null {
      const all = me.afoot && aim ? due()?.all : null
      return !all ? null : song && all.some(([, o]) => o.do === 'song' && o.at === aim!.id) ? 'notes' : all.some(([, o]) => o.do === 'code' && o.at === aim!.id) ? 'code' : null
    },
    key(code: string): boolean {
      if (!me.afoot) return false
      const t = due()?.all.find(([, o]) => o.do === 'song')
      const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code)
      if (song && t && t[1].do === 'song' && n >= 0 && aim?.id === t[1].at) {
        sound.sing(NOTES[n], 0.9)
        props.find((p) => p.id === aim!.id)!.is.show!(n)
        const next = sung(t[1].notes, song.right, n)
        if (next === null) song.right = 0, note('Not quite. It is patient. From the beginning', 'stop')
        else if ((song.right = next) === t[1].notes.length) song = null, setTimeout(() => { right(true); done(t[0]) }, 700)
        return true
      }
      const lock = due()?.all.find(([, o]) => o.do === 'code')
      if (lock?.[1].do === 'code' && aim?.id === lock[1].at && /^Digit\d$/.test(code)) {
        typed += code[5]
        sound.beep(true)
        if (typed.length < 4) return true
        const [on, c] = lock
        if (typed === c.right) right(true), done(on)
        else sound.beep(false), note(c.wrong[typed] ?? c.no, 'stop')
        typed = ''
        return true
      }
      return code === 'KeyE' && use()
    },
    tick(who: Me, seconds: number) {
      time += seconds
      me = who
      if (door) { const [x, z] = gateway(); if (door.tick(me.afoot && Math.hypot(me.x - x, me.z - z) < 11, seconds)) sound.door() }
      // the hills get there later than what stands on them
      if ((laid -= seconds) < 0) laid = 1.5, lay()
      tasks(seconds)
      if (set) set.tick({ me: { x: me.x, z: me.z, y: me.y ?? 0, yaw: me.yaw }, spot: lie.spot!(), ground: lie.ground?.() ?? 0, land: lie.land, past: behind, ride: (dy, along) => lie.ride?.(dy, along) }, seconds, { door: () => sound.door(), hum: () => sound.tock(0.3), bell: () => sound.chime(false), fire: () => sound.scratch(), rock: () => { sound.clang(4); sound.thump(9) }, thump: (force) => sound.thump(force), drip: () => sound.drip(), step: () => sound.step(false, true), sing: (hz, long, loud) => sound.sing(hz, long, loud) })
      const d = due()
      for (const p of props) p.is.root.visible = there(p.id) && !(p.kind === 'case' && low > 0.02)
      for (const p of props) {
        const t = d?.all.find(([, o]) => 'at' in o && o.at === p.id)?.[1]
        const found = Object.entries(stop.tasks).flatMap(([on, o]) => (o.do === 'dial' && o.at === p.id && behind(on) ? [o] : []))[0]
        if (p.kind === 'chimes') p.is.show!(-1)
        else if (p.kind === 'table' || p.kind === 'fender') p.is.show!(story().done.includes(stop.quest) ? 1 : 0)
        else if (p.kind === 'shaft') p.is.show!(low)
        else if (p.kind === 'keypad') p.is.show!(+behind('case:code'))
        else if (p.kind === 'slip') p.is.show!(+behind('case:back'))
        // a needle stays where somebody has found something
        else if (p.kind === 'radio' && found) p.is.show!(found.right / found.places)
        else if (p.kind === 'clock') { const c = Object.values(stop.tasks).find((o) => o.do === 'shade'); if (c?.do === 'shade') p.is.show!(c.hours[hour]) }
        else if (p.is.show) p.is.show(t?.do === 'dial' ? dial / t.places : t?.do === 'weigh' ? many : t?.do === 'beat' ? (time % t.every) / t.every : 0)
      }
      const alongside = d?.all.some(([, t]) => t.do === 'along')
      for (const f of folk) if (f.from || f.until) f.is.root.visible = about(f)
      for (const f of folk) moves(f, seconds, strolls.has(f.id) && !alongside)
      aim = null
      let best = 0.55
      // what a place does by itself goes first, before whoever stands next to it and likes to talk
      const busy = d?.all.some(([, t]) => t.do === 'own' && level(t.y) && Math.hypot(t.spot[0] - me.x, t.spot[1] - me.z) < 5)
      if (me.afoot && !busy) for (const t of targets()) {
        const [dx, dz] = [t.x - me.x, t.z - me.z]
        const far = Math.hypot(dx, dz)
        if (far > t.reach || !level(t.y)) continue
        const on = (-Math.sin(me.yaw) * dx - Math.cos(me.yaw) * dz) / (far || 1) - far * 0.01
        if (on > best) [best, aim] = [on, t]
      }
      const to = goals()
      marks.forEach((m, i) => {
        m.root.visible = !!to[i]
        if (!to[i]) return
        const [x, z, y] = to[i]
        const far = Math.hypot(x - me.x, z - me.z)
        m.root.visible = far > 7 && !set?.quiet?.()
        m.root.position.set(x, floor({ x, z, y }) - (lie.land?.(x, z) ?? 0), z)
        m.tick(seconds, far)
      })
    },
    dispose() {
      set?.dispose()
      for (const m of marks) m.dispose()
      for (const f of folk) if (!f.alien) (f.is as Person).dispose()
      scrap(root)
    },
  }
}
export type Running = ReturnType<typeof runStop>

// ---------- those on the earth ----------
const NEAR = 1400
/** How far one is still there: the launch site is looked at from across the water. */
const nearOf = (s: Stop) => { const far = s.land ? Math.hypot(...s.land) : 0; return s.seen ?? (s.later ? 9000 : far > 2000 ? far + NEAR : far > 900 ? 2600 : NEAR) }
/** The stop that one is at, for the board at its door. */
let at: Stop | null = null
export const stopHere = () => at
export function startStops(scene: T.Object3D, sound: ReturnType<typeof startSound>, paper: string, monuments: Monuments) {
  type Is = { run: Running; mark: string; x: number; z: number; turn: number; over: number }
  let is = null as Is | null
  const all = STOPS.flatMap((s) => ('mark' in s.on ? [{ s, mark: s.on.mark }] : []))
  const local = (x: number, z: number): Point => turned(0, 0, -is!.turn, [x - is!.x, z - is!.z])
  const world = (p: Point): Point => turned(is!.x, is!.z, is!.turn, p)
  const end = () => { if (is) sound.rocket(null); is?.run.dispose(); is = at = null }
  const leave = end
  let up = 0
  let over: Point = [0, 0]
  let far = Infinity
  const place = () => { is!.run.root.position.set(is!.x, 0, is!.z); is!.run.root.rotation.y = (-is!.turn * Math.PI) / 180 }
  return {
    /** Where there is something to do, in the scene. */
    where: (): Point[] => (is && !quiet(is.run.stop.quest) ? is.run.goals().map(world) : []),
    /** Which quest is at home here. */
    quest: () => is?.run.stop.quest ?? null,
    near: (x: number, z: number) => { if (!is) return null; const [u, v] = local(x, z); return is.run.stop.land && Math.hypot(u - is.run.stop.land[0], v - is.run.stop.land[1]) < 120 ? is.run.stop.name : null },
    hint: () => is?.run.hint() ?? null,
    key: (code: string) => is?.run.key(code) ?? false,
    takes: () => is?.run.takes() ?? null,
    tick(eyes: Eyes, seconds: number) {
      const many = all.flatMap(({ s, mark }) => { const spot = monuments.spot(mark); return spot && Math.hypot(spot.x - eyes.x, spot.z - eyes.z) < nearOf(s) ? [{ s, mark, ...spot }] : [] })
      // some places have more than one: what the story is about first, and then whatever is closest
      if (many.length > 1) { const off = ({ s, x, z, turn }: (typeof many)[number]) => { const [u, v] = turned(0, 0, -turn, [eyes.x - x, eyes.z - z]); return (dueAt(story(), s) ? 0 : 1e6) + Math.hypot(u - (s.land?.[0] ?? 0), v - (s.land?.[1] ?? 0)) }; const by = new Map(many.map((o) => [o, off(o)])); many.sort((a, b) => by.get(a)! - by.get(b)!) }
      const found = many[0] as (typeof many)[number] | undefined
      if (is && (found?.mark !== is.mark || found.s !== is.run.stop)) leave()
      if (!found) return
      if (!is) {
        const made: Is = { run: null!, mark: found.mark, x: found.x, z: found.z, turn: found.turn, over: found.over }
        is = made
        made.run = runStop(found.s, { paper, ground: () => lift(made.x, made.z) + made.over, spot: () => ({ x: made.x, z: made.z, turn: made.turn }), ride: (dy, along) => { up += dy; if (along) over = [over[0] + along[0], over[1] + along[1]] }, talk: (who, secs) => monuments.talk(made.mark, who, secs), height: (u, v) => { const [x, z] = turned(made.x, made.z, made.turn, [u, v]); return lift(x, z) + Math.max(0, support(x, z, 1.5)) }, land: (u, v) => lift(...turned(made.x, made.z, made.turn, [u, v])) }, sound)
        scene.add(made.run.root)
        at = found.s
      }
      Object.assign(is, { x: found.x, z: found.z, turn: found.turn, over: found.over })
      place()
      const [x, z] = local(eyes.x, eyes.z)
      far = Math.hypot(x, z)
      is.run.tick({ x, z, y: eyes.y - 5, yaw: eyes.yaw + (is.turn * Math.PI) / 180, afoot: eyes.afoot }, seconds)
      if (found.s.later) sound.rocket(is.run.roar())
    },
    shift([x, z]: readonly [number, number]) { if (is) { is.x -= x; is.z -= z; place() } },
    /** The moment it is where a clock turns the day, for as long as there is something to find by it. Nowhere else does the story touch the time. */
    sun: () => (is && far < 800 && Object.entries(is.run.stop.tasks).some(([on, t]) => t.do === 'shade' && wants(story(), on)) ? is.run.sun() : null),
    /** Whether one is in one of its rooms. */
    within: () => !!is?.run.within(),
    /** Water to swim in, for somebody in the scene. */
    wet(x: number, z: number, y: number) { const o = is?.run.wet(...local(x, z), y); return o ? { ...o, air: o.air && world(o.air) } : null },
    /** What a ride does to one's eyes just now. */
    sways: () => is?.run.sways() ?? null,
    /** Where one sits, in the scene, as it is for any other chair. */
    seat(): { x: number; y: number; z: number; yaw: number; lie: boolean; wet: boolean; eye?: undefined } | null {
      const s = is?.run.seat()
      if (!s) return null
      const [x, z] = world([s.x, s.z])
      return { x, z, y: lift(is!.x, is!.z) + is!.over - lift(x, z) + s.y + (2.75 * wishes().tall) / 5.8, yaw: s.yaw - (is!.turn * Math.PI) / 180, lie: false, wet: false }
    },
    /** Gets up, and says where to stand then. */
    rise(): Point | null { const s = is?.run.seat(); is?.run.rise(); return s ? world(s.up) : null },
    /** How far a lift has taken whoever plays since this was asked the last time. */
    taken: () => { const by = up; up = 0; return by },
    /** And how far something has carried them along, in the scene. */
    carried: (): Point | null => { const by = over; over = [0, 0]; return by[0] || by[1] ? by : null },
    /** For whoever looks after it while this is being built. */
    state: () => is && { mark: is.mark, x: is.x, z: is.z, turn: is.turn, goals: is.run.goals(), hint: is.run.hint() },
    dispose: end,
  }
}
/** Whether the story is at one of the stops right now. */
export const touring = () => STOPS.some((s) => 'mark' in s.on && Object.keys(s.tasks).some((on) => wants(story(), on)))
