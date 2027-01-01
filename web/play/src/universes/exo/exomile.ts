/**
 * The Late Mile, on Exo: a street where it is always midnight, and raining, and every shop is open. Seven floors on both sides, seven
 * stores, an arcade of games that were cancelled for good reasons, and a race over the roofs.
 */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { type Bought, stockOf, STORES, type StoreId } from '@/rules/things/boutiques'
import { openStore } from '@/game/work/boutique'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar } from '@/scene/space/surface'
import { type Around, buy, pick, type Stage } from '@/game/places/towns'
import { earn, feat } from '@/state/purse'
import type { Shape } from '@/scene/people/aliens'
import { fair } from '@/game/hands/perks'
import { clock } from '@/state/story'
import { IDLE, showpiece } from '@/scene/things/wares'
import { can, hoop, house, type Look, orb, tube } from '@/scene/kit/exoparts'
import { handOver } from './exohand'
import { glow } from '@/scene/kit/hours'
import { box, type Draw, frame, paint, type Pile, poly, posed, say, sheet, type Sign, type Troupe } from '@/scene/kit/kit'
import type { Steps } from '@/engine/render/warm'

export const MILE = { north: -148, south: -96, from: -108, lot: 40, deep: 44, floors: 6, step: 11 }
const ROOF = 16 + MILE.floors * MILE.step
/** Opens the counter of one of the seven, for as long as somebody stands at it. */
export const counter = (id: StoreId, here?: () => boolean, sold?: (what: Bought) => string | null) => openStore(id, here, sold)

