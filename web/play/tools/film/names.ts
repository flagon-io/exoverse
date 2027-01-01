/**
 * The second half of "The Last Portal": Bette and Lorrimer in the snow. What is said is in content/comics/after-you/issue.json.
 * The night after the last portal was shut: snow, one ring that leads nowhere any more, Lorrimer, and somebody whom he had counted.
 */
import * as T from 'three'
import type { Mark } from '@/scene/kit/marks'
import type { Feeling } from '@/rules/people/faces'
import { dice } from '@/rules/base/rough'
import { pencil, sheet } from './after'
import { cast, floor as ground, hills } from './ages'
import { bette, HER_SLEEVE, HER_SMALL_SLEEVE, type Way as Her } from './bette'
import { fairway, HIS_SLEEVE, inLedger, ledger, type Line, type Look, wheel } from './fairway'
import { type Dressed, grab, hand } from './hands'
import { tracks } from './quick'
import type { Printed } from './print'
import { type Air, build, flat, halo, lens, near, type Panel, stage, v } from './scarf'
import { puddles, RAIN, rain, SCENERY, shot } from './scenery'
import type { V } from './studio'

const [INK, CREAM, RED, WOOD, DARKWOOD, BRASS, WHITE, WARM, YELLOW, PALE] = ['#2b2438', '#fff6e0', '#d8352f', '#a8743f', '#6a4a40', '#e0a93a', '#ffffff', '#ffd98a', '#ffd23f', '#e6cf8a']
/** After midnight, with snow on everything. */
const NIGHT: Air = { sky: ['#141a48', '#1d2560', '#2b3678', '#3e4c90', '#5a68a8', '#7e8cc0'], sun: '#c8d4ff', way: [-0.5, 0.75, 0.55], power: 0.62, over: '#b8c4ff', under: '#7a80b8', much: 0.74, stars: 160, shade: 60 }
/** The first light of the day after. */
const DAWN: Air = { sky: ['#5a6cae', '#8486c0', '#b8a0c8', '#eab8b0', '#ffdca4'], sun: '#ffe0b0', way: [-0.6, 0.5, 0.6], power: 0.8, over: '#e8e0ff', under: '#a8a0c8', much: 0.8, shade: 60 }
/** An evening in the war. */
const THEN: Air = { sky: ['#4a4684', '#7a5a96', '#b87492', '#ec9a7c', '#ffc878', '#ffe49a'], sun: '#ffd49a', way: [-0.6, 0.45, 0.5], power: 0.85, over: '#ffe0d0', under: '#9a7a6a', much: 0.78, shade: 70 }
const [SNOW, LOW, FAR] = ['#cdd8f4', '#a9b8e0', '#8a9ad0']

