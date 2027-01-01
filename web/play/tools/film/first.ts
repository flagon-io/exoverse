/**
 * The pictures of "Sit Down First", No. 1: how the bridges were made, and who made them. The script is docs/comics/sit-down-first.md, and what is
 * said is in content/comics/sit-down-first/issue.json. No Pell is shown whole: a back, or something in front of the face.
 */
import * as T from 'three'
import { DAY, hills, row, scene } from './ages'
import { band, COLORS, through } from './band'
import { soft } from './hands'
import { hostel } from './hostel'
import { landing } from './landing'
import { ollum, OLLUM } from './ollum'
import { pell, type Pell } from './pells'
import { HIMSELF } from './quick'
import { type Air, build, halo, lens, NIGHT, type Panel, v } from './scarf'
import { blob, flowers, grass, ridges, rocks, sky, smoke, strew, trees } from './scenic'
import { somebody } from './somebody'
import type { V } from './studio'
import { world } from './worlds'
import { paint } from '@/scene/people/species/kit'
import { worm } from '@/engine/paint/clay'

const [INK, WARM, CREAM] = ['#2b2438', '#ffd98a', '#fff6e0']
const ANYBODY = HIMSELF('#5a3a2a')
type Who = keyof typeof OLLUM
/** In the order of the bridge. */
const SIX = ['anon', 'byandby', 'presently', 'meanwhile', 'soon', 'eventually'] as const satisfies readonly Who[]
/** There were only ever three kinds. ATE: what each of the six has had. */
const [RED, YELLOW, BLUE] = ['#ff5a48', '#ffdf55', '#4aa4ff']
const ATE = [[RED], [RED, YELLOW], [YELLOW], [YELLOW, BLUE], [BLUE], [RED, BLUE]]
/** The world of the Ollum: blue hills at night, and green ones by day. */
const EVE: Air = { ...NIGHT, sky: ['#0c0d30', '#141748', '#20246a', '#34378c', '#5450a8', '#8468bc', '#c890c4'], sun: '#fff0d0', way: [0.35, 0.62, 0.7], power: 0.95, over: '#c8c4ff', under: '#6a5484', much: 0.85, shade: 90, stars: 420 }
const NOON: Air = { ...DAY, way: [-0.45, 0.62, 0.62], shade: 90 }
const DAWN: Air = { ...DAY, sky: ['#3f7fc0', '#6aa4d4', '#9cc4dc', '#d8d8d0', '#ffe0b0', '#ffc890'], sun: '#ffe4b8', way: [-0.6, 0.5, 0.5], over: '#ffeede', under: '#a08a7a', shade: 120 }
const [BLUE_LEAF, GREEN_LEAF]: [string, string, string][] = [['#34509c', '#4470b4', '#68a0c8'], ['#3f8a58', '#5cae5e', '#94d470']]
const low = (x: number, z: number) => 1.4 * Math.sin(x / 26 + 0.6) * Math.cos(z / 40)
const bowlLike = (x: number, z: number) => low(x, z) + Math.max(0, Math.abs(x) - 40) * 0.16
type S = T.Object3D
const put = (g: T.Group, at: V, turn = 0, k = 1) => { g.position.set(...at); g.rotation.y = turn; g.scale.setScalar(k); return g }
const little = (s: S, at: V, turn: number, k: number, how: Pell) => { const g = put(new T.Group(), at, turn, k); pell(g, how); s.add(g); return g }
/** One of the first stones: a pebble, with a light corner, that shines a little. */
function pebble(s: S, at: V, r: number, color: string, turn = 0) {
  const g = put(new T.Group(), at, turn)
  soft(g, (c) => { c.add([blob(0, 0, 0, r, 0.72, 0.86)], paint(color)); c.add([blob(-r * 0.36, r * 0.34, r * 0.56, r * 0.2, 0.6, 0.5)], paint('#ffffff')) })
  s.add(g)
  return g
}
/** What stands and grows there by day. */
function noon(s: S, high = bowlLike, seed = 4) {
  hills(s, '#7cc860', high)
  ridges(s, seed, [['#a8dcd4', 58, 24], ['#78c8ac', 38, 16], ['#5cb47c', 24, 8]])
  sky(s, (_, __, cloud) => { cloud(-120, 132, 1.6, '#ffffff'); cloud(60, 160, 1.1, '#fffaf0'); cloud(170, 110, 1.4, '#ffffff') })
}
function night(s: S, high = bowlLike, seed = 9) {
  hills(s, '#4a5cb0', high)
  ridges(s, seed, [['#4a4a9c', 30, 12], ['#3a3d88', 18, 8]])
}
/** A lamp on a post, large enough for a hill to see. */
function lampPost(s: S, at: V, k = 1) {
  const g = build(s, (m) => m.can(0, 0, 0, 0.32, 9, INK, 0.26, 10).box(0, 9, 0, 2.6, 0.3, 2.6, INK, true).box(0, 12, 0, 2.6, 0.3, 2.6, INK, true).shine(0, 9.3, 0, 2, 2.7, 2, WARM).cut([[-1.6, 12.3], [1.6, 12.3], [0, 13.7]], 0, 3, INK), at)
  g.scale.setScalar(k)
  return halo(s, [at[0], at[1] + 10.6 * k, at[2]], 6.4 * k, '#ffc860', 0.3)
}
/** Six of them walk away from us, or toward us, hand in hand, and it stays behind them. */
function six(s: S, spot: (t: number, side: number, lift: number) => T.Vector3 | V, t: number, k: number, turn: number, who: readonly Who[] = SIX) {
  who.forEach((w, i) => {
    const p = spot(t + ((i * 7) % 5) * 0.004, -1 + (2 * i + 1) / 6, 0.2) as T.Vector3
    ollum(s, (Array.isArray(p) ? p : p.toArray()) as V, w, { k: k * [1.08, 0.95, 1.04, 0.97, 0.92, 1.1][i], turn: turn + (2.5 - i) * -0.06, step: (i % 2 ? -1 : 1) * 1.1, lean: 0.03, left: [-4.1, 4.3, -0.7], right: [4.1, 4.3, -0.7], smile: 1.1 })
  })
}