type Fit = { q: Solid; f: Solid; roll: () => number }
/** The front of each store, and whatever is in its window. x from -17 to 17, the street is at z above 0, and it goes back to -20. */
const FRONT: Record<StoreId, { wall: string; floor: string; neon: string; second: string; shape: Shape; skin: string; draw: (o: Fit) => void }> = {
  // half of it forgot which way is down
  physics: { wall: '#3d4a86', floor: '#6a78b8', neon: '#4fe6ff', second: '#ffd84a', shape: 'keeper', skin: '#7ac8ff', draw({ q, f }) {
    const [w, b] = ['#e8c07a', '#d95a6a'].map(paint)
    for (const [x, z, y] of [[-10, -8, 12.4], [9, -12, 12.2]]) { box(q, x - 1.6, y - 2.4, z - 1.6, 3.2, 0.5, 3.2, w); for (const a of [-1.3, 1.1]) for (const c of [-1.3, 1.1]) box(q, x + a, y - 2, z + c, 0.3, 3.4, 0.3, w); box(q, x - 1.6, y - 6, z - 1.6, 3.2, 3.6, 0.4, b) }
    can(q, 3, 9.6, -6, 2.4, 0.4, w, 16); bar(q, [3, 10, -6], [3, 14, -6], 0.4, w); can(q, 3.8, 8.7, -6.2, 0.5, 0.9, paint('#fff'), 8, 0.7)
    for (let i = 0; i < 7; i++) { const [x, y] = [-14 + i * 4.4, 4 + Math.sin(i * 2.1) * 2.2]; q.add(new T.IcosahedronGeometry(0.7 + (i % 3) * 0.3, 0).translate(x, y, -2.4), paint(['#ffd84a', '#ff7ac0', '#7de8c8'][i % 3]), 20); q.add(new T.TorusGeometry(1.4, 0.08, 4, 18).rotateX(1.2 + i).translate(x, y, -2.4), glow('#4fe6ff'), 90) }
    // water in a glass, minding its own business
    can(q, -14, 0.3, -5, 2, 3, paint('#33406f'), 14); orb(q, -14, 5.4, -5, 1.3, paint('#69c8f0'), 12, 0.8); f.line([-14, 3.4, -5], [-14, 4.2, -5])
  } },
  // everybody in the window is you, but
  otheryou: { wall: '#7a2f5a', floor: '#c98aa8', neon: '#ff7ac0', second: '#fff0c0', shape: 'stilt', skin: '#f0a8c8', draw({ q }) {
    const wear = ['#ffd84a', '#5fd0c0', '#ff6a5a', '#9a7bf0', '#fff3dc', '#4fa0f0']
    for (let i = 0; i < 6; i++) {
      const [x, z] = [-15 + (i % 3) * 3.6 + (i > 2 ? 19.6 : 0), i % 2 ? -3.4 : -5.6]
      const [skin, c] = [paint('#efe6da'), paint(wear[i])]
      can(q, x, 0.3, z, 1.5, 0.7, paint('#4a2040'), 14); for (const k of [-0.4, 0.4]) can(q, x + k, 1, z, 0.28, 2.6, paint('#4a4668'), 8)
      can(q, x, 3.4, z, 1, 2.6, c, 10, 0.75); orb(q, x, 7.2, z, 0.72, skin); for (const k of [-1, 1]) bar(q, [x + k * 0.8, 5.8, z], [x + k * (i % 2 ? 1.8 : 1.2), i % 3 ? 3.9 : 7.8, z + 0.5], 0.36, c)
      if (i === 0) q.add(new T.ConeGeometry(1, 1.7, 12).translate(x, 8.6, z), c, 30); else if (i === 1) hoop(q, x, 8.7, z, 0.8, '#ffe45c', 0.2); else if (i === 2) can(q, x, 7.7, z, 1.2, 0.2, c, 14), can(q, x, 7.9, z, 0.7, 1.3, c, 14); else if (i === 3) for (const k of [-1, 1]) poly(q, [[x, 5.8, z - 0.5], [x + k * 3, 8, z - 0.7], [x + k * 2.6, 4, z - 0.7]], paint('#fff')); else if (i === 4) for (const k of [-1, 1]) bar(q, [x + k * 0.4, 7.8, z], [x + k * 0.6, 9.6, z], 0.4, skin); else orb(q, x, 7.3, z, 1.1, paint('#bfe8f0'), 12)
    }
    for (const x of [-15.6, 15.6]) { sheet(q, x - 1.8, 1, -18.6, 3.6, 10, glow('#cfe8f0', 0.8)); frame(q, x - 1.8, 1, -18.5, 3.6, 10) }
    for (let i = 0; i < 9; i++) sheet(q, -9 + i * 2, 6, -18.8 + (i % 2) * 0.3, 1.6, 4, paint(wear[i % 6])); bar(q, [-10, 10.2, -18.6], [10, 10.2, -18.6], 0.2, paint('#e8c07a'))
  } },
  // a rocket went in, and they built the store around it
  warranty: { wall: '#4a4f62', floor: '#7a7f92', neon: '#ff9a3c', second: '#4fe6ff', shape: 'block', skin: '#ffb95a', draw({ q, f }) {
    const [white, red, m] = ['#efe9dc', '#e0523f', '#8b90a4'].map(paint)
    q.add(new T.CylinderGeometry(3.1, 3.1, 15, 16).rotateZ(Math.PI / 2).translate(-8, 7.4, -4), white, 40); q.add(new T.ConeGeometry(3.1, 6, 16).rotateZ(-Math.PI / 2).translate(2.5, 7.4, -4), red, 40)
    for (let i = 0; i < 3; i++) { q.add(new T.TorusGeometry(1.05, 0.24, 6, 16).translate(-3 - i * 3.6, 7.8, -0.9), m, 60); q.add(new T.CircleGeometry(0.9, 14).translate(-3 - i * 3.6, 7.8, -0.84), glow('#8fe6ff'), 90) }
    for (const a of [0, 2.1, 4.2]) poly(q, [[-15.4, 7.4 + Math.cos(a) * 3, -4 + Math.sin(a) * 3], [-11, 7.4 + Math.cos(a) * 3, -4 + Math.sin(a) * 3], [-16.6, 7.4 + Math.cos(a) * 6.4, -4 + Math.sin(a) * 6.4]], red)
    for (const x of [-12, -2]) { bar(q, [x, 0.3, -6], [x, 4.6, -4], 0.5, m); bar(q, [x, 0.3, -2], [x, 4.6, -4], 0.5, m) }
    for (let i = 0; i < 4; i++) { q.add(new T.CylinderGeometry(0.7, 1.7, 2.6, 12, 1, true).translate(8 + (i % 2) * 4.6, 1.7 + Math.floor(i / 2) * 3.4, -5), i % 2 ? red : m, 40); box(q, 6 + (i % 2) * 4.6, 3 + Math.floor(i / 2) * 3.4, -7, 4, 0.3, 4, paint('#a8744f')) }
    for (let i = 0; i < 6; i++) { box(q, -14 + i * 5, 5 + (i % 2) * 3, -19.2, 3.6, 2.4, 0.5, i % 2 ? red : m); f.line([-14 + i * 5, 6, -18.6], [-10.4 + i * 5, 6, -18.6]) }
  } },
  // edges, only edges
  trim: { wall: '#2f6a5f', floor: '#6fb8a4', neon: '#7dffb0', second: '#ff7ac0', shape: 'squid', skin: '#8fd66a', draw({ q }) {
    const all = ['#7dffb0', '#ff7ac0', '#ffd84a', '#4fe6ff', '#c08bff', '#ff8a4a']
    all.forEach((c, i) => {
      const [x, y, z, r] = [-13.4 + i * 5.3 + (i > 2 ? 0.4 : 0), i % 2 ? 7.6 : 4.4, i % 2 ? -5.4 : -3, i % 2 ? 2.7 : 2.9]
      const n = [28, 8, 14, 28, 6, 20][i]
      q.add(new T.CircleGeometry(r, n).translate(x, y, z - 0.1), paint('#14251f'), 90)
      if (i === 1) for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; q.add(new T.ConeGeometry(0.42, 1.1, 4).rotateZ(-a).translate(x + Math.sin(a) * (r + 0.4), y + Math.cos(a) * (r + 0.4), z), paint(c), 20) } else if (i === 2) for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; orb(q, x + Math.sin(a) * r, y + Math.cos(a) * r, z, 0.78, paint(c), 8) } else if (i === 4) for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; box(q, x + Math.sin(a) * r - 0.5, y + Math.cos(a) * r - 0.5, z - 0.4, 1, 1, 1, paint(c)) } else hoop(q, x, y, z, r, c, 0.5, 0, 1, n)
      bar(q, [x, y - r, z], [x, 0.3, z], 0.3, paint('#d9d2c0'))
    })
    for (let i = 0; i < 22; i++) box(q, -15 + i * 1.4, 4, -19.4, 1, 6 - (i % 3), 0.5, paint(all[i % 6]), i % 2 === 0)
  } },
  // they have eaten
  donotfeed: { wall: '#6a4a2f', floor: '#c9a06a', neon: '#ffd84a', second: '#ff5b5b', shape: 'blob', skin: '#ff9a6a', draw({ q, f }) {
    const [m, straw] = ['#8b7a66', '#e8c86a'].map(paint)
    const pet = (x: number, y: number, z: number, i: number) => { const c = paint(['#8fd66a', '#c08bff', '#ff8aa0', '#4fc8e0', '#ffb95a', '#5a5470'][i]); orb(q, x, y + 1, z, 1.1, c, 10, 0.86); for (let k = 0; k < 1 + (i % 3); k++) { const u = x + (k - (i % 3) / 2) * 0.7; orb(q, u, y + 1.5, z + 0.86, 0.36, paint('#fffdf4'), 8); orb(q, u, y + 1.5, z + 1.17, 0.15, paint('#1d1526'), 6) } if (i % 2) for (const k of [-0.6, 0.6]) q.add(new T.ConeGeometry(0.3, 1, 5).translate(x + k, y + 2.3, z), c, 20) }
    for (let i = 0; i < 6; i++) { const [x, y] = [-15.6 + (i % 3) * 4.7 + (i % 3) * 0.2, 0.5 + Math.floor(i / 3) * 5.2]; box(q, x, y, -6, 4.4, 0.4, 4, m); box(q, x + 0.1, y + 0.4, -5.8, 4.2, 0.3, 3.6, straw); for (let k = 0; k <= 6; k++) bar(q, [x + 0.1 + k * 0.7, y + 0.4, -2.1], [x + 0.1 + k * 0.7, y + 4.6, -2.1], 0.09, m); box(q, x, y + 4.6, -6, 4.4, 0.3, 4, m); pet(x + 2.2, y + 0.6, -4, i) }
    // one of them has a cage of its own, and has been in it for longer than the store
    can(q, 9.4, 0.3, -7, 5, 0.6, m, 18); for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283; f.line([9.4 + Math.cos(a) * 4.8, 0.9, -7 + Math.sin(a) * 4.8], [9.4 + Math.cos(a) * 4.8, 11, -7 + Math.sin(a) * 4.8]); q.line([9.4 + Math.cos(a) * 4.8, 0.9, -7 + Math.sin(a) * 4.8], [9.4 + Math.cos(a) * 4.8, 11, -7 + Math.sin(a) * 4.8]) } can(q, 9.4, 11, -7, 5, 0.5, m, 18)
    orb(q, 9.4, 4.6, -7, 3.7, paint('#3f3a5c'), 16); orb(q, 9.4, 5.4, -4.2, 1.7, paint('#fffdf4'), 14); orb(q, 9.4, 5.3, -2.75, 0.75, paint('#e0523f'), 10); orb(q, 9.4, 5.3, -2.1, 0.34, paint('#1d1526'), 8)
    box(q, 6.6, 0.3, -1.4, 5.6, 3, 0.3, paint('#fff3dc'))
  } },
  // furniture for rooms nobody ever finished
  overdue: { wall: '#8a5a34', floor: '#b98a5a', neon: '#ffb95a', second: '#7de8c8', shape: 'bowl', skin: '#d7a05c', draw({ q, f }) {
    const [w, a, b, c] = ['#a8683a', '#d95a43', '#2f9a93', '#f2d36a'].map(paint)
    // a chair for somebody four times as large, and what goes with it
    box(q, -15, 4.4, -8, 6, 0.8, 6, w); for (const x of [-15, -9.7]) for (const z of [-8, -2.7]) box(q, x, 0.3, z, 0.7, 4.1, 0.7, w); box(q, -15, 5.2, -8, 6, 7.4, 0.8, w); box(q, -14.4, 5.2, -7.2, 4.8, 0.8, 5, a)
    // a sofa that goes around a corner that isn’t there
    box(q, -6, 0.6, -5.6, 9, 1.6, 3.4, b); box(q, -6, 2.2, -5.6, 9, 2.2, 1, b); box(q, 0, 2.2, -9.4, 3, 1.6, 4, b); box(q, 2, 3.8, -13, 1, 2, 8, b); for (const x of [-4.6, -1.6]) box(q, x - 1.2, 2.2, -4.5, 2.6, 0.7, 2.3, c)
    // stairs to a floor that was never approved, with a lamp on every step
    for (let i = 0; i < 7; i++) { box(q, 6 + i * 1.5, 0.3, -7, 1.5, 1.4 * (i + 1), 4, i % 2 ? w : paint('#c98a4b')); if (i % 2) { can(q, 6.8 + i * 1.5, 1.7 + 1.4 * i, -5, 0.3, 1.2, c, 8); q.add(new T.ConeGeometry(0.9, 1.1, 10, 1, true).translate(6.8 + i * 1.5, 3.4 + 1.4 * i, -5), glow('#ffe2a0'), 40) } }
    for (let i = 0; i < 4; i++) { box(q, -14 + i * 5, 6, -19.2, 3.4, 5, 0.5, w); sheet(q, -13.6 + i * 5, 6.4, -18.6, 2.6, 4.2, [a, b, c, paint('#8f7be0')][i]); f.line([-13.6 + i * 5, 8, -18.5], [-11 + i * 5, 9.6, -18.5]) }
  } },
  // everything here was somewhere else this morning
  swap: { wall: '#5a3f7a', floor: '#9a7bb8', neon: '#c08bff', second: '#7dffb0', shape: 'hood', skin: '#c98bff', draw({ q, roll }) {
    const all = ['#ffd84a', '#ff7a5a', '#5fd0c0', '#4fa0f0', '#f4efe2', '#8fd66a', '#ff8ac0'].map(paint)
    const wood = paint('#8a5a3a')
    for (const x of [-12, 12]) for (let j = 0; j < 4; j++) {
      box(q, x - 4.6, 0.6 + j * 3, -7, 9.2, 0.3, 3, wood)
      for (let i = 0; i < 7; i++) { const [u, c, k] = [x - 4 + i * 1.3, all[Math.floor(roll() * 7)], roll()]; const y = 0.9 + j * 3; if (k < 0.25) orb(q, u, y + 0.5, -5.2, 0.5, c, 8); else if (k < 0.5) can(q, u, y, -5.2, 0.4, 1 + roll(), c, 8, 0.25); else if (k < 0.75) box(q, u - 0.4, y, -5.6, 0.9, 0.7 + roll() * 1.2, 0.9, c); else q.add(new T.ConeGeometry(0.5, 1.5, 5).translate(u, y + 0.75, -5.2), c, 20) }
    }
    for (const x of [-16.6, -7.4, 7.4, 16.6]) box(q, x - 0.15, 0.3, -7, 0.3, 12.4, 3, wood)
    // the scales. They have never been even
    can(q, 0, 0.3, -4.6, 1.6, 0.5, paint('#e8b85c'), 14); can(q, 0, 0.8, -4.6, 0.24, 8, paint('#e8b85c'), 8); bar(q, [-3.6, 9.4, -4.6], [3.6, 7.8, -4.6], 0.32, paint('#e8b85c'))
    for (const [x, y] of [[-3.6, 6.2], [3.6, 3.4]]) { can(q, x, y, -4.6, 1.1, 0.4, paint('#e8b85c'), 14, 1.6); for (const k of [-1, 1]) q.line([x, x < 0 ? 9.4 : 7.8, -4.6], [x + k * 1.4, y + 0.4, -4.6]) } orb(q, -3.6, 7.3, -4.6, 0.8, all[0], 10); box(q, 2.7, 3.8, -5.4, 1.8, 1.6, 1.8, all[1])
  } },
}