const flakes = (scene: T.Object3D, seed: number, [w, h, d]: V = [40, 24, 16], many = 110, r = 0.12, at: V = [0, 0, 2]) => { const roll = dice(seed); return near(scene, (m) => m.each(many, () => { const k = r * (0.6 + roll() * 0.9); m.glow(at[0] + (roll() - 0.5) * w, at[1] + roll() * h, at[2] + (roll() - 0.5) * d, k, '#ffffff') })) }
/** A house under snow, with somebody at home in it, or asleep. */
const hut = (m: Mark, x: number, y: number, z: number, k = 1, lit = true) => { m.box(x, y, z, 4.4 * k, 3 * k, 4 * k, '#56609a', true).cut([[x - 3 * k, y + 3 * k], [x + 3 * k, y + 3 * k], [x, y + 5.6 * k]], z, 4.8 * k, '#eef3ff'); if (lit) m.shine(x + 0.5 * k, y + 0.9 * k, z + 2.1 * k, 1.1 * k, 1.2 * k, 0.2, WARM) }
/** The white field that nobody has taken: three villages, and hills. */
function field(air: Air = NIGHT, { huts = true, snow = SNOW, seed = 5, fall = true } = {}) {
  const { scene } = stage(air)
  ground(scene, snow)
  const day = air === DAWN
  build(scene, (m) => {
    m.orb(-60, -26, -120, 56, day ? '#c4c0e4' : FAR, 0.8).orb(50, -34, -130, 66, day ? '#d4cce8' : LOW, 0.8).orb(6, -30, -150, 52, day ? '#b4b4dc' : '#7a8ac4', 0.9)
    if (huts) for (const [i, [x, z]] of ([[-30, -58], [-25, -63], [-20, -57], [12, -70], [17, -66], [40, -60], [45, -64], [51, -58]] as const).entries()) hut(m, x, 0, z, 1.1, i % 3 !== 1)
  })
  if (fall) flakes(scene, seed)
  return scene
}
/** The ring, shut: one can look through it, at the same field. Its middle is 5.4 over its foot. */
const ring = (scene: T.Object3D, at: V, turn = 0) => build(scene, (m) => { m.box(-3.0, 0, 0, 2.6, 2.4, 2.4, '#7a7396', true).box(3.0, 0, 0, 2.6, 2.4, 2.4, '#7a7396', true).arch(0, 5.4, 0, 4.8, 0.5, BRASS, 0, 1).each(8, (i) => { const a = (i / 8) * Math.PI * 2 + 0.39; m.orb(Math.cos(a) * 4.85, 5.4 + Math.sin(a) * 4.85, 0.35, 0.5, '#a9a4c0') }).orb(0, 10.4, 0, 1.9, WHITE, 0.24, 0.5) }, at, turn)
/** One wheel, and two shoes next to it. */
const track = (scene: T.Object3D, from: V, to: V, { steps = 0, small = 0, wide = 0.1, color = '#8494cc' } = {}) => build(scene, (m) => {
  m.bar(from, to, wide, color)
  const [a, b] = [v(from), v(to)]
  const side = b.clone().sub(a).normalize().cross(v([0, 1, 0]))
  const at = (n: number, i: number, off: number) => a.clone().lerp(b, (i + 0.5) / n).addScaledVector(side, off + (i % 2 ? 0.34 : -0.34))
  m.each(steps, (i) => { const p = at(steps, i, 1.5); m.orb(p.x, p.y, p.z, 0.34, color, 0.12, 1.5) })
  m.each(small, (i) => { const p = at(small, i, -1.5); m.orb(p.x, p.y, p.z, 0.2, color, 0.14, 1.4) })
})
/** The crown that they gave him, out of paper. flat: it has been in a pocket for a long time. */
const crown = (scene: T.Object3D, at: V, k = 1, color = YELLOW, lies = false) => {
  const g = build(scene, (m) => { const c: [number, number][] = [[-0.85, 0], [0.85, 0], [0.8, 1.15], [0.4, 0.62], [0, 1.4], [-0.4, 0.62], [-0.8, 1.15]]; m.cut(c, 0.14, 0.05, color); if (!lies) m.cut(c, -0.5, 0.05, '#d8a92c'); else m.bar([-0.3, 0.02, 0.19], [-0.24, 0.8, 0.19], 0.025, '#b89a50').bar([0.42, 0.02, 0.19], [0.36, 0.62, 0.19], 0.025, '#b89a50') }, at)
  g.scale.setScalar(k)
  return g
}
/** A lantern on the ground, and what it lights. */
const lantern = (scene: T.Object3D, at: V, k = 1) => { build(scene, (m) => m.can(0, 0, 0, 0.6 * k, 0.24 * k, DARKWOOD, 0.6 * k, 14).glow(0, 0.85 * k, 0, 0.46 * k, '#ffe08a').can(0, 1.4 * k, 0, 0.6 * k, 0.4 * k, DARKWOOD, 0.24 * k, 14).each(4, (i) => { const a = i * 1.571 + 0.78; m.bar([Math.cos(a) * 0.52 * k, 0.2 * k, Math.sin(a) * 0.52 * k], [Math.cos(a) * 0.52 * k, 1.42 * k, Math.sin(a) * 0.52 * k], 0.09 * k, DARKWOOD) }).arch(0, 1.9 * k, 0, 0.36 * k, 0.05 * k, INK, 0, 1), at); return halo(scene, [at[0], at[1] + 1.1 * k, at[2]], 1.9 * k, '#ffc860', 0.26) }
/** Close to somebody in the snow. */
function close(air: Air, set: (scene: T.Scene) => { who: T.Object3D[]; live?: { tick: (s: number, speed: number, talk: boolean) => void }[]; see?: (c: T.Camera) => void }, camera: T.PerspectiveCamera, seed = 9): Printed {
  const { scene } = stage({ ...air, shade: 26 })
  ground(scene, air === DAWN ? '#dfe4f8' : SNOW)
  build(scene, (m) => m.orb(-34, -20, -70, 38, air === DAWN ? '#c4c0e4' : FAR, 0.8).orb(30, -24, -76, 44, air === DAWN ? '#d4cce8' : LOW, 0.8))
  // none of it falls in front of a face
  flakes(scene, seed, [30, 20, 9], 70, 0.11, [0, 0, -7])
  const o = set(scene)
  return shot(scene, camera, o.who, o.live ?? [], () => o.see?.(camera))
}
const his = (how: Look & { at?: V; turn?: number }, camera: T.PerspectiveCamera, seed = 9, air: Air = NIGHT) => close(air, (scene) => { const { at = [0, 0, 0], turn = Math.PI, ...rest } = how; const g = fairway(scene, at, turn, { wheel: null, ...rest }); return { who: [g.root], live: [g.alien] } }, camera, seed)
const hers = (how: Her & { turn?: number }, camera: T.PerspectiveCamera, seed = 11, air: Air = NIGHT) => close(air, (scene) => { const b = bette(scene, [0, 0, 0], how.turn ?? Math.PI, { talk: true, ...how }); return { who: [b.root], live: [b.live] } }, camera, seed)
/** His book in the snow, or on his knees, with light on it from one side. */
const FIRST: Line[] = [['Nethering', 'the Muster', '1', '214'], ['Hollin', 'the Muster', '4', '96'], ['Oriel', 'the Muster', '6', '187'], ['Upper Turning', 'the Muster', '2', '340']]
const LAST: Line[] = [['Middling', 'the Muster', '9', '61']]
function book(lines: Line[], { blank = 5, land = '#8fa0d4' } = {}) {
  const { scene } = stage({ ...NIGHT, sky: [land, land], sun: '#ffe6b8', power: 0.7, stars: 0, much: 0.84, shade: 18 })
  ground(scene, land, -0.05)
  ledger(scene, [0, 0, 0], lines, { blank })
  return scene
}
/** Those who sat at that table. Sixty of them she knows. */
export const NAMES = ['Hob', 'Ada', 'Perrin', 'Old Sill', 'Nan', 'Brod', 'Tilly', 'Oss', 'Marrow', 'June', 'Gert', 'Little Hob', 'Fenn', 'Lotte', 'Bram', 'Una', 'Pike', 'Dov', 'Hanne', 'Mudge', 'Rosk', 'Ivo', 'Cress', 'Bertil', 'Moll', 'Anders', 'Tuck', 'Vee', 'Greta', 'Sorrel', 'Jory', 'Aunt Pim', 'Dell', 'Otto', 'Minna', 'Harl', 'Wenna', 'Ros', 'Ebba', 'Tam the baker', 'Quill', 'Nessa', 'Bo', 'Karl', 'the other Karl', 'Ilse', 'Fitch', 'Maud', 'Ragna', 'Piet', 'Sunny', 'Ketil', 'Dorrit', 'Arne', 'Biscuit', 'Hedda', 'Mam', 'Da', 'Lusk']

/** What she does with herself while they sit there: she is never the same twice. */
const SHOWS: Her = { left: [[1.5, 0, 0.6], [0.12, 0, 0]], right: [[0.45, 0, 0.1], [0.9, 0, -0.3]], lean: 0.2, nod: 0.3 }
const COUNTS: Her = { left: [[0.75, 0, 0], [1.75, 0, -0.55]], right: [[0.75, 0, 0], [1.4, 0, -0.75]], nod: 0.32 }
const AWAY: Her = { left: [[0.5, 0, 0.1], [1.3, 0, -1.1]], right: [[0.5, 0, 0.1], [1.2, 0, -1.1]] }
const FOLDED: Her = { left: [[0.55, 0, 0.05], [0.9, 0, -0.4]], right: [[0.55, 0, 0.05], [0.9, 0, -0.4]] }
/** His hand and hers over the book. The lamp there is warm, and they are the same two as in the snow. */
const [HIS_NIGHT, HER_NIGHT]: [Dressed, Dressed] = [['#b0aee6', '#e6e8fc', '#c8c4dc'], ['#c48aa0', '#b87a48', '#6a4234', '#8a5a78']]