/** A spot next to one of them, as the world counts. */
const from = (o: T.Object3D, at: V) => { o.updateMatrixWorld(); return o.localToWorld(v(at)).toArray() as V }

export const FIRST: Record<string, Panel> = {
  // the cover: one who has no color, with a lamp, and nobody else as far as one can see
  'first-0': scene(EVE, ({ scene: s }) => {
    night(s)
    const o = ollum(s, [1.5, 0, 0], 'stone', { k: 3, turn: Math.PI - 0.16, lamp: true, left: [-3.6, 3.6, -1.8], right: [4.3, 7.4, -2.6], look: [0.55, 0.35], smile: 1.1 })
    trees(s, strew(4, 40, [-80, 80], [-90, 24], bowlLike, (x, z) => Math.abs(x) > 24 || z < -30, [0.8, 1.4]), { trunk: '#4a3a68', leaf: BLUE_LEAF }, 3)
    grass(s, strew(8, 200, [-40, 40], [14, 50], bowlLike, () => true, [0.9, 1.7]), ['#4a62b4', '#6480cc', '#8aa4e0'])
    flowers(s, strew(9, 40, [-30, 30], [20, 48], bowlLike, () => true, [0.8, 1.3]), ['#ffe08a', '#ffffff', '#ff9ac8'])
    const camera = lens(40, [0, 13, 84], [0, 25, 0])
    return { camera, tick: () => o.glow(camera) }
  }, [1440, 1800]),

  // ---------- nobody ----------
  'first-1a': scene(EVE, ({ scene: s }) => {
    // hills, one next to another, and two of them have eyes
    night(s)
    ollum(s, [-26, 0, -20], 'stone', { k: 3.4, turn: Math.PI - 0.2, look: [0.3, 0.4], eyes: 1.2, sit: true, left: [-4.4, 2.8, -1.6], right: [4.4, 2.8, -1.6] })
    ollum(s, [30, 0, -34], 'slate', { k: 3.6, turn: Math.PI + 0.24, look: [-0.4, 0.4], eyes: 1.05, sit: true, left: [-4.4, 2.8, -1.6], right: [4.4, 2.8, -1.6] })
    const hump = (x: number, z: number, r: number, c: string) => soft(s, (k) => k.add([blob(x, -r * 0.3, z, r, 0.9, 0.8)], paint(c)))
    hump(-78, -50, 30, '#5a68b8'); hump(86, -66, 34, '#525fae'); hump(2, -84, 32, '#4c58a6')
    trees(s, [...strew(4, 40, [-130, 130], [-40, 16], bowlLike, (x, z) => Math.abs(x) > 56 && z > -34, [1, 1.7]), [-78, 19, -46, 1.2], [-88, 16, -44, 0.9], [86, 23, -60, 1.3], [98, 20, -58, 1]], { trunk: '#4a3a68', leaf: BLUE_LEAF }, 3)
    grass(s, strew(8, 260, [-70, 70], [10, 56], bowlLike, () => true, [0.9, 1.7]), ['#4a62b4', '#6480cc', '#8aa4e0'])
    return { camera: lens(29, [0, 11, 92], [0, 17.5, 0]) }
  }, [2300, 700]),
  'first-1b': scene({ ...DAY, way: [-0.4, 0.6, 0.7] }, ({ scene: s }) => {
    // spring: two of them, and one of them says something
    noon(s)
    ollum(s, [-13, 0, 0], 'stone', { k: 1.9, turn: Math.PI - 0.34, sit: true, look: [0.9, 0.1], left: [-4.2, 3, -1.8], right: [4, 3, -1.8] })
    ollum(s, [13, 0, 0], 'slate', { k: 2, turn: Math.PI + 0.3, sit: true, look: [0, 0.2], left: [-4.2, 3, -1.8], right: [4.2, 3, -1.8], smile: 0.6 })
    trees(s, [[-34, 0, -20, 1.6], [34, 0, -24, 1.8], [-46, 1, -8, 1.3], [48, 1, -10, 1.4], [0, 0, -34, 1.5]], { leaf: ['#e878a8', '#ff9ec4', '#ffd0e0'] }, 3)
    flowers(s, strew(9, 90, [-40, 40], [8, 34], bowlLike, () => true, [0.9, 1.6]), ['#ffe08a', '#ffffff', '#ff9ac8'])
    return { camera: lens(34, [0, 13, 66], [0, 14, 0]) }
  }, [1300, 1000]),
  'first-1c': scene({ ...DAWN, sky: ['#8a9cc0', '#a8b8d4', '#c8d4e4', '#e4e8ec', '#f4ece4'], over: '#eef4ff', under: '#9098b0' }, ({ scene: s }) => {
    // winter, and the other one has thought about it. Nobody has moved
    hills(s, '#eef2fa', bowlLike)
    ridges(s, 4, [['#c4d0e4', 58, 24], ['#b0c0dc', 38, 16], ['#d4deee', 24, 8]])
    ollum(s, [-13, 0, 0], 'stone', { k: 1.9, turn: Math.PI - 0.34, sit: true, look: [0.9, 0.1], left: [-4.2, 3, -1.8], right: [4, 3, -1.8] })
    ollum(s, [13, 0, 0], 'slate', { k: 2, turn: Math.PI + 0.3, sit: true, look: [-0.9, 0.1], left: [-4.2, 3, -1.8], right: [4.2, 3, -1.8], smile: 1.2 })
    // snow lies on them as it does on everything
    soft(s, (c) => { const w = paint('#ffffff'); for (const [x, k, t] of [[-13, 1.9, -0.34], [13, 2, 0.3]] as const) { const y = -1.9 * k; for (const [a, h, b, r] of [[-2.7, 6.9, 0.2, 1.25], [2.7, 6.9, 0.2, 1.25], [0, 10.4, 0.3, 1.9], [-1.4, 10.1, 0.4, 1.2], [1.5, 10, 0.4, 1.2]]) c.add([blob(x + (a * Math.cos(t)) * k, y + h * k, b * k, r * k, 0.4)], w) } })
    trees(s, [[-34, 0, -20, 1.6], [34, 0, -24, 1.8], [-46, 1, -8, 1.3], [48, 1, -10, 1.4], [0, 0, -34, 1.5]], { leaf: ['#e8eef8', '#f4f8ff', '#ffffff'], kind: 'pine' }, 3)
    return { camera: lens(34, [0, 13, 66], [0, 14, 0]) }
  }, [1300, 1000]),

  // ---------- the stones ----------
  'first-2a': scene(NOON, ({ scene: s }) => {
    // they lie about between the others, in a stream bed, and one foot stands next to them
    noon(s, low)
    rocks(s, strew(6, 150, [-30, 30], [-14, 26], low, () => true, [0.35, 1.1]).map(([x, y, z, k]) => [x, y + 0.1, z, k]), ['#b8b4b0', '#a0a4ac', '#ccc4b8', '#8e98a0'])
    ;[RED, BLUE, YELLOW, RED, BLUE, YELLOW].forEach((c, i) => pebble(s, [[-9.5, -4.2, 0.4, 5.2, 10, 1.5][i], low(0, 0) + 1.5, [9, 5.5, 12, 6.5, 10.5, 1][i]], 1.55, c, i))
    ollum(s, [-4, 0, -34], 'stone', { k: 2.6, turn: Math.PI, look: [0.2, -0.9], lean: 0.1, left: [-3.8, 2.6, -2.6], right: [3.8, 2.6, -2.6] })
    grass(s, strew(8, 120, [-40, 40], [-20, 30], low, (x) => Math.abs(x) > 17, [0.9, 1.7]), ['#4f9a48', '#6cbc58', '#98dc78'])
    return { camera: lens(38, [0, 11, 42], [0, 7.4, 0]) }
  }, [1700, 950]),
  'first-2b': scene(NOON, ({ scene: s }) => {
    // stone and moss still, a red pebble between two fingers, and a mouth that is wide already
    noon(s)
    const o = ollum(s, [0, 0, 0], 'stone', { k: 3, turn: Math.PI - 0.12, look: [0.85, -0.7], left: [-3.8, 3, -1.6], right: [2.9, 5, -3.2], smile: 1.5, eyes: 1.6, offer: true })
    pebble(s, from(o.root, [2.9, 5.55, -3.9]), 2.3, RED)
    return { camera: lens(34, [0, 21, 56], [0, 23.5, 0]) }
  }, [1100, 1000]),
  'first-2c': scene(NOON, ({ scene: s }) => {
    // the end of that season
    noon(s)
    ollum(s, [-11, 0, 0], 'anon', { k: 2.1, turn: Math.PI - 0.3, look: [0.3, 0.1], left: [-4.4, 3.4, -1], right: [3.6, 3.2, -1.4], smile: 1.4, eyes: 1.6 })
    ollum(s, [13, 0, -4], 'slate', { k: 2.1, turn: Math.PI + 0.5, look: [-0.6, 0.05], left: [-4, 3.2, -1.6], right: [4.4, 3.2, -0.6], smile: 0.2, eyes: 1.7 })
    trees(s, [[-38, 0, -20, 1.6], [38, 0, -24, 1.8], [0, 0, -34, 1.5]], { leaf: GREEN_LEAF }, 3)
    return { camera: lens(36, [0, 13, 63], [0, 15, 0]) }
  }, [1300, 1000]),
  'first-2d': scene(NOON, ({ scene: s }) => {
    // thousands, and one can count about thirty
    const rise = (_: number, z: number) => Math.max(0, -z - 10) * 0.34
    noon(s, rise)
    const all: Who[] = ['stone', ...SIX, 'slate']
    let n = 0
    for (const [z, many, k] of [[-6, 7, 1.7], [-36, 9, 1.8], [-68, 11, 1.9], [-104, 13, 2]] as const) row(many, (i) => {
      const x = (i - (many - 1) / 2) * (22 + (-z) * 0.02) + ((i * 7 + n) % 5) - 2
      const who = all[(n * 5 + i * 3) % all.length]
      ollum(s, [x, rise(x, z), z + ((i * 11) % 7)], who, { k: k * (0.86 + ((i * 13 + n) % 7) * 0.045), turn: Math.PI + (((i * 5) % 7) - 3) * 0.12, look: [(((i * 3) % 5) - 2) * 0.35, 0.1], sit: (i + n) % 4 === 1, left: [-4.3, 3.2, -1], right: [4.3, 3.2, -1], smile: 0.8 + ((i * 3) % 4) * 0.2 })
      if (i === many - 1) n++
    })
    grass(s, strew(8, 200, [-70, 70], [8, 44], rise, () => true, [0.9, 1.7]), ['#4f9a48', '#6cbc58', '#98dc78'])
    return { camera: lens(38, [0, 24, 92], [0, 17, -20]) }
  }, [1700, 1000]),

  // ---------- the harmony ----------
  'first-3a': scene(EVE, ({ scene: s }) => {
    // one of each color, in a half circle, and between them exactly as much of each
    night(s)
    SIX.forEach((w, i) => { const a = (i - 2.5) * 0.42; ollum(s, [Math.sin(a) * 46, 0, 26 - Math.cos(a) * 40], w, { k: 1.85, turn: Math.PI - a * 0.8, sit: true, look: [-a * 0.5, -0.5], left: [-4, 3, -2.2], right: [4, 3, -2.2], smile: 0.7 }) })
    ATE.forEach((all, i) => all.forEach((c, n) => { const a = (i - 2.5) * 0.4; pebble(s, [Math.sin(a) * 17 + (n - (all.length - 1) / 2) * 2.5, 1, 27 - Math.cos(a) * 9], 1.15, c, i + n) }))
    grass(s, strew(8, 160, [-60, 60], [26, 54], bowlLike, () => true, [0.9, 1.7]), ['#4a62b4', '#6480cc', '#8aa4e0'])
    return { camera: lens(29, [0, 21, 82], [0, 9.6, 0]) }
  }, [2300, 720]),
  'first-3b': scene(EVE, ({ scene: s }) => {
    night(s)
    ollum(s, [-15, 0, 0], 'soon', { k: 2.5, turn: Math.PI - 0.4, look: [0.8, 0], left: [-3.8, 3, -1.6], right: [3.4, 4.8, -2.4], smile: 1, eyes: 1.6 })
    ollum(s, [16, 0, -3], 'presently', { k: 2.5, turn: Math.PI + 0.4, look: [-0.8, 0], left: [-3.4, 3.4, -2], right: [3.8, 3, -1.6], smile: 1.2 })
    return { camera: lens(36, [0, 17, 62], [0, 19, 0]) }
  }, [1300, 1000]),
  'first-3c': scene(EVE, ({ scene: s }) => {
    // their hands, one next to the other in a ring, and what comes of it
    const rings = [halo(s, [0, 8, 9], 25, '#ffd040', 0.24), halo(s, [0, 8, 10], 13, '#ffe88a', 0.4)]
    SIX.forEach((w, i) => {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6
      const { body, dark } = OLLUM[w]
      soft(s, (c) => {
        const at = (r: number, side = 0, z = 0): V => [Math.sin(a) * r + Math.cos(a) * side, 8 + Math.cos(a) * r - Math.sin(a) * side, 14 + z]
        c.add(worm([at(40), at(24), at(12.5)], [5.4, 4.4, 3.4], { sides: 18, steps: 14 }), paint(body))
        c.add([blob(...at(10.4), 3.6, 1, 0.8)], paint(body))
        for (let f = 0; f < 3; f++) c.add(worm([at(9.6, (f - 1) * 2.2, 1), at(6.8, (f - 1) * 1.95, 1.8), at(4.4, (f - 1) * 1.5, 1.3)], [1.28, 1.2, 1], { sides: 12, steps: 8 }), paint(f % 2 ? body : dark))
      })
    })
    const light = new T.PointLight('#ffd860', 380, 60, 1.5); light.position.set(0, 8, 24); s.add(light)
    soft(s, (c) => c.add([blob(0, 8, 13, 3.3)], paint('#ffe27a')))
    const camera = lens(36, [0, 8, 62], [0, 8, 0])
    return { camera, tick: () => { for (const r of rings) r(camera) } }
  }, [1300, 1000]),

  // ---------- the lamp ----------
  'first-4a': scene(EVE, ({ scene: s }) => {
    const ridge = (x: number, z: number) => 10 * Math.exp(-((z + 6) ** 2) / 700) + low(x, z)
    night(s, ridge)
    const o = ollum(s, [-15, ridge(-15, -6), -6], 'stone', { k: 1.7, turn: Math.PI - 0.7, look: [0.6, 0.4], left: [-4.2, 3.2, -0.8], right: [4.4, 5.4, -1.8], lamp: true })
    trees(s, strew(4, 30, [-90, 90], [-60, 10], ridge, (x) => Math.abs(x) > 34, [0.8, 1.4]), { trunk: '#4a3a68', leaf: BLUE_LEAF }, 3)
    grass(s, strew(8, 200, [-60, 60], [2, 50], ridge, () => true, [0.9, 1.7]), ['#4a62b4', '#6480cc', '#8aa4e0'])
    const camera = lens(40, [0, 14, 74], [0, 25, 0])
    return { camera, tick: () => o.glow(camera) }
  }, [1700, 1050]),
  'first-4b': scene({ ...EVE, stars: 700 }, ({ scene: s }) => {
    // far out there, one more
    const at: V = [34, 62, -300]
    const rings = [halo(s, at, 15, '#ffd98a', 0.24), halo(s, at, 5, '#ffe9a8', 0.7), halo(s, at, 1.8, '#fffbe8', 1)]
    night(s, low)
    // whoever has been looking that way all along
    const o = ollum(s, [-24, low(-24, -10), -10], 'stone', { k: 1.7, turn: -0.42, look: [0.4, 0.5], left: [-4.2, 3.2, -0.8], right: [4.4, 4.2, -1.8], lamp: true })
    const camera = lens(44, [0, 9, 60], [0, 24, -60])
    return { camera, tick: () => { for (const r of rings) r(camera); o.glow(camera) } }
  }, [1300, 1000]),
  'first-4c': scene(EVE, ({ scene: s }) => {
    night(s)
    ollum(s, [0, 0, 0], 'stone', { k: 3.1, turn: Math.PI - 0.06, look: [0.35, 0.35], eyes: 2, left: [-3.6, 3, -1.6], right: [3.6, 3, -1.6], smile: 1.5 })
    const light = new T.PointLight('#ffcf7a', 700, 60, 1.4); light.position.set(16, 31, 30); s.add(light)
    return { camera: lens(32, [0, 24, 56], [0, 26, 0]) }
  }, [1300, 1000]),

  // ---------- the first bridge ----------
  'first-5': scene(EVE, ({ scene: s }) => {
    // from their side: six backs, and the way that begins under their feet
    const rise = (x: number, z: number) => low(x, z) + Math.max(0, z - 10) * 0.1
    night(s, rise)
    const to: V = [70, 78, -430]
    world(s, { at: to, r: 46, sea: '#8a6fe0', land: '#ff9ac0', grows: 'trees' }, 5)
    const line = new T.CatmullRomCurve3([v([-6, 0.5, 54]), v([-4, 1.2, 22]), v([0, 8, -20]), v([20, 34, -90]), v([44, 74, -190]), v([60, 124, -310]), v([70, 126, -430])], false, 'centripetal')
    const spot = through(line, (t) => 15 + 6 * t)
    band(s, spot, 'bridge', { up: 0, over: 0.2, both: true, till: [0.31, 0.32, 0.305, 0.325, 0.345, 0.315] })
    const lit: V = [70, 126, -416]
    const rings = [halo(s, lit, 17, '#ffd98a', 0.34), halo(s, lit, 5, '#fff0b8', 0.9)]
    six(s, spot, 0.29, 1.5, -0.24)
    // it glows along both of its edges
    for (const e of [-1.12, 1.12]) soft(s, (c) => c.add(worm(Array.from({ length: 16 }, (_, i): V => { const p = spot((i / 15) * 0.3, e, 0.3) as unknown as T.Vector3; return (Array.isArray(p) ? p : p.toArray()) as V }), Array.from({ length: 16 }, () => 0.42), { sides: 8, steps: 60 }), paint('#ffd040')))
    // and those who came along to wave
    for (const [who, x, z, k, t] of [['stone', -44, 0, 1.9, -0.9], ['slate', 40, 6, 1.8, 0.7], ['meanwhile', -64, -22, 2, -1], ['anon', 62, -18, 2, 0.8]] as const) ollum(s, [x, rise(x, z), z], who, { k, turn: t, look: [0, 0.2], left: [-4.9, 8.4, -0.8], right: [4.4, 3.4, -0.6] })
    trees(s, strew(4, 40, [-150, 150], [-90, 16], rise, (x) => Math.abs(x) > 84, [0.9, 1.6]), { trunk: '#4a3a68', leaf: BLUE_LEAF }, 3)
    grass(s, strew(8, 260, [-80, 80], [16, 62], rise, (x) => Math.abs(x + 5) > 19, [0.9, 1.7]), ['#4a62b4', '#6480cc', '#8aa4e0'])
    const camera = lens(46, [-2, 23, 82], [6, 30, -20])
    return { camera, tick: () => { for (const r of rings) r(camera) } }
  }),
  'first-5b': scene({ ...EVE, stars: 200 }, ({ scene: s }) => {
    // a kitchen, and one of the Pells at the stove. Something is in front of the window that wasn't there before
    build(s, (m) => {
      m.box(0, -1, -14, 90, 1, 60, '#a86a48', true)
      m.box(-19, 0, -9, 24, 24, 1, '#f0c890', true).box(19, 0, -9, 24, 24, 1, '#f0c890', true).box(0, 0, -9, 15, 5.6, 1, '#f0c890', true).box(0, 16.2, -9, 15, 8, 1, '#f0c890', true)
      m.box(0, 5, -8.6, 16.6, 0.9, 2, '#8a4a38', true).box(0, 15.8, -8.6, 16.6, 0.9, 1.4, '#8a4a38', true).box(-7.6, 5, -8.6, 0.9, 11, 1.4, '#8a4a38', true).box(7.6, 5, -8.6, 0.9, 11, 1.4, '#8a4a38', true)
      m.box(0, 0, -5.4, 13, 3.4, 4.6, '#4f6a9c', true).box(0, 3.4, -5.4, 13.8, 0.5, 5.2, '#7a94c0', true).box(-3, 0.6, -3, 4, 1.9, 0.2, INK, true).shine(-3, 0.8, -2.86, 3.3, 1.4, 0.1, '#ff9a48')
      m.bar([-15, 14, -8], [-9, 14, -8], 0.18, INK).each(3, (i) => m.can(-14 + i * 2.2, 11, -7.8, 0.9, 1.4, ['#d8583f', '#e8b23a', '#3f8f98'][i], 0.9, 16))
      m.box(13, 9, -8, 8, 0.4, 2, '#8a4a38', true).each(4, (i) => m.can(10.4 + i * 1.8, 9.4, -8, 0.6, 1.3, ['#fff6e0', '#e88a8a', '#fff6e0', '#8ac0b0'][i], 0.75, 16))
    })
    soft(s, (c) => c.add([new T.LatheGeometry([[0, 0], [1.9, 0], [2.3, 1], [2.2, 2.5], [2.4, 2.6], [2.4, 2.9], [2, 2.9], [1.9, 2.4], [0, 2.4]].map(([a, b]) => new T.Vector2(a, b)), 34).translate(2.6, 3.9, -5.2)], paint('#5a4a7c')).add([new T.CylinderGeometry(1.95, 1.95, 0.1, 30).translate(2.6, 6.5, -5.2)], paint('#ffb04a')))
    smoke(s, [2.6, 7.6, -5.4], 0.42, '#fff6ea', 4, 0.2)
    // two eyes as large as the window
    ollum(s, [0.6, -37, -36], 'soon', { k: 5.6, turn: Math.PI, look: [-0.12, -0.55], eyes: 1.8, smile: 1.4 })
    little(s, [-1.6, 0, 3.4], Math.PI - 0.22, 1.5, { dress: '#3f9a86' })
    const inside = new T.PointLight('#ffd89a', 520, 60, 1.4); inside.position.set(6, 15, 9); s.add(inside)
    return { camera: lens(38, [0, 9, 32], [0, 8.6, 0]) }
  }, [1200, 1000]),

  // ---------- soup ----------
  'first-6a': scene({ ...DAWN }, ({ scene: s }) => {
    noon(s, low, 7)
    ;(['presently', 'meanwhile', 'soon', 'eventually'] as const).forEach((w, i) => ollum(s, [-27 + i * 19, low(-27 + i * 19, -20), -20 - Math.abs(i - 1.6) * 3], w, { k: 2.1, turn: Math.PI + (1.6 - i) * -0.16, lean: 0.2, look: [(1.6 - i) * 0.3, -0.95], left: [-3.8, 3, -1.4], right: [3.8, 3, -1.4], smile: 1.3, eyes: 1.6 }))
    little(s, [2, low(2, 26), 26], Math.PI + 0.1, 1.35, { dress: '#3f9a86' })
    flowers(s, strew(9, 60, [-30, 30], [10, 40], low, (x) => Math.abs(x - 2) > 5, [0.8, 1.3]), ['#ffe08a', '#ffffff', '#ff9ac8'])
    return { camera: lens(42, [2, 8, 56], [1, 14, 0]) }
  }, [1500, 1050]),
  'first-6b': scene({ ...DAWN }, ({ scene: s }) => {
    // they sat down
    noon(s, low, 7)
    SIX.forEach((w, i) => ollum(s, [(i - 2.5) * 17, 0.4 + (i % 2) * 0.6, -14 - Math.abs(i - 2.5) * -3], w, { k: 1.75, turn: Math.PI + (2.5 - i) * -0.1, sit: true, look: [(2.5 - i) * 0.25, -0.5], left: [-4.2, 3.2, -1.6], right: [4.2, 3.2, -1.6], smile: 1.3 }))
    // and everything that isn't an Ollum left the ground
    const up = (x: number, y: number, z: number, t: number, how: Pell) => { const g = little(s, [x, y, z], Math.PI + t, 1.15, how); g.rotation.z = t * 0.5 }
    up(-13, 5.4, 24, 0.4, { dress: '#e8905c', hair: '#8a4a6a' }); up(12, 6.2, 25, -0.5, { dress: '#3f9a86' }); up(21, 4.4, 20, -0.2, { dress: '#f0c04a', apron: '#ffffff' })
    soft(s, (c) => c.add([new T.LatheGeometry([[0, 0], [1.9, 0], [2.3, 1], [2.2, 2.5], [2.4, 2.9], [2, 2.9], [1.9, 2.4], [0, 2.4]].map(([a, b]) => new T.Vector2(a, b)), 30).rotateZ(0.24).translate(0.4, 6.4, 24)], paint('#5a4a7c')))
    soft(s, (c) => { for (let i = 0; i < 18; i++) c.add([blob((i - 8.5) * 5.6 + (i % 3), 0.6, 2 + (i % 4) * 2.2, 1.5 + (i % 3) * 0.6, 0.6)], paint(i % 2 ? '#e8dcc0' : '#f6ecd4')) })
    return { camera: lens(40, [0, 11, 62], [0, 10.5, 0]) }
  }, [1700, 950]),
  'first-6c': scene({ ...DAWN }, ({ scene: s }) => {
    // one bowl, on the end of one finger
    noon(s, low, 7)
    const o = ollum(s, [3, 0, -4], 'anon', { k: 3, turn: Math.PI - 0.12, look: [0.75, -0.9], eyes: 1.7, left: [-3.8, 3, -1.4], right: [3.5, 5, -3.4], smile: 1.5, offer: true })
    const bowl = from(o.root, [3.5, 5.6, -3.9])
    soft(s, (c) => {
      const [x, y, z] = bowl
      c.add([new T.LatheGeometry([[0.01, 0], [0.7, 0], [1.15, 0.3], [1.5, 0.95], [1.56, 1.22], [1.4, 1.22], [1.34, 1.02]].map(([a, b]) => new T.Vector2(a, b)), 38).translate(x, y, z)], paint('#fffaf0')).add([new T.TorusGeometry(1.44, 0.09, 8, 38).rotateX(Math.PI / 2).translate(x, y + 0.86, z)], paint('#e8604f')).add([new T.CylinderGeometry(1.38, 1.34, 0.1, 34).translate(x, y + 1.08, z)], paint('#f0a03c'))
    })
    smoke(s, [bowl[0], bowl[1] + 2.2, bowl[2]], 0.4, '#fff6ea', 4, 0.12)
    return { camera: lens(36, [1, 20, 52], [0, 21, 0]) }
  }, [1300, 1050]),

  // ---------- all of them ----------
  'first-7a': scene(DAWN, ({ scene: s }) => {
    // the ridge at home: everybody gets up
    const rise = (_: number, z: number) => Math.max(0, -z - 6) * 0.26
    hills(s, '#8cc070', rise)
    ridges(s, 4, [['#e8c0a8', 66, 24], ['#c8b098', 44, 16]])
    const all: Who[] = [...SIX, 'stone', ...SIX, 'slate']
    for (const [z, many, k, n] of [[0, 6, 1.7, 0], [-32, 8, 1.8, 3], [-66, 10, 1.9, 5]] as const) row(many, (i) => ollum(s, [(i - (many - 1) / 2) * 20 + ((i * 7) % 5) - 2, rise(0, z), z + ((i * 5) % 6)], all[(i + n) % all.length], { k: k * (0.9 + ((i * 13) % 5) * 0.05), turn: Math.PI - 0.7 + (i % 3) * 0.16, step: i % 2 ? 1.1 : -1.1, lean: 0.05, look: [0.3, 0.2], left: [-4.2, 4, -0.8], right: [4.2, 4, -0.8], smile: 1.2 }))
    return { camera: lens(38, [0, 16, 76], [0, 14, -10]) }
  }, [1700, 800]),
  'first-7b': scene({ ...EVE, stars: 700 }, ({ scene: s }) => {
    // seen from out there: one small world, and a bridge from it to every other, each still being walked
    world(s, { at: [0, -46, -120], r: 52, sea: '#4a78d8', land: '#8ce0c0', grows: 'trees' }, 5)
    const all: [V, number, string, string, string?][] = [[[-210, 96, -330], 36, '#ff9a5a', '#ffe08a'], [[-96, 158, -420], 28, '#8a6fe0', '#ff9ac0', '#ffd66a'], [[36, 176, -470], 24, '#3fb8b0', '#c8f0a0'], [[156, 146, -400], 32, '#e8604f', '#ffc08a'], [[232, 62, -300], 38, '#5a9af0', '#f4f0c8'], [[-256, -26, -260], 32, '#d868a8', '#ffd0e0']]
    all.forEach(([at, r, sea, land, ring], i) => {
      world(s, { at, r, sea, land, ring }, i + 11)
      const [x, y, z] = at
      const from: V = [Math.sin((x / 300) * 1.1) * 30, 2 - Math.abs(x) * 0.02, -110]
      const top: V = [x, y + r * 1.02, z]
      const line = new T.CatmullRomCurve3([v(from), v([from[0] * 1.8, from[1] + 16, -130]), v([(from[0] + x) / 2, Math.max(y + r, 20) * 0.72 + 14, (z - 110) / 2]), v([x * 0.92, y + r * 1.5, z + 8]), v(top)], false, 'centripetal')
      const till = [1, 0.62, 0.8, 0.7, 1, 0.55][i]
      const spot = through(line, (t) => 5 + 5 * t)
      band(s, spot, 'bridge', { up: 0, over: 0.4, both: true, till: COLORS.map((_, c) => Math.min(1, till + ((c * 7) % 5) * 0.004)) })
      if (till < 1) six(s, spot, till - 0.02, 0.62, Math.atan2(-(x - from[0]), -(z + 110)))
    })
    return { camera: lens(50, [0, 34, 150], [0, 54, -100]) }
  }),
  'first-7c': scene(DAWN, ({ scene: s }) => {
    // the ridge, empty but for one of them
    const ridge = (x: number, z: number) => 8 * Math.exp(-((z + 6) ** 2) / 900) + low(x, z)
    hills(s, '#8cc070', ridge)
    ridges(s, 4, [['#e8c0a8', 56, 24], ['#c8b098', 34, 16]])
    const o = ollum(s, [4, ridge(4, -4), -4], 'stone', { k: 1.8, turn: Math.PI - 0.1, left: [-4.9, 8.2, -1], right: [4.4, 4.8, -1.8], lamp: true, look: [-0.4, 0.3], smile: 1.1 })
    flowers(s, strew(9, 60, [-40, 40], [4, 34], ridge, () => true, [0.8, 1.3]), ['#ffe08a', '#ffffff', '#ff9ac8'])
    const camera = lens(36, [0, 14, 62], [2, 18.5, 0])
    return { camera, tick: () => o.glow(camera) }
  }, [1200, 1000]),

  // ---------- today ----------
  'first-8a': scene(NOON, ({ scene: s }) => {
    // it has had a village on its shoulder for so long that there is a church clock's worth of moss on it
    noon(s, low, 8)
    ollum(s, [-6, 0, -20], 'eventually', { k: 5.2, turn: Math.PI - 0.12, sit: true, eyes: 0.1, left: [-4.2, 2.6, -2], right: [4.2, 2.6, -2], smile: 1, look: [0, -0.4] })
    const roofs = ['#d8503f', '#e8a03a', '#3f8f98', '#b0508a', '#d8503f']
    ;([[-21.5, 23.9, -17, 0.2], [-17.2, 24.7, -15.4, -0.1], [-24.6, 22, -14.4, 0.4], [9.2, 24.4, -15.6, -0.2], [13.4, 22.4, -14.2, -0.4]] as const).forEach(([x, y, z, t], i) => { const g = build(s, (m) => m.box(0, -2, 0, 3.2, 4.6, 2.6, i % 2 ? '#ffd9b0' : CREAM, true).cut([[-2.2, 2.6], [2.2, 2.6], [0, 4.7]], 0, 3.2, roofs[i]).box(1, 3, -0.4, 0.5, 2, 0.5, '#b0674a', true).shine(-0.7, 0.7, 1.35, 0.8, 1, 0.1, '#ffe9a8').box(0.7, 0, 1.33, 0.8, 1.6, 0.1, INK, true), [x, y, z], t); g.scale.setScalar(0.92) })
    trees(s, strew(4, 26, [-90, 90], [-40, 20], low, (x) => Math.abs(x + 6) > 40, [1, 1.7]), { leaf: GREEN_LEAF }, 3)
    flowers(s, strew(9, 90, [-50, 50], [16, 46], low, () => true, [0.8, 1.4]), ['#ffe08a', '#ffffff', '#ff9ac8'])
    return { camera: lens(46, [0, 15, 82], [-3, 25, 0]) }
  }, [1700, 1050]),
  'first-8b': scene({ ...EVE }, ({ scene: s }) => {
    // where a bridge came down: an inn, and nobody for miles
    const high = (x: number, z: number) => low(x, z)
    night(s, high)
    landing(s, [-16, high(-16, 0), 0], { to: [-120, 170, -330], wide: 3, swing: -8, steep: 0.36, lamps: false })
    hostel(s, [18, high(18, -8), -8], -0.32, { k: 1.05 })
    little(s, [6, high(6, 12), 12], Math.PI + 0.24, 1.1, { dress: '#e07a4c', hair: '#8a4a6a' })
    const ring = lampPost(s, [2, high(2, 4), 3], 0.8)
    const light = new T.PointLight('#ffcf7a', 700, 50, 1.5); light.position.set(4, 12, 8); s.add(light)
    grass(s, strew(8, 200, [-60, 60], [6, 46], high, () => true, [0.9, 1.7]), ['#4a62b4', '#6480cc', '#8aa4e0'])
    const camera = lens(42, [0, 9, 54], [2, 12, 0])
    return { camera, tick: () => ring(camera) }
  }, [1400, 1000]),
  'first-8c': scene({ ...EVE, stars: 700 }, ({ scene: s }) => {
    // the first ridge, a long time later. Somebody has walked there
    const ridge = (x: number, z: number) => 6 * Math.exp(-((z + 6) ** 2) / 900) + low(x, z)
    night(s, ridge)
    const o = ollum(s, [-8, ridge(-8, -4), -4], 'stone', { k: 1.9, turn: Math.PI - 0.5, sit: true, look: [-0.7, -0.75], left: [-4, 2.8, -1.8], right: [6.3, 7.7, -1.5], lamp: true, smile: 1.2 })
    // from behind: that could be anybody, and is whoever reads this
    somebody(s, { ...ANYBODY, over: undefined, looks: { ...ANYBODY.looks, topColor: '#e8693c', bottomColor: '#3a4a7a' } }, [13, ridge(15, 12), 12], 0.35, 1.05)
    trees(s, strew(4, 24, [-90, 60], [-60, 0], ridge, (x) => x < -40, [0.8, 1.4]), { trunk: '#4a3a68', leaf: BLUE_LEAF }, 3)
    grass(s, strew(8, 240, [-60, 60], [4, 50], ridge, () => true, [0.9, 1.7]), ['#4a62b4', '#6480cc', '#8aa4e0'])
    const camera = lens(27, [2, 10, 64], [2, 12, 0])
    return { camera, tick: () => o.glow(camera) }
  }, [2300, 640]),
}