const LOOKS: Look[] = [
  { wall: '#8d86b8', trim: '#c8c0e0', base: '#5a5488', metal: '#6d6a8c', accent: '#e8637a' },
  { wall: '#a8685a', trim: '#e0b89a', base: '#6a4048', metal: '#5a5670', accent: '#5fc4c0', of: 'brick' },
  { wall: '#5f8a9a', trim: '#b8d8d8', base: '#3f5a70', metal: '#4a5a70', accent: '#ffd45c', of: 'tile' },
  { wall: '#9a7a90', trim: '#e0c4d0', base: '#5a4560', metal: '#5a5670', accent: '#ff9a4a' },
]
const STYLES = ['bay', 'grid', 'bands', 'arch', 'bay', 'fins'] as const
type Unit = { store?: StoreId; what?: 'arcade' | 'lift' | 'noodles' | 'pods' | 'laundry'; title?: string }
const [SOUTH, NORTH]: Unit[][] = [
  [{ store: 'physics' }, { what: 'arcade' }, { store: 'otheryou' }, { what: 'noodles' }, { store: 'trim' }, { what: 'pods' }],
  [{ store: 'donotfeed' }, { store: 'warranty' }, { what: 'laundry' }, { store: 'overdue' }, { store: 'swap' }, { what: 'lift' }],
]
const GAMES: [name: string, color: string, lines: string[]][] = [
  ['LEFT TURNS ONLY II', '#ff6fd0', ['You reach the end of the block. It is the start of the block', 'You turn right. The machine calls somebody']],
  ['QUEUE', '#4fe6ff', ['You are now 41st. It was cancelled after somebody finished it', 'Somebody cuts in. You say nothing. 900 points']],
  ['MY NEIGHBOR', '#ffe45c', ['It shows you, playing this. You look back', 'He waves. You wave. It writes that down']],
  ['HORSE, PROBABLY', '#7dff6a', ['You are the horse. Nobody had told you', 'You win by a nose. It wasn’t yours']],
  ['THE LAST LEVEL', '#ff8f5c', ['It starts at the end. Then they want you to forget it', 'You beat it. The credits only say sorry']],
]
const booths: Record<NonNullable<Unit['what']>, { title: string; neon: string; wall: string; draw: Draw }> = {
  arcade: { title: 'CANCELLED GAMES', neon: '#ff6fd0', wall: '#2f2358', draw: (q) => { GAMES.forEach(([, c], i) => { const x = -13 + i * 6.5; box(q, x - 1.8, 0.3, -17.6, 3.6, 3.8, 3.4, paint(c)); box(q, x - 1.8, 4.1, -17.6, 3.6, 4.8, 2, paint('#2a2140')); sheet(q, x - 1.4, 4.9, -15.5, 2.8, 2.6, glow(c)); box(q, x - 1.9, 8.9, -17.6, 3.8, 1.4, 2.8, glow(c, 0.8)); box(q, x - 0.7, 4.1, -14.8, 0.3, 0.7, 0.3, paint('#fff')); box(q, x + 0.3, 4.1, -14.8, 0.4, 0.2, 0.4, paint('#ff5b5b')) }); for (let i = 0; i < 8; i++) sheet(q, -16 + i * 4, 11, -18.9, 3, 1.4, glow(['#ff6fd0', '#4fe6ff'][i % 2], 0.7)); for (const x of [-9.7, 3.3]) { box(q, x - 1.6, 0.3, -6, 3.2, 2.8, 2.6, paint('#5a46a0')); q.add(new T.BoxGeometry(2.8, 3, 2.2).translate(x, 4.6, -4.7), paint('#bfe8f0'), 30); for (let k = 0; k < 7; k++) orb(q, x - 0.9 + (k % 4) * 0.6, 3.5 + Math.floor(k / 4) * 0.7, -3.5, 0.36, paint(['#ff8aa0', '#ffd84a', '#8fd66a'][k % 3]), 6) } } },
  noodles: { title: 'NOODLES, LONG', neon: '#ff5b5b', wall: '#8a3a30', draw: (q, f) => { box(q, -16, 0.3, -7, 32, 3.4, 2.4, paint('#c98a4b')); for (let i = 0; i < 8; i++) { can(q, -14 + i * 4, 0.3, -2.6, 0.9, 2.2, paint('#d95a43'), 10); can(q, -14 + i * 4, 3.7, -5.8, 0.6, 0.7, paint('#fff3dc'), 10, 1); if (i % 2) for (const k of [0, 0.3]) bar(q, [-14 + i * 4 + k, 4.3, -5.8], [-13 + i * 4 + k, 5.4, -5.2], 0.08, paint('#6a3a24')) } for (let i = 0; i < 6; i++) { sheet(q, -15.6 + i * 5.3, 8.4, -4.6, 4.6, 3, paint(i % 2 ? '#d95a43' : '#fff3dc')); f.line([-15.6 + i * 5.3, 8.4, -4.5], [-11 + i * 5.3, 8.4, -4.5]) } for (const x of [-9, 0, 9]) { can(q, x, 3, -14, 2, 2.4, paint('#8b90a4'), 14); orb(q, x, 5.6, -14, 1.6, glow('#ffe2a0', 0.9), 10, 0.3) } box(q, -14, 0.3, -16, 28, 2.7, 4, paint('#8b90a4')); for (let i = 0; i < 5; i++) q.line(...Array.from({ length: 14 }, (_, k): Corner => [-1 + i * 0.4 + Math.sin(k * 0.7 + i) * 0.4, 5.6 + k * 0.62, -13.6])) } },
  pods: { title: 'SLEEP, BY THE HOUR', neon: '#7d8bff', wall: '#38406f', draw: (q) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const [x, y] = [-13.6 + i * 5.4, 2.6 + j * 4.2]; hoop(q, x, y, -4.8, 1.8, i % 3 === j ? '#ffd84a' : '#7d8bff', 0.24, 0, 1, 16); q.add(new T.CircleGeometry(1.7, 16).translate(x, y, -5), (i * 5 + j) % 4 ? paint('#1a1c3f') : glow('#ffe2a0', 0.9), 90) } box(q, -17, 0.3, -18, 34, 13, 12.8, paint('#5a63a8')) } },
  laundry: { title: 'WASHED MONEY', neon: '#7de8c8', wall: '#35707a', draw: (q) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) { const [x, y] = [-15 + i * 4.6, 0.4 + j * 5.4]; box(q, x, y, -18, 4.2, 5, 4, paint(i % 3 ? '#e8efe8' : '#ffd45c')); q.add(new T.TorusGeometry(1.35, 0.24, 6, 16).translate(x + 2.1, y + 2.2, -13.9), paint('#8b90a4'), 60); q.add(new T.CircleGeometry(1.2, 14).translate(x + 2.1, y + 2.2, -13.9), (i + j) % 3 ? paint('#4fa0c0') : glow('#8fe6ff'), 90) } box(q, -9, 0.3, -6, 18, 1.8, 3, paint('#ff8a6a')); for (let i = 0; i < 9; i++) sheet(q, -14 + i * 3.1, 8.6 - (i % 2) * 0.6, -8, 2, 2.6, paint(['#8fd66a', '#a8d89a'][i % 2])); bar(q, [-16, 11.3, -8], [16, 11.3, -8], 0.12, paint('#fff')) } },
  lift: { title: 'TO THE ROOFS', neon: '#ffd84a', wall: '#5a5670', draw: (q, f) => { box(q, -5, 0.3, -6, 10, 13, 1, paint('#d9a03a')); for (let i = 0; i < 6; i++) { f.line([-4.6 + i * 1.5, 0.5, -4.9], [-3.1 + i * 1.5, 13, -4.9]); f.line([-3.1 + i * 1.5, 0.5, -4.9], [-4.6 + i * 1.5, 13, -4.9]) } tube(q, [[-5.6, 0.3, -4.8], [-5.6, 13.6, -4.8], [5.6, 13.6, -4.8], [5.6, 0.3, -4.8]], '#ffd84a', 0.3); for (const x of [-13, 13]) { box(q, x - 3, 0.3, -9, 6, 4, 4, paint('#a8744f')); box(q, x - 2, 4.3, -8, 4, 3, 3, paint('#c98a4b')) } tube(q, [[-1.6, 9.6, -4.7], [0, 11.4, -4.7], [1.6, 9.6, -4.7]], '#4fe6ff', 0.4); tube(q, [[-1.6, 7.6, -4.7], [0, 9.4, -4.7], [1.6, 7.6, -4.7]], '#4fe6ff', 0.4) } },
}
/** Big shapes in glass over the street. Each stands out from its house by a few feet. */
const SHAPES: ((q: Solid, c: string, d: string) => void)[] = [
  (q, c, d) => { for (const k of [0, 1]) tube(q, Array.from({ length: 13 }, (_, i): Corner => { const a = (i / 12) * Math.PI; return [Math.cos(a) * 7, (k ? -1 : 1) * Math.sin(a) * 3.6, 0] }), c, 0.5); hoop(q, 0, 0, 0, 2.4, d, 0.5); orb(q, 0, 0, 0, 1, glow('#fff'), 10) },
  (q, c, d) => { tube(q, [[-6, -1, 0], [6, -1, 0], [4, -5, 0], [-4, -5, 0], [-6, -1, 0]], c, 0.5); for (const k of [-2, 0, 2]) tube(q, Array.from({ length: 8 }, (_, i): Corner => [k + Math.sin(i * 0.9) * 0.6, 0.4 + i * 0.7, 0]), d, 0.36) },
  (q, c, d) => { tube(q, [[-2.4, -4, 0], [-2.4, 2, 0], [0, 6, 0], [2.4, 2, 0], [2.4, -4, 0], [-2.4, -4, 0]], c, 0.5); tube(q, [[-2.4, -1, 0], [-5, -5, 0], [-2.4, -4, 0]], d, 0.5); tube(q, [[2.4, -1, 0], [5, -5, 0], [2.4, -4, 0]], d, 0.5); hoop(q, 0, 1.4, 0, 1.1, d, 0.4); for (const k of [-1, 0, 1]) tube(q, [[k, -5, 0], [k * 1.5, -8 + Math.abs(k), 0]], '#ff9a3c', 0.4) },
  (q, c, d) => { hoop(q, 0, 0, 0, 5.4, c, 0.5, 0.06, 0.7); hoop(q, 1.6, 1.4, 0, 4, c, 0.5, 0.1, 0.66); for (const [x, y] of [[4.6, -3], [6, 2], [3, 5.6]]) { tube(q, [[x - 0.9, y, 0], [x + 0.9, y, 0]], d, 0.34); tube(q, [[x, y - 0.9, 0], [x, y + 0.9, 0]], d, 0.34) } },
  (q, c, d) => { tube(q, Array.from({ length: 24 }, (_, i): Corner => [-6 + Math.cos((i / 23) * 6.283) * 5 + 5, Math.sin((i / 23) * 6.283) * 2.8, 0]), c, 0.5); tube(q, [[4, 0, 0], [7.4, 3, 0], [7.4, -3, 0], [4, 0, 0]], c, 0.5); hoop(q, -4, 0.8, 0, 0.6, d, 0.36); tube(q, [[-2, -1, 0], [0, 1, 0], [2, -1, 0]], d, 0.36) },
]
/** Drawn on a wet street: what the light above it leaves. */
export const wet = (q: Solid, x: number, z: number, wide: number, long: number, c: string, seed: number) => { const roll = dice(seed); const g = glow(c, 0.5); for (let i = 0; i < 7; i++) { const [u, a, b] = [x + (i - 3) * wide * 0.15 + roll(), z - long * (0.2 + roll() * 0.3), z + long * (0.2 + roll() * 0.3)]; const w = wide * (0.03 + roll() * 0.05); q.flat(Array.from({ length: 6 }, (_, k) => { const t = k / 5; return [u - w * Math.sin(Math.PI * (0.12 + t * 0.76)), a + (b - a) * t] as [number, number] }).concat(Array.from({ length: 6 }, (_, k) => { const t = 1 - k / 5; return [u + w * Math.sin(Math.PI * (0.12 + t * 0.76)), a + (b - a) * t] as [number, number] })), () => 0.045, g) } }