export const SIXTY_ONE: Record<string, Panel> = {
  // the cover: his back, and somebody behind him who holds something out
  'names-0': { size: [1440, 1800], share: 0.65, make: () => {
    const scene = field(NIGHT, { huts: false, seed: 21 })
    ring(scene, [1.0, 0, -19])
    const g = fairway(scene, [0.9, 0, -10], 0.1, { feel: 'neutral', wheel: [-1.0, 0, -2.0], step: 0.1 })
    track(scene, [-0.2, 0.04, -11], [-3.4, 0.04, 18], { steps: 0 })
    const h = grab(scene, { pose: 'pinch', on: [-2.3, 2.45, 9.6], along: [0.2, 1, 0], to: [0.6, 0.8, -0.2], palm: [0.5, -0.1, -0.85], side: -1, from: [-5.2, -0.6, 12.6], size: 1.35, colors: HER_SLEEVE })
    const c = crown(scene, [-1.45, 2.25, 9.5], 1.0, YELLOW)
    c.rotation.set(0, 0, -0.14)
    return shot(scene, lens(56, [0, 4.5, 18.5], [0, 8.4, 0]), [g.root, h, c], [g.alien])
  } },
  // 1. After midnight
  'names-1a': { size: [1900, 760], share: 1, make: () => {
    const scene = field(NIGHT, { seed: 5 })
    ring(scene, [4, 0, -12], -0.12)
    const g = fairway(scene, [-1.6, 0, -9], Math.PI - 0.75, { feel: 'neutral', wheel: [-1.5, 0, -1.4], left: [-1.3, 4.7, -0.9], right: [2.0, 5.2, -0.9], does: 'open', palm: [0, 1, -0.3], to: [1, 0.12, -0.2] })
    track(scene, [-4, 0.04, -8], [-26, 0.04, 14], { steps: 22 })
    return shot(scene, lens(36, [-1, 6.4, 26], [0, 6.6, -12]), [g.root], [g.alien])
  } },
  'names-1b': { size: [1000, 900], share: 0.33, make: () => close(NIGHT, (scene) => {
    build(scene, (m) => m.arch(4.5, 3.2, 0, 4.6, 0.62, BRASS, 0, 1).orb(1.35, 6.62, 0.1, 0.62, '#a9a4c0'))
    const h = hand(scene, { pose: 'open', at: [-1.35, 1.9, 0.35], to: [0.1, 1, -0.05], palm: [1, -0.1, -0.15], side: -1, from: [-5.0, -2.6, 3.0], size: 1.5, colors: HIS_SLEEVE })
    return { who: [h] }
  }, lens(36, [-1.4, 4.0, 13], [-0.6, 3.3, 0]), 31) },
  'names-1c': { size: [1000, 900], share: 0.33, make: () => {
    const { scene } = stage({ ...NIGHT, shade: 26 })
    ground(scene, SNOW)
    track(scene, [-1.4, 0.04, 9], [1.6, 0.04, -26], { steps: 14, small: 24, wide: 0.22, color: '#7a8ac8' })
    const glow = lantern(scene, [-1.0, 0, -13], 1.3)
    const b = bette(scene, [-2.4, 0, -13], 0.05, { size: 0.95 })
    const camera = lens(38, [-0.4, 8.4, 11], [-0.2, 0.6, -6])
    return shot(scene, camera, [b.root], [], () => glow(camera))
  } },
  // 2. You forgot this
  'names-2a': { size: [1500, 900], share: 0.55, make: () => {
    const scene = field(NIGHT, { huts: false, seed: 8 })
    ring(scene, [7.4, 0, -9], -0.3)
    const g = fairway(scene, [2.6, 0, -4], Math.PI / 2 + 0.35, { feel: 'neutral', wheel: [-1.3, 0, -1.8], nod: 0.4, look: [-4, 3, 0] })
    const b = bette(scene, [-3.4, 0, -2.4], -Math.PI / 2 - 0.55, { talk: true, look: [3, 8, -3], right: [[1.25, 0, 0.05], [0.45, 0, 0]], left: [[0.2, 0, 0.12], [0.3, 0, 0]] })
    const at = b.palm(1)
    const c = crown(scene, [at[0] + 0.1, at[1] + 0.18, at[2] + 0.1], 0.8, PALE, true)
    c.rotation.set(-0.95, 0.5, 0, 'YXZ')
    const glow = lantern(scene, [-6.8, 0, -1.2], 1.1)
    const camera = lens(35, [-0.4, 5.4, 19], [-0.4, 5.2, -4])
    return shot(scene, camera, [g.root, b.root, c], [g.alien, b.live], () => glow(camera))
  } },
  'names-2b': { size: [1000, 900], share: 0.36, make: () => close(NIGHT, (scene) => {
    const h = grab(scene, { pose: 'card', on: [0.75, 6.5, 0.3], along: [-0.35, 1, -0.12], palm: [0, 0.1, 1], side: 1, from: [3.2, 0.2, 2.4], size: 1.9, colors: HER_SLEEVE })
    const c = crown(scene, [0.1, 6.0, 0.36], 1.75, PALE, true)
    c.rotation.set(-0.05, 0, 0.1, 'YXZ')
    return { who: [h, c] }
  }, lens(34, [-0.4, 7.6, 12.4], [0.3, 6.3, 0.1]), 13) },
  'names-2c': { size: [800, 900], share: 0.28, make: () => his({ feel: 'surprised', nod: 0.18, look: [-3, 5, 6] }, lens(27, [-1.0, 8.6, 11], [0, 8.6, 0]), 14) },
  'names-2d': { size: [1900, 700], share: 1, make: () => run(0) },
  // 3. The middle
  'names-3a': { size: [1900, 540], share: 1, make: () => run(1) },
  'names-3b': { size: [1900, 540], share: 1, make: () => run(2) },
  // 4. Three who had soup
  ...Object.fromEntries((['a', 'b', 'c'] as const).map((n, i): [string, Panel] => [`names-4${n}`, { size: [1000, 1150], share: 0.33, make: () => soup(i) }])),
  'names-4d': { size: [1900, 640], share: 1, make: () => {
    const { scene } = stage({ ...THEN, sky: ['#3a3450', '#5a4660', '#8a5a66', '#c07a64', '#e8a06a'], power: 0.7, much: 0.72, shade: 50 })
    ground(scene, '#8a7466')
    build(scene, (m) => { for (const k of [-1, 1]) m.box(k * 17, 0, -8, 9, 5, 4, k < 0 ? '#a8453a' : '#3f6a9a', true).box(k * 17, 5, -8, 10, 0.5, 5, CREAM, true).bar([k * 23, 0, -7], [k * 23, 11, -7], 0.4, DARKWOOD).box(k * 21, 8, -7, 4.6, 2.8, 0.2, k < 0 ? RED : '#4a8ac0', true); m.box(0, 0, -2.2, 7, 1.7, 2.2, DARKWOOD, true) })
    const folk = cast(scene)
    const all = [folk.add('moth', 61, [-14, 0, -3.6], Math.PI + 0.7, { size: 1.5, feel: 'neutral' }), folk.add('toad', 23, [14, 0, -3.6], Math.PI - 0.7, { size: 1.5, feel: 'neutral' })]
    const b = bette(scene, [0, 1.75, -1.3], Math.PI, { young: true, size: 1.2, sit: true, left: [[0.3, 0, 0.2], [0.5, 0, 0]], right: [[0.3, 0, 0.2], [0.5, 0, 0]], feel: 'worried' })
    // a bowl to her left, and a bowl to her right
    build(scene, (m) => { for (const k of [-1, 1]) m.can(k * 2.5, 1.7, -1.6, 0.6, 0.55, k < 0 ? '#c8453a' : '#4a80b8', 0.95, 18).can(k * 2.5, 2.2, -1.6, 0.84, 0.06, '#e8a03a', 0.84, 18) })
    return shot(scene, lens(26, [0, 5.4, 25], [0, 4.2, -2]), [...all.map((o) => o.root), b.root], [], (_, s) => folk.tick(s))
  } },
  // 5. Then it's wrong
  'names-5a': { size: [1500, 800], share: 0.55, make: () => {
    const scene = book(LAST)
    const h = hand(scene, { pose: 'point', at: [6.9, 1.15, -0.9], to: [-1, -0.18, -0.55], palm: [0, -1, 0.1], side: 1, from: [11.4, 2.6, 4.2], size: 1.25, colors: HIS_NIGHT })
    return shot(scene, lens(28, [0.6, 13, 8.6], [0.8, 0, -0.9]), [h])
  } },
  'names-5b': { size: [1000, 900], share: 0.38, make: () => hers({ feel: 'suspicious', look: [3, 9, 6] }, lens(26, [0.6, 6.0, 13], [0, 5.1, 0]), 34) },
  'names-5c': { size: [1000, 900], share: 0.38, make: () => his({ feel: 'happy', nod: 0.1, look: [-3, 4, 7] }, lens(27, [0.6, 8.4, 12], [0, 8.5, 0]), 15) },
  'names-5d': { size: [1500, 900], share: 0.55, make: () => hers({ talk: false, feel: 'worried', look: [1.5, 6, 9], left: [[0.5, 0, 0], [1.25, 0, -0.6]], right: [[0.5, 0, 0], [1.15, 0, -0.6]] }, lens(23, [0.3, 5.6, 13], [0.6, 4.9, 0]), 35) },
  // 6. Not that
  'names-6a': { size: [1500, 850], share: 0.6, make: () => {
    const scene = book(LAST)
    const at = inLedger(0, 3)
    const tip: V = [at[0] + 0.85, 0.7, at[2] + 0.3]
    const p = pencil(scene, tip, [0.5, 0.8, 0.42], 3.6, 0.8)
    const w = v([0.5, 0.8, 0.42]).normalize()
    const h = grab(scene, { pose: 'pinch', on: v(tip).add(w.clone().multiplyScalar(1.5)).toArray() as V, along: w.toArray() as V, to: [-0.7, -0.35, -0.62], palm: [-0.45, -0.85, 0.35], side: 1, from: [tip[0] + 5.6, 3.4, tip[2] + 5.4], size: 1.1, colors: HIS_NIGHT })
    const s = hand(scene, { pose: 'flat', at: [2.9, 0.85, 0.55], to: [0.5, 0, -1], palm: [0, -1, 0], side: 1, from: [-0.6, 1.6, 6.2], size: 1.2, colors: HER_NIGHT })
    return shot(scene, lens(25, [2.6, 12.4, 8.6], [2.6, 0, -0.7]), [p, h, s])
  } },
  'names-6b': { size: [1200, 850], share: 0.4, make: () => two({ b: { ...SHOWS, feel: 'neutral' } }, 41) },
  'names-6c': { size: [1900, 560], share: 1, make: () => list(['Hob', 'Ada', 'Perrin'], true) },
  // 7. All of them
  ...Object.fromEntries(([['a', -1], ['b', 1]] as const).map(([n, k]): [string, Panel] => [`names-7${n}`, { size: [1000, 1110], share: 0.5, make: () => {
    const { scene } = stage({ ...NIGHT, sky: ['#8fa0d4', '#8fa0d4'], sun: '#ffe6b8', power: 0.72, stars: 0, much: 0.86, shade: 30 })
    ground(scene, '#8fa0d4', -0.05)
    build(scene, (m) => m.box(k * 0.7, 0, 0, 20.4, 0.2, 22, '#6a2f3a', true))
    const roll = dice(12)
    const [of, wide] = k < 0 ? [3, 5.7] : [2, 8.2]
    const all = k < 0 ? NAMES.slice(0, 36) : NAMES.slice(36)
    sheet(scene, [0, 0.2, 0], [19, 21], all.map((n, i) => [n, (Math.floor(i / 12) - (of - 1) / 2) * wide + (roll() - 0.5) * 0.5, -8.6 + (i % 12) * 1.62 + (roll() - 0.5) * 0.24, 1.1 + roll() * 0.12] as [string, number, number, number]), 0, '#fff3d4')
    return shot(scene, lens(34, [0, 36, 8], [0, 0, 0.2]), [])
  } }])),
  // 8. And the one with the cold
  'names-8a': { size: [1200, 850], share: 0.38, make: () => two({ b: { ...COUNTS, feel: 'worried' }, f: 'neutral' }, 42, true) },
  'names-8b': { size: [900, 850], share: 0.3, make: () => close(NIGHT, (scene) => {
    const b = bette(scene, [0, 0, 0], Math.PI, { nod: 0.42, lean: 0.12, feel: 'worried', armless: true })
    // as one does it: the fingers up to the brow, the backs of both hands to the front, the little fingers side by side
    const hands = ([-1, 1] as const).map((k) => hand(scene, { pose: 'flat', at: [k * 0.56, 4.75, 2.5], to: [-k * 0.16, 1, -0.3], palm: [k * 0.1, -0.3, -1], side: k < 0 ? 1 : -1, from: [k * 1.5, 1.7, 2.6], size: 1.05, colors: HER_SLEEVE }))
    return { who: [b.root, ...hands], live: [b.live] }
  }, lens(25, [0.2, 5.6, 13], [0, 4.2, -0.8]), 17) },
  'names-8c': { size: [900, 850], share: 0.3, make: () => his({ feel: 'neutral', nod: 0.24, look: [-1, 5, 8] }, lens(24, [-0.4, 8.2, 11], [0, 8.4, 0]), 18) },
  'names-8d': { size: [900, 760], share: 0.3, make: () => SCENERY['scenery-8e'].make() },
  'names-8e': { size: [1200, 760], share: 0.38, make: () => list(['Lusk', 'Odo'], false) },
  'names-8f': { size: [1500, 850], share: 0.5, make: () => two({ b: { ...AWAY, aside: -0.35, nod: 0.05, feel: 'annoyed' }, f: 'neutral', turn: -0.75 }, 43) },
  // 9. Nine days
  'names-9a': { size: [1000, 850], share: 0.33, make: () => hers({ feel: 'annoyed', look: [2, 9, 7], lean: 0.12, right: [[0.75, 0, 0.1], [1.2, 0, 0.1]], left: [[0.1, 0, 0.12], [0.3, 0, 0]] }, lens(27, [0.5, 5.9, 13], [0, 4.8, 0]), 19) },
  'names-9b': { size: [1000, 850], share: 0.33, make: () => his({ feel: 'worried', nod: 0.12, look: [-3, 5, 7] }, lens(24, [0.5, 8.4, 12], [0, 8.5, 0]), 33) },
  'names-9c': { size: [1900, 760], share: 1, make: moved },
  'names-9d': { size: [1900, 600], share: 1, make: () => {
    const scene = field(NIGHT, { huts: false, seed: 24 })
    // his wheel has fallen over, and he hasn't noticed
    const w = wheel(scene, [0, 0, 0], [0, 4.7, 2.2])
    w.rotation.set(0, 0.5, Math.PI / 2 - 0.12, 'YXZ')
    w.position.set(3.6, 0.62, -0.6)
    const g = fairway(scene, [-3.6, 0, -2.6], Math.PI - 0.3, { feel: 'worried', nod: 0.4, wheel: null, step: 0.05, left: [-0.95, 3.7, -0.3], right: [0.95, 3.7, -0.3], look: [-3, 1, 5] })
    track(scene, [2, 0.04, -1], [30, 0.04, -9], {})
    return shot(scene, lens(27, [0.4, 4.6, 24], [0.4, 5.2, 0]), [g.root, w], [g.alien])
  } },
  // 10. Time
  'names-10a': { size: [1500, 900], share: 0.55, make: () => two({ b: { ...FOLDED, feel: 'neutral' }, f: 'neutral' }, 44, true) },
  'names-10b': { size: [1000, 900], share: 0.36, make: () => hers({ talk: false, feel: 'neutral', look: [2.4, 9, 7], tilt: 0, left: [[0.45, 0, 0], [1.1, 0, -0.5]], right: [[0.45, 0, 0], [1.0, 0, -0.5]] }, lens(23, [0.5, 6.0, 13], [0, 5.0, 0]), 26) },
  'names-10c': { size: [1300, 800], share: 0.5, make: () => {
    const scene = book(FIRST)
    const h = hand(scene, { pose: 'point', at: [7.35, 1.15, -1.45], to: [-1, -0.18, -0.55], palm: [0, -1, 0.1], side: 1, from: [11.4, 2.6, 4.2], size: 1.2, colors: HER_NIGHT })
    return shot(scene, lens(28, [0.6, 13, 8.6], [0.8, 0, -0.9]), [h])
  } },
  'names-10d': { size: [1300, 800], share: 0.48, make: () => two({ b: { ...SHOWS, nod: -0.1, aside: 0.35, left: [[0.95, 0, 0.5], [1.05, 0, 0.3]], right: [[0.45, 0, 0.1], [1.0, 0, -0.5]], feel: 'curious' }, f: 'worried' }, 45) },
  // 11. A door
  'names-11a': { size: [1500, 900], share: 0.52, make: () => door('knock') },
  // he is about to go past it, as he always has
  'names-11e': { size: [1900, 640], share: 1, make: () => door('past') },
  'names-11b': { size: [1200, 900], share: 0.42, make: () => door('open') },
  'names-11c': { size: [1200, 700], share: 0.42, make: () => {
    const scene = book([['Tobb', 'and his bees', '', 'No.']], { land: '#c8cfee' })
    const at = inLedger(0, 3)
    const tip: V = [at[0] + 0.95, 0.7, at[2] + 0.35]
    const w = v([0.5, 0.8, 0.42]).normalize()
    const p = pencil(scene, tip, w.toArray() as V, 3.6, 0.8)
    const h = grab(scene, { pose: 'pinch', on: v(tip).add(w.clone().multiplyScalar(1.5)).toArray() as V, along: w.toArray() as V, to: [-0.7, -0.35, -0.62], palm: [-0.45, -0.85, 0.35], side: 1, from: [tip[0] + 5.6, 3.4, tip[2] + 5.4], size: 1.1, colors: HIS_SLEEVE })
    return shot(scene, lens(29, [0.6, 12.6, 8.8], [0.7, 0, -0.9]), [p, h])
  } },
  'names-11d': { size: [1300, 850], share: 0.5, make: () => door('walk') },
  // 12. Breakfast
  'names-12a': { size: [1500, 900], share: 0.55, make: breakfast },
  'names-12b': { size: [1200, 900], share: 0.42, make: () => {
    const scene = field(DAWN, { huts: false, snow: '#dfe4f8', fall: false })
    hive(scene, [-7, 0, -8]); hive(scene, [-3.6, 0, -9.2])
    build(scene, (m) => { for (const k of [-1, 1]) m.box(k * 5.4 + 3, 0, -3, 0.9, 6, 0.9, DARKWOOD, true); m.each(4, (i) => m.box(-5.2 - i * 1.5, 0, -3, 0.7, 3.4, 0.3, WOOD, true)).box(-7.4, 2.2, -3, 8, 0.3, 0.3, WOOD, true) })
    const g = fairway(scene, [3.2, 0, -5.4], 0.35, { feel: 'neutral', aside: 1.1, wheel: [-1.1, 0, -2.4], look: [-6, 7, 8] })
    return shot(scene, lens(32, [0.4, 6.0, 17], [0.4, 5.6, -4]), [g.root], [g.alien])
  } },
  'names-12c': { size: [1920, 900], share: 1, make: () => {
    const { scene } = stage({ ...DAWN, shade: 120 })
    const high = (x: number, z: number) => -Math.max(0, -z - 6) * 0.12 + 1.6 * Math.sin(x / 34) * Math.min(1, Math.max(0, (Math.abs(x) - 12) / 30))
    hills(scene, '#e4e8fa', high)
    // one line, over all of it. It doesn't get to the end
    const way = new T.CatmullRomCurve3(([[5, 30], [3, 8], [-3, -10], [1.5, -36]] as const).map(([x, z]) => v([x, 0, z])))
    const pts = Array.from({ length: 90 }, (_, i) => { const p = way.getPointAt(i / 89); return v([p.x, high(p.x, p.z) + 0.16, p.z]) })
    scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 400, 0.2, 5), flat('#6a72b4')))
    build(scene, (m) => { m.each(46, (i) => { const u = (i + 0.5) / 46; const [p, t] = [way.getPointAt(u), way.getTangentAt(u)]; const off = 1.5 + (i % 2 ? 0.4 : -0.4); const [x, z] = [p.x - t.z * off, p.z + t.x * off]; m.orb(x, high(x, z) + 0.12, z, 0.34, '#8a90c4', 0.2, 1.5) }); for (const [x, z] of [[-30, -70], [36, -90], [-46, -120]] as const) hut(m, x, high(x, z), z, 1.2) })
    return shot(scene, lens(38, [1, 12, 40], [0, -4.6, -46]), [], [], undefined, { reach: 420 })
  } },
}

// ---------- the last day at Middling, and what came of it. It rained, as it does in "Scenery", and it was noon ----------
/** 0: she runs after him. 1: something is blue behind her. 2: there is nothing behind her. */
function run(what: 0 | 1 | 2): Printed {
  const { scene } = stage(RAIN)
  const high = (x: number, z: number) => 1.5 * Math.sin(x / 26) * Math.min(1, Math.max(0, (Math.abs(z + 2) - 10) / 20))
  hills(scene, '#8a8a5a', high, what === 0 ? [[-90, 0], [-30, -1], [0, 0], [40, -2], [90, 0]] : [[2, 50], [1, 14], [-2, -10], [4, -40], [0, -80]], '#c4b8a0', 5)
  rain(scene, 7 + what, { wide: 60, high: 26, from: -14, to: 14 })
  const tree = (m: Mark, x: number, z: number, i: number) => m.can(x, high(x, z) - 0.5, z, 0.8, 8, DARKWOOD, 0.6, 9).orb(x, high(x, z) + 9.6, z, 4.4, ['#c8552f', '#e8a03a', '#d8c04a'][i % 3], 0.9)
  if (what === 0) {
    build(scene, (m) => { for (const [i, x] of [-44, -22, 14, 44].entries()) tree(m, x, -22, i); m.each(7, (i) => m.box(-66 + i * 6.4, 0, -44, 4.6, 3.4, 4, '#c98a6a', true).cut([[-68.9 + i * 6.4, 3.4], [-63.1 + i * 6.4, 3.4], [-66 + i * 6.4, 6.2]], -44, 4.8, '#8a4a4a').shine(-65.6 + i * 6.4, 1, -41.9, 1.2, 1.3, 0.2, WARM)) })
    puddles(scene, [[-12, 3.2, 1.3], [7, 2.6, 1.7]])
    const b = bette(scene, [-6, 0.4, 0], -Math.PI / 2, { feel: 'happy', young: true, speed: 6 })
    const k = crown(scene, [-5.75, 0.4 + b.high + 0.22, 0.2], 0.95)
    k.rotation.z = -0.12
    return shot(scene, lens(27, [0, 5.4, 26], [0, 4.6, -4]), [b.root, k], [b.live])
  }
  build(scene, (m) => { for (const [i, [x, z]] of ([[-17, -16], [17, -20], [-24, -44], [26, -50]] as const).entries()) tree(m, x, z, i); m.each(7, (i) => { const [x, z] = [-13 + i * 5.6, -34 - (i % 2) * 5]; m.box(x, 0, z, 4.6, 3.4, 4, '#c98a6a', true).cut([[x - 2.9, 3.4], [x + 2.9, 3.4], [x, 6.2]], z, 4.8, '#8a4a4a'); if (what === 1) m.shine(x + 0.4, 1, z + 2.1, 1.2, 1.3, 0.2, WARM); else m.box(x + 0.4, 0, z + 2.05, 1.5, 2.6, 0.2, INK, true).slab([[x + 1.2, 0, z + 2.2], [x + 2.3, 0, z + 3.2], [x + 2.3, 2.6, z + 3.2], [x + 1.2, 2.6, z + 2.2]], 0.12, DARKWOOD) }) })
  const b = bette(scene, [-6.2, 0.4, 8], what === 1 ? -0.3 : -0.36, { feel: 'worried', young: true })
  // it is on her own head, so as not to lose it
  const k = crown(scene, [-6.2, 0.4 + b.high + 0.3, 8.1], 0.95)
  const camera = lens(27, [0.6, 6.4, 27], [0.4, 5.2, -10])
  const all = [b.root, k]
  // rows of them, all the same size, and none of them is from there
  if (what === 1) build(scene, (m) => { for (let r = 0; r < 3; r++) m.each(17, (i) => { const [x, z] = [-17 + i * 2.6 + (r % 2) * 1.3, -27 + r * 4.5]; m.can(x, 0, z, 0.62, 2.5, '#1c2146', 0.5, 8).orb(x, 3.0, z, 0.56, '#1c2146').bar([x + 0.7, 1.0, z], [x + 0.7, 4.6, z], 0.1, '#1c2146') }) })
  if (what === 1) { build(scene, (m) => m.glow(4, 10, -92, 8, '#eaf6ff')); const glow = halo(scene, [4, 10, -91], 32, '#3aa0ff', 0.4); return shot(scene, camera, all, [b.live], () => glow(camera), { reach: 300 }) }
  // what they have left: a door that stands open in every house, and the ground in front of them
  const mud = new T.Mesh(new T.PlaneGeometry(46, 26).rotateX(-Math.PI / 2), flat('#8a7256')); mud.position.set(4, 0.32, -18); scene.add(mud)
  const marks = new T.Group(); marks.position.y = 0.3; scene.add(marks)
  tracks(marks, { x: 4, wide: 42, cols: 18, from: -30, to: -6, step: 2.4, k: 1.5, color: '#4a3628' })
  return shot(scene, camera, all, [b.live])
}
/** Somebody who has had a war for nine thousand years, and some soup. */
function soup(i: number): Printed {
  const [sky, land, kind, seed, feel] = ([['#c8584a', '#a8453a', 'moth', 61, 'neutral'], ['#4a86bc', '#3f6a9a', 'toad', 23, 'worried'], ['#d8a04a', '#a8743f', 'burrower', 37, 'neutral']] as const)[i]
  const { scene } = stage({ sky: [sky, sky], sun: '#ffe8c8', way: [-0.5, 0.75, 0.7], power: 0.85, over: '#fff0e0', under: land, much: 0.82, shade: 20 })
  ground(scene, land)
  const folk = cast(scene)
  const o = folk.add(kind, seed, [i === 1 ? 0.5 : -0.5, 0, 0], Math.PI + (i === 1 ? 0.16 : -0.16), { kind: i === 1 ? 'adult' : 'elder', size: 1.8, feel, talk: true })
  o.look(v([0, 1.5, 9])); for (let k = 0; k < 12; k++) folk.tick(0.08)
  // one looks at them over the bowl, and holds it with both hands
  const [Y, Z] = [o.high * 0.62 + 0.75, 9.4]
  const what = build(scene, (m) => { if (i === 0) m.orb(0, Y - 1.62, Z, 1.0, '#c98a3e', 0.55, 0.6).each(3, (k) => m.bar([-0.45 + k * 0.42, Y - 1.12, Z + 0.3], [-0.3 + k * 0.42, Y - 1.06, Z - 0.2], 0.08, '#f0c888')); else m.can(0, Y - 2.2, Z, 0.55, 0.8, ['', '#4a80b8', '#8a5a34'][i], 1.05, 24).can(0, Y - 1.5, Z, 0.95, 0.06, '#e8a03a', 0.95, 24).each(3, (k) => m.orb(-0.4 + k * 0.4, Y - 1.42, Z + (k % 2) * 0.3, 0.14, ['#d2452f', '#6f9a4a', '#f2c94a'][k], 0.5)) })
  const hold = ([-1, 1] as const).map((k) => hand(scene, { pose: 'open', at: [k * 1.25, Y - 2.6, Z + 0.35], to: [-k * 0.2, 1, -0.25], palm: [-k, 0.1, -0.1], side: k, from: [k * 2.4, Y - 5.4, Z + 1.6], size: 0.9, colors: HER_SMALL_SLEEVE }))
  return shot(scene, lens(31, [0, Y + 0.1, 15.6], [0, Y - 0.1, 0]), [o.root, what, ...hold], [], (_, d) => folk.tick(d))
}
/** What nine days would have been enough for. It never was: so it is drawn as one draws what isn't there. */
function moved(): Printed {
  const { scene } = stage({ sky: ['#dfe6fa', '#dfe6fa'], sun: '#ffffff', way: [-0.5, 0.75, 0.6], power: 0.7, over: '#ffffff', under: '#c8d0ee', much: 0.92, shade: 60 })
  ground(scene, '#eef1fc')
  build(scene, (m) => { m.box(6, 3.0, 0, 22, 0.4, 3.4, '#ffffff', true).each(4, (i) => m.box(i % 2 ? 16.2 : -4.2, 0.9, i < 2 ? 1.3 : -1.3, 0.5, 2.1, 0.5, '#ffffff', true)).each(5, (i) => m.can(-2.6 + i * 4.3, 3.4, (i % 2) * 1.6 - 0.8, 0.8, 0.12, '#f6d98a', 0.95, 16)); m.each(2, (i) => m.can(0 + i * 11, 3.4, 0, 0.35, 1.3, '#f0b45a', 0.24, 10)) })
  const folk = cast(scene)
  const kinds = ['burrower', 'toad', 'goblin', 'burrower', 'toad']
  for (let i = 0; i < 8; i++) { const z = i % 2 ? 2.4 : -2.4; const o = folk.add(kinds[i % 5], 200 + i, [-3 + Math.floor(i / 2) * 5.4 + (i % 2) * 1.8, 0, z], -Math.PI / 2, { size: 1.05, speed: 1.4, feel: 'happy', kind: 'adult' }); o.root.scale.multiplyScalar(4.72 / o.high) }
  const lead = bette(scene, [20.6, 0, 1], -Math.PI / 2, { young: true, size: 1.05, speed: 2, feel: 'happy' })
  const c = crown(scene, [20.8, lead.high + 0.42, 1], 0.85)
  c.rotation.y = Math.PI / 2
  for (let i = 0; i < 9; i++) folk.tick(0.07)
  // she who says so isn't pale: she stands in front of it, and shows him
  const she = bette(scene, [-4.9, 0, 9.5], Math.PI + 0.85, { size: 1.15, talk: true, feel: 'neutral', look: [10, 6, 14], left: [[1.2, 0, 1.0], [0.5, 0, 0.2]] })
  return shot(scene, lens(19.5, [6.6, 7.0, 42], [6.6, 4.0, 0]), [...folk.roots(), lead.root, c, she.root], [lead.live, she.live], (_, s) => folk.tick(s))
}