export function* lateMile(s: Stage, { sound, to }: Around, p: Pile, rooms: Pile, signs: Sign[], live: Troupe): Steps {
  const { from, lot, deep, floors, step } = MILE
  const windows: { x: number; z: number; all: { id: Bought; o: ReturnType<typeof showpiece> }[] }[] = []
  const hands = handOver(s, live, sound)
  for (const [north, row] of [SOUTH, NORTH].entries()) for (const [i, unit] of row.entries()) {
    yield
    const turn = north ? 0 : Math.PI
    const [x, z, k] = [from - lot * (i + 0.5), north ? MILE.north : MILE.south, north ? 1 : -1]
    const look = LOOKS[(i + north * 2) % 4]
    const shop = unit.store ? FRONT[unit.store] : null
    const other = unit.what ? booths[unit.what] : null
    const [neon, second] = [shop?.neon ?? other!.neon, shop?.second ?? '#ffe45c']
    const w = lot - 5
    house(s, p, { x, z, turn, w, d: deep, floors, step, win: [4.2, 6.2], gap: [7.6, 6.8, 6, 7.4][(i + north) % 4], style: STYLES[(i + north * 3) % 6], look, seed: 200 + i * 7 + north * 50, rich: true, closed: false, sides: [false, false, false], roof: [(i * 2 + north) % 6, (i * 3 + 2 + north) % 6], crown: i === 5 ? 'flat' : 'none' })
    // the ground floor goes from one neighbor to the next, and is open to the street
    rooms.put((q, f) => {
      const [wall, floor, trim] = [paint(shop?.wall ?? other!.wall), shop ? made('checker', shop.floor, { size: 1.5 }) : paint('#8a86a8'), paint(look.trim)]
      box(q, -20, 0, -22, 40, 15.4, 2, wall); for (const e of [-20, 18]) box(q, e, 0, -20, 2, 15.4, 20, wall)
      q.flat([[-18, 0], [18, 0], [18, -20], [-18, -20]], () => 0.3, floor); q.flat([[-18, 0], [18, 0], [18, -20], [-18, -20]], () => 14, paint('#3a3454'), true)
      box(q, -20.4, 14, -deep, 40.8, 2, deep + 1.6, paint(look.base), true, trim); box(q, -19.4, 13, -0.2, 38.8, 1, 0.8, trim)
      for (const e of [-20.4, 17.8]) { box(q, e, 0, -0.4, 2.6, 14, 1.4, made('tile', shop?.wall ?? other!.wall, { size: 2 })); box(q, e - 0.2, 0, -0.5, 3, 1.2, 1.8, trim) }
      tube(q, [[-17.4, 0.6, 0.8], [-17.4, 13.4, 0.8], [17.4, 13.4, 0.8], [17.4, 0.6, 0.8]], neon, 0.3)
      for (const u of [-12, -4, 4, 12]) sheet(q, u - 1.6, 13.94, 0, 0, 0, trim), q.flat([[u - 2, -7], [u + 2, -7], [u + 2, -9], [u - 2, -9]], () => 13.9, glow('#fff0cc'), true)
      if (shop) { box(q, -7, 0.3, -15.4, 14, 3.5, 2.6, paint(shop.neon).lerp(paint(shop.wall), 0.55)); box(q, -7.3, 3.8, -15.7, 14.6, 0.35, 3.2, paint('#fff3dc')); box(q, 4, 4.15, -14.8, 1.8, 1.5, 1.4, paint('#4a4668')); tube(q, [[-7, 0.7, -12.6], [7, 0.7, -12.6]], second, 0.2) }
      if (shop) shop.draw({ q, f, roll: dice(i + 40) }); else other!.draw(q, f)
    }, x, 0, z, turn)
    // over the door: its name, in its colors, and something large
    p.put((q) => { box(q, -17, 16.6, 0, 34, 5.6, 1.6, paint('#241c3a')); tube(q, [[-16.6, 17, 1.7], [16.6, 17, 1.7], [16.6, 21.8, 1.7], [-16.6, 21.8, 1.7], [-16.6, 17, 1.7]], second, 0.2) }, x, 0, z, turn)
    signs.push({ text: (unit.store ? STORES[unit.store].name : other!.title).toUpperCase(), high: 4, ink: neon, at: [x, 19.4, z + k * 1.75], turn, most: 31 })
    if (unit.store) signs.push({ text: STORES[unit.store].line, high: 1, ink: '#fff3dc', at: [x, 12.2, z - k * 19.9], turn, most: 26 })
    const seed = i + north * 3
    p.put((q) => { q.stand(null); SHAPES[seed % 5](q, neon, second) }, x - k * (i % 2 ? 9 : -9), 34 + (seed % 3) * 9, z + k * 3.4, turn, 1 + (seed % 3) * 0.16)
    // and one more that stands out into the street, to be read from its end
    const tall = 26 + (seed % 4) * 6
    const [bx, by] = [x + k * (i % 2 ? 15 : -15), 26 + (seed % 3) * 6]
    p.put((q) => { box(q, -0.7, 0, 0.6, 1.4, tall, 6, paint('#241c3a')); for (const e of [-0.8, 0.8]) tube(q, [[e, 0.6, 1], [e, tall - 0.6, 1], [e, tall - 0.6, 6.2], [e, 0.6, 6.2], [e, 0.6, 1]], neon, 0.24); for (const y of [2, tall - 2]) bar(q, [0, y, 0], [0, y, 1], 0.5, paint('#6d6a8c')) }, bx, by, z, turn)
    const word = ['OPEN', 'ALWAYS', 'STILL', 'MORE', 'YES', 'LATE', 'AGAIN', 'SOON', 'HERE'][(seed * 2) % 9]
    ;[...word].forEach((c, n) => { for (const e of [-1, 1]) signs.push({ text: c, high: 4.4, ink: second, at: [bx + e * 0.8, by + tall - 3.4 - n * ((tall - 5) / word.length), z + k * 3.6], turn: (e * Math.PI) / 2 }) })
    p.put((q) => wet(q, 0, 13 + (seed % 3), 30, 24, neon, seed), x, 0, z, turn)
    for (const e of [-1, 1]) s.wall(x + e * 19, z - k * 10, 2, 20, 15)
    s.wall(x, z - k * (deep / 2 + 10), lot, deep - 20, 15)
    s.floors.push({ x, z: z - k * 10, w: 36, d: 20, turn: 0, y: 0.3 })
    if (unit.store) {
      const id = unit.store
      const all = stockOf(id, clock()).map((ware, n) => { const o = showpiece(ware); const u = [-15.4, -8.6, 8.6, 15.4][n % 4]; o.root.position.set(x + k * u, 1.9, z + k * 1.9); o.root.rotation.y = turn; s.root.add(o.root); return { id: ware, o } })
      windows.push({ x, z, all })
      p.put((q) => { for (const u of [-15.4, -8.6, 8.6, 15.4]) { can(q, u, 0, 1.9, 1.5, 1.6, paint(shop!.wall), 14); can(q, u, 1.6, 1.9, 1.7, 0.3, glow(second), 14) } }, x, 0, z, turn)
      for (const u of [-12, 12]) s.wall(x + u, z + k * 1.9, 9.6, 3, 5)
      s.wall(x, z - k * 14, 14.6, 3, 4.2)
      s.wall(x - 11.6, z - k * 4.6, 11, 5.4, 9); s.wall(x + 11.6, z - k * 4.6, 11, 5.4, 9)
      const sells = { get hint() { return hands.busy() ? 'E: have it now' : `E: look at what ${STORES[id].name} has today` }, do: () => { if (hands.busy()) return hands.finish(); sound.beep(true); counter(id, () => Math.hypot(s.me.x - x, s.me.z - (z - k * 12)) < 13, (what) => hands.sold(id, what)) } }
      const keeper = s.someone(`Whoever keeps ${STORES[id].name}`, shop!.shape, shop!.skin, shop!.neon, x, z - k * 17.6, 0, [STORES[id].says], north ? Math.PI : 0)
      keeper.sells = sells
      hands.add({ id, x, z, k, keeper, window: all })
      s.act(x, z - k * 9.6, 6.5, () => sells.hint, sells.do)
    } else if (unit.what === 'arcade') {
      s.wall(x, z + 16, 34, 4, 9); s.wall(x + 9.7, z + 4.7, 3.4, 2.8, 7); s.wall(x - 3.3, z + 4.7, 3.4, 2.8, 7)
      GAMES.forEach(([name, , lines], n) => { s.act(x + 13 - n * 6.5, z + 11, 3.2, `E: play ${name} for $1`, buy(1, () => { sound.beep(false); s.later(0.8, () => { sound.beep(true); say(`${name}: ${pick(lines)}`) }) })) })
    } else if (unit.what === 'noodles') { s.wall(x, z + 5.8, 32, 2.6, 4); s.act(x, z + 2, 9, 'E: noodles, one of them, $4', buy(4, () => { sound.munch(); say(pick(['It is one noodle. You are still eating it', 'Somewhere down the street, somebody has the other end'])) })); s.someone('Slurr, who stirs', 'squid', '#ff9a6a', '#fff3dc', x, z + 10, 0, ['It is one noodle. It was always one noodle', 'No forks. We had an incident'], 0) } else if (unit.what === 'pods') s.wall(x, z + 12, 36, 15, 15); else if (unit.what === 'laundry') { s.wall(x, z - 16, 34, 5, 12); s.wall(x, z - 4.6, 18, 3, 2.2) } else { s.wall(x, z - 5.6, 10, 1.4, 14); s.wall(x - 13, z - 7, 6, 4, 7); s.wall(x + 13, z - 7, 6, 4, 7) }
  }
  yield
  // what is out today turns on its stand in the window. Nobody is there to see it unless somebody is
  s.turns.push((dt) => { for (const w of windows) { const near = Math.hypot(s.me.x - w.x, s.me.z - w.z) < 74; for (const { o } of w.all) { o.root.visible = near; if (near) { o.tick(dt, IDLE); o.root.rotation.y += dt * 0.5 } } } })
  // the roofs are floors, but only for whoever is up there
  const spans = [MILE.north - deep, MILE.south]
  s.decks.push((x, z) => (x < from && x > from - lot * 6 && spans.some((a) => z > a && z < a + deep) && Math.abs(((from - x) % lot) - lot / 2) < 17.5 ? [ROOF] : []))
  let raised = false
  /** Up there for a moment even for somebody who comes from below. */
  const lift = (x: number, z: number, yaw: number) => { if (raised) return; raised = true; const pad = { x, z, w: 8, d: 8, turn: 0, y: ROOF }; s.floors.push(pad); to(x, z, yaw); s.later(0.8, () => { s.floors.splice(s.floors.indexOf(pad), 1); raised = false }) }
  yield
  // the end of the street: a hotel with a clock that has given up
  const END = from - lot * 6 - 6
  house(s, p, { x: END, z: -122, turn: Math.PI / 2, w: 132, d: 50, floors: 9, step: 12, win: [5, 7], gap: 8.2, style: 'fins', look: { wall: '#6a5a9a', trim: '#b8a8e0', base: '#3f3568', metal: '#5a5670', accent: '#ff7ac0' }, seed: 401, rich: true, roof: [], more: { floors: 5, in: 14 }, crown: 'dome', sides: [true, true, false] })
  p.put((q) => { q.add(new T.CircleGeometry(17, 40).translate(0, 74, 2), paint('#241c3a'), 90); hoop(q, 0, 74, 2.6, 17, '#ffd84a', 0.8, 0, 1, 44); hoop(q, 0, 74, 2.6, 14.6, '#ff4fa0', 0.5, 0, 1, 40); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; tube(q, [[Math.sin(a) * 11.4, 74 + Math.cos(a) * 11.4, 2.7], [Math.sin(a) * 13.2, 74 + Math.cos(a) * 13.2, 2.7]], '#4fe6ff', 0.7) } tube(q, [[0, 73, 2.9], [0, 84.4, 2.9]], '#fff3dc', 0.9); tube(q, [[-0.7, 74, 3.1], [-0.7, 81, 3.1]], '#ff4fa0', 1.1); box(q, -16, 0, 0, 32, 1, 8, paint('#c8a0d8')); box(q, -18, 14, 0, 36, 1.6, 12, paint('#ff4fa0')); for (const x of [-16, 16]) can(q, x, 0, 10, 0.8, 14, paint('#ffd84a'), 10); for (let i = 0; i < 5; i++) sheet(q, -12.6 + i * 5.2, 1, 0.3, 4.4, 11, glow('#ffce7a', 0.9)); wet(q, 0, 24, 40, 40, '#ff4fa0', 5) }, END, 0, -122, Math.PI / 2)
  signs.push({ text: 'HOTEL MIDNIGHT', high: 7, ink: '#ff7ac0', at: [END + 2.4, 49, -122], turn: Math.PI / 2, most: 52 }, { text: 'Checkout is at noon', high: 2.2, ink: '#fff3dc', at: [END + 12.2, 14.9, -122], turn: Math.PI / 2, most: 30 })
  s.wall(END + 5, -122, 14, 40, 15)
  yield
  // over the street: wires, washing, paper lamps, and two walkways that nobody asked the city about
  p.put((q, f) => {
    const roll = dice(77)
    for (let i = 0; i < 9; i++) { const x = from - 12 - i * 27; const y = 24 + (i % 3) * 7; const line = Array.from({ length: 13 }, (_, k): Corner => [x + (k / 12) * 6, y - Math.sin((k / 12) * Math.PI) * 4, -96.4 - (k / 12) * 51.2]); f.line(...line); q.line(...line); for (let k = 1; k < 12; k += i % 2 ? 1 : 2) { const [a, b, c] = line[k]; if (i % 2) sheet(q, a, b - 2.2, c, 0.1, 2.1, paint('#fff')), poly(q, [[a, b, c - 0.8], [a, b, c + 0.8], [a, b - 2.4, c + 0.7], [a, b - 2.4, c - 0.7]], paint(['#e8637a', '#5fc4c0', '#f2d36a', '#f4efe2'][Math.floor(roll() * 4)])); else orb(q, a, b - 1.1, c, 1.1, glow(['#ff7a5a', '#ffd84a', '#ff6fb4'][(k + i) % 3]), 9, 0.8) } }
  })
  // things on the pavement that need somewhere to be
  p.put((q) => { for (let i = 0; i < 11; i++) { const [x, z] = [from - 8 - i * 22, i % 2 ? -101.6 : -142.4]; const kind = i % 4; if (kind === 0) { box(q, x - 1.8, 0, z - 1.4, 3.6, 7.6, 2.8, paint('#d95a6a')); sheet(q, x - 1.4, 3, i % 2 ? z - 1.45 : z + 1.45, 2.8, 4, glow('#bff4ff')) } else if (kind === 1) { can(q, x, 0, z, 1.1, 3, paint('#5a6a80'), 10); can(q, x + 2.4, 0, z, 1.1, 2.6, paint('#5a6a80'), 10); orb(q, x + 1.2, 0.8, z + 0.6, 1.1, paint('#2a2136'), 8) } else if (kind === 2) { can(q, x, 0, z, 0.9, 2.4, paint('#e0523f'), 10); can(q, x, 2.4, z, 1.1, 0.4, paint('#e0523f'), 10) } else { bar(q, [x, 0, z], [x, 13, z], 0.4, paint('#5a5670')); bar(q, [x, 13, z], [x, 13, z + (i % 2 ? -3 : 3)], 0.3, paint('#5a5670')); orb(q, x, 12.4, z + (i % 2 ? -3 : 3), 0.9, glow('#ffe2a0'), 10) } } })
  for (let i = 0; i < 11; i++) s.wall(from - 8 - i * 22 + (i % 4 === 1 ? 1.2 : 0), i % 2 ? -101.6 : -142.4, i % 4 === 1 ? 5 : 3, 2.8, 8)
  yield

  // ---------- the race over the roofs ----------
  const xs = Array.from({ length: 6 }, (_, i) => from - lot * (i + 0.5))
  const BRIDGE = xs[0] + 9
  s.decks.push((x, z) => ((Math.abs(x - BRIDGE) < 3.2 && Math.abs(z + 122) < 27) || (z < 0 && xs.slice(1).some((a) => Math.abs(x - a - lot / 2) < 3.4) && [MILE.north - 14, MILE.south + 14].some((a) => Math.abs(z - a) < 1.8)) ? [ROOF + 0.1] : []))
  p.put((q, f) => {
    const wood = made('planks', '#a8744f', { size: 2, wear: 2 })
    for (const x of xs.slice(1)) for (const z of [MILE.north - 14, MILE.south + 14]) box(q, x + lot / 2 - 3.4, ROOF - 0.3, z - 1.7, 6.8, 0.4, 3.4, wood)
    box(q, BRIDGE - 3, ROOF - 0.4, -149, 6, 0.5, 54, wood); for (const k of [-3, 3]) { bar(q, [BRIDGE + k, ROOF + 3, -149], [BRIDGE + k, ROOF + 3, -95], 0.2, paint('#6d6a8c')); for (let z = -148; z < -95; z += 6) { bar(q, [BRIDGE + k, ROOF, z], [BRIDGE + k, ROOF + 3, z], 0.2, paint('#6d6a8c')); f.line([BRIDGE + k, ROOF + 3, z], [BRIDGE + k, ROOF, z + 6]) } }
    tube(q, [[BRIDGE - 3, ROOF - 0.6, -148], [BRIDGE - 3, ROOF - 0.6, -96]], '#ff4fa0', 0.3); tube(q, [[BRIDGE + 3, ROOF - 0.6, -148], [BRIDGE + 3, ROOF - 0.6, -96]], '#4fe6ff', 0.3)
  })
  const start: [number, number] = [xs[5] + 4, MILE.north - 14]
  const gates: [number, number][] = [...xs.slice(0, 5).reverse().map((x): [number, number] => [x, MILE.north - 14]), [BRIDGE, -122], ...xs.map((x): [number, number] => [x, MILE.south + 14])]
  const ringShape = posed((q) => hoop(q, 0, 4.4, 0, 3.8, '#ffe45c', 0.5, 0, 1, 18))
  const marks = gates.map(() => live.add(ringShape))
  const courier = live.add(posed((q) => { can(q, 0, 1.4, 0, 0.9, 2.4, paint('#ff7a3a'), 9, 0.7); orb(q, 0, 4.7, 0, 0.9, paint('#8fd66a')); for (const k of [-0.4, 0.4]) { orb(q, k, 4.9, -0.75, 0.3, paint('#fff'), 7); bar(q, [k, 1.6, 0], [k, 0, k * 3], 0.36, paint('#33284a')) } box(q, -0.8, 2.2, 0.8, 1.6, 1.8, 0.9, paint('#ffd84a')) }, (q) => { can(q, 0, 1.4, 0, 0.9, 2.4, paint('#ff7a3a'), 9, 0.7); orb(q, 0, 4.7, 0, 0.9, paint('#8fd66a')); for (const k of [-0.4, 0.4]) { orb(q, k, 4.9, -0.75, 0.3, paint('#fff'), 7); bar(q, [k, 1.6, 0], [k, 0, -k * 3], 0.36, paint('#33284a')) } box(q, -0.8, 2.2, 0.8, 1.6, 1.8, 0.9, paint('#ffd84a')) }))
  const way = [start, ...gates]
  const ends = way.map(() => 0); for (let i = 1; i < way.length; i++) ends[i] = ends[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1])
  const RIVAL = ends[ends.length - 1] / 11.6
  let race: { time: number; next: number } | null = null
  let best = Infinity
  s.turns.push((dt, time) => {
    gates.forEach(([x, z], i) => { const on = race && i >= race.next && i < race.next + 3; const across = i === 5 ? 0 : Math.PI / 2; live.set(marks[i], x, ROOF, z, across, on ? (i === race!.next ? 1 + Math.sin(time * 6) * 0.05 : 0.6) : 0) })
    if (!race) return live.set(courier, start[0] + 6, ROOF, start[1] - 4, -Math.PI / 2 + Math.sin(time * 0.7) * 0.4, 1, 0.5 + Math.sin(time * 2) * 0.2)
    race.time += dt
    const at = Math.min(ends[ends.length - 1], Math.max(0, race.time) * 11.6)
    const k = Math.max(1, ends.findIndex((e) => e >= at)); const [a, b] = [way[k - 1], way[k]]; const u = (at - ends[k - 1]) / (ends[k] - ends[k - 1] || 1)
    live.set(courier, a[0] + (b[0] - a[0]) * u, ROOF + Math.abs(Math.sin(time * 8)) * 0.5, a[1] + (b[1] - a[1]) * u - 1.6, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), 1, 0.5 + 0.5 * Math.sin(time * 16))
    const [x, z] = gates[race.next]
    if (Math.hypot(s.me.x - x, s.me.z - z) < 5.2 ) { race.next++; sound.beep(race.next === gates.length) }
    if (race.next === gates.length) {
      const t = race.time; race = null; fair(false)
      const won = t < RIVAL
      if (won) { earn('prize', best === Infinity ? 40 : 10); feat('roofs', 1); sound.chime(true) } else sound.thump(10)
      say(won ? `${t.toFixed(1)} seconds. The courier shakes your hand, and delivers it  +$${best === Infinity ? 40 : 10}` : `${t.toFixed(1)} seconds. The courier took ${RIVAL.toFixed(1)}, and had a parcel`)
      if (won) best = Math.min(best, t)
    } else if (race.time > 120) { race = null; fair(false); say('The courier has gone home. So has the finish') }
  })
  s.act(xs[5], MILE.north + 1, 6, 'E: take the lift to the roofs', () => { sound.door(); lift(start[0], start[1], -Math.PI / 2) }, 0)
  s.act(start[0], start[1], 5, () => (race ? 'Through the rings, all the way around' : 'E: race the courier over the roofs'), () => { if (!race) { fair(true); race = { time: 0, next: 0 }; sound.beep(false); say('Through the rings: along here, over the bridge, and back on the other side') } }, ROOF)
  s.act(xs[5], MILE.south + 14, 5, 'E: take the lift down', () => { sound.door(); to(xs[5], -110, 0) }, ROOF)
  s.act(start[0], start[1] - 10, 4, 'E: take the lift down', () => { sound.door(); to(xs[5], -136, Math.PI) }, ROOF)
}