// ---------- the two of them ----------
/** They sit on the step of the ring, with the lantern between them, and the book on his knees. near: closer. */
function two({ b = {}, f = 'neutral', turn = 0.42 }: { b?: Her; f?: Feeling; /** How far she has turned away from him. */ turn?: number }, seed: number, near = false): Printed {
  const scene = field(NIGHT, { huts: false, fall: false })
  flakes(scene, seed, [44, 24, 12], 100, 0.15, [0, 0, -10])
  ring(scene, [0, 0, -4.6])
  build(scene, (m) => m.box(0, 0, 0, 15, 2.5, 3.6, '#8a84aa', true).box(0, 2.5, 0, 15.4, 0.3, 4, WHITE, true))
  const g = fairway(scene, [2.9, -0.2, 0.75], Math.PI + 0.32, { sit: 'seat', wheel: null, feel: f, nod: 0.3, left: [-0.78, 4.2, -1.2], right: [0.78, 4.2, -1.2], lays: true, look: [-4, 4, 5] })
  build(g.root, (m) => { for (const k of [-1, 1]) m.box(k * 0.74, 3.86, -1.9, 1.4, 0.16, 1.7, '#fff3d4', true).box(k * 0.74, 3.74, -1.9, 1.5, 0.12, 1.85, '#8a2c34', true) })
  const w = bette(scene, [-3.5, 3.0, 0.95], Math.PI + turn, { look: turn > 0 ? [3, 7, 3] : [-8, 5, 9], talk: true, sit: true, size: 1.25, ...b })
  const glow = lantern(scene, [-0.4, 2.8, 0.2], 0.95)
  const camera = near ? lens(27, [-0.6, 6.0, 19], [0, 5.6, -0.4]) : lens(33, [-0.4, 5.8, 21], [0, 5.4, -1])
  return shot(scene, camera, [g.root, w.root], [g.alien, w.live], () => glow(camera))
}
/** A line of the page, while it is being written. first: from the top. */
function list(names: string[], first: boolean): Printed {
  const { scene } = stage({ ...NIGHT, sky: ['#fff3d4', '#fff3d4'], sun: '#ffe6b8', power: 0.5, over: '#ffffff', under: '#f0dcc0', stars: 0, much: 0.92, shade: 18 })
  ground(scene, '#f3e2bb', -0.05)
  const [x0, z0, dz] = first ? [-3.2, -1.75, 1.62] : [-1.9, -1.5, 1.9]
  sheet(scene, [0, 0, 0], [26, 14], names.map((n, i) => [n, x0, z0 + i * dz, first ? 1.35 : 1.5]), 0, '#fff3d4')
  build(scene, (m) => { for (let i = -1; i < 5; i++) m.box(0, 0.09, z0 + (i + 0.6) * dz, 25, 0.02, 0.06, '#c9a878', true) })
  const last = names.length - 1
  const tip: V = [x0 + (first ? 2.2 : 1.35), 0.14, z0 + last * dz + 0.4]
  const w = v([0.5, 0.8, 0.42]).normalize()
  const p = pencil(scene, tip, w.toArray() as V, 3.6, 0.8)
  const h = grab(scene, { pose: 'pinch', on: v(tip).add(w.clone().multiplyScalar(1.5)).toArray() as V, along: w.toArray() as V, to: [-0.7, -0.35, -0.62], palm: [-0.45, -0.85, 0.35], side: 1, from: [tip[0] + 5.6, 3.4, tip[2] + 5.4], size: 1.1, colors: HIS_NIGHT })
  return shot(scene, first ? lens(23, [0.6, 14, 6.4], [0.6, 0, 0.2]) : lens(24, [0.8, 13, 8], [0.8, 0, 0.3]), [p, h])
}

// ---------- Tobb ----------
/** A beehive with a blanket on, and snow on that. */
const hive = (scene: T.Object3D, at: V, k = 1) => build(scene, (m) => m.box(0, 0, 0, 3.6 * k, 0.6 * k, 3 * k, DARKWOOD, true).box(0, 0.6 * k, 0, 3 * k, 1.7 * k, 2.6 * k, '#e8b34a', true).box(0, 2.3 * k, 0, 3 * k, 1.6 * k, 2.6 * k, '#f0c868', true).box(0, 3.9 * k, 0, 3.6 * k, 0.35 * k, 3.2 * k, DARKWOOD, true).box(0, 4.25 * k, 0, 3.4 * k, 0.5 * k, 3 * k, WHITE, true).box(0, 1.0 * k, 1.34 * k, 1.4 * k, 0.3 * k, 0.1, INK, true).box(0, 2.0 * k, 1.36 * k, 3.1 * k, 0.9 * k, 0.12, '#b8524a', true), at)
function door(what: 'knock' | 'open' | 'walk' | 'past'): Printed {
  const scene = field(DAWN, { huts: false, snow: '#dfe4f8', fall: false })
  build(scene, (m) => {
    m.box(0, 0, -4, 17, 10, 8, '#b87a5a', true).cut([[-10.4, 10], [10.4, 10], [0, 18]], -4, 10, '#f2f5ff').box(6.4, 14, -5, 2, 6, 2, '#8a5a50', true)
    m.box(-0.2, 0, 0.1, 4.6, 7.6, 0.3, DARKWOOD, true)
    if (what === 'open') m.shine(-0.2, 0.2, 0.3, 3.9, 7.1, 0.1, '#ffcf7a'); else m.box(-0.2, 0.2, 0.3, 3.9, 7.1, 0.2, '#4f7a8a', true).orb(1.3, 3.6, 0.6, 0.24, BRASS)
    m.box(5.0, 3.6, 0.1, 3.4, 3.2, 0.3, DARKWOOD, true).shine(5.0, 3.9, 0.3, 2.7, 2.6, 0.1, WARM).box(-0.2, 0, 1.6, 6, 0.4, 2.8, '#c8cdea', true)
  })
  for (const [x, z] of [[-13, 1], [-17.4, -0.4], [12.6, 1.6]] as const) hive(scene, [x, 0, z])
  if (what === 'knock') {
    const g = fairway(scene, [-3.4, 0, 3.4], -0.62, { feel: 'worried', wheel: [-1.5, 0, -1.0], left: [-1.3, 4.7, -0.7], right: [1.0, 6.4, -1.5], does: 'fist' as never, palm: [-0.3, 0, -1], to: [0.05, 1, -0.2], step: 0.1, aside: -0.5 })
    return shot(scene, lens(32, [-1.2, 6.4, 24], [-1.6, 6.2, 0]), [g.root], [g.alien])
  }
  if (what === 'past') {
    const g = fairway(scene, [11.4, 0, 5.2], -Math.PI / 2, { feel: 'neutral', step: 0.8, lean: 0.06, wheel: [-0.9, 0, -3.0], look: [40, 7, 5] })
    track(scene, [8.4, 0.04, 4.3], [-40, 0.04, 4.3], { steps: 26, color: '#a8b0dc' })
    const b = bette(scene, [-3.9, 0, 3.0], -Math.PI / 2 - 0.35, { look: [11, 7, 5], left: [[0.5, 0, 0.1], [1.3, 0, -1.1]], right: [[0.5, 0, 0.1], [1.2, 0, -1.1]] })
    return shot(scene, lens(25, [2.4, 6.2, 29], [2.4, 5.2, 0]), [g.root, b.root], [g.alien, b.live])
  }
  if (what === 'open') {
    const folk = cast(scene)
    const o = folk.add('toad', 71, [-0.2, 0.4, 1.4], Math.PI + 0.3, { kind: 'elder', size: 1.7, feel: 'neutral', talk: true })
    o.look(v([5, 9, 7])); for (let i = 0; i < 12; i++) folk.tick(0.08)
    // a blanket around his shoulders, and one bee who is up already
    const more = build(scene, (m) => m.orb(-3.5, 6.6, 3.4, 0.26, '#f0b83a', 0.8, 1.3).orb(-3.5, 6.85, 3.3, 0.2, '#eef6ff', 0.4, 0.8).orb(-3.5, 6.6, 3.5, 0.27, INK, 0.8, 0.3))
    return shot(scene, lens(29, [0.8, 5.8, 17], [0.4, 4.2, 0]), [o.root, more], [], (_, s) => folk.tick(s))
  }
  const g = fairway(scene, [3.4, 0, 5], Math.PI + 0.7, { feel: 'neutral', right: [1.5, 7.6, -0.9], does: 'flat', palm: [0, 0, -1], to: [0.1, 1, 0], step: 0.5 })
  const b = bette(scene, [-3.6, 0, 4.2], Math.PI + 0.6, { look: [4, 8, 5], talk: true, left: [[1.7, 0, 0.75], [0.35, 0, 0.1]] })
  return shot(scene, lens(31, [-0.2, 5.8, 24], [0, 5.6, 0]), [g.root, b.root], [g.alien, b.live])
}
/** She stayed. */
function breakfast(): Printed {
  const { scene } = stage({ sky: ['#e8b070', '#e8b070'], sun: '#ffe8c0', way: [-0.55, 0.75, 0.7], power: 0.8, over: '#fff4e0', under: '#c08a60', much: 0.84, shade: 26 })
  build(scene, (m) => {
    m.box(0, -0.4, 0, 60, 0.4, 40, '#9a6848', true).box(0, 0, -7, 60, 20, 0.6, '#d89a68', true)
    // a window with the morning in it, a shelf of honey, and a nail
    m.box(-6.4, 5.4, -6.6, 6, 5.2, 0.3, CREAM, true).shine(-6.4, 5.8, -6.4, 5.2, 4.4, 0.1, '#dfe6fa').box(-6.4, 5.8, -6.3, 0.25, 4.4, 0.1, CREAM, true)
    m.box(6.8, 7.4, -6, 7, 0.3, 1.8, DARKWOOD, true).each(5, (i) => m.can(4.2 + i * 1.3, 7.7, -6, 0.5, 1.2, ['#f0a83a', '#e8902a', '#f6c04a'][i % 3], 0.5, 12).can(4.2 + i * 1.3, 8.9, -6, 0.54, 0.22, CREAM, 0.54, 12))
    m.box(0, 3.0, 0, 15, 0.4, 5.4, WOOD, true); for (const k of [-1, 1]) m.box(k * 6.4, 0, 0, 0.6, 3, 4, DARKWOOD, true)
    for (const x of [-4.2, 0, 4.4]) m.can(x, 3.4, 1.0, 0.7, 0.14, WHITE, 1.0, 18).can(x, 3.5, 1.0, 0.6, 0.22, '#e8a03a', 0.4, 12)
    m.can(1.9, 3.4, -0.6, 0.6, 1.1, '#f0a83a', 0.6, 14).orb(-2.0, 3.8, -0.4, 1.1, '#c98a3e', 0.55, 0.7)
  })
  const folk = cast(scene)
  const all = [folk.add('toad', 71, [4.4, 1.2, -2.8], Math.PI + 0.35, { kind: 'elder', size: 1.55, feel: 'happy', talk: true }), folk.add('toad', 74, [0.2, 1.7, -2.9], Math.PI + 0.1, { kind: 'child', size: 1.6, feel: 'curious' })]
  const b = bette(scene, [-4.2, 0.6, -2.9], Math.PI - 0.35, { feel: 'neutral', size: 1.2, look: [2, 4, 2] })
  const c = crown(scene, [0.4, 9.3, -6.5], 1.35, PALE, true)
  build(scene, (m) => m.orb(0.4, 10.9, -6.3, 0.14, INK))
  return shot(scene, lens(29, [0, 7.0, 21], [0, 5.6, -2]), [...all.map((o) => o.root), b.root, c], [b.live], (_, s) => folk.tick(s))
}
